// Unit tests of src/timeline.ts, run by Node's own test runner (make test), which runs the TypeScript directly.
import assert from "node:assert/strict";
import { test } from "node:test";
import { groupByDelivery, inFileOrder, parseLines, type PublishedEvent, shown, UNLINKED } from "../src/timeline.ts";

const pr = (n: number) => `https://github.com/richardkdrew/flight-recorder/pull/${n}`;

function event(id: string, delivery: string | null, change: string | null, pullRequest: string | null): PublishedEvent {
  return {
    change,
    data: {},
    delivery,
    id,
    project: "flight-recorder",
    pull_request: pullRequest,
    source: "orc@test",
    time: "2026-11-22T21:27:31+00:00",
    type: "orc.agent.finished.v1",
  };
}

const ids = (events: PublishedEvent[]) => events.map((e) => e.id);

test("parseLines reads one JSON object per line, with or without a final newline", () => {
  assert.deepEqual(parseLines('{"id":"a"}\n{"id":"b"}\n'), [{ id: "a" }, { id: "b" }]);
  assert.deepEqual(parseLines('{"id":"a"}\n{"id":"b"}'), [{ id: "a" }, { id: "b" }]);
});

test("parseLines fails on a blank line anywhere but after the final newline", () => {
  assert.throws(() => parseLines('{"id":"a"}\n\n{"id":"b"}\n'), /line 2 is blank/);
  assert.throws(() => parseLines('{"id":"a"}\n   \n{"id":"b"}\n'), /line 2 is blank/);
  assert.throws(() => parseLines('\n{"id":"a"}\n'), /line 1 is blank/);
  assert.throws(() => parseLines('{"id":"a"}\n\n'), /line 2 is blank/);
});

test("parseLines fails on a line that is not a JSON object", () => {
  assert.throws(() => parseLines('{"id":"a"}\n[1]\n'), /line 2 is not a JSON object/);
  assert.throws(() => parseLines('{"id":"a"}\nnot json\n'));
});

test("shown gives a string as it is and any other value as its JSON text", () => {
  assert.equal(shown("a <b> & c"), "a <b> & c");
  assert.equal(shown(null), "null");
  assert.equal(shown(1.1995282000000003), "1.1995282000000003");
  assert.equal(shown(false), "false");
  assert.equal(shown(["make check", "acceptance/run"]), '["make check","acceptance/run"]');
});

test("one section per delivery, in the order of each delivery's first event, named by its change", () => {
  const sections = groupByDelivery([
    event("1", "d1", "first", pr(2)),
    event("2", "d2", "second", pr(8)),
    event("3", "d1", "first", pr(2)),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.anchor, s.pullRequest, ids(s.events)]),
    [
      ["first", "first", pr(2), ["1", "3"]],
      ["second", "second", pr(8), ["2"]],
    ],
  );
});

test("an event with no delivery joins the delivery with the same pull request, even one that comes later", () => {
  const sections = groupByDelivery([
    event("note", null, null, pr(8)),
    event("1", "d1", "first", pr(2)),
    event("2", "d2", "second", pr(8)),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, ids(s.events)]),
    [
      ["first", ["1"]],
      ["second", ["note", "2"]],
    ],
  );
});

test("an event that matches no delivery goes in a last section, Not linked to a delivery", () => {
  const sections = groupByDelivery([event("1", "d1", "first", pr(2)), event("x", null, null, pr(99)), event("y", null, null, null)]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.pullRequest, ids(s.events)]),
    [
      ["first", pr(2), ["1"]],
      [UNLINKED, null, ["x", "y"]],
    ],
  );
  assert.equal(sections[1]?.anchor, "not-linked-to-a-delivery");
});

test("a delivery whose events have no pull request has none, and takes the first one it finds otherwise", () => {
  const sections = groupByDelivery([event("1", "d1", "first", null), event("2", "d1", "first", pr(5)), event("3", "d2", "second", null)]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.pullRequest]),
    [
      ["first", pr(5)],
      ["second", null],
    ],
  );
});

test("an event with no delivery never joins a delivery that has no pull request", () => {
  const sections = groupByDelivery([event("1", "d1", "first", null), event("note", null, null, null)]);
  assert.deepEqual(
    sections.map((s) => [s.name, ids(s.events)]),
    [
      ["first", ["1"]],
      [UNLINKED, ["note"]],
    ],
  );
});

test("two deliveries of the same change get distinct anchors", () => {
  const sections = groupByDelivery([event("1", "d1", "same", pr(2)), event("2", "d2", "same", pr(3))]);
  assert.deepEqual(
    sections.map((s) => s.anchor),
    ["same", "same-2"],
  );
});

test("inFileOrder puts events back in the order of the file's lines", () => {
  const lines = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(
    inFileOrder([{ id: "c" }, { id: "a" }, { id: "b" }], lines).map((e) => e.id),
    ["a", "b", "c"],
  );
});

test("inFileOrder fails when the collection does not hold one event for each line", () => {
  const lines = [{ id: "a" }, { id: "b" }];
  assert.throws(() => inFileOrder([], lines), /holds 0 events/);
  assert.throws(() => inFileOrder([{ id: "a" }], lines), /holds 1 events/);
  assert.throws(() => inFileOrder([{ id: "a" }, { id: "z" }], lines));
  assert.throws(() => inFileOrder([{ id: "a" }, { id: "a" }], [{ id: "a" }, { id: "a" }]), /1 distinct ids/);
});
