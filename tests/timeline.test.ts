// Unit tests of src/timeline.ts, run by Node's own test runner (make test), which runs the TypeScript directly.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CHANGE_TITLES,
  changeTitle,
  eventLabels,
  fieldCount,
  groupByDelivery,
  inFileOrder,
  KINDS,
  kindOf,
  parseLines,
  type PublishedEvent,
  recordCounts,
  shown,
  UNLINKED,
} from "../src/timeline.ts";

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

test("fieldCount says how many fields an event's data holds", () => {
  assert.equal(fieldCount({}), "0 fields");
  assert.equal(fieldCount({ note: "a" }), "1 field");
  assert.equal(fieldCount({ command: "run", outcome: null }), "2 fields");
});

// The sections' changes are real ones, since a change with no title in CHANGE_TITLES fails.
test("one section per delivery, in the order of each delivery's first event, named and titled by its change", () => {
  const sections = groupByDelivery([
    event("1", "d1", "flight-ask", pr(2)),
    event("2", "d2", "flight-retro", pr(8)),
    event("3", "d1", "flight-ask", pr(2)),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.title, s.anchor, s.pullRequest, ids(s.events)]),
    [
      ["flight-ask", "Asking the record questions", "flight-ask", pr(2), ["1", "3"]],
      ["flight-retro", "A retro of recent changes", "flight-retro", pr(8), ["2"]],
    ],
  );
});

test("an event with no delivery joins the delivery with the same pull request, even one that comes later", () => {
  const sections = groupByDelivery([
    event("note", null, null, pr(8)),
    event("1", "d1", "flight-ask", pr(2)),
    event("2", "d2", "flight-retro", pr(8)),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, ids(s.events)]),
    [
      ["flight-ask", ["1"]],
      ["flight-retro", ["note", "2"]],
    ],
  );
});

test("eventLabels gives each event its kind's label and its section's title, a note without a delivery its pull request's", () => {
  const owner = { ...event("2", "d2", "flight-retro", pr(8)), type: "orc.owner.decided.v1" };
  const labels = eventLabels(groupByDelivery([event("note", null, null, pr(8)), event("1", "d1", "flight-ask", pr(2)), owner]));
  assert.deepEqual(labels, {
    note: { kind: "Agent run", title: "A retro of recent changes" },
    "1": { kind: "Agent run", title: "Asking the record questions" },
    "2": { kind: "Owner", title: "A retro of recent changes" },
  });
});

test("an event that matches no delivery goes in a last section, Not linked to a delivery, titled the same", () => {
  const sections = groupByDelivery([
    event("1", "d1", "flight-ask", pr(2)),
    event("x", null, null, pr(99)),
    event("y", null, null, null),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.title, s.pullRequest, ids(s.events)]),
    [
      ["flight-ask", "Asking the record questions", pr(2), ["1"]],
      [UNLINKED, UNLINKED, null, ["x", "y"]],
    ],
  );
  assert.equal(sections[1]?.anchor, "not-linked-to-a-delivery");
});

test("a delivery whose events have no pull request has none, and takes the first one it finds otherwise", () => {
  const sections = groupByDelivery([
    event("1", "d1", "flight-ask", null),
    event("2", "d1", "flight-ask", pr(5)),
    event("3", "d2", "flight-retro", null),
  ]);
  assert.deepEqual(
    sections.map((s) => [s.name, s.pullRequest]),
    [
      ["flight-ask", pr(5)],
      ["flight-retro", null],
    ],
  );
});

test("an event with no delivery never joins a delivery that has no pull request", () => {
  const sections = groupByDelivery([event("1", "d1", "flight-ask", null), event("note", null, null, null)]);
  assert.deepEqual(
    sections.map((s) => [s.name, ids(s.events)]),
    [
      ["flight-ask", ["1"]],
      [UNLINKED, ["note"]],
    ],
  );
});

test("two deliveries of the same change get distinct anchors and the same title", () => {
  const sections = groupByDelivery([event("1", "d1", "flight-ask", pr(2)), event("2", "d2", "flight-ask", pr(3))]);
  assert.deepEqual(
    sections.map((s) => [s.anchor, s.title]),
    [
      ["flight-ask", "Asking the record questions"],
      ["flight-ask-2", "Asking the record questions"],
    ],
  );
});

test("a delivery whose change has no title fails, naming the change", () => {
  assert.throws(() => groupByDelivery([event("1", "d1", "flight-ask", pr(2)), event("2", "d2", "new-change", pr(3))]), /"new-change" has no title/);
});

test("a delivery with no change is named by its delivery, which needs a title too", () => {
  assert.throws(() => groupByDelivery([event("1", "d1", null, pr(2))]), /"d1" has no title/);
});

test("changeTitle gives each of the sixteen changes its title from the spec's table", () => {
  const table: [string, string][] = [
    ["flight-ask", "Asking the record questions"],
    ["flight-retro", "A retro of recent changes"],
    ["flight-propose", "Proposals for the factory"],
    ["front-door", "A README and checks on every pull request"],
    ["curated-export", "Exporting the record for this site"],
    ["retro-private-detail", "Keeping private detail out of the retro"],
    ["prepared-answers", "Answers prepared ahead of time"],
    ["counted-answers", "Counts worked out by code, not the model"],
    ["site-link", "A link to this site from the README"],
    ["retro-facts", "Counted facts for the retro"],
    ["robust-timing-tests", "Timing tests that hold on a busy machine"],
    ["live-questions", "Packing the core for live questions"],
    ["release-files", "Attaching the core to each release"],
    ["parallel-acceptance-tests", "Acceptance tests run all at once"],
    ["audit-fix", "Clearing two security advisories"],
    ["npmrc-note", "Correcting the note on .npmrc"],
  ];
  for (const [name, title] of table) assert.equal(changeTitle(name), title, name);
  assert.deepEqual([...CHANGE_TITLES.keys()], table.map(([name]) => name));
});

test("changeTitle throws for a change it has no title for, including an object's own property names", () => {
  for (const name of ["new-change", "", "Flight-Ask", "constructor", "__proto__", "toString"]) {
    assert.throws(() => changeTitle(name), /has no title: add one to CHANGE_TITLES in src\/timeline\.ts/, name);
  }
});

test("kindOf maps each type in the spec's table of kinds to its label and key", () => {
  const table: [string, string, string][] = [
    ["orc.agent.finished.v1", "Agent run", "agent"],
    ["orc.command.finished.v1", "Command", "command"],
    ["orc.checks.recorded.v1", "Checks", "checks"],
    ["orc.review.recorded.v1", "Review", "review"],
    ["orc.owner.decided.v1", "Owner", "owner"],
    ["orc.owner.judged.v1", "Owner", "owner"],
    ["orc.run.escalated.v1", "Escalation", "escalation"],
    ["orc.friction.noted.v1", "Friction note", "friction"],
  ];
  for (const [type, label, key] of table) assert.deepEqual(kindOf(type), { label, key }, type);
});

test("kindOf gives Other for any type the table does not list", () => {
  for (const type of ["orc.agent.started.v1", "", "orc.friction.noted.v2", "ORC.AGENT.FINISHED.V1"]) {
    assert.deepEqual(kindOf(type), { label: "Other", key: "other" }, type);
  }
});

test("KINDS lists the legend's seven kinds in order, without Other", () => {
  assert.deepEqual(
    KINDS.map((kind) => kind.label),
    ["Agent run", "Command", "Checks", "Review", "Owner", "Escalation", "Friction note"],
  );
});

test("recordCounts counts deliveries, events, review rounds, escalations and friction notes", () => {
  const typed = (type: string, delivery: string | null) => ({ type, delivery });
  assert.deepEqual(
    recordCounts([
      typed("orc.agent.finished.v1", "d1"),
      typed("orc.review.recorded.v1", "d1"),
      typed("orc.review.recorded.v1", "d2"),
      typed("orc.run.escalated.v1", "d2"),
      typed("orc.friction.noted.v1", null),
      typed("orc.friction.noted.v1", null),
      typed("orc.friction.noted.v1", "d3"),
      typed("orc.owner.decided.v1", "d1"),
    ]),
    { deliveries: 3, events: 8, reviews: 2, escalations: 1, frictionNotes: 3 },
  );
});

test("recordCounts of no events is all zeros", () => {
  assert.deepEqual(recordCounts([]), { deliveries: 0, events: 0, reviews: 0, escalations: 0, frictionNotes: 0 });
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
