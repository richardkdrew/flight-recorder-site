// The shared ledger: AC61 of docs/specs/live-questions.md, from wrangler.json read as JSON.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { root } from "./events.mjs";

const databaseId = "3fa0cb01-6c61-4dba-b7d2-63fbcc9d3f99";

test("AC61 wrangler.json binds LEDGER to the same D1 database in d1_databases and previews.d1_databases", () => {
  const config = JSON.parse(readFileSync(resolve(root, "wrangler.json"), "utf8"));
  for (const [where, list] of [
    ["d1_databases", config.d1_databases],
    ["previews.d1_databases", config.previews?.d1_databases],
  ]) {
    assert.ok(Array.isArray(list), `wrangler.json has no ${where} list`);
    const ledger = list.filter((entry) => entry?.binding === "LEDGER");
    assert.equal(ledger.length, 1, `wrangler.json's ${where} binds LEDGER ${ledger.length} times, not once`);
    assert.equal(ledger[0].database_id, databaseId, `the database_id of LEDGER in ${where}`);
  }
});
