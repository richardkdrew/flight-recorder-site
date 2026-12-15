// The new answers file and the note on its retro: the data files read from disk, and /answers/ and /timeline/ fetched
// from the running site. AC49 to AC51 of docs/specs/retro-facts-data.md.
//
// The expected answers come from acceptance/prepared-answers.json, the approved file, checked here against AC49's digest.
// Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { eventBytes, root } from "./events.mjs";
import { timeline } from "./expected.mjs";
import { collapse, Page, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

const answersDigest = "21327ad72621168e65a0d90ac9d8dbe0088fb193e97639f182e75f8412598e2a";
const eventsDigest = "6dffca538ca5d458d3c565bd08c3f62479d5525f7f205bc380238e2d25a56f94";
const eventCount = 353;
const answers = "/answers/";
const preparedFile = resolve(root, "data/prepared-answers.json");
const approvedFile = resolve(root, "acceptance/prepared-answers.json");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The approved file's bytes, checked against AC49's digest. */
const approvedBytes = (() => {
  const bytes = readFileSync(approvedFile);
  assert.equal(sha256(bytes), answersDigest, "acceptance/prepared-answers.json is not the approved file");
  return bytes;
})();
/** The approved file: the expected values for AC51. */
const approved = JSON.parse(approvedBytes.toString("utf8"));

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

// --- Reading pages ---

/** Text as the spec compares it: entities already decoded by the reader, whitespace collapsed, quotes straight. */
const plain = (text) => straight(collapse(text));

/** The heading in a page's <main> of the given tag whose text is `title`, after `after` when it is given. */
function headingNamed(page, title, tag, after = -1) {
  const candidates = page.elements(tag, page.main()).filter((element) => element.index > after);
  const found = candidates.find((element) => plain(page.text(element)) === title);
  assert.ok(
    found,
    `${answers} has no <${tag}> "${title}" in <main> where one should be; ` +
      `the <${tag}> headings there read ${JSON.stringify(candidates.map((element) => page.text(element)))}`,
  );
  return found;
}

/** The node range after `heading`, up to the next heading of any level or the end of <main>. */
function underHeading(page, heading) {
  const last = page.main().end;
  for (let i = heading.end + 1; i <= last; i += 1) if (Page.level(page.all[i])) return { from: heading.end + 1, to: i - 1 };
  return { from: heading.end + 1, to: last };
}

/** The elements of the given tag whose start lies in a node range. */
function elementsIn(page, range, tag) {
  return page.all.slice(range.from, range.to + 1).filter((node) => node.type === "element" && node.tag === tag);
}

/** The links to the timeline that start in a node range, in order, as `{ address, text }`. */
function timelineLinks(page, range) {
  return page
    .siteLinks()
    .filter((link) => link.element.index >= range.from && link.element.index <= range.to && link.path === timeline)
    .map((link) => ({ address: `${link.path}${link.hash ? `#${link.hash}` : ""}`, text: plain(page.text(link.element)) }));
}

/** A citation as its link should read: the citation's href as address, its id as text. */
const citationLink = (cite) => ({ address: cite.href, text: cite.id });

/** The <nav>s outside <main> that hold the text On this page, each with its links as `{ href, text }`. */
function onThisPage(page) {
  const main = page.main();
  return page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: plain(page.text(link.element)) })));
}

/** The text a model's text shows to a reader under the owner's four rules: list markers, backticks and the bold
 * markers gone, whitespace collapsed. */
function readerText(text) {
  const lines = text.split("\n").map((line) => (line.startsWith("- ") ? line.slice(2) : line));
  return plain(
    lines
      .map((line) => {
        let out = "";
        let at = 0;
        while (at < line.length) {
          const marker = line[at] === "`" ? "`" : line.startsWith("**", at) ? "**" : null;
          if (marker) {
            const close = line.indexOf(marker, at + marker.length);
            if (close !== -1) {
              out += line.slice(at + marker.length, close);
              at = close + marker.length;
            } else {
              out += marker;
              at += marker.length;
            }
            continue;
          }
          out += line[at];
          at += 1;
        }
        return out;
      })
      .join(" "),
  );
}

// --- AC49: the file ---

test("AC49 data/prepared-answers.json is the approved file byte for byte, written from data/events.jsonl, still AC35's 353 events", () => {
  assert.ok(existsSync(preparedFile), "data/prepared-answers.json does not exist");
  const bytes = readFileSync(preparedFile);
  assert.equal(sha256(bytes), answersDigest, "the file's SHA-256 digest");
  assert.ok(bytes.equals(approvedBytes), "data/prepared-answers.json is not acceptance/prepared-answers.json byte for byte");
  const events = eventBytes();
  assert.equal(sha256(events), eventsDigest, "data/events.jsonl's SHA-256 digest is no longer AC35's");
  const prepared = JSON.parse(bytes.toString("utf8"));
  assert.equal(prepared.dataSet?.sha256, sha256(events), "dataSet.sha256 is not the SHA-256 digest of data/events.jsonl");
  assert.equal(prepared.dataSet?.events, eventCount, "dataSet.events");
});

// --- AC50: the note on the retro ---

const title = "Checked against the log";
const note = [
  "The model's retro is shown below unedited, and it has one error.",
  "It says only retro-private-detail passed review on its first run. Flight-propose's first code review passed too.",
];
const review = "5611ea56bbca4833b03a2c05271c5fb3";
const oldText = [
  "three errors",
  "It says prepared-answers was sent back four times. The owner sent it back five times.",
  "It says every change ended with a passing code review. Front-door's last review asked for changes, and the owner allowed it past.",
  "It ties a note about the design agent citing docs the project can't see to flight-propose. The note is about prepared-answers.",
];

/** The <aside>s on /answers/ between the <h2> Retro and the <h3> What went well. */
async function retroAsides() {
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  const wentWell = headingNamed(page, "What went well", "h3", retro.index);
  const asides = page.elements("aside").filter((aside) => aside.index > retro.end && aside.end < wentWell.index);
  assert.ok(asides.length > 0, "there is no <aside> between the <h2> Retro and the <h3> What went well");
  return { page, asides };
}

/** Whether `text` holds each of `parts`, in order. */
function holdsInOrder(text, parts) {
  let at = 0;
  for (const part of parts) {
    const found = text.indexOf(part, at);
    if (found === -1) return false;
    at = found + part.length;
  }
  return true;
}

/** The <aside>s between Retro and What went well that hold the note's title and its two sentences, in order. */
async function noteAsides() {
  const { page, asides } = await retroAsides();
  const found = asides.filter((aside) => holdsInOrder(plain(page.text(aside)), [title, ...note]));
  assert.ok(
    found.length > 0,
    `no <aside> between Retro and What went well holds, in order, ${JSON.stringify([title, ...note])}; ` +
      `they read ${JSON.stringify(asides.map((aside) => plain(page.text(aside))))}`,
  );
  return { page, asides: found };
}

test("AC50 /answers/ has an <aside> between Retro and What went well holding Checked against the log and the note's two sentences, in order", async () => {
  await noteAsides();
});

test("AC50 in that <aside>, a link whose text is first code review goes to flight-propose's first code review on /timeline/", async () => {
  const { page, asides } = await noteAsides();
  const links = asides.flatMap((aside) => page.siteLinks(aside));
  assert.ok(
    links.some((link) => link.path === timeline && link.hash === review && plain(page.text(link.element)) === "first code review"),
    `the note has no link whose text is "first code review" to ${timeline}#${review}; its links: ` +
      JSON.stringify(links.map((link) => ({ address: `${link.path}#${link.hash}`, text: plain(page.text(link.element)) }))),
  );
});

test("AC50 /answers/ holds neither three errors nor any of the three items AC39 listed", async () => {
  const text = plain((await open(answers)).text());
  const still = oldText.filter((phrase) => text.includes(phrase));
  assert.deepEqual(still, [], `${answers} still holds`);
});

// --- AC51: the page against the new file ---

test("AC51 /answers/'s On this page list is still Overview, Answers, the five questions, Retro and its three headings, with no entry for the note", async () => {
  const page = await open(answers);
  const wanted = ["Answers", ...approved.answers.map((answer) => plain(answer.question)), "Retro", "What went well", "Causes", "Each change"];
  const headings = page
    .elements(undefined, page.main())
    .filter((element) => element.tag === "h2" || element.tag === "h3")
    .map((element) => ({ id: element.attrs.id, text: plain(page.text(element)) }));
  assert.deepEqual(headings.map((heading) => heading.text), wanted, `the <h2> and <h3> headings inside <main> on ${answers}`);
  const expected = [{ href: "#_top", text: "Overview" }, ...headings.map((heading) => ({ href: `#${heading.id}`, text: heading.text }))];
  const navs = onThisPage(page);
  assert.ok(navs.length > 0, `${answers} has no <nav> outside <main> holding On this page`);
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(expected)),
    `no On this page <nav> on ${answers} holds exactly the links ${JSON.stringify(expected)}; their links are ${JSON.stringify(navs)}`,
  );
});

test("AC51 /answers/ shows the file's five answers, each under its question, with exactly its cites linked to their events", async () => {
  const page = await open(answers);
  const section = page.section(headingNamed(page, "Answers", "h2"));
  const questions = elementsIn(page, section, "h3");
  assert.equal(approved.answers.length, 5, "the number of answers in the file");
  assert.equal(questions.length, approved.answers.length, "the number of <h3>s under Answers");
  approved.answers.forEach((answer, i) => {
    assert.ok(plain(page.text(questions[i])).includes(plain(answer.question)), `the <h3> of answer ${i + 1} does not hold its question`);
    const range = underHeading(page, questions[i]);
    const text = plain(page.rangeText(range.from, range.to));
    assert.ok(text.includes(readerText(answer.text)), `answer ${i + 1}'s text, as the file holds it, is not shown under its question`);
    assert.deepEqual(timelineLinks(page, range), answer.cites.map(citationLink), `answer ${i + 1}'s links to ${timeline}`);
  });
});

test("AC51 /answers/ shows the retro's went-well items and causes as the file holds them, in order, with each cause's counts and every cite linked", async () => {
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  for (const [heading, items] of [
    ["What went well", approved.retro.wentWell],
    ["Causes", approved.retro.causes],
  ]) {
    const range = page.section(headingNamed(page, heading, "h3", retro.index));
    const text = plain(page.rangeText(range.from, range.to));
    const starts = [];
    let at = 0;
    items.forEach((item, i) => {
      const found = text.indexOf(readerText(item.text), at);
      assert.ok(found !== -1, `under ${heading}, item ${i + 1}'s text, as the file holds it, is not shown after the item before it`);
      starts.push(found);
      at = found + 1;
    });
    if (heading === "Causes") {
      items.forEach((item, i) => {
        const own = text.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : text.length);
        assert.ok(own.includes(`${item.changes} changes`), `cause ${i + 1} does not show "${item.changes} changes"`);
        assert.ok(own.includes(`${item.events} events`), `cause ${i + 1} does not show "${item.events} events"`);
      });
    }
    assert.deepEqual(
      timelineLinks(page, range),
      items.flatMap((item) => item.cites.map(citationLink)),
      `the links to ${timeline} under ${heading}: each item's cites, in order`,
    );
  }
});

const counts = [
  ["build attempts", "buildAttempts"],
  ["code reviews", "codeReviews"],
  ["spec reviews", "specReviews"],
  ["rule stops", "ruleStops"],
  ["timeouts", "timeouts"],
];

/** Whether `text` shows a count's label with its number next to it, either way round. */
function showsCount(text, label, number) {
  const before = new RegExp(`(?:^|\\D)${number}\\s*(?:[:=–—-]\\s*)?${label}`, "i");
  const after = new RegExp(`${label}\\s*(?:[:=–—-]\\s*)?${number}(?!\\d)`, "i");
  return before.test(text) || after.test(text);
}

test("AC51 under Each change, each of the file's changes has its <h4>, accepted time, counts, notes and table, each linked to its event", async () => {
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  const each = headingNamed(page, "Each change", "h3", retro.index);
  const headings = elementsIn(page, page.section(each), "h4");
  const changes = approved.retro.changes;
  // One <h4> per change, in the file's order, each reading exactly that change's readable title (AC82 of
  // docs/specs/start-here.md shows changes to visitors by title, not by name).
  const titles = {
    "flight-propose": "Proposals for the factory",
    "front-door": "A README and checks on every pull request",
    "curated-export": "Exporting the record for this site",
    "retro-private-detail": "Keeping private detail out of the retro",
    "prepared-answers": "Answers prepared ahead of time",
  };
  const texts = headings.map((heading) => plain(page.text(heading)));
  const wantedTitles = changes.map((change) => titles[change.change]);
  assert.deepEqual(texts, wantedTitles, `the <h4>s under Each change are ${JSON.stringify(texts)}, not ${JSON.stringify(wantedTitles)}`);
  changes.forEach((change, i) => {
    const range = underHeading(page, headings[i]);
    const links = timelineLinks(page, range);
    const has = (address, test) => links.some((link) => link.address === address && test(link.text));
    const accepted = `${timeline}#${change.accepted.id}`;
    assert.ok(has(accepted, (text) => text === change.accepted.time), `under ${change.change}, no link to ${accepted} reads ${change.accepted.time}`);
    const text = page.rangeText(range.from, range.to);
    for (const [label, key] of counts) {
      assert.ok(showsCount(text, label, change.counts[key]), `under ${change.change}, "${label}" is not shown with ${change.counts[key]}`);
    }
    for (const item of change.notes) {
      const address = `${timeline}#${item.id}`;
      assert.ok(has(address, (text) => text === plain(item.note)), `under ${change.change}, the note ${item.id} is not a link to ${address} reading the note as the file holds it`);
    }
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
      const minutes = new RegExp(`(?:^|\\D)${wanted.waitedMinutes}(?!\\d)`);
      assert.ok(
        cells.some((cell) => page.links(cell).length === 0 && minutes.test(page.text(cell))),
        `${where} does not show its waitedMinutes ${wanted.waitedMinutes} in a cell of its own`,
      );
      const rowLinks = timelineLinks(page, { from: row.index, to: row.end });
      assert.ok(
        rowLinks.some((link) => link.address === `${timeline}#${wanted.answerId}` && link.text === plain(wanted.answer)),
        `${where} does not link "${wanted.answer}" to ${timeline}#${wanted.answerId}; its links: ${JSON.stringify(rowLinks)}`,
      );
      const stop = wanted.stop;
      const words = (stop.kind === "escalated" ? [stop.escalation, stop.count] : [stop.command, stop.outcome]).map(String);
      assert.ok(
        rowLinks.some((link) => link.address === `${timeline}#${stop.id}` && words.every((word) => link.text.includes(plain(word)))),
        `${where} has no link to ${timeline}#${stop.id} whose text holds ${words.join(" and ")}; its links: ${JSON.stringify(rowLinks)}`,
      );
    });
  });
});

test("AC51 every link on /answers/ to /timeline/#<id> lands on the element of /timeline/ whose id is <id>", async () => {
  const page = await open(answers);
  const ids = [...new Set(page.siteLinks().filter((link) => link.path === timeline && link.hash).map((link) => link.hash))];
  assert.ok(ids.length > 0, `${answers} links to no ${timeline}#<id>`);
  const timelinePage = await open(timeline);
  const broken = ids.filter((id) => timelinePage.byId(id).length !== 1);
  assert.deepEqual(broken, [], `links on ${answers} to the timeline that do not land on exactly one element`);
});
