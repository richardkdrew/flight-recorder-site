// Unit tests of src/diagram.ts, the diagrams' shared drawing helpers, run by Node's own test runner (make test).
import assert from "node:assert/strict";
import { test } from "node:test";
import { arrowPaths, FRAME_LABEL_EM, LABEL_EM, LABEL_SIZE, labelWidth, partLines, plate } from "../src/diagram.ts";

test("arrowPaths stops the line where the head begins, and points the head along the last segment", () => {
  assert.deepEqual(arrowPaths([[0, 10], [50, 10]]), { line: "M0 10 L43 10", tip: "M50 10 L43 14 L43 6 Z" });
  assert.deepEqual(arrowPaths([[10, 50], [10, 0]]), { line: "M10 50 L10 7", tip: "M10 0 L14 7 L6 7 Z" });
});

test("arrowPaths keeps every corner of a bent line and puts the head on its last segment", () => {
  const { line, tip } = arrowPaths([[210, 156], [210, 104], [30, 104], [30, 67]]);
  assert.equal(line, "M210 156 L210 104 L30 104 L30 74");
  assert.equal(tip, "M30 67 L34 74 L26 74 Z");
});

test("arrowPaths fails for fewer than two points, or a last segment too short for the head", () => {
  assert.throws(() => arrowPaths([]), /at least two points/);
  assert.throws(() => arrowPaths([[0, 0]]), /at least two points/);
  assert.throws(() => arrowPaths([[0, 0], [5, 0]]), /too short for its head/);
});

test("partLines sets a part's name lines and then its notes below its top, and its card's height below its last line", () => {
  assert.deepEqual(partLines({ name: ["Design", "agent"], note: ["runs it"], y: 100 }), {
    names: [
      { text: "Design", y: 122 },
      { text: "agent", y: 139 },
    ],
    notes: [{ text: "runs it", y: 155 }],
    height: 67,
  });
  assert.deepEqual(partLines({ name: ["The owner"], y: 16 }), { names: [{ text: "The owner", y: 38 }], notes: [], height: 34 });
});

test("partLines makes a card of a two-line name, a mark and two lines under it as tall as all five", () => {
  const { notes, height } = partLines({ name: ["Design", "agent"], note: ["Agent", "Claude Code,", "Claude Opus"], y: 268 });
  assert.deepEqual(
    notes.map((line) => line.y),
    [323, 338, 353],
  );
  assert.equal(height, 97);
});

test("partLines fails for a part with no name", () => {
  assert.throws(() => partLines({ name: [], y: 0 }), /needs a name/);
});

test("labelWidth grows with the label's length and its characters' width", () => {
  assert.equal(labelWidth("", LABEL_EM), 0);
  assert.equal(labelWidth("reviews", LABEL_EM), Math.round(7 * LABEL_EM * LABEL_SIZE * 10) / 10);
  assert.ok(labelWidth("This site", FRAME_LABEL_EM) > labelWidth("This site", LABEL_EM));
});

test("a plate covers its label from a little before its start to a little past its end", () => {
  const width = labelWidth("exports", LABEL_EM);
  const box = plate("exports", [68, 183], "start");
  assert.ok(box.x < 68 && box.x + box.width > 68 + width, JSON.stringify(box));
  assert.ok(box.y < 183 - LABEL_SIZE * 0.7, `the plate's top, ${box.y}, is below the label's capitals`);
  assert.ok(box.y + box.height > 183, "the plate stops above the label's baseline");
});

test("a centred label's plate is centred on its point", () => {
  const box = plate("asks · approves", [217, 28], "middle");
  assert.ok(Math.abs(box.x + box.width / 2 - 217) < 0.1, JSON.stringify(box));
});

test("a plate stays clear of a heavier line set six units below its label's baseline", () => {
  const box = plate("every step", [145, 175], "middle");
  const lineTop = 181 - 2.5 / 2;
  assert.ok(box.y + box.height < lineTop, `the plate reaches ${box.y + box.height}, past the line's top at ${lineTop}`);
});

test("a frame's label, in tracked capitals, gets a wider plate than an arrow's of the same text", () => {
  assert.ok(plate("The record", [12, 123], "start", FRAME_LABEL_EM).width > plate("The record", [12, 123], "start").width);
});
