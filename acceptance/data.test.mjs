// AC1: data/events.jsonl is the approved export, byte for byte.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { eventBytes } from "./events.mjs";

test("AC1 data/events.jsonl is the approved export byte for byte", () => {
  const bytes = eventBytes();
  const text = bytes.toString("utf8");
  assert.equal(bytes.length, 114_700, "the file's size in bytes");
  assert.equal(text.split("\n").length - 1, 237, "the number of lines, each ending in a newline");
  assert.ok(text.endsWith("\n"), "the last line ends in a newline");
  const lines = text.slice(0, -1).split("\n");
  assert.equal(lines.length, 237, "the number of lines");
  assert.ok(!lines.includes(""), "no line is empty");
  assert.equal(JSON.parse(lines[0]).id, "ef7a12f9d729459a9ac3319ac25779b0", "the first line's id");
  assert.equal(JSON.parse(lines.at(-1)).id, "5261dc96d90a484d86caeca1959c7a97", "the last line's id");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "8393462aedd42d9de7a7d1b10742476df58c58725a92278940b9294eca6f650b",
    "the file's SHA-256 digest",
  );
});
