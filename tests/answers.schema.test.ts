// Unit tests of src/answers.schema.ts, run by Node's own test runner (make test).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parsePrepared } from "../src/answers.schema.ts";

const repositoryText = readFileSync(new URL("../data/prepared-answers.json", import.meta.url), "utf8");

/** The repository's file with one change made to its parsed JSON, as text again. */
function altered(change: (file: Record<string, unknown>) => void): string {
  const file: unknown = JSON.parse(repositoryText);
  assert.ok(typeof file === "object" && file !== null && !Array.isArray(file));
  // A JSON object parses to a plain record.
  const record = file as Record<string, unknown>;
  change(record);
  return JSON.stringify(record);
}

test("parsePrepared reads the repository's own file, keeping every value", () => {
  assert.deepEqual(parsePrepared(repositoryText), JSON.parse(repositoryText));
});

test("parsePrepared fails on any format but 1", () => {
  assert.throws(() => parsePrepared(altered((file) => (file["format"] = 2))), /does not fit format 1[\s\S]*format/);
});

test("parsePrepared fails on a field format 1 does not have", () => {
  assert.throws(() => parsePrepared(altered((file) => (file["extra"] = true))), /does not fit format 1[\s\S]*extra/);
});

/** The repository's file with one change made to its first retro row whose stop has kind none, as text again. */
function alteredNoStop(change: (row: { stop: Record<string, unknown>; waitedMinutes: unknown }) => void): string {
  return altered((file) => {
    // The file fits format 1 (the test above), so its retro's changes have rows with stops.
    const retro = file["retro"] as { changes: { rows: { stop: Record<string, unknown>; waitedMinutes: unknown }[] }[] };
    const row = retro.changes.flatMap((item) => item.rows).find((item) => item.stop["kind"] === "none");
    assert.ok(row, "the repository's file has a row whose stop has kind none");
    change(row);
  });
}

test("parsePrepared reads a stop of kind none, with a null waitedMinutes, but no id or other field beside it", () => {
  assert.doesNotThrow(() => parsePrepared(alteredNoStop(() => undefined)));
  assert.throws(() => parsePrepared(alteredNoStop((row) => (row.stop["id"] = "e1"))), /does not fit format 1[\s\S]*id/);
  assert.throws(() => parsePrepared(alteredNoStop((row) => (row.waitedMinutes = -1))), /does not fit format 1[\s\S]*waitedMinutes/);
});

test("parsePrepared fails on a missing field", () => {
  assert.throws(() => parsePrepared(altered((file) => delete file["model"])), /does not fit format 1[\s\S]*model/);
});
