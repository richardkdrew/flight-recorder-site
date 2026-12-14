// Unit tests of src/live/ledger.ts, run by Node's own test runner (make test) over an in-memory node:sqlite database,
// with a fixed random, so each day's salt is known.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { dayOf, nextMidnight, openLedger, type Sql } from "../src/live/ledger.ts";

const HOUR = 3_600_000;
const at = (iso: string): number => Date.parse(iso);

function memory(): { db: DatabaseSync; sql: Sql } {
  const db = new DatabaseSync(":memory:");
  const sql: Sql = {
    run: (statement, params = []) => Promise.resolve(db.prepare(statement).all(...params)),
  };
  return { db, sql };
}

function counting(): { random: (bytes: number) => Uint8Array; calls: () => number } {
  let calls = 0;
  return {
    random: (bytes) => {
      calls += 1;
      return new Uint8Array(bytes).fill(calls);
    },
    calls: () => calls,
  };
}

test("dayOf and nextMidnight work in UTC", () => {
  assert.equal(dayOf(at("2026-12-14T23:59:59.999Z")), "2026-12-14");
  assert.equal(nextMidnight(at("2026-12-14T00:00:00.000Z")), "2026-12-15T00:00:00.000Z");
  assert.equal(nextMidnight(at("2026-12-31T23:59:59.999Z")), "2027-01-01T00:00:00.000Z");
});

test("opening the ledger twice over the same database keeps what it holds", async () => {
  const { sql } = memory();
  const { random } = counting();
  const first = await openLedger(sql, random);
  await first.begin("198.51.100.1", "ask", at("2026-12-14T10:00:00Z"));
  const second = await openLedger(sql, random);
  assert.equal((await second.status("198.51.100.1", at("2026-12-14T10:01:00Z"))).left, 9);
});

test("a day's salt is made once, by one call to random, whatever status and begin ask for", async () => {
  const { sql } = memory();
  const { random, calls } = counting();
  const ledger = await openLedger(sql, random);
  await ledger.status("198.51.100.1", at("2026-12-14T09:00:00Z"));
  await ledger.begin("198.51.100.1", "ask", at("2026-12-14T09:01:00Z"));
  await ledger.begin("198.51.100.2", "retro", at("2026-12-14T23:59:00Z"));
  assert.equal(calls(), 1);
  await ledger.status("198.51.100.1", at("2026-12-15T00:00:00Z"));
  assert.equal(calls(), 2);
});

test("asks and retros share one visitor's 10 an hour, and status gives retryAt only once none is left", async () => {
  const { sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  const start = at("2026-12-14T10:00:00Z");
  for (let i = 0; i < 10; i += 1) {
    const begun = await ledger.begin("198.51.100.9", i % 2 === 0 ? "ask" : "retro", start + i * 60_000);
    assert.equal(begun.ok, true);
  }
  const status = await ledger.status("198.51.100.9", start + 10 * 60_000);
  assert.deepEqual({ left: status.left, retryAt: status.retryAt }, { left: 0, retryAt: "2026-12-14T11:00:00.000Z" });
  const refused = await ledger.begin("198.51.100.9", "retro", start + 10 * 60_000);
  assert.deepEqual(refused, { ok: false, reason: "visitor_limit", retryAt: "2026-12-14T11:00:00.000Z" });
  assert.equal((await ledger.status("198.51.100.9", start + HOUR + 1)).left, 1);
});

test("a refused begin takes no slot and no run", async () => {
  const { db, sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  const start = at("2026-12-14T10:00:00Z");
  for (let i = 0; i < 12; i += 1) await ledger.begin("198.51.100.9", "ask", start + i);
  const count = (table: string): unknown => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.["n"];
  assert.equal(count("visits"), 10);
  assert.equal(count("runs"), 10);
});

test("the budget refuses before the visitor limit, and spending counts toward the day the run began", async () => {
  const { sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  const started = await ledger.begin("198.51.100.3", "ask", at("2026-12-14T23:59:00Z"));
  assert.ok(started.ok);
  await ledger.spend(started.run, 0.5, false, at("2026-12-15T00:00:30Z"));
  assert.equal(await ledger.allow(at("2026-12-14T23:59:59Z")), false);
  assert.equal(await ledger.allow(at("2026-12-15T00:01:00Z")), true);
  const status = await ledger.status("198.51.100.3", at("2026-12-14T23:59:30Z"));
  assert.deepEqual(
    { spentUsd: status.spentUsd, budgetLeft: status.budgetLeft, resetsAt: status.resetsAt },
    { spentUsd: 0.5, budgetLeft: 0, resetsAt: "2026-12-15T00:00:00.000Z" },
  );
});

test("a visitor at the limit on a day whose budget is spent is told the budget is spent", async () => {
  const { sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  const start = at("2026-12-14T10:00:00Z");
  let run = 0;
  for (let i = 0; i < 10; i += 1) {
    const begun = await ledger.begin("198.51.100.8", "ask", start + i);
    if (begun.ok) run = begun.run;
  }
  await ledger.spend(run, 0.5, false, start + 20);
  assert.deepEqual(await ledger.begin("198.51.100.8", "ask", start + 30), {
    ok: false,
    reason: "budget_spent",
    resetsAt: "2026-12-15T00:00:00.000Z",
  });
});

test("a cached reply costs nothing and is counted as cached", async () => {
  const { sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  const now = at("2026-12-14T12:00:00Z");
  const begun = await ledger.begin("198.51.100.4", "ask", now);
  assert.ok(begun.ok);
  await ledger.spend(begun.run, 0.25, true, now);
  await ledger.spend(begun.run, 0.0004985, false, now);
  const figures = await ledger.spending(now);
  assert.equal(figures.cachedReplies, 1);
  assert.equal(figures.spentTodayUsd, 0.0004985);
});

test("spending gives today's figures, the runs since the first, and averages only once a run of the kind exists", async () => {
  const { sql } = memory();
  const ledger = await openLedger(sql, counting().random);
  assert.deepEqual(await ledger.spending(at("2026-12-13T08:00:00Z")), {
    day: "2026-12-13",
    capUsd: 0.5,
    spentTodayUsd: 0,
    questionsToday: 0,
    retrosToday: 0,
    since: null,
    questions: 0,
    averageQuestionUsd: null,
    retros: 0,
    averageRetroUsd: null,
    cachedReplies: 0,
  });
  const yesterday = await ledger.begin("198.51.100.5", "ask", at("2026-12-13T08:00:00Z"));
  const today = await ledger.begin("198.51.100.5", "ask", at("2026-12-14T08:00:00Z"));
  const retro = await ledger.begin("198.51.100.6", "retro", at("2026-12-14T09:00:00Z"));
  assert.ok(yesterday.ok && today.ok && retro.ok);
  await ledger.spend(yesterday.run, 0.01, false, at("2026-12-13T08:00:01Z"));
  await ledger.spend(today.run, 0.03, false, at("2026-12-14T08:00:01Z"));
  await ledger.spend(retro.run, 0.02, false, at("2026-12-14T09:00:01Z"));
  const figures = await ledger.spending(at("2026-12-14T10:00:00Z"));
  assert.equal(figures.day, "2026-12-14");
  assert.equal(figures.since, "2026-12-13");
  assert.equal(figures.questionsToday, 1);
  assert.equal(figures.retrosToday, 1);
  assert.equal(figures.questions, 2);
  assert.equal(figures.retros, 1);
  assert.ok(Math.abs(figures.spentTodayUsd - 0.05) < 1e-12);
  assert.ok(Math.abs((figures.averageQuestionUsd ?? 0) - 0.02) < 1e-12);
  assert.ok(Math.abs((figures.averageRetroUsd ?? 0) - 0.02) < 1e-12);
});
