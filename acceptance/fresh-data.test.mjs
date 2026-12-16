// The new export and the answers written from it, the note on the retro, and the pages the new data or the factory
// have overtaken: the two data files read from disk, and the site's pages fetched from the running site.
// AC35 to AC45 of docs/specs/fresh-data.md.
//
// The expected answers come from acceptance/prepared-answers.json, the approved file, checked here against AC87's digest
// (docs/specs/data-and-core-0-8.md), which replaces AC49's and AC36's; AC39's tests are gone, since AC50 replaces AC39.
// docs/specs/data-and-core-0-8.md replaces AC35 (now AC86, in data-and-core.test.mjs), AC37 (AC90), AC41 (AC92),
// AC42 (AC93) and AC43 (AC94), so their tests are gone, and AC38's 353 events are 559 (AC95).
// docs/specs/live-two-pages.md (AC116) shows each cited id in a model's text as a link reading `[n]`, so AC40's text
// tests read each cited id in the file's text as its number.
// Text is compared after decoding HTML entities and turning curly quotes into straight ones.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { eventBytes, readEvents, root } from "./events.mjs";
import { numbered, withNumbers } from "./citations.mjs";
import { timeline } from "./expected.mjs";
import { collapse, Page, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

// AC87 of docs/specs/data-and-core-0-8.md replaces AC49's digest, which replaced AC36's.
const answersDigest = "cc42f8f7b5c5aba7588bf4f5081e72cc781c4e5c1f72819926d3eb9c1b0fd034";
// AC86's count of events, which replaces AC35's.
const eventCount = 559;
const answers = "/answers/";
const preparedFile = resolve(root, "data/prepared-answers.json");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The approved answers file: the expected values for AC40. */
const approved = (() => {
  const bytes = readFileSync(resolve(root, "acceptance/prepared-answers.json"));
  assert.equal(sha256(bytes), answersDigest, "acceptance/prepared-answers.json is not the approved file");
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

// --- Reading pages ---

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Text as compared here: entities already decoded by the reader, whitespace collapsed, quotes straight. */
const plain = (text) => straight(collapse(text));

/** Whether `text` holds `phrase` as whole words, matching case. */
function holds(text, phrase) {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(phrase)}($|[^A-Za-z0-9])`).test(text);
}

/** The event ids a node range links to on the timeline, as /timeline/#<id>. */
function timelineIds(page, within = page.root) {
  return new Set(page.siteLinks(within).filter((link) => link.path === timeline && link.hash).map((link) => link.hash));
}

/** The heading in a page's <main> of the given tag (any heading when none is given) whose text is `title`. */
function headingNamed(page, title, tag) {
  const candidates = page
    .elements(undefined, page.main())
    .filter((element) => (tag ? element.tag === tag : Page.level(element) > 0));
  const found = candidates.find((element) => plain(page.text(element)) === title);
  assert.ok(
    found,
    `${new URL(page.url).pathname} has no ${tag ? `<${tag}>` : "heading"} "${title}" in <main>; ` +
      `its headings there read ${JSON.stringify(candidates.map((element) => page.text(element)))}`,
  );
  return found;
}

/** The text of a heading's section, up to the next heading of the same or a higher level. */
function sectionText(page, heading) {
  const { from, to } = page.section(heading);
  return page.rangeText(from, to);
}

/** The <nav>s outside <main> that hold the text On this page, each with its links as `{ href, text }`. */
function onThisPage(page) {
  const main = page.main();
  return page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: page.text(link.element) })));
}

/** The text inside <main> before the page's <h1>. */
function beforeTitle(page) {
  const main = page.main();
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, main), `${new URL(page.url).pathname} has no <h1> inside <main>`);
  return page.rangeText(main.index + 1, h1.index - 1);
}

/** The timeline's sections: each <h2> in <main>, with the range of nodes up to the next <h2>, its text and its links. */
function timelineSections(page) {
  const headings = page.elements("h2", page.main());
  return headings.map((heading, i) => {
    const from = heading.index;
    const to = i + 1 < headings.length ? headings[i + 1].index - 1 : page.main().end;
    const links = page
      .links()
      .filter((link) => link.element.index >= from && link.element.index <= to && link.url)
      .map((link) => link.url.href.replace(/\/$/, ""));
    return { element: heading, heading: page.text(heading), from, to, links: new Set(links), text: page.rangeText(from, to) };
  });
}

/** A data value as the timeline shows it: a string as it is, any other value as its JSON text. */
function shown(value) {
  return collapse(typeof value === "string" ? value : JSON.stringify(value));
}

/** A text with each cited id read as its number, `[n]`, as AC116 of docs/specs/live-two-pages.md shows it. */
const numberedText = (text, cites) => withNumbers(text, numbered([text], cites));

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

// --- AC36: the answers file ---

test("AC36 data/prepared-answers.json is the approved file byte for byte, written from data/events.jsonl's 559 events", () => {
  assert.ok(existsSync(preparedFile), "data/prepared-answers.json does not exist");
  const bytes = readFileSync(preparedFile);
  assert.equal(sha256(bytes), answersDigest, "the file's SHA-256 digest");
  const prepared = JSON.parse(bytes.toString("utf8"));
  assert.equal(prepared.dataSet.sha256, sha256(eventBytes()), "dataSet.sha256 is not the SHA-256 digest of data/events.jsonl");
  assert.equal(prepared.dataSet.events, eventCount, "dataSet.events");
});

// --- AC38: the timeline ---

test("AC38 each of the 559 events appears exactly once on /timeline/, in its delivery's section, in order, with its time, type and data", async () => {
  const events = readEvents();
  assert.equal(events.length, eventCount, "the number of events in data/events.jsonl");
  const page = await open(timeline);
  const found = timelineSections(page);
  const problems = [];
  let previous = -1;
  for (const event of events) {
    const elements = page.byId(event.id);
    if (elements.length !== 1) {
      problems.push(`${event.id}: ${elements.length} elements have this id, not 1`);
      continue;
    }
    const [element] = elements;
    const section = found.find((candidate) => element.index > candidate.from && element.index <= candidate.to);
    if (!section) problems.push(`${event.id}: not inside any section of the timeline`);
    else if (event.pull_request === null ? !section.text.includes("No pull request found") : !section.links.has(event.pull_request)) {
      problems.push(`${event.id}: in the section ${section.heading}, which does not link to ${event.pull_request}`);
    }
    if (element.index <= previous) problems.push(`${event.id}: out of the file's order`);
    previous = element.index;
    const text = page.text(element);
    if (!text.includes(event.time)) problems.push(`${event.id}: does not show its time ${event.time}`);
    if (!text.includes(event.type)) problems.push(`${event.id}: does not show its type ${event.type}`);
    for (const [key, value] of Object.entries(event.data)) {
      const pair = new RegExp(`${escape(key)}\\s*[:=]?\\s*${escape(shown(value))}`);
      if (!pair.test(text)) problems.push(`${event.id}: does not show ${key} with its value ${shown(value)}`);
    }
  }
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems; the first 20 are listed`);
});

test("AC38 every link on /answers/ to /timeline/#<id> lands on an element of /timeline/ whose id is <id>", async () => {
  const ids = [...timelineIds(await open(answers))];
  assert.ok(ids.length > 0, "/answers/ links to no /timeline/#<id>");
  const page = await open(timeline);
  const broken = ids.filter((id) => page.byId(id).length === 0);
  assert.deepEqual(broken, [], "links on /answers/ to the timeline that land on no element");
});

// --- AC40: the answers page ---

test("AC40 /answers/'s On this page list is still Overview, Answers, the five questions, Retro and its three headings, with no entry for the note", async () => {
  const page = await open(answers);
  const wanted = [
    "Answers",
    ...approved.answers.map((answer) => plain(answer.question)),
    "Retro",
    "What went well",
    "Causes",
    "Each change",
  ];
  const headings = page
    .elements(undefined, page.main())
    .filter((element) => element.tag === "h2" || element.tag === "h3")
    .map((element) => ({ id: element.attrs.id, text: plain(page.text(element)) }));
  assert.deepEqual(headings.map((heading) => heading.text), wanted, `the <h2> and <h3> headings inside <main> on ${answers}`);
  const expected = [{ href: "#_top", text: "Overview" }, ...headings.map((heading) => ({ href: `#${heading.id}`, text: heading.text }))];
  const navs = onThisPage(page).map((links) => links.map((link) => ({ href: link.href, text: plain(link.text) })));
  assert.ok(navs.length > 0, `${answers} has no <nav> outside <main> holding On this page`);
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(expected)),
    `no On this page <nav> on ${answers} holds exactly the links ${JSON.stringify(expected)}; their links are ${JSON.stringify(navs)}`,
  );
});

test("AC40 /answers/ still shows the file's five answers, each under its question", async () => {
  const page = await open(answers);
  const section = page.section(headingNamed(page, "Answers", "h2"));
  const questions = page.all.slice(section.from, section.to + 1).filter((node) => node.tag === "h3");
  assert.equal(questions.length, approved.answers.length, "the number of <h3>s under Answers");
  approved.answers.forEach((answer, i) => {
    assert.ok(plain(page.text(questions[i])).includes(plain(answer.question)), `the <h3> of answer ${i + 1} does not hold its question`);
    const text = plain(sectionText(page, questions[i]));
    assert.ok(
      text.includes(readerText(numberedText(answer.text, answer.cites))),
      `answer ${i + 1}'s text, as the file holds it with each cited id read as [n], is not shown under its question`,
    );
  });
});

test("AC40 /answers/ still shows the retro's items as the file holds them, in order, under What went well and Causes", async () => {
  const page = await open(answers);
  for (const [title, items] of [
    ["What went well", approved.retro.wentWell],
    ["Causes", approved.retro.causes],
  ]) {
    const text = plain(sectionText(page, headingNamed(page, title, "h3")));
    let at = 0;
    items.forEach((item, i) => {
      const found = text.indexOf(readerText(numberedText(item.text, item.cites)), at);
      assert.ok(found !== -1, `under ${title}, item ${i + 1}'s text, as the file holds it, is not shown after the item before it`);
      at = found + 1;
    });
  }
});

// --- AC45: the concept pages ---

test("AC45 /concepts/evals/'s section What the factory does instead says one eval runs today and the step evals are planned", async () => {
  const path = "/concepts/evals/";
  const page = await open(path);
  const text = plain(sectionText(page, headingNamed(page, "What the factory does instead")));
  for (const sentence of [
    "One eval runs today: it gives the code reviewer small changes with planted faults.",
    "The step evals that replay merged changes are planned, not running yet.",
  ]) {
    assert.ok(text.includes(sentence), `the section What the factory does instead does not hold: ${sentence}`);
  }
  assert.ok(!plain(page.text()).includes("the factory runs step evals"), `${path} still holds: the factory runs step evals`);
});

test("AC45 everything AC12 checks on /concepts/evals/ still holds", async () => {
  const path = "/concepts/evals/";
  const page = await open(path);
  assert.ok(page.text().includes("The published data holds no eval runs yet."), `${path} does not hold: The published data holds no eval runs yet.`);
  const cannot = sectionText(page, headingNamed(page, "What the evals cannot measure")).toLowerCase();
  for (const phrase of ["small samples", "favour their own vendor", "tuned to their cases", "under the same name", "one run proves little"]) {
    assert.ok(cannot.includes(phrase), `the section What the evals cannot measure does not hold "${phrase}"`);
  }
  const heading = headingNamed(page, "What the factory does instead");
  const instead = sectionText(page, heading);
  for (const phrase of ["step evals", "replay merged changes"]) {
    assert.ok(instead.includes(phrase), `the section What the factory does instead does not hold "${phrase}"`);
  }
  const { from, to } = page.section(heading);
  const lists = page.all
    .slice(from, to + 1)
    .filter((node) => node.tag === "ol")
    .map((list) => list.children.filter((child) => child.tag === "li").map((item) => collapse(page.text(item))));
  const steps = ["Test", "Spec review", "Design", "Engineering"];
  assert.ok(
    lists.some((items) => items.length === 4 && items.every((item, i) => item.startsWith(steps[i]))),
    `the section has no ordered list whose four items start with ${steps.join(", ")}; its lists: ${JSON.stringify(lists)}`,
  );
});

// --- AC44: the three stories ---

const fixedStories = [
  {
    path: "/stories/the-file-the-harness-would-not-write/",
    status:
      "Fixed in Flight Recorder by pull request #19, and in the factory by its pull request #81: agents still may not write such files, and the design agent is now told to list them as jobs for the owner.",
    fix: "The factory's pull request #81 unlocked nothing: agents still may not write such files, and the design agent is now told to list any file its design needs from that list as a job for the owner.",
  },
  {
    path: "/stories/guessed-event-values/",
    status:
      "Fixed in Flight Recorder by the table of orc's real event values in its ARCHITECTURE.md, and in the factory by its pull request #81: the values are written down, and the design agent is now told to take them from there.",
    fix: "The factory's pull request #81 wrote down its event log's values on a page a test keeps in step with its code, and the design agent is now told to take values from that page, never from test data.",
  },
  {
    path: "/stories/adrs-that-piled-up/",
    status:
      "Fixed in the factory by its pull request #81: the design agent is now told to edit an unmerged ADR in place, and orc removes a draft the agent empties.",
    fix: "The factory's pull request #81 told the design agent to edit an ADR it wrote earlier in the same change instead of adding another, and made orc delete a draft the agent empties.",
  },
];
const otherLabels = ["Partly fixed", "Open"];

for (const story of fixedStories) {
  test(`AC44 ${story.path} shows the status label Fixed before its <h1> and on its front-page card`, async () => {
    const page = await open(story.path);
    const before = beforeTitle(page);
    assert.ok(holds(before, "Fixed"), `${story.path} does not show Fixed inside <main> before its <h1>; there it reads: ${JSON.stringify(before)}`);
    const wrong = otherLabels.filter((other) => holds(before, other));
    assert.deepEqual(wrong, [], `${story.path} shows other status labels before its <h1>`);
    const front = await open("/");
    const links = front.siteLinks(front.main()).filter((link) => link.path === story.path);
    assert.ok(links.length > 0, `the front page has no link to ${story.path}`);
    for (const link of links) {
      const text = front.text(link.element);
      assert.ok(holds(text, "Fixed"), `the front page's card for ${story.path} does not hold Fixed: ${JSON.stringify(text)}`);
      const shown = otherLabels.filter((other) => holds(text, other));
      assert.deepEqual(shown, [], `the front page's card for ${story.path} holds other status labels`);
    }
  });

  test(`AC44 ${story.path} holds its status sentence and its fix sentence, and has no Still open heading`, async () => {
    const page = await open(story.path);
    const text = plain(page.text());
    assert.ok(text.includes(story.status), `${story.path} does not hold its status sentence: ${story.status}`);
    assert.ok(text.includes(story.fix), `${story.path} does not hold its fix sentence: ${story.fix}`);
    const open_ = page.elements().filter((element) => (element.tag === "h2" || element.tag === "h3") && page.text(element).trim() === "Still open");
    assert.equal(open_.length, 0, `${story.path} still has a heading Still open`);
  });
}
