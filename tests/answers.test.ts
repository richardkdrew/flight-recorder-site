// Unit tests of src/answers.ts, run by Node's own test runner (make test), which runs the TypeScript directly.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkPrepared, citedBlocks, type PreparedLinks, sourceText, spans, textBlocks } from "../src/answers.ts";

const text = (value: string) => ({ kind: "text", text: value });
const code = (value: string) => ({ kind: "code", text: value });
const bold = (value: string) => ({ kind: "bold", text: value });

// --- textBlocks and spans ---

test("blank lines, empty or only whitespace, separate paragraphs; a paragraph keeps each of its lines", () => {
  assert.deepEqual(textBlocks("one\ntwo\n\nthree\n   \nfour"), [
    { kind: "paragraph", lines: [[text("one")], [text("two")]] },
    { kind: "paragraph", lines: [[text("three")]] },
    { kind: "paragraph", lines: [[text("four")]] },
  ]);
});

test("a run of lines starting '- ' is a list, one item per line without its '- ', even right after a paragraph line", () => {
  assert.deepEqual(textBlocks("Each setback:\n- first\n- second\nAfter.\n- third"), [
    { kind: "paragraph", lines: [[text("Each setback:")]] },
    { kind: "list", items: [[text("first")], [text("second")]] },
    { kind: "paragraph", lines: [[text("After.")]] },
    { kind: "list", items: [[text("third")]] },
  ]);
});

test("two lists separated by a blank line are two lists", () => {
  assert.deepEqual(textBlocks("- a\n\n- b"), [
    { kind: "list", items: [[text("a")]] },
    { kind: "list", items: [[text("b")]] },
  ]);
});

test("anything else stays text: numbered lines, headings, '-' without a space, an indented '- '", () => {
  assert.deepEqual(textBlocks("1. **First.**\n# Heading\n-x\n  - y"), [
    { kind: "paragraph", lines: [[text("1. "), bold("First.")], [text("# Heading")], [text("-x")], [text("  - y")]] },
  ]);
});

test("backticks make code and double asterisks make bold, without the markers, anywhere in a line", () => {
  assert.deepEqual(spans("ran `acceptance/run` and **failed** twice"), [
    text("ran "),
    code("acceptance/run"),
    text(" and "),
    bold("failed"),
    text(" twice"),
  ]);
  assert.deepEqual(spans("`a``b`"), [code("a"), code("b")]);
});

test("a span's content is plain text: no nesting, and the first closing marker ends it", () => {
  assert.deepEqual(spans("**bold `code` inside**"), [bold("bold `code` inside")]);
  assert.deepEqual(spans("`code **not bold**`"), [code("code **not bold**")]);
  assert.deepEqual(spans("**a `b** c`"), [bold("a `b"), text(" c`")]);
});

test("a marker with no closing one on its line stays as text", () => {
  assert.deepEqual(spans("a ` b"), [text("a ` b")]);
  assert.deepEqual(spans("**open and `closed`"), [text("**open and "), code("closed")]);
  assert.deepEqual(spans("single *asterisks* stay"), [text("single *asterisks* stay")]);
  assert.deepEqual(textBlocks("**one\ntwo**"), [{ kind: "paragraph", lines: [[text("**one")], [text("two**")]] }]);
});

test("HTML in the text stays text, for Astro to escape", () => {
  assert.deepEqual(textBlocks("<script>alert(1)</script>\n- <b>`<i>`</b>"), [
    { kind: "paragraph", lines: [[text("<script>alert(1)</script>")]] },
    { kind: "list", items: [[text("<b>"), code("<i>"), text("</b>")]] },
  ]);
});

test("an empty text has no blocks", () => {
  assert.deepEqual(textBlocks(""), []);
  assert.deepEqual(textBlocks("\n \n"), []);
});

// --- citedBlocks and sourceText ---

const A = "0a1b2c3d4e5f60718293a4b5c6d7e8f9";
const B = "b0c1d2e3f405162738495a6b7c8d9e0f";
const C = "c9d8e7f60514233241505f6e7d8c9bab";
const citeSpan = (n: number, id: string) => ({ kind: "cite", n, href: `/timeline/#${id}` });

test("citedBlocks numbers citations by first occurrence across the texts, a repeat keeping its number", () => {
  const { blocks, sources } = citedBlocks([`See ${B} and ${A}.`, `Again ${B}, then ${A}.`], [cite(A), cite(B)]);
  assert.deepEqual(blocks, [
    [{ kind: "paragraph", lines: [[text("See "), citeSpan(1, B), text(" and "), citeSpan(2, A), text(".")]] }],
    [{ kind: "paragraph", lines: [[text("Again "), citeSpan(1, B), text(", then "), citeSpan(2, A), text(".")]] }],
  ]);
  assert.deepEqual(sources, [
    { n: 1, id: B, href: `/timeline/#${B}` },
    { n: 2, id: A, href: `/timeline/#${A}` },
  ]);
});

test("citedBlocks keeps a span's kind around a cite, drops a span left empty, and finds ids in code and bold", () => {
  const { blocks } = citedBlocks([`**${A} first** and \`${B}\``], [cite(A), cite(B)]);
  assert.deepEqual(blocks, [
    [{ kind: "paragraph", lines: [[citeSpan(1, A), bold(" first"), text(" and "), citeSpan(2, B)]] }],
  ]);
});

test("citedBlocks gives a citation the text never names a number after the named ones, in the order given", () => {
  const { sources } = citedBlocks([`Only ${B}.`], [cite(C), cite(A), cite(B), cite(C)]);
  assert.deepEqual(
    sources.map((source) => [source.n, source.id]),
    [
      [1, B],
      [2, C],
      [3, A],
    ],
  );
});

test("citedBlocks leaves an id joined to a letter or digit, or not cited, as text", () => {
  const { blocks } = citedBlocks([`x${A} ${A}9 é${A} ${C}`], [cite(A)]);
  assert.deepEqual(blocks, [[{ kind: "paragraph", lines: [[text(`x${A} ${A}9 é${A} ${C}`)]] }]]);
  const listed = citedBlocks([`- (${A})`], [cite(A)]);
  assert.deepEqual(listed.blocks, [[{ kind: "list", items: [[text("("), citeSpan(1, A), text(")")]] }]]);
});

test("citedBlocks reads a letter or digit outside the Basic Multilingual Plane as one character", () => {
  // U+10400 DESERET CAPITAL LETTER LONG I and U+1D7D7 MATHEMATICAL BOLD DIGIT NINE: each a surrogate pair.
  const letter = "\u{10400}";
  const digit = "\u{1D7D7}";
  for (const joined of [`${letter}${A}`, `${A}${letter}`, `${digit}${A}`, `${A}${digit}`]) {
    const { blocks } = citedBlocks([joined], [cite(A)]);
    assert.deepEqual(blocks, [[{ kind: "paragraph", lines: [[text(joined)]] }]], joined);
  }
  // U+1F600 GRINNING FACE is a surrogate pair too, but not a letter or digit, so the id beside it is cited.
  const { blocks } = citedBlocks([`\u{1F600}${A}\u{1F600}`], [cite(A)]);
  assert.deepEqual(blocks, [[{ kind: "paragraph", lines: [[text("\u{1F600}"), citeSpan(1, A), text("\u{1F600}")]] }]]);
});

test("citedBlocks with no citations is textBlocks", () => {
  const source = "One **two**\n- `three`";
  assert.deepEqual(citedBlocks([source], []), { blocks: [textBlocks(source)], sources: [] });
});

test("sourceText reads [n], the event's kind and its change's title", () => {
  assert.equal(sourceText(2, "Owner", "Acceptance tests run all at once"), "[2] Owner · Acceptance tests run all at once");
});

// --- checkPrepared ---

const digest = "a".repeat(64);
const ids = new Set(["e1", "e2", "e3", "e4"]);
const cite = (id: string, href = `/timeline/#${id}`) => ({ id, href });

function prepared(): PreparedLinks {
  return {
    dataSet: { sha256: digest, events: 4 },
    answers: [{ cites: [cite("e1"), cite("delivery-1", "/timeline/#e2")] }],
    retro: {
      wentWell: [{ cites: [cite("e3")] }],
      causes: [{ cites: [cite("e4")] }],
      changes: [
        {
          change: "flight-ask",
          accepted: { id: "e1" },
          notes: [{ id: "e2" }],
          rows: [{ answerId: "e3", stop: { kind: "command", id: "e4" } }],
        },
      ],
    },
  };
}

// The second citation's id is a delivery, not its href's event, as two in the repository's file are: that is allowed.
test("checkPrepared returns the very file it is given when every href and id names an event", () => {
  const file = prepared();
  assert.equal(checkPrepared(file, { digest, ids }), file);
});

const broken: [string, (file: PreparedLinks) => void, RegExp][] = [
  ["the digest differs", (f) => (f.dataSet.sha256 = "b".repeat(64)), /dataSet\.sha256 is b{64}.*digest of data\/events\.jsonl is a{64}/],
  ["the event count differs", (f) => (f.dataSet.events = 5), /dataSet\.events is 5.*holds 4 events/],
  ["an answer's href names no event", (f) => (f.answers[0] = { cites: [cite("e1", "/timeline/#nope")] }), /answer 1, citation 1 \(id e1\), links to \/timeline\/#nope/],
  ["an href is not on the timeline", (f) => (f.answers[0] = { cites: [cite("e1", "/elsewhere/#e1")] }), /links to \/elsewhere\/#e1/],
  ["an href is the bare timeline", (f) => (f.answers[0] = { cites: [cite("e1", "/timeline/#")] }), /links to \/timeline\/#,/],
  ["a went-well href names no event", (f) => (f.retro.wentWell[0] = { cites: [cite("x", "/timeline/#x")] }), /went-well item 1, citation 1 \(id x\)/],
  ["a cause's href names no event", (f) => (f.retro.causes[0] = { cites: [cite("y", "/timeline/#y")] }), /cause 1, citation 1 \(id y\)/],
];

for (const [problem, alter, message] of broken) {
  test(`checkPrepared throws, naming the problem, when ${problem}`, () => {
    const file = prepared();
    alter(file);
    assert.throws(() => checkPrepared(file, { digest, ids }), message);
  });
}

test("checkPrepared throws, naming the id, when a retro change's accepted, note, stop or answer id names no event", () => {
  const change = () => {
    const file = prepared();
    const first = file.retro.changes[0];
    assert.ok(first);
    return { file, first };
  };
  let made = change();
  made.first.accepted.id = "gone";
  assert.throws(() => checkPrepared(made.file, { digest, ids }), /flight-ask's accepted\.id is gone/);
  made = change();
  made.first.notes[0] = { id: "gone" };
  assert.throws(() => checkPrepared(made.file, { digest, ids }), /flight-ask's note 1 id is gone/);
  made = change();
  made.first.rows[0] = { answerId: "e3", stop: { kind: "command", id: "gone" } };
  assert.throws(() => checkPrepared(made.file, { digest, ids }), /flight-ask's row 1 stop\.id is gone/);
  made = change();
  made.first.rows[0] = { answerId: "gone", stop: { kind: "command", id: "e4" } };
  assert.throws(() => checkPrepared(made.file, { digest, ids }), /flight-ask's row 1 answerId is gone/);
  made = change();
  made.first.rows[0] = { answerId: "e3", stop: { kind: "escalated" } };
  assert.throws(() => checkPrepared(made.file, { digest, ids }), /flight-ask's row 1 stop\.id is undefined/);
});

test("checkPrepared accepts a row whose stop has kind none and no id, but still checks its answer id", () => {
  const file = prepared();
  const first = file.retro.changes[0];
  assert.ok(first);
  first.rows[0] = { answerId: "e3", stop: { kind: "none" } };
  assert.equal(checkPrepared(file, { digest, ids }), file);
  first.rows[0] = { answerId: "gone", stop: { kind: "none" } };
  assert.throws(() => checkPrepared(file, { digest, ids }), /flight-ask's row 1 answerId is gone/);
});

test("checkPrepared accepts the repository's own two data files", () => {
  const events = readFileSync(new URL("../data/events.jsonl", import.meta.url));
  const repositoryIds = new Set(
    events
      .toString("utf8")
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => {
        const parsed: unknown = JSON.parse(line);
        assert.ok(typeof parsed === "object" && parsed !== null && "id" in parsed && typeof parsed.id === "string");
        return parsed.id;
      }),
  );
  // JSON.parse gives an unknown shape; the build reads the file through src/answers.schema.ts first.
  const file = JSON.parse(readFileSync(new URL("../data/prepared-answers.json", import.meta.url), "utf8")) as PreparedLinks;
  const sha = createHash("sha256").update(events).digest("hex");
  assert.equal(checkPrepared(file, { digest: sha, ids: repositoryIds }), file);
});
