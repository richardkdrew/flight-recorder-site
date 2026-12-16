// The prepared answers: data/prepared-answers.json, checkPrepared in src/answers.ts, and the /answers/ page fetched from
// the running site. AC14 to AC23 of docs/specs/prepared-answers.md.
//
// The expected values come from acceptance/prepared-answers.json, a copy of the file the owner approved, checked here
// against the approved digest; AC14 checks that data/prepared-answers.json is the same file.
// AC16's expected elements are worked out from each answer's text by this file's own reading of the owner's four rules,
// not by the site's renderer.
// docs/specs/live-two-pages.md (AC116) changes AC16 to AC18 on /answers/: a cited id in the model's text is now an <a>
// reading `[n]` to its citation's href, the Cites: paragraphs go, and each item's links to /timeline/ are its `[n]`
// links and then its Sources list's links, each reading `[n] <kind> · <title>` (acceptance/citations.mjs).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { citationLinks, numbered, sourceLabels, splitCited } from "./citations.mjs";
import { eventBytes, readEvents, root } from "./events.mjs";
import { changeTitle, timeline } from "./expected.mjs";
import { collapse, Page } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

const answers = "/answers/";
const preparedFile = resolve(root, "data/prepared-answers.json");
const approvedFile = resolve(root, "acceptance/prepared-answers.json");
// AC87 of docs/specs/data-and-core-0-8.md: the approved file's digest, which replaces AC49's (itself replacing AC14's
// and AC36's, and AC14's size check).
const approvedDigest = "cc42f8f7b5c5aba7588bf4f5081e72cc781c4e5c1f72819926d3eb9c1b0fd034";
// AC59 of docs/specs/live-questions.md replaces the notice's first paragraph, which said no model runs on the site.
const notice =
  "A model wrote these answers and the retro from the published data, once, ahead of time. They are shown as the model " +
  "wrote them, and may be wrong, so check each one against the events it cites.";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The approved file: the expected values for every test here. */
const expected = (() => {
  const bytes = readFileSync(approvedFile);
  assert.equal(sha256(bytes), approvedDigest, "acceptance/prepared-answers.json is not the approved file");
  return JSON.parse(bytes.toString("utf8"));
})();

let site;
let visit;
before(async () => {
  site = await startSite();
  visit = visitor(site);
});
after(() => site?.stop());

/** Fetch a page and fail plainly unless it answers 200. */
async function open(path) {
  const { status, page } = await visit(path);
  assert.equal(status, 200, `${path} answers ${status}, not 200`);
  return page;
}

// --- Reading the page ---

/** The node range after `heading`, up to the next heading of any level or the end of <main>. */
function underHeading(page, heading) {
  const last = page.main().end;
  for (let i = heading.end + 1; i <= last; i += 1) if (Page.level(page.all[i])) return { from: heading.end + 1, to: i - 1 };
  return { from: heading.end + 1, to: last };
}

/** The elements whose start lies in a node range, of the given tag. */
function elementsIn(page, range, tag) {
  return page.all
    .slice(range.from, range.to + 1)
    .filter((node) => node.type === "element" && (!tag || node.tag === tag));
}

/** The heading of the given tag in a range (or <main>) whose text is exactly `text`. */
function headingNamed(page, tag, text, range = { from: page.main().index, to: page.main().end }) {
  const found = elementsIn(page, range, tag).find((element) => page.text(element) === text);
  const seen = elementsIn(page, range, tag).map((element) => page.text(element));
  assert.ok(found, `there is no <${tag}> "${text}" where one should be; the <${tag}> headings there are ${JSON.stringify(seen)}`);
  return found;
}

/** The links to the timeline that start in a node range, in order, as `{ address, text }`. */
function timelineLinks(page, range) {
  return page
    .siteLinks()
    .filter((link) => link.element.index >= range.from && link.element.index <= range.to && link.path === timeline)
    .map((link) => ({ address: `${link.path}${link.hash ? `#${link.hash}` : ""}`, text: page.text(link.element) }));
}

/** A text's links to the timeline as they should read: each cited id in the text a link reading `[n]` to its href, then
 * each Sources item, `[n] <kind> · <title>`, to its href. */
async function citedLinks(text, cites) {
  const label = sourceLabels(await open(timeline), readEvents());
  return citationLinks(text, cites, label);
}

/** The inline content of a <p> (lines split at <br>) or an <li> (one line), each line as a string with <code>,
 * <strong> and <a> kept as tags (an <a> with its href) and whitespace collapsed; null when it holds any other element. */
function inlineLines(element, breaks) {
  const lines = [[]];
  for (const child of element.children) {
    if (child.type === "text") lines.at(-1).push(child.text);
    else if (child.tag === "br" && breaks) lines.push([]);
    else if ((child.tag === "code" || child.tag === "strong") && child.children.every((inner) => inner.type === "text")) {
      lines.at(-1).push(`<${child.tag}>${child.children.map((inner) => inner.text).join("")}</${child.tag}>`);
    } else if (child.tag === "a" && child.children.every((inner) => inner.type === "text")) {
      lines.at(-1).push(`<a href="${(child.attrs.href ?? "").trim()}">${child.children.map((inner) => inner.text).join("")}</a>`);
    } else return null;
  }
  return lines.map((parts) => collapse(parts.join("")));
}

/** A <p> or <ul> read as a block `{ kind, lines }`, or a description of why it is not one. */
function blockOf(element) {
  if (element.tag === "p") {
    const lines = inlineLines(element, true);
    return lines ? { kind: "p", lines } : { kind: "p holding an element other than <br>, <code>, <strong> or <a>" };
  }
  if (element.tag === "ul") {
    const items = [];
    for (const child of element.children) {
      if (child.type === "text" && child.text.trim() === "") continue;
      const lines = child.tag === "li" ? inlineLines(child, false) : null;
      if (!lines) return { kind: "ul holding something other than <li>s of text, <code>, <strong> and <a>" };
      items.push(lines[0]);
    }
    return { kind: "ul", lines: items };
  }
  return { kind: `<${element.tag}>` };
}

/** The blocks whose elements start in a node range and sit directly in it (not inside another element of it), and
 * anything else found there. */
function renderedBlocks(page, range) {
  const blocks = [];
  for (let i = range.from; i <= range.to; i += 1) {
    const node = page.all[i];
    if (node.parent.index >= range.from) continue;
    if (node.type === "text") {
      if (node.text.trim() !== "") blocks.push({ kind: `text outside any element: "${collapse(node.text)}"` });
      continue;
    }
    blocks.push(blockOf(node));
  }
  return blocks;
}

// --- The text as the owner's four rules render it, worked out from the file ---

/** A piece of a line, with each cited id an <a> reading `[n]` to its href, the rest as text or inside `tag`. */
function citedPiece(piece, sources, tag) {
  return splitCited(piece, sources)
    .map((part) => {
      if (part.source) return `<a href="${part.source.href}">[${part.source.n}]</a>`;
      return tag ? `<${tag}>${part.text}</${tag}>` : part.text;
    })
    .join("");
}

/** A line's spans as one string: text as it is, code and bold as <code> and <strong> tags, each cited id as an <a>
 * reading `[n]` (AC116), whitespace collapsed. */
function expectedLine(line, sources) {
  let out = "";
  let text = "";
  let at = 0;
  const flush = () => {
    out += citedPiece(text, sources, null);
    text = "";
  };
  while (at < line.length) {
    const marker = line[at] === "`" ? "`" : line.startsWith("**", at) ? "**" : null;
    if (marker) {
      const close = line.indexOf(marker, at + marker.length);
      if (close !== -1) {
        flush();
        out += citedPiece(line.slice(at + marker.length, close), sources, marker === "`" ? "code" : "strong");
        at = close + marker.length;
      } else {
        text += marker;
        at += marker.length;
      }
      continue;
    }
    text += line[at];
    at += 1;
  }
  flush();
  return collapse(out);
}

/** The blocks a text renders as: blank lines separate blocks; in a block, each run of lines starting `- ` is a list
 * and each run of other lines a paragraph. */
function expectedBlocks(text, cites) {
  const sources = numbered([text], cites);
  const blocks = [];
  let previousBlank = true;
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      previousBlank = true;
      continue;
    }
    const kind = line.startsWith("- ") ? "ul" : "p";
    const content = expectedLine(kind === "ul" ? line.slice(2) : line, sources);
    const last = blocks.at(-1);
    if (!previousBlank && last && last.kind === kind) last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
    previousBlank = false;
  }
  return blocks;
}

/** The items of a Retro list (went well or causes) found in order in a heading's section, each with the node range
 * from its first block to the next item's; fails unless every item's text is rendered there as AC16 renders it. */
function retroItems(page, heading, items) {
  const section = page.section(heading);
  const candidates = elementsIn(page, section).filter((element) => element.tag === "p" || element.tag === "ul");
  const starts = [];
  let cursor = section.from - 1;
  items.forEach((item, number) => {
    const wanted = expectedBlocks(item.text, item.cites).map((block) => JSON.stringify(block));
    const matches = (element, block) => element.index > cursor && JSON.stringify(blockOf(element)) === block;
    const first = candidates.find((element) => matches(element, wanted[0]));
    assert.ok(
      first,
      `under "${page.text(heading)}", item ${number + 1}'s text is not rendered (after the previous item) as ${wanted[0]}; ` +
        `the paragraphs and lists there read ${JSON.stringify(candidates.map((element) => blockOf(element)))}`,
    );
    let end = first.end;
    for (const block of wanted.slice(1)) {
      const next = candidates.find((element) => element.index > end);
      assert.ok(next && JSON.stringify(blockOf(next)) === block, `under "${page.text(heading)}", item ${number + 1}'s text goes on with ${block}`);
      end = next.end;
    }
    starts.push(first.index);
    cursor = end;
  });
  return items.map((item, i) => ({ item, range: { from: starts[i], to: i + 1 < starts.length ? starts[i + 1] - 1 : section.to } }));
}

// --- AC14: the file ---

test("AC14 data/prepared-answers.json is the approved file byte for byte, written from data/events.jsonl", () => {
  assert.ok(existsSync(preparedFile), "data/prepared-answers.json does not exist");
  const bytes = readFileSync(preparedFile);
  assert.equal(sha256(bytes), approvedDigest, "the file's SHA-256 digest");
  const prepared = JSON.parse(bytes.toString("utf8"));
  const events = eventBytes();
  assert.equal(prepared.dataSet.sha256, sha256(events), "dataSet.sha256 is not the SHA-256 digest of data/events.jsonl");
  const lines = events.toString("utf8").split("\n").filter((line) => line !== "").length;
  assert.equal(prepared.dataSet.events, lines, "dataSet.events is not the number of lines in data/events.jsonl");
});

// --- AC15 to AC21: the page ---

test("AC15 /answers/ answers 200 with Prepared answers as its <h1>, the notice, the model and the data's digest", async () => {
  const page = await open(answers);
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Prepared answers");
  const text = page.text();
  assert.ok(text.includes(notice), `/answers/ does not hold: ${notice}`);
  assert.equal(expected.model, "claude-sonnet-5-5", "the file's model");
  assert.ok(text.includes(expected.model), `/answers/ does not name the model ${expected.model}`);
  assert.ok(text.includes(expected.dataSet.sha256), `/answers/ does not hold the data's digest ${expected.dataSet.sha256}`);
});

/** The Answers section's <h3>s, checked to be one per answer, in order, each holding its question. */
async function answerHeadings() {
  const page = await open(answers);
  const section = page.section(headingNamed(page, "h2", "Answers"));
  const headings = elementsIn(page, section, "h3");
  const texts = headings.map((heading) => page.text(heading));
  assert.equal(expected.answers.length, 5, "the number of answers in the file");
  assert.ok(
    texts.length === expected.answers.length && expected.answers.every((answer, i) => texts[i].includes(collapse(answer.question))),
    `the Answers section's <h3>s are ${JSON.stringify(texts)}, not the five questions in the file's order: ` +
      JSON.stringify(expected.answers.map((answer) => answer.question)),
  );
  return { page, headings };
}

test("AC16 /answers/ has an <h2> Answers with one <h3> per answer, in the file's order, each holding its question", async () => {
  await answerHeadings();
});

expected.answers.forEach((answer, i) => {
  test(`AC16 answer ${i + 1}'s text is rendered between its <h3> and its Sources paragraph, cited ids as [n] links, and nothing else is`, async () => {
    const { page, headings } = await answerHeadings();
    const heading = headings[i];
    const sources = elementsIn(page, page.section(heading), "p").find((element) => page.text(element) === "Sources");
    assert.ok(sources, `answer ${i + 1} has no paragraph reading "Sources" after its <h3>`);
    const found = renderedBlocks(page, { from: heading.end + 1, to: sources.index - 1 });
    assert.deepEqual(found, expectedBlocks(answer.text, answer.cites), `answer ${i + 1}'s text, as the page renders it`);
  });

  test(`AC17 answer ${i + 1}'s links to /timeline/ are exactly its [n] links and its Sources links, in order, each to its href`, async () => {
    const { page, headings } = await answerHeadings();
    const found = timelineLinks(page, underHeading(page, headings[i]));
    assert.deepEqual(found, await citedLinks(answer.text, answer.cites), `answer ${i + 1}'s links to /timeline/`);
  });
});

/** The Retro section's <h2>, and its range. */
async function retro() {
  const page = await open(answers);
  const heading = headingNamed(page, "h2", "Retro");
  return { page, range: page.section(heading) };
}

test("AC18 What went well under Retro holds each item's text, rendered, each followed by exactly its cites", async () => {
  const { page, range } = await retro();
  const heading = headingNamed(page, "h3", "What went well", range);
  for (const [number, { item, range: itemRange }] of retroItems(page, heading, expected.retro.wentWell).entries()) {
    assert.deepEqual(timelineLinks(page, itemRange), await citedLinks(item.text, item.cites), `went-well item ${number + 1}'s links to /timeline/`);
  }
});

test("AC18 Causes under Retro holds each item's text, rendered, its changes and events, and exactly its cites", async () => {
  const { page, range } = await retro();
  const heading = headingNamed(page, "h3", "Causes", range);
  for (const [number, { item, range: itemRange }] of retroItems(page, heading, expected.retro.causes).entries()) {
    const text = page.rangeText(itemRange.from, itemRange.to);
    assert.ok(text.includes(`${item.changes} changes`), `cause ${number + 1} does not show "${item.changes} changes"`);
    assert.ok(text.includes(`${item.events} events`), `cause ${number + 1} does not show "${item.events} events"`);
    assert.deepEqual(timelineLinks(page, itemRange), await citedLinks(item.text, item.cites), `cause ${number + 1}'s links to /timeline/`);
  }
});

/** Each change's <h4> under Each change, checked to be one per retro change. What each reads is checked by AC19's
 * heading test: the change's title, not its name (AC82 of docs/specs/start-here.md). */
async function changeHeadings() {
  const { page, range } = await retro();
  const each = headingNamed(page, "h3", "Each change", range);
  const headings = elementsIn(page, page.section(each), "h4");
  const changes = expected.retro.changes;
  assert.equal(changes.length, 5, "the number of retro changes in the file");
  assert.equal(headings.length, changes.length, "the number of <h4>s under Each change");
  return { page, headings };
}

const counts = [
  ["build attempts", "buildAttempts"],
  ["code reviews", "codeReviews"],
  ["spec reviews", "specReviews"],
  ["rule stops", "ruleStops"],
  ["timeouts", "timeouts"],
];

/** The positions of a retro table's stop and minutes columns, found by the text of its header row's cells. */
function retroColumns(page, table) {
  const header = page.elements("tr", table)[0];
  const heads = (header?.children ?? []).filter((cell) => cell.tag === "th" || cell.tag === "td").map((cell) => page.text(cell));
  const stop = heads.findIndex((text) => /stop/i.test(text));
  const minutes = heads.findIndex((text) => /minute/i.test(text));
  assert.ok(stop !== -1 && minutes !== -1, `the table's header cells ${JSON.stringify(heads)} name no stop column or no minutes column`);
  return { stop, minutes };
}

/** Check a row whose stop has kind "none": its stop cell reads "(none recorded)" and its minutes cell is empty, and
 * neither holds a link. */
function assertNoStop(page, table, row, where) {
  const columns = retroColumns(page, table);
  const cells = row.children.filter((cell) => cell.tag === "td" || cell.tag === "th");
  const stopCell = cells[columns.stop];
  const minutesCell = cells[columns.minutes];
  assert.ok(stopCell && minutesCell, `${where} has no cell under its table's stop column or minutes column`);
  assert.equal(page.text(stopCell), "(none recorded)", `${where}'s stop cell, for a stop of kind none`);
  assert.equal(page.links(stopCell).length, 0, `${where}'s stop cell holds a link, though its stop has no event`);
  assert.equal(page.text(minutesCell), "", `${where}'s minutes cell, for a waitedMinutes of null`);
  assert.equal(page.links(minutesCell).length, 0, `${where}'s minutes cell holds a link`);
}

/** Whether `text` shows a count's label with its number next to it, either way round. */
function showsCount(text, label, number) {
  const before = new RegExp(`(?:^|\\D)${number}\\s*(?:[:=–—-]\\s*)?${label}`, "i");
  const after = new RegExp(`${label}\\s*(?:[:=–—-]\\s*)?${number}(?!\\d)`, "i");
  return before.test(text) || after.test(text);
}

test("AC19 Each change under Retro has one <h4> per change, in the file's order, each reading its change's title", async () => {
  const { page, headings } = await changeHeadings();
  assert.deepEqual(
    headings.map((heading) => page.text(heading)),
    expected.retro.changes.map((change) => changeTitle(change.change)),
    "the <h4>s under Each change, in order",
  );
});

expected.retro.changes.forEach((change, i) => {
  test(`AC19 ${change.change}'s <h4> is followed by its accepted time, five counts and notes, each linked to its event`, async () => {
    const { page, headings } = await changeHeadings();
    const range = underHeading(page, headings[i]);
    const links = timelineLinks(page, range);
    const accepted = { address: `${timeline}#${change.accepted.id}`, text: change.accepted.time };
    assert.ok(
      links.some((link) => link.address === accepted.address && link.text === accepted.text),
      `under ${change.change} there is no link to ${accepted.address} whose text is ${accepted.text}`,
    );
    const text = page.rangeText(range.from, range.to);
    for (const [label, key] of counts) {
      assert.ok(showsCount(text, label, change.counts[key]), `under ${change.change}, "${label}" is not shown with ${change.counts[key]}`);
    }
    for (const note of change.notes) {
      const address = `${timeline}#${note.id}`;
      assert.ok(
        links.some((link) => link.address === address && link.text === collapse(note.note)),
        `under ${change.change}, the note ${note.id} is not a link to ${address} whose text is the note as the file holds it`,
      );
    }
  });

  test(`AC20 ${change.change}'s table has one body row per row, in order, with its wait, answer and stop`, async () => {
    const { page, headings } = await changeHeadings();
    const range = underHeading(page, headings[i]);
    const table = elementsIn(page, range, "table")[0];
    assert.ok(table, `there is no table under ${change.change}'s <h4>`);
    const heads = page.elements("thead", table);
    const rows = page
      .elements("tr", table)
      .filter((row) => !heads.some((head) => page.inside(row, head)))
      .filter((row) => row.children.some((cell) => cell.tag === "td"));
    assert.equal(rows.length, change.rows.length, `the number of body rows in ${change.change}'s table`);
    change.rows.forEach((wanted, r) => {
      const row = rows[r];
      const where = `${change.change}'s row ${r + 1}`;
      const cells = row.children.filter((cell) => cell.tag === "td" || cell.tag === "th");
      // A stop of kind "none" has no event and its waitedMinutes is null (the owner's correction): such a row's stop
      // cell reads "(none recorded)" and its minutes cell is empty, neither holding a link.
      const noStop = wanted.stop.kind === "none";
      if (noStop) assertNoStop(page, table, row, where);
      else {
        const minutes = new RegExp(`(?:^|\\D)${wanted.waitedMinutes}(?!\\d)`);
        assert.ok(
          cells.some((cell) => page.links(cell).length === 0 && minutes.test(page.text(cell))),
          `${where} does not show its waitedMinutes ${wanted.waitedMinutes} in a cell of its own`,
        );
      }
      const links = timelineLinks(page, { from: row.index, to: row.end });
      const answer = { address: `${timeline}#${wanted.answerId}`, text: wanted.answer };
      assert.ok(
        links.some((link) => link.address === answer.address && link.text === answer.text),
        `${where} does not link "${wanted.answer}" to ${answer.address}; its links: ${JSON.stringify(links)}`,
      );
      if (noStop) return;
      const stop = wanted.stop;
      const words = stop.kind === "escalated" ? [stop.escalation, stop.count] : [stop.command, stop.outcome];
      assert.ok(
        links.some((link) => link.address === `${timeline}#${stop.id}` && words.every((word) => link.text.includes(word))),
        `${where} has no link to ${timeline}#${stop.id} whose text holds ${words.join(" and ")}; its links: ${JSON.stringify(links)}`,
      );
    });
  });
});

// AC21's sidebar test is gone: Prepared answers now comes before the timeline (AC102 of docs/specs/orc-factory-first.md).
test("AC21 the front page links to /answers/", async () => {
  const page = await open("/");
  assert.ok(
    page.siteLinks().some((link) => link.path === answers),
    "the front page does not link to /answers/",
  );
});

// --- AC22: checkPrepared ---

/** checkPrepared from src/answers.ts, imported as Node runs it. */
async function loadCheckPrepared() {
  const file = resolve(root, "src/answers.ts");
  assert.ok(existsSync(file), "src/answers.ts does not exist");
  const module = await import(pathToFileURL(file).href);
  assert.equal(typeof module.checkPrepared, "function", "src/answers.ts does not export a function checkPrepared");
  return module.checkPrepared;
}

/** The repository's own data, as the page gives it to checkPrepared. */
function repositoryData() {
  return { digest: sha256(eventBytes()), ids: new Set(readEvents().map((event) => event.id)) };
}

test("AC22 checkPrepared returns prepared for the repository's own two data files", async () => {
  const checkPrepared = await loadCheckPrepared();
  assert.ok(existsSync(preparedFile), "data/prepared-answers.json does not exist");
  const prepared = JSON.parse(readFileSync(preparedFile, "utf8"));
  assert.deepEqual(checkPrepared(prepared, repositoryData()), prepared);
});

const unknown = "0123456789abcdef0123456789abcdef";
const realId = expected.answers[0].cites[0].href.slice(`${timeline}#`.length);

/** Each altered copy of the file, with what its error must mention to name the problem (any one of them). */
const broken = [
  {
    problem: "dataSet.sha256 is not the digest",
    alter: (copy) => (copy.dataSet.sha256 = "0".repeat(64)),
    names: ["dataSet.sha256", "sha256", "SHA-256", "digest", "0".repeat(64)],
  },
  {
    problem: "dataSet.events is not the number of ids",
    alter: (copy) => (copy.dataSet.events = 236),
    names: ["dataSet.events", "236"],
  },
  {
    problem: "an answer's citation href names no event",
    alter: (copy) => (copy.answers[2].cites[1].href = `${timeline}#${unknown}`),
    names: [unknown, expected.answers[2].cites[1].id],
  },
  {
    problem: "a citation's href is not /timeline/# followed by an id",
    alter: (copy) => (copy.answers[0].cites[0].href = `https://example.com/timeline/#${realId}`),
    names: [`https://example.com/timeline/#${realId}`, expected.answers[0].cites[0].id],
  },
  {
    problem: "a went-well citation's href names no event",
    alter: (copy) => (copy.retro.wentWell[1].cites[0].href = `${timeline}#${unknown}`),
    names: [unknown, expected.retro.wentWell[1].cites[0].id],
  },
  {
    problem: "a cause's citation href names no event",
    alter: (copy) => (copy.retro.causes[3].cites[2].href = `${timeline}#${unknown}`),
    names: [unknown, expected.retro.causes[3].cites[2].id],
  },
  {
    problem: "a retro change's accepted.id is not an event",
    alter: (copy) => (copy.retro.changes[1].accepted.id = unknown),
    names: [unknown],
  },
  {
    // The new answers file's second change has one note, so this alters the first change's first note
    // (docs/specs/data-and-core-0-8.md).
    problem: "a note's id is not an event",
    alter: (copy) => (copy.retro.changes[0].notes[0].id = unknown),
    names: [unknown],
  },
  {
    problem: "a row's stop.id is not an event",
    alter: (copy) => (copy.retro.changes[3].rows[2].stop.id = unknown),
    names: [unknown],
  },
  {
    problem: "a row's answerId is not an event",
    alter: (copy) => (copy.retro.changes[4].rows[1].answerId = unknown),
    names: [unknown],
  },
];

for (const { problem, alter, names } of broken) {
  test(`AC22 checkPrepared throws an error naming the problem when ${problem}`, async () => {
    const checkPrepared = await loadCheckPrepared();
    const data = repositoryData();
    assert.ok(!data.ids.has(unknown), `${unknown} is an event id; the test needs one that is not`);
    const copy = structuredClone(expected);
    alter(copy);
    let thrown;
    try {
      checkPrepared(copy, data);
    } catch (error) {
      thrown = error;
    }
    assert.ok(thrown instanceof Error, `checkPrepared did not throw an Error when ${problem}`);
    assert.ok(
      names.some((name) => thrown.message.includes(name)),
      `the error "${thrown.message}" does not name the problem: it mentions none of ${JSON.stringify(names)}`,
    );
  });
}

// --- AC23: the links land ---

test("AC23 every link on /answers/ to /timeline/#<id> lands on its element, and the timeline still holds 559 events", async () => {
  const page = await open(answers);
  const ids = page.siteLinks().filter((link) => link.path === timeline && link.hash).map((link) => link.hash);
  assert.ok(ids.length > 0, "/answers/ links to no /timeline/#<id>");
  const timelinePage = await open(timeline);
  const broken = [...new Set(ids)].filter((id) => timelinePage.byId(id).length === 0);
  assert.deepEqual(broken, [], "links on /answers/ to the timeline that land on no element");
  const events = readEvents();
  // AC95 of docs/specs/data-and-core-0-8.md: 353 events become 559.
  assert.equal(events.length, 559, "the number of lines in data/events.jsonl");
  const notOnce = events.filter((event) => timelinePage.byId(event.id).length !== 1).map((event) => event.id);
  assert.deepEqual(notOnce, [], "events that do not have exactly one element on /timeline/");
});
