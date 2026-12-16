// The new answers file and the note on its retro: the data files read from disk, and /answers/ and /timeline/ fetched
// from the running site. AC49 to AC51 of docs/specs/retro-facts-data.md.
//
// The expected answers come from acceptance/prepared-answers.json, the approved file, checked here against AC87's digest
// (docs/specs/data-and-core-0-8.md). That spec replaces AC49 (now AC86 and AC87, in data-and-core.test.mjs) and AC50
// (now AC91), so their tests are gone; AC51's titles are the new answers file's five changes.
// Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { readEvents, root } from "./events.mjs";
import { citationLinks, numbered, sourceLabels, withNumbers } from "./citations.mjs";
import { timeline } from "./expected.mjs";
import { collapse, Page, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

// AC87 of docs/specs/data-and-core-0-8.md replaces AC49's digest.
const answersDigest = "cc42f8f7b5c5aba7588bf4f5081e72cc781c4e5c1f72819926d3eb9c1b0fd034";
const answers = "/answers/";
const approvedFile = resolve(root, "acceptance/prepared-answers.json");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The approved file's bytes, checked against AC87's digest. */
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

/** A text's links to the timeline as they should read (docs/specs/live-two-pages.md, AC116): each cited id in the text
 * a link reading `[n]` to its href, then each Sources item, `[n] <kind> · <title>`, to its href. */
async function citedLinks(text, cites) {
  const label = sourceLabels(await open(timeline), readEvents());
  return citationLinks(text, cites, label);
}

/** A text with each cited id read as its number, `[n]`, as AC116 shows it. */
const numberedText = (text, cites) => withNumbers(text, numbered([text], cites));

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
  const wantedLinks = await Promise.all(approved.answers.map((answer) => citedLinks(answer.text, answer.cites)));
  approved.answers.forEach((answer, i) => {
    assert.ok(plain(page.text(questions[i])).includes(plain(answer.question)), `the <h3> of answer ${i + 1} does not hold its question`);
    const range = underHeading(page, questions[i]);
    const text = plain(page.rangeText(range.from, range.to));
    assert.ok(
      text.includes(readerText(numberedText(answer.text, answer.cites))),
      `answer ${i + 1}'s text, as the file holds it with each cited id read as [n], is not shown under its question`,
    );
    assert.deepEqual(timelineLinks(page, range), wantedLinks[i], `answer ${i + 1}'s links to ${timeline}`);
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
      const found = text.indexOf(readerText(numberedText(item.text, item.cites)), at);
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
      (await Promise.all(items.map((item) => citedLinks(item.text, item.cites)))).flat(),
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

test("AC51 under Each change, each of the file's changes has its <h4>, accepted time, counts, notes and table, each linked to its event", async () => {
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  const each = headingNamed(page, "Each change", "h3", retro.index);
  const headings = elementsIn(page, page.section(each), "h4");
  const changes = approved.retro.changes;
  // One <h4> per change, in the file's order, each reading exactly that change's readable title (AC82 of
  // docs/specs/start-here.md shows changes to visitors by title, not by name; AC90 of docs/specs/data-and-core-0-8.md
  // names the new file's five).
  const titles = {
    "live-questions": "Packing the core for live questions",
    "release-files": "Attaching the core to each release",
    "parallel-acceptance-tests": "Acceptance tests run all at once",
    "audit-fix": "Clearing two security advisories",
    "npmrc-note": "Correcting the note on .npmrc",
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
      const rowLinks = timelineLinks(page, { from: row.index, to: row.end });
      assert.ok(
        rowLinks.some((link) => link.address === `${timeline}#${wanted.answerId}` && link.text === plain(wanted.answer)),
        `${where} does not link "${wanted.answer}" to ${timeline}#${wanted.answerId}; its links: ${JSON.stringify(rowLinks)}`,
      );
      if (noStop) return;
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
