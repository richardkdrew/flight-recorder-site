// The new export and answers file, Flight Recorder v0.8.0's core, the sixteen changes' titles, the retro without its
// note, and the three concept pages the new data overtakes: AC86 to AC97 of docs/specs/data-and-core-0-8.md.
// docs/specs/live-two-pages.md (AC116, AC118) changes two of them: AC96's cites are read as `[n]` links and Sources
// items, and AC97's ask body gains `cached: false`.
//
// The two data files and the package files are read from disk; the pages are fetched from the site served by
// startSite(); the live routes are called on the site started by startLiveSite(), with fakes for Turnstile and AI
// Gateway, so no test reaches the model or spends money.
//
// The expected answers come from acceptance/prepared-answers.json, the approved file, checked here against AC87's
// digest. Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight
// ones.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, test } from "node:test";
import { eventBytes, readEvents, root } from "./events.mjs";
import { citationLinks, numbered, sourceLabels, withNumbers } from "./citations.mjs";
import { timeline } from "./expected.mjs";
import { collapse, Page, straight } from "./html.mjs";
import { ask, described, MODEL, startLiveSite, TOKEN, toolCall, textReply } from "./live.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

const eventsDigest = "6fee479e9f6264e2d276490e839a74552258b9f0fdff24499374633c6d530520";
const answersDigest = "cc42f8f7b5c5aba7588bf4f5081e72cc781c4e5c1f72819926d3eb9c1b0fd034";
const eventCount = 559;
const coreUrl = "https://github.com/richardkdrew/flight-recorder/releases/download/v0.8.0/flight-core-0.8.0.tgz";
const answers = "/answers/";
const preparedFile = resolve(root, "data/prepared-answers.json");
const approvedFile = resolve(root, "acceptance/prepared-answers.json");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** A file's bytes, failing plainly when it is not there. */
function bytesOf(file, name) {
  assert.ok(existsSync(file), `${name} does not exist`);
  return readFileSync(file);
}

/** The approved answers file: the expected values for AC96 and AC97's recorded retro. */
function approved() {
  const bytes = bytesOf(approvedFile, "acceptance/prepared-answers.json");
  assert.equal(sha256(bytes), answersDigest, "acceptance/prepared-answers.json is not the approved answers file");
  return JSON.parse(bytes.toString("utf8"));
}

/** Fail plainly unless data/events.jsonl is AC86's export: the state the existing criteria are checked against. */
function assertNewExport() {
  assert.equal(sha256(eventBytes()), eventsDigest, "data/events.jsonl is not the new approved export (AC86's digest)");
}

/** Fail plainly unless data/prepared-answers.json is AC87's file: the state AC96 is checked against. */
function assertNewAnswers() {
  const bytes = bytesOf(preparedFile, "data/prepared-answers.json");
  assert.equal(sha256(bytes), answersDigest, "data/prepared-answers.json is not the new approved answers file (AC87's digest)");
}

// --- The site, started once for the page tests, on first use ---

let siteStarting;
let visit;
after(async () => {
  if (siteStarting) (await siteStarting.catch(() => null))?.stop();
});

/** Fetch a page and fail plainly unless it answers 200. */
async function open(path) {
  if (!siteStarting) {
    siteStarting = startSite();
    visit = visitor(await siteStarting);
  }
  await siteStarting;
  const { status, page } = await visit(path);
  assert.equal(status, 200, `${path} answers ${status}, not 200`);
  return page;
}

// --- Reading pages ---

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Text as the spec compares it: entities already decoded by the reader, whitespace collapsed, quotes straight. */
const plain = (text) => straight(collapse(text));

const inRange = (node, range) => node.index >= range.from && node.index <= range.to;

/** Whether `text` holds a delivery's name, not as part of a longer name. */
function namesDelivery(text, name) {
  return new RegExp(`(^|[^A-Za-z0-9_-])${escape(name)}($|[^A-Za-z0-9_-])`).test(text);
}

/** The event ids a node (the whole page by default) links to on the timeline, as /timeline/#<id>. */
function timelineIds(page, within = page.root) {
  return new Set(page.siteLinks(within).filter((link) => link.path === timeline && link.hash).map((link) => link.hash));
}

/** The <nav>s outside <main> that hold the text On this page, each with its links as `{ href, text }`. */
function onThisPage(page) {
  const main = page.main();
  return page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: plain(page.text(link.element)) })));
}

/** The heading in a page's <main> of the given tag whose text is `title`, after node `after` when it is given. */
function headingNamed(page, title, tag, after = -1) {
  const candidates = page.elements(tag, page.main()).filter((element) => element.index > after);
  const found = candidates.find((element) => plain(page.text(element)) === title);
  assert.ok(
    found,
    `${new URL(page.url).pathname} has no <${tag}> "${title}" in <main> where one should be; ` +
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

/** The body rows of a table: its <tr>s outside <thead> that hold a <td>. */
function bodyRows(page, table) {
  const heads = page.elements("thead", table);
  return page
    .elements("tr", table)
    .filter((row) => !heads.some((head) => page.inside(row, head)))
    .filter((row) => row.children.some((cell) => cell.tag === "td"));
}

/** The timeline's sections: each <h2> in <main>, with the range of nodes up to the next <h2>, its text, id and links. */
function timelineSections(page) {
  const headings = page.elements("h2", page.main());
  return headings.map((heading, i) => {
    const from = heading.index;
    const to = i + 1 < headings.length ? headings[i + 1].index - 1 : page.main().end;
    const links = page
      .links()
      .filter((link) => link.element.index >= from && link.element.index <= to && link.url)
      .map((link) => link.url.href.replace(/\/$/, ""));
    return { heading: page.text(heading), id: heading.attrs.id ?? null, from, to, links: new Set(links), text: page.rangeText(from, to) };
  });
}

/** The front page's <h2> with this text, and the first and last node of its section. */
function frontSection(page, title) {
  const found = page.elements("h2").filter((element) => page.text(element) === title);
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.equal(found.length, 1, `the front page has ${found.length} <h2> ${title}, not 1; its <h2>s are ${JSON.stringify(seen)}`);
  const [heading] = found;
  return { heading, ...page.section(heading) };
}

/** A data value as the timeline shows it: a string as it is, any other value as its JSON text. */
function shown(value) {
  return collapse(typeof value === "string" ? value : JSON.stringify(value));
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

// --- AC86 and AC87: the two files ---

test("AC86 data/events.jsonl is the approved export byte for byte: 559 events, one per line, each ending in a newline, with the approved digest", () => {
  const bytes = eventBytes();
  const text = bytes.toString("utf8");
  assert.ok(text.endsWith("\n"), "the last line does not end in a newline");
  const lines = text.slice(0, -1).split("\n");
  assert.equal(lines.length, eventCount, "the number of lines in data/events.jsonl");
  assert.ok(!lines.includes(""), "a line of data/events.jsonl is empty");
  for (const [i, line] of lines.entries()) {
    assert.doesNotThrow(() => JSON.parse(line), `line ${i + 1} is not one JSON event`);
  }
  assert.equal(sha256(bytes), eventsDigest, "data/events.jsonl's SHA-256 digest");
});

test("AC87 data/prepared-answers.json and acceptance/prepared-answers.json are each the approved answers file byte for byte", () => {
  for (const [file, name] of [
    [preparedFile, "data/prepared-answers.json"],
    [approvedFile, "acceptance/prepared-answers.json"],
  ]) {
    assert.equal(sha256(bytesOf(file, name)), answersDigest, `${name}'s SHA-256 digest`);
  }
});

test("AC87 the answers file's dataSet.sha256 is data/events.jsonl's digest and its dataSet.events is 559", () => {
  const prepared = JSON.parse(bytesOf(preparedFile, "data/prepared-answers.json").toString("utf8"));
  assert.equal(prepared.dataSet?.sha256, sha256(eventBytes()), "dataSet.sha256 is not the SHA-256 digest of data/events.jsonl");
  assert.equal(prepared.dataSet?.events, eventCount, "dataSet.events");
});

// --- AC88: the core's release ---

test("AC88 package.json's dependencies give @flight/core as v0.8.0's release URL", () => {
  const manifest = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  assert.equal(manifest.dependencies?.["@flight/core"], coreUrl, "package.json's dependencies[\"@flight/core\"]");
});

test("AC88 package-lock.json resolves @flight/core at v0.8.0's release URL, with a non-empty integrity", () => {
  const lock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8"));
  const entry = lock.packages?.["node_modules/@flight/core"];
  assert.ok(entry, "package-lock.json has no packages[\"node_modules/@flight/core\"]");
  assert.equal(entry.resolved, coreUrl, "package-lock.json's resolved URL for @flight/core");
  assert.equal(typeof entry.integrity, "string", "package-lock.json's integrity for @flight/core is not a string");
  assert.ok(entry.integrity.trim() !== "", "package-lock.json's integrity for @flight/core is empty");
});

// --- AC89: escalations counted by the core ---

const limit = { timeout: 6 * 60_000 };

/** Run `body` against a fresh copy of the live site, and stop it afterwards. */
async function withLiveSite(body) {
  const site = await startLiveSite();
  try {
    await body(site);
  } finally {
    site.gateway.release();
    await site.stop();
  }
}

/** The Approach's two sentences of v0.8.0's ask.md. */
const promptSentences = [
  "Take each kind's number of escalations, and their total, from escalation_kinds and totals.escalations as they are: an escalation's count is how many attempts, rules, rounds or findings it stopped for, not how many escalations there were.",
  "Take how many escalations the owner gave each answer, and how many they answered in all, from escalation_answers as it is: only the owner's first answer after an escalation counts, and a later answer to the same escalation is not another answer to it.",
];

/** Text as AC89 compares it: backticks removed and whitespace collapsed. */
const squeezed = (text) => text.replaceAll("`", "").replace(/\s+/g, " ").trim();

/** A request's `system`: a string, or its text blocks joined. */
function systemText(body) {
  const system = body?.system;
  if (typeof system === "string") return system;
  if (Array.isArray(system)) return system.filter((block) => block?.type === "text").map((block) => block.text).join("\n");
  return "";
}

/** A tool_result block's text: a string, or its text blocks joined. */
function resultText(block) {
  if (typeof block.content === "string") return block.content;
  if (Array.isArray(block.content)) return block.content.filter((part) => part?.type === "text").map((part) => part.text).join("");
  return "";
}

const escalationKinds = [
  { kind: "frozen tests", escalations: 2, ids: ["51ffe626bad74acaa3202604b547dd6f", "dd4c08a961be450ba45331643e4edca5"] },
  { kind: "review rounds", escalations: 2, ids: ["b553b5e12c9a441d9321fd848fffcf4e", "9444cce75f994ed9bbdc61a6a876b777"] },
  { kind: "build attempts", escalations: 1, ids: ["8edeb359e9ac4fd38f97737f16b4608a"] },
  { kind: "rules", escalations: 1, ids: ["502034be8b794d9a8abb6a7e5b94a3cf"] },
];
const escalationAnswers = {
  answered: 6,
  unanswered: 0,
  answers: [
    { answer: "allowed past review", escalations: 4 },
    { answer: "allowed", escalations: 1 },
    { answer: "corrected tests", escalations: 1 },
  ],
};

test("AC89 a live question calling delivery_facts gets the core's two escalation sentences in its prompt and escalation_kinds and escalation_answers in the tool's result", limit, async () => {
  await withLiveSite(async (site) => {
    site.verify = true;
    const facts = toolCall("delivery_facts", {}, { input_tokens: 2400, output_tokens: 40 });
    const callId = facts.content[0].id;
    site.gateway.queue(
      facts,
      toolCall("answer", { kind: "not_enough_data", needs: "Nothing more: the facts answer it." }, { input_tokens: 3100, output_tokens: 60 }),
    );
    const answer = await ask(site, { question: "What did the factory escalate for, and how did the owner answer?", token: TOKEN });
    assert.equal(answer.status, 200, `POST /api/live/ask answered ${described(answer)}`);

    const requests = site.gateway.requests;
    assert.ok(requests.length >= 2, `the fake gateway got ${requests.length} requests, not at least 2; the ask answered ${described(answer)}`);
    const system = squeezed(systemText(requests[0].body));
    const missing = promptSentences.filter((sentence) => !system.includes(squeezed(sentence)));
    assert.deepEqual(missing, [], `sentences the first request's system text does not hold; it begins: ${system.slice(0, 300)}`);

    const blocks = requests[1].body?.messages?.at(-1)?.content;
    const result = Array.isArray(blocks) ? blocks.find((block) => block?.type === "tool_result" && block.tool_use_id === callId) : undefined;
    assert.ok(result, `the second request's last message holds no tool_result for the call ${callId}: ${JSON.stringify(blocks)?.slice(0, 600)}`);
    let parsed;
    assert.doesNotThrow(() => (parsed = JSON.parse(resultText(result))), `the tool_result's text is not JSON: ${resultText(result).slice(0, 300)}`);
    assert.deepEqual(parsed.escalation_kinds, escalationKinds, "the delivery_facts result's escalation_kinds");
    assert.deepEqual(parsed.escalation_answers, escalationAnswers, "the delivery_facts result's escalation_answers");
  });
});

// --- AC90: the sixteen changes' titles ---

/** The Approach's table of change titles, in order. */
const titles = [
  ["flight-ask", 2, "Asking the record questions"],
  ["flight-retro", 8, "A retro of recent changes"],
  ["flight-propose", 14, "Proposals for the factory"],
  ["front-door", 17, "A README and checks on every pull request"],
  ["curated-export", 20, "Exporting the record for this site"],
  ["retro-private-detail", 22, "Keeping private detail out of the retro"],
  ["prepared-answers", 25, "Answers prepared ahead of time"],
  ["counted-answers", 30, "Counts worked out by code, not the model"],
  ["site-link", 32, "A link to this site from the README"],
  ["retro-facts", 33, "Counted facts for the retro"],
  ["robust-timing-tests", 34, "Timing tests that hold on a busy machine"],
  ["live-questions", 35, "Packing the core for live questions"],
  ["release-files", 36, "Attaching the core to each release"],
  ["parallel-acceptance-tests", 37, "Acceptance tests run all at once"],
  ["audit-fix", 38, "Clearing two security advisories"],
  ["npmrc-note", 39, "Correcting the note on .npmrc"],
].map(([name, number, title]) => ({ name, title, pullRequest: `https://github.com/richardkdrew/flight-recorder/pull/${number}` }));

const titleOf = (name) => titles.find((change) => change.name === name).title;

test("AC90 /timeline/'s <h2>s read the sixteen titles in order, each with its change's name as its id, each section linking to its pull request", async () => {
  const page = await open(timeline);
  const sections = timelineSections(page);
  assert.deepEqual(
    sections.map((section) => ({ title: section.heading, id: section.id })),
    titles.map((change) => ({ title: change.title, id: change.name })),
    `the <h2>s in ${timeline}'s <main>, with their ids`,
  );
  const unlinked = titles.filter((change, i) => !sections[i].links.has(change.pullRequest)).map((change) => `${change.title}: ${change.pullRequest}`);
  assert.deepEqual(unlinked, [], "sections that do not link to their pull request");
});

test("AC90 /timeline/'s On this page list links, after Overview, to the sixteen sections by title, in order", async () => {
  const page = await open(timeline);
  const wanted = [{ href: "#_top", text: "Overview" }, ...titles.map((change) => ({ href: `#${change.name}`, text: change.title }))];
  const navs = onThisPage(page);
  assert.ok(navs.length > 0, `${timeline} has no <nav> outside <main> holding On this page`);
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(wanted)),
    `no On this page <nav> on ${timeline} holds exactly the links ${JSON.stringify(wanted)}; their links are ${JSON.stringify(navs)}`,
  );
});

test("AC90 each row of the front page's trace has a link whose text is exactly its change's title, to /timeline/#<change name>", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const figures = page.elements("figure", page.main()).filter((figure) => inRange(figure, glance));
  assert.ok(figures.length > 0, "At a glance holds no <figure>");
  const wanted = titles.map((change) => ({ to: `${timeline}#${change.name}`, text: change.title }));
  const found = figures.map((figure) =>
    page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ to: `${link.path}#${link.hash}`, text: page.text(link.element) })),
  );
  assert.ok(
    found.some((links) => JSON.stringify(links) === JSON.stringify(wanted)),
    `no <figure> in At a glance links, in order, to ${JSON.stringify(wanted)}; their links to the timeline are ${JSON.stringify(found)}`,
  );
});

test("AC90 the <h4>s under Each change on /answers/ read the titles of live-questions, release-files, parallel-acceptance-tests, audit-fix and npmrc-note, in order", async () => {
  const page = await open(answers);
  const each = page.elements("h3", page.main()).filter((h3) => page.text(h3) === "Each change");
  assert.equal(each.length, 1, `${answers} has ${each.length} <h3> Each change in <main>, not 1`);
  const range = page.section(each[0]);
  const got = page.all.filter((node) => node.type === "element" && node.tag === "h4" && inRange(node, range)).map((h4) => page.text(h4));
  const wanted = ["live-questions", "release-files", "parallel-acceptance-tests", "audit-fix", "npmrc-note"].map(titleOf);
  assert.deepEqual(got, wanted, `the <h4>s under Each change on ${answers}`);
});

// --- AC91: the note on the retro is gone ---

test("AC91 /answers/ has no <aside> between the <h2> Retro and the <h3> What went well", async () => {
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  const wentWell = headingNamed(page, "What went well", "h3", retro.index);
  const asides = page.elements("aside").filter((aside) => aside.index > retro.end && aside.index < wentWell.index);
  assert.deepEqual(asides.map((aside) => plain(page.text(aside))), [], "the <aside>s between Retro and What went well");
});

test("AC91 /answers/ holds neither Checked against the log nor Flight-propose's first code review passed too.", async () => {
  const text = plain((await open(answers)).text());
  const still = ["Checked against the log", "Flight-propose's first code review passed too."].filter((phrase) => text.includes(phrase));
  assert.deepEqual(still, [], `${answers} still holds`);
});

// --- AC92 to AC94: the concept pages ---

test("AC92 /concepts/event-log/ links to the release of v0.7.0 and the data's last event, says v0.8.0 adds changes the data does not cover, and drops v0.5.0 and v0.5.1", async () => {
  const path = "/concepts/event-log/";
  const page = await open(path);
  const links = page.siteLinks().filter((link) => link.path === timeline);
  const release = "bcd03a6e2a5e4d7eb46ec90403f269fb";
  assert.ok(
    links.some((link) => link.hash === release && plain(page.text(link.element)) === "release of v0.7.0"),
    `${path} has no link whose text is "release of v0.7.0" to ${timeline}#${release}; its links to the timeline: ` +
      JSON.stringify(links.map((link) => ({ hash: link.hash, text: page.text(link.element) }))),
  );
  const last = "85f372133bab426aa2182d2367b5d2d2";
  assert.ok(links.some((link) => link.hash === last), `${path} does not link to the data's last event, ${timeline}#${last}`);
  const text = plain(page.text());
  const sentence = "Flight Recorder has since released v0.8.0, which adds changes this data does not cover.";
  assert.ok(text.includes(sentence), `${path} does not hold: ${sentence}`);
  const still = ["release of v0.5.0", "v0.5.1, which this data does not cover"].filter((phrase) => text.includes(phrase));
  assert.deepEqual(still, [], `${path} still holds`);
});

test("AC93 /concepts/pull-request-record/ holds The sixteen deliveries in the published data, not The seven deliveries", async () => {
  const path = "/concepts/pull-request-record/";
  const text = plain((await open(path)).text());
  assert.ok(text.includes("The sixteen deliveries in the published data"), `${path} does not hold: The sixteen deliveries in the published data`);
  assert.ok(!text.includes("The seven deliveries"), `${path} still holds: The seven deliveries`);
});

test("AC93 /concepts/pull-request-record/'s table has sixteen body rows, in order, each with its change's name, pull request and first event", async () => {
  const path = "/concepts/pull-request-record/";
  const events = readEvents();
  const wanted = titles.map((change) => ({ ...change, first: events.find((event) => event.change === change.name)?.id }));
  const absent = wanted.filter((change) => !change.first).map((change) => change.name);
  assert.deepEqual(absent, [], "changes with no event in data/events.jsonl");
  const page = await open(path);
  const tables = page.elements("table", page.main());
  assert.ok(tables.length > 0, `${path} has no table in <main>`);
  const reasons = [];
  for (const [t, table] of tables.entries()) {
    const rows = bodyRows(page, table);
    const problems = [];
    if (rows.length !== wanted.length) problems.push(`it has ${rows.length} body rows, not ${wanted.length}`);
    else {
      wanted.forEach((change, r) => {
        const row = rows[r];
        if (!namesDelivery(page.text(row), change.name)) problems.push(`row ${r + 1} does not hold ${change.name}`);
        const outside = page.links(row).filter((link) => link.url).map((link) => link.url.href.replace(/\/$/, ""));
        if (!outside.includes(change.pullRequest)) problems.push(`row ${r + 1} does not link to ${change.pullRequest}`);
        if (!timelineIds(page, row).has(change.first)) problems.push(`row ${r + 1} does not link to ${timeline}#${change.first}`);
      });
    }
    if (problems.length === 0) return;
    reasons.push(`table ${t + 1}: ${problems.join("; ")}`);
  }
  assert.fail(`no table on ${path} holds the sixteen deliveries as AC93 asks:\n${reasons.join("\n")}`);
});

test("AC94 /concepts/escalations/ says the published data holds six escalations, not four, and links to each and to the owner's first answer after it", async () => {
  const path = "/concepts/escalations/";
  const escalations = readEvents()
    .filter((event) => event.type === "orc.run.escalated.v1")
    .map((event) => event.id);
  assert.equal(escalations.length, 6, "the number of orc.run.escalated.v1 events in data/events.jsonl");
  const page = await open(path);
  const text = plain(page.text());
  assert.ok(text.includes("The published data holds six escalations"), `${path} does not hold: The published data holds six escalations`);
  assert.ok(!text.includes("four escalations"), `${path} still holds: four escalations`);
  const firstAnswers = [
    "93afe46694e74c95b20c0d028150ec62",
    "9b972ead2772486a863b4e0d43e30ce2",
    "b71c0b5b36184606a08dc7af45930f3e",
    "18ca6fc0e7f540d9abe4262eeb8cc61e",
    "fe98f351a7124abd95db2ec9ffb283da",
    "8a4a60ed5c8248cfa73257ad9dbc8483",
  ];
  const linked = timelineIds(page);
  const missing = [...escalations, ...firstAnswers].filter((id) => !linked.has(id));
  assert.deepEqual(missing.map((id) => `${timeline}#${id}`), [], `links ${path} does not have`);
});

// --- AC95: the timeline and the front page still hold, against the new export ---

test("AC95 each of the 559 events appears exactly once on /timeline/, in its delivery's section, in the file's order, with its time, type and data", async () => {
  assertNewExport();
  const events = readEvents();
  assert.equal(events.length, eventCount, "the number of events in data/events.jsonl");
  const page = await open(timeline);
  const sections = timelineSections(page);
  const problems = [];
  let previous = -1;
  for (const event of events) {
    const elements = page.byId(event.id);
    if (elements.length !== 1) {
      problems.push(`${event.id}: ${elements.length} elements have this id, not 1`);
      continue;
    }
    const [element] = elements;
    const section = sections.find((candidate) => element.index > candidate.from && element.index <= candidate.to);
    if (!section) problems.push(`${event.id}: not inside any section of the timeline`);
    else {
      if (!section.links.has(event.pull_request)) problems.push(`${event.id}: in the section ${section.heading}, which does not link to ${event.pull_request}`);
      if (event.change !== null && section.id !== event.change) problems.push(`${event.id}: in the section ${section.heading} (id ${section.id}), not ${event.change}'s`);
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

test("AC95 /timeline/ has no Not linked to a delivery section", async () => {
  assertNewExport();
  const page = await open(timeline);
  const headings = page.elements(undefined, page.main()).filter((element) => Page.level(element) > 0).map((element) => plain(page.text(element)));
  const found = headings.filter((heading) => heading.includes("Not linked to a delivery"));
  assert.deepEqual(found, [], `headings on ${timeline} naming a section Not linked to a delivery`);
});

test("AC95 every link on any page to /timeline/#<id> lands on an element of /timeline/ whose id is <id>", async () => {
  assertNewExport();
  const page = await open(timeline);
  const links = builtPages().flatMap(({ path, page: built }) =>
    built
      .siteLinks()
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ from: path, id: link.hash })),
  );
  assert.ok(links.length > 0, "no page links to /timeline/#<id>");
  const broken = links.filter((link) => page.byId(link.id).length === 0).map((link) => `${link.from} -> #${link.id}`);
  assert.deepEqual(broken, [], "links to the timeline that land on no element");
});

test("AC95 the front page's five numbers are the counts of data/events.jsonl as AC26 defines them", async () => {
  assertNewExport();
  const events = readEvents();
  const count = (type) => events.filter((event) => event.type === type).length;
  // Each item reads its number, its label and its caption (AC100 of docs/specs/orc-factory-first.md).
  const wanted = [
    `${new Set(events.map((event) => event.delivery).filter((delivery) => delivery !== null)).size} deliveries changes taken from request to release`,
    `${events.length} events steps recorded in the event log`,
    `${count("orc.review.recorded.v1")} review rounds reviews of a spec or of code by a model from another vendor`,
    `${count("orc.run.escalated.v1")} escalations times the factory stopped to ask the owner`,
    `${count("orc.friction.noted.v1")} friction notes problems the owner noted for Flight Recorder to find`,
  ];
  const page = await open("/");
  const lists = page.elements(undefined, page.main()).filter((element) => element.tag === "ul" || element.tag === "ol");
  const read = lists.map((list) => list.children.filter((child) => child.tag === "li").map((item) => page.text(item)));
  assert.ok(
    read.some((items) => JSON.stringify(items) === JSON.stringify(wanted)),
    `the front page holds no list reading ${JSON.stringify(wanted)}; its lists read ${JSON.stringify(read.filter((items) => items.length === 5))}`,
  );
});

// --- AC96: /answers/ still holds, against the new answers file ---

test("AC96 /answers/'s On this page list is still Overview, Answers, the five questions, Retro, What went well, Causes and Each change", async () => {
  assertNewAnswers();
  const file = approved();
  const page = await open(answers);
  const wanted = ["Answers", ...file.answers.map((answer) => plain(answer.question)), "Retro", "What went well", "Causes", "Each change"];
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

test("AC96 /answers/ shows the new file's five answers, each under its question, with exactly its cites linked to their hrefs", async () => {
  assertNewAnswers();
  const file = approved();
  const page = await open(answers);
  const section = page.section(headingNamed(page, "Answers", "h2"));
  const questions = elementsIn(page, section, "h3");
  assert.equal(file.answers.length, 5, "the number of answers in the file");
  assert.equal(questions.length, file.answers.length, "the number of <h3>s under Answers");
  const wantedLinks = await Promise.all(file.answers.map((answer) => citedLinks(answer.text, answer.cites)));
  file.answers.forEach((answer, i) => {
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

test("AC96 /answers/ shows the new retro's went-well items and causes as the file holds them, in order, with each cause's counts and every cite linked", async () => {
  assertNewAnswers();
  const file = approved();
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  for (const [heading, items] of [
    ["What went well", file.retro.wentWell],
    ["Causes", file.retro.causes],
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

test("AC96 under Each change, each of the new file's changes has its titled <h4>, accepted time, counts, notes and table, each linked to its event", async () => {
  assertNewAnswers();
  const file = approved();
  const page = await open(answers);
  const retro = headingNamed(page, "Retro", "h2");
  const each = headingNamed(page, "Each change", "h3", retro.index);
  const headings = elementsIn(page, page.section(each), "h4");
  const changes = file.retro.changes;
  assert.deepEqual(
    headings.map((heading) => plain(page.text(heading))),
    changes.map((change) => titleOf(change.change)),
    "the <h4>s under Each change: the titles of the file's changes, in order",
  );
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
    const rows = bodyRows(page, table);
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

// --- AC97: the live routes, with v0.8.0's core ---

/** Fail plainly unless the installed @flight/core is v0.8.0. */
function assertCore() {
  const file = resolve(root, "node_modules/@flight/core/package.json");
  assert.ok(existsSync(file), "@flight/core is not installed in node_modules/");
  assert.equal(JSON.parse(readFileSync(file, "utf8")).version, "0.8.0", "the installed @flight/core's version");
}

/** An event whose time no other event shares, so a find_events call between its time and a second later returns it alone. */
function lonelyEvent() {
  const events = readEvents();
  const times = new Map();
  for (const event of events) times.set(event.time, (times.get(event.time) ?? 0) + 1);
  const event = events.find((candidate) => times.get(candidate.time) === 1);
  assert.ok(event, "data/events.jsonl has no event with a time of its own");
  return event;
}

const answerText = "The published data starts with one agent run, which this answer cites.";

test("AC97 with v0.8.0's core, an ask whose recorded answer cites an event a tool returned answers 200 with it, every request going to the gateway as configured", limit, async () => {
  assertCore();
  const event = lonelyEvent();
  await withLiveSite(async (site) => {
    site.verify = true;
    const until = new Date(Date.parse(event.time) + 1000).toISOString();
    site.gateway.queue(
      toolCall("find_events", { since: event.time, until }, { input_tokens: 2400, output_tokens: 80 }),
      toolCall("answer", { kind: "answer", text: answerText, cites: [event.id] }, { input_tokens: 3100, output_tokens: 120 }),
    );
    const answer = await ask(site, { question: "What is the first thing the published data records?", token: TOKEN });
    assert.equal(answer.status, 200, `POST /api/live/ask answered ${described(answer)}`);
    assert.equal(answer.type, "application/json", `POST /api/live/ask answered ${described(answer)}`);
    assert.deepEqual(answer.json, { kind: "answer", text: answerText, cites: [event.id], cached: false }, "POST /api/live/ask's body");
    const requests = site.gateway.requests;
    assert.ok(requests.length > 0, "the fake gateway got no request");
    requests.forEach((request, i) => {
      const where = `the fake gateway's request ${i + 1} of ${requests.length}`;
      assert.equal(request.method, "POST", `${where}'s method`);
      assert.equal(request.path, "/gateway/v1/messages", `${where} went to ${request.url}, not <AI_GATEWAY_URL>/v1/messages`);
      assert.equal(request.body?.model, MODEL, `${where}'s JSON model`);
    });
  });
});

/** Read an NDJSON body line by line. */
function lines(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  return async function next() {
    for (;;) {
      const end = buffer.indexOf("\n");
      if (end >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        if (line.trim() === "") continue;
        return line;
      }
      const { done, value } = await reader.read();
      if (done) {
        const rest = buffer.trim();
        buffer = "";
        return rest === "" ? null : rest;
      }
      buffer += decoder.decode(value, { stream: true });
    }
  };
}

test("AC97 with v0.8.0's core, POST /api/live/retro streams facts, request, retro, request and done, with the recorded retro taken from the new answers file", limit, async () => {
  assertCore();
  const prepared = approved().retro;
  const item = (entry) => ({ text: entry.text, cites: entry.cites.map((cite) => cite.id) });
  const reply = { kind: "retro", causes: prepared.causes.map(item), went_well: prepared.wentWell.map(item) };
  const proposal = {
    kind: "proposal",
    title: "Review the plan before the first build",
    problem: "Builds went back for another round after the code review in several changes.",
    change: "Ask the reviewer to read the plan before the first build starts, so fewer builds go back.",
    cites: [reply.causes[0].cites[0]],
  };
  await withLiveSite(async (site) => {
    site.verify = true;
    site.gateway.queue(
      toolCall("answer", reply, { input_tokens: 40_000, output_tokens: 900 }),
      textReply(JSON.stringify(proposal), { input_tokens: 5000, output_tokens: 300 }),
    );
    const response = await fetch(`${site.address}/api/live/retro`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: TOKEN }),
      signal: AbortSignal.timeout(5 * 60_000),
    });
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (response.status !== 200 || type !== "application/x-ndjson") {
      const text = await response.text();
      assert.fail(`POST /api/live/retro answered ${response.status} ${type || "(no content-type)"}, not 200 application/x-ndjson: ${text.slice(0, 600)}`);
    }
    const next = lines(response);
    const received = [];
    for (let line = await next(); line !== null; line = await next()) received.push(line);
    const parsed = received.map((line, i) => {
      try {
        return JSON.parse(line);
      } catch {
        assert.fail(`line ${i + 1} of the stream is not JSON: ${line.slice(0, 300)}`);
      }
    });
    const kinds = parsed.map((line) => (line.kind === "request" ? `request ${line.purpose}` : line.kind));
    assert.deepEqual(kinds, ["facts", "request retro", "retro", "request proposal", "done"], "the stream's lines, in order");
    assert.equal(parsed[2].result?.ok, true, `the retro line's result.ok: ${received[2].slice(0, 600)}`);
    assert.ok(parsed[4].proposal !== null && typeof parsed[4].proposal === "object", `the done line has no proposal: ${received[4].slice(0, 600)}`);
  });
});
