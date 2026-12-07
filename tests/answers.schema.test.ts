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

test("parsePrepared fails on a missing field", () => {
  assert.throws(() => parsePrepared(altered((file) => delete file["model"])), /does not fit format 1[\s\S]*model/);
});
