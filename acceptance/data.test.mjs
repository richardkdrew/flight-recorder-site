// AC1: data/events.jsonl is the approved export, one event per line.
// The approved file's size, lines, last id and digest are AC35's now (docs/specs/fresh-data.md), in fresh-data.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { eventBytes } from "./events.mjs";

test("AC1 data/events.jsonl holds one event per line, each line ending in a newline, starting with flight-ask's first event", () => {
  const text = eventBytes().toString("utf8");
  assert.ok(text.endsWith("\n"), "the last line ends in a newline");
  const lines = text.slice(0, -1).split("\n");
  assert.ok(!lines.includes(""), "no line is empty");
  for (const [i, line] of lines.entries()) {
    assert.doesNotThrow(() => JSON.parse(line), `line ${i + 1} is not one JSON event`);
  }
  assert.equal(JSON.parse(lines[0]).id, "ef7a12f9d729459a9ac3319ac25779b0", "the first line's id");
});
