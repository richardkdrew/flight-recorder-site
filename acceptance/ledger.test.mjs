// The ledger, `openLedger` from src/live/ledger.ts, over an in-memory node:sqlite database wrapped as its `sql`:
// AC54 (the hourly count and the day's 0.50 US dollars) and AC55 (no visitor's address is stored) of
// docs/specs/live-questions.md.
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "./events.mjs";

const ledgerFile = resolve(root, "src/live/ledger.ts");

async function loadLedger() {
  assert.ok(existsSync(ledgerFile), "src/live/ledger.ts does not exist");
  const module = await import(pathToFileURL(ledgerFile).href);
  assert.equal(typeof module.openLedger, "function", "src/live/ledger.ts exports no openLedger function");
  return module.openLedger;
}

/** An in-memory database, and `sql` over it as the ledger takes it: `run(statement, params)` resolving the rows. */
function memory() {
  const db = new DatabaseSync(":memory:");
  const bind = (value) => (typeof value === "boolean" ? Number(value) : value);
  const sql = {
    run: async (statement, params = []) => {
      const prepared = db.prepare(statement);
      if (Array.isArray(params)) return prepared.all(...params.map(bind));
      return prepared.all(Object.fromEntries(Object.entries(params).map(([name, value]) => [name, bind(value)])));
    },
  };
  return { db, sql };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Day D, and the times of the tests as milliseconds since the epoch. */
const D = "2026-12-14";
const D1 = "2026-12-15";
const at = (day, hours, minutes = 0, seconds = 0, ms = 0) => Date.parse(`${day}T00:00:00.000Z`) + hours * HOUR + minutes * MINUTE + seconds * 1000 + ms;

/** A `random` that gives each call 32 different bytes, so every day's salt differs. */
function counting() {
  let calls = 0;
  return (bytes) => {
    calls += 1;
    return new Uint8Array(bytes).fill(calls);
  };
}

// --- AC54 ---

test("AC54 begin allows 10 an hour per address, refuses the 11th with visitor_limit and retryAt, and status gives left", async () => {
  const openLedger = await loadLedger();
  const { sql } = memory();
  const ledger = await openLedger(sql, counting());
  const a = "198.51.100.23";
  const b = "198.51.100.42";
  const begun = [];
  const expectedLeft = (t) => 10 - begun.filter((time) => time > t - HOUR && time <= t).length;
  const checkLeft = async (t, when) => {
    const got = await ledger.status(a, t);
    assert.equal(got?.left, expectedLeft(t), `status(a).left ${when} (${new Date(t).toISOString()})`);
  };

  await checkLeft(at(D, 9, 59), "before any begin");
  for (let i = 0; i < 10; i += 1) {
    const t = at(D, 10, 5 * i);
    const result = await ledger.begin(a, "ask", t);
    assert.equal(result?.ok, true, `begin(a) at ${new Date(t).toISOString()} should succeed; it returned ${JSON.stringify(result)}`);
    begun.push(t);
    await checkLeft(t, `after begin ${i + 1}`);
  }

  const refused = await ledger.begin(a, "ask", at(D, 10, 50));
  assert.deepEqual(
    { ok: refused?.ok, reason: refused?.reason, retryAt: refused?.retryAt },
    { ok: false, reason: "visitor_limit", retryAt: `${D}T11:00:00.000Z` },
    `begin(a) at 10:50 returned ${JSON.stringify(refused)}`,
  );
  await checkLeft(at(D, 10, 50), "after the refused begin at 10:50");
  const other = await ledger.begin(b, "ask", at(D, 10, 50));
  assert.equal(other?.ok, true, `begin for another address at 10:50 should succeed; it returned ${JSON.stringify(other)}`);
  await checkLeft(at(D, 10, 59, 59, 999), "just before 11:00");

  await checkLeft(at(D, 11), "at 11:00, before begin");
  const again = await ledger.begin(a, "ask", at(D, 11));
  assert.equal(again?.ok, true, `begin(a) at 11:00 should succeed again; it returned ${JSON.stringify(again)}`);
  begun.push(at(D, 11));
  for (const t of [at(D, 11), at(D, 11, 4, 59, 999), at(D, 11, 5), at(D, 11, 30), at(D, 11, 59), at(D, 12), at(D, 12, 30)]) {
    await checkLeft(t, "after begin at 11:00");
  }
});

test("AC54 allow is true while the day's spending is under 0.50 US dollars, then false, with begin refused budget_spent, until 00:00 UTC", async () => {
  const openLedger = await loadLedger();
  const { sql } = memory();
  const ledger = await openLedger(sql, counting());
  const started = await ledger.begin("198.51.100.7", "ask", at(D, 12));
  assert.equal(started?.ok, true, `begin should succeed on a new day; it returned ${JSON.stringify(started)}`);
  const run = started.run;

  assert.equal(await ledger.allow(at(D, 12)), true, "allow with nothing spent");
  let total = 0;
  for (const [usd, minute] of [[0.2, 1], [0.2, 2], [0.0999, 3]]) {
    await ledger.spend(run, usd, false, at(D, 12, minute));
    total += usd;
    assert.equal(await ledger.allow(at(D, 12, minute)), true, `allow after spending ${total.toFixed(4)} US dollars`);
  }
  await ledger.spend(run, 0.0001, false, at(D, 12, 4));
  assert.equal(await ledger.allow(at(D, 12, 4)), false, "allow once the day's spending is 0.50 US dollars");
  assert.equal(await ledger.allow(at(D, 23, 59, 59, 999)), false, "allow at the end of the day, with 0.50 US dollars spent");

  for (const address of ["198.51.100.7", "198.51.100.8", "2001:db8::1"]) {
    const refused = await ledger.begin(address, "ask", at(D, 12, 5));
    assert.deepEqual(
      { ok: refused?.ok, reason: refused?.reason, resetsAt: refused?.resetsAt },
      { ok: false, reason: "budget_spent", resetsAt: `${D1}T00:00:00.000Z` },
      `begin for ${address} once the day's spending is 0.50 US dollars returned ${JSON.stringify(refused)}`,
    );
  }
  assert.equal(await ledger.allow(at(D1, 0)), true, "allow at 00:00 UTC the next day");
});

// --- AC55 ---

/** Every value in every table of the database, as `{ table, column, value }`. */
function everyValue(db) {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name);
  const values = [];
  for (const table of tables) {
    for (const row of db.prepare(`SELECT * FROM "${table.replaceAll('"', '""')}"`).all()) {
      for (const [column, value] of Object.entries(row)) values.push({ table, column, value });
    }
  }
  return values;
}

const isBytes = (value) => value instanceof Uint8Array;
const text = (value) => (isBytes(value) ? Buffer.from(value).toString("latin1") : String(value));

test("AC55 the hourly count is kept under a daily salted HMAC of the address, and day D's salt, key and visits go when D+1's salt is made", async () => {
  const openLedger = await loadLedger();
  const { db, sql } = memory();
  const salts = [new Uint8Array(32).fill(0x01), new Uint8Array(32).fill(0x02)];
  let calls = 0;
  const random = (bytes) => {
    calls += 1;
    assert.equal(bytes, 32, `random was asked for ${bytes} bytes, not 32`);
    return new Uint8Array(salts[calls - 1] ?? new Uint8Array(32).fill(0x03));
  };
  const address = "203.0.113.7";
  const addressHash = createHash("sha256").update(address).digest("hex");
  const saltD = Buffer.from(salts[0]);
  const saltHexD = saltD.toString("hex");
  const keyD = createHmac("sha256", saltD).update(address, "utf8").digest();
  const keyHexD = keyD.toString("hex");

  /** No value in any table holds the address or its SHA-256 in hex. */
  const assertNoAddress = (when) => {
    for (const { table, column, value } of everyValue(db)) {
      const shown = text(value);
      assert.ok(!shown.includes(address), `${table}.${column} holds ${address} ${when}`);
      assert.ok(!shown.includes(addressHash), `${table}.${column} holds the SHA-256 of ${address} ${when}`);
    }
  };

  const ledger = await openLedger(sql, random);
  assertNoAddress("once the ledger is open");
  await ledger.status(address, at(D, 23, 30));
  assertNoAddress("after status on day D");
  const times = [];
  for (let i = 0; i < 10; i += 1) {
    const t = at(D, 23, 30) + i * 150_000;
    const result = await ledger.begin(address, "ask", t);
    assert.equal(result?.ok, true, `begin at ${new Date(t).toISOString()} should succeed; it returned ${JSON.stringify(result)}`);
    times.push(t);
    assertNoAddress(`after begin ${i + 1} on day D`);
  }
  assert.ok(times.at(-1) <= at(D, 23, 55), "the ten begins fall between 23:30 and 23:55");

  const visits = db.prepare("SELECT key, at FROM visits WHERE key = ?").all(keyHexD);
  assert.deepEqual(
    visits.map((row) => Number(row.at)).sort((x, y) => x - y),
    times,
    `visits under the key ${keyHexD}, the HMAC-SHA-256 of ${address} keyed with day D's salt`,
  );

  const next = await ledger.begin(address, "ask", at(D1, 0, 10));
  assert.equal(next?.ok, true, `begin at 00:10 UTC on D+1 should succeed, since its key changes with the day; it returned ${JSON.stringify(next)}`);
  assertNoAddress("after begin on D+1");

  assert.deepEqual(db.prepare("SELECT * FROM salts WHERE day = ?").all(D), [], `salts still has a row for ${D}`);
  const onD = db.prepare("SELECT * FROM visits WHERE at >= ? AND at < ?").all(at(D, 0), at(D1, 0));
  assert.deepEqual(onD, [], `visits still has rows whose at is on ${D}`);
  for (const { table, column, value } of everyValue(db)) {
    const where = `${table}.${column}`;
    if (isBytes(value)) {
      assert.ok(!Buffer.from(value).equals(saltD), `${where} is day D's salt, as bytes`);
      assert.ok(!Buffer.from(value).equals(keyD), `${where} is day D's key, as bytes`);
    } else {
      assert.notEqual(value, saltHexD, `${where} is day D's salt, as hex`);
      assert.notEqual(value, keyHexD, `${where} is day D's key`);
    }
  }
});
