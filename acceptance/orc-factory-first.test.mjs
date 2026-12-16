// The Orc Factory first: the front page's text, overview, numbers and cards, the two-group menu and each page's place in
// it, the Architecture page's text, table and marks, and the guide in AGENTS.md, fetched from the site served locally
// (and, for AC108's GitHub rule, read from dist/; for AC107, read from AGENTS.md).
// AC98 to AC109 of docs/specs/orc-factory-first.md.
//
// Text is read as a visitor sees it: entities decoded and whitespace collapsed. Where a criterion reads text that runs
// across elements, every element starts and ends a word except an inline one (such as <span>, <strong> or a link in
// a sentence); a link styled as a button (Starlight's `sl-link-button`) is a box of its own, so it starts and ends a
// word too. Curly quotes are made straight before text is compared.
//
// Starlight puts an anchor link (`Section titled ...`, to `#<id>`) after each Markdown heading; those links are
// Starlight's, not the page's, so AC104 and AC106 leave them out.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { readEvents, root } from "./events.mjs";
import { concepts, deliveries, menu, repository, stories, timeline } from "./expected.mjs";
import { collapse, pagePath, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

const architecture = "/architecture/";
const terms = "/terms/";
const answers = "/answers/";
const profile = "https://github.com/richardkdrew";

// --- What the spec's Approach gives ---

/** AC98: the front page's text from the end of its <h1> to its first <h2>, whitespace collapsed. */
const frontText =
  "The Orc Factory is an agent orchestration factory: it builds software with AI agents. Agents are fast, but they can " +
  "get things wrong, or build something nobody needed. So the factory is designed around two questions: is this the " +
  "right thing to build, and is it built right? A program called orc takes each change through the same steps in " +
  "order: spec, tests, build, review, preview and release. An AI agent does the thinking at each step, and its work is " +
  "checked before the next step starts. To build the right thing, each change starts from a written spec that the " +
  "owner approves. It ends with the owner trying the result and deciding when it ships. To build it right, the tests " +
  "are written before the code, and the build cannot change them. A model from a different vendor then reviews the " +
  "work by trying to break it. Between those gates the factory runs on its own. Today, the owner holds the gates and " +
  "answers every question the factory stops to ask. A small change already needs only the owner's acceptance. Next, " +
  "the concierge, an agent that works for the owner, will make many of those decisions itself, with each one recorded " +
  "and measured. Flight Recorder is how the factory improves. It reads the record of every run, finds where the " +
  "factory struggled, and proposes fixes that go back through the factory. The Orc Factory built Flight Recorder, and " +
  "this site is the record of that work: ask it about a real build. Ask about a real build How the factory works";

/** AC98's links, in order: each link's text and where it goes. */
const frontLinks = [
  { text: "The Orc Factory", to: "/terms/#factory" },
  { text: "AI agents", to: "/terms/#agent" },
  { text: "orc", to: "/terms/#orc" },
  { text: "change", to: "/terms/#change" },
  { text: "spec", to: "/terms/#spec" },
  { text: "owner", to: "/terms/#owner" },
  { text: "gates", to: "/terms/#gate" },
  { text: "concierge", to: "/terms/#concierge" },
  { text: "Flight Recorder", to: "/terms/#flight-recorder" },
  { text: "record", to: "/terms/#event-log" },
  { text: "Ask about a real build", to: "/live/" },
  { text: "How the factory works", to: architecture },
];

/** AC99: AC80's table of overview parts, with `The factory` now `The Orc Factory`. */
const overviewParts = [
  { name: "The owner", link: "/terms/#owner" },
  { name: "The Orc Factory", link: "/terms/#factory" },
  { name: "The pull request", link: "/concepts/pull-request-record/" },
  { name: "The event log", link: "/terms/#event-log" },
  { name: "Flight Recorder", link: "/terms/#flight-recorder" },
  { name: "This site", link: null },
];

/** AC99: AC80's table of overview arrows, with `The factory` now `The Orc Factory`. */
const overviewArrows = [
  { from: "The owner", to: "The Orc Factory", label: "asks · approves" },
  { from: "The Orc Factory", to: "The pull request", label: "opens" },
  { from: "The Orc Factory", to: "The event log", label: "every step" },
  { from: "The event log", to: "Flight Recorder", label: "read by" },
  { from: "Flight Recorder", to: "The owner", label: "proposes fixes" },
  { from: "Flight Recorder", to: "This site", label: "exports" },
];

/** AC100 (and AC78): each figure's label, the term its label links to, and its caption. */
const figures = [
  { label: "deliveries", term: "/terms/#change", caption: "changes taken from request to release" },
  { label: "events", term: "/terms/#event-log", caption: "steps recorded in the event log" },
  { label: "review rounds", term: "/terms/#review-round", caption: "reviews of a spec or of code by a model from another vendor" },
  { label: "escalations", term: "/terms/#escalation", caption: "times the factory stopped to ask the owner" },
  { label: "friction notes", term: "/terms/#friction-note", caption: "problems the owner noted for Flight Recorder to find" },
];

/** AC102: the group labels and pages of the sidebar, in order, as one list, nested groups' labels included. */
const sidebarOrder = menu.flatMap((group) => [
  group.label,
  ...group.items.flatMap((item) => (typeof item === "string" ? [item] : [item.label, ...item.pages])),
]);
const menuLabels = new Set(sidebarOrder.filter((entry) => !entry.startsWith("/")));
const menuPages = menu.flatMap((group) => group.pages);

/** AC102: the three pages whose sidebar label is not their title. */
const ownLabels = [
  { path: "/live/", label: "Ask a question" },
  { path: "/concepts/frozen-tests/", label: "Tests frozen before the build" },
  { path: "/live/paid-for/", label: "What live questions cost" },
];

/** AC103: each of the 18 pages, with its top group's label and its place among the group's pages. */
const placed = menu.flatMap((group) =>
  group.pages.map((path, i) => ({ path, group: group.label, place: `${i + 1} of ${group.pages.length}` })),
);

/** AC105: /architecture/'s description, and its Markdown text before the diagram. */
const architectureDescription = "The Orc Factory has two kinds of part: programs and agents.";
const architectureIntro =
  "Programs do the same thing every time and decide what happens next. Agents reason, and each works on one step only.";

/** AC105: the Approach's table of marks: each part's name, mark, and what it runs on. */
const marks = [
  ["The owner", "Gate", ""],
  ["The concierge", "Agent", "Claude Code, Claude Opus"],
  ["orc", "Program", "The owner's Mac"],
  ["Design agent", "Agent", "Claude Code, Claude Opus"],
  ["Test agent", "Agent", "Claude Code, Claude Opus"],
  ["Engineering agent", "Agent", "Claude Code, Claude Opus"],
  ["Spec review agent", "Agent", "Codex, GPT-6 Luna"],
  ["Code review agent", "Agent", "Codex, GPT-6 Luna"],
  ["GitHub pull request and CI", "Program", "GitHub Actions"],
  ["Event log", "Data", "SQLite"],
  ["Flight Recorder export", "Program", "TypeScript"],
  ["This site", "Program", "Cloudflare Worker"],
  ["AI Gateway", "Program", "Cloudflare"],
].map(([name, mark, runsOn]) => ({ name, text: collapse(`${name} ${mark} ${runsOn}`) }));

/** AC106: the Approach's architecture text, from `## How a change moves` to its end, as Markdown. */
const architectureMarkdown = `## How a change moves

| Step | Done by | Kind | Runs on |
|---|---|---|---|
| Request | The concierge, helping the owner | Agent | Claude Code, Claude Opus |
| Spec | Design agent | Agent | Claude Code, Claude Opus |
| Spec review | Spec review agent | Agent | Codex, GPT-6 Luna |
| Approve | The owner | Gate | |
| Tests | Test agent, then orc freezes them | Agent, then program | Claude Code, Claude Opus |
| Build | Engineering agent, up to 3 attempts, then the owner decides | Agent | Claude Code, Claude Opus |
| Checks | CI | Program | GitHub Actions |
| Code review | Code review agent, up to 3 rounds, or 2 for a small change, then the owner decides | Agent | Codex, GPT-6 Luna |
| Preview | orc | Program | The owner's Mac, or Cloudflare |
| Accept | The owner; orc merges | Gate | GitHub |
| Release | The owner; orc tags it, CI deploys | Gate | GitHub |

orc is a Python program that runs on the owner's Mac.
It gives each agent only the access its step needs, and records every step in one event log, a SQLite database.
The concierge helps the owner decide but cannot start other agents.
Today it recommends and the owner decides.
In the next phase it makes many of those decisions itself, and each one is recorded and measured.

## Decisions behind it

- **Tests come first, and are frozen.** The build is judged against tests it cannot edit. The cost: a wrong test stops the build until the owner fixes it.
- **A reviewer from another vendor.** A model rarely catches its own vendor's blind spots. The cost: two vendors' usage limits; when the reviewers' vendor runs out, the review falls back to the builders' vendor.
- **Reviews that break the code on purpose.** The reviewer plants faults and the tests must catch them, so weak tests show up before the merge.
- **The pull request is the record.** The spec, tests, reviews and the owner's decisions all live on one pull request.
- **One event log for every run.** Every step of every change is an event, and this log is what Flight Recorder reads.
- **Evals choose each step's harness and model.** A step changes model only when an eval shows the new one does better.

## Flight Recorder and this site

Flight Recorder is TypeScript: a core that runs anywhere, shared by a command line tool and this site's Worker.
The command line tool reads the event log without changing it.
Its answers, including the prepared answers on this site, come from Claude Sonnet 5.5 through the Anthropic API.
Code counts the facts; the model only explains what they mean.

The site is Astro Starlight, served by a Cloudflare Worker.
Live questions run in the Worker on Claude Haiku 5.5, a smaller model, through Cloudflare AI Gateway, which caches repeated questions.
Events live in a Durable Object's SQLite database; spending is tracked in D1.

## Controls

- **Cost:** live questions are capped at $0.50 a day, the site's Anthropic workspace at $16 a month, and each visitor at 10 questions or retros an hour.
- **Abuse:** Cloudflare Turnstile checks that each question comes from a person.
- **Secrets:** the site's API key lives only in Cloudflare's secret store, never in a repository.
- **Private data:** the published record holds only Flight Recorder's own events, with paths and personal details filtered out of the notes, and the owner approves it before it goes out.

## Where the code is

Flight Recorder and this site are public on GitHub.
The Orc Factory is a personal setup for now, in a private repository.`;

const markdownLines = architectureMarkdown.split("\n");
const isRule = (line) => /^\|[-|\s]+\|$/.test(line);
const cellsOf = (line) => line.trim().slice(1, -1).split("|").map((cell) => cell.trim());

/** The architecture text as the page shows it: headings, cells, list items and paragraphs, bold marks dropped. */
const architectureText = collapse(
  markdownLines
    .filter((line) => !isRule(line))
    .map((line) => {
      if (line.startsWith("## ")) return line.slice(3);
      if (line.startsWith("|")) return cellsOf(line).filter(Boolean).join(" ");
      if (line.startsWith("- ")) return line.slice(2).replaceAll("**", "");
      return line;
    })
    .join(" "),
);
const architectureHeadings = markdownLines.filter((line) => line.startsWith("## ")).map((line) => line.slice(3));
const tableLines = markdownLines.filter((line) => line.startsWith("|") && !isRule(line));
const tableHeader = cellsOf(tableLines[0]);
const tableRows = tableLines.slice(1).map(cellsOf);

/** AC107: the Approach's guide text. */
const guideHeading = "## Who the site is for, and how it reads";
const guideText = `This site shows the Orc Factory, an agent orchestration factory, through the record of Flight Recorder, the tool that helps it improve.

Every visitor should leave knowing two things:
1. The Orc Factory delivers software through a deterministic pipeline, with an agent reasoning at each step and a focus on quality and validation; it runs on its own between the owner's gates. In phase 1, today, the owner holds the gates and answers the questions; in phase 2, the concierge makes many of those decisions itself, measurably.
2. Flight Recorder is how the factory improves: it tracks every run, finds problems and proposes fixes; in time, it will use the factory's evals to show whether a fix worked.

Each audience should find what it needs:
- Anyone can use the site unaided, and knows they are asking about real builds.
- Engineers see how quality is kept, both in what the factory produces and in how it produces it: each agent has its own job, each job's output is checked, and an overall view stops anything unneeded being built.
- Architects find the technical architecture: the parts, what they run on, how they connect, and the decisions behind them.

How the site reads:
- Plain words, short sentences, one idea per paragraph.
- Concrete over general: name the gate, the agent, the number.
- No sentence that only repeats its heading.
- Use change names only on the timeline; elsewhere, use their titles.
- Say "the owner", never a name.
- Fewer words over more: a page grows only when what it adds is worth the reader's time.`;

/** AC109: the full diagram's parts (AC66) and arrows (AC73), as AC81 checks them. */
const archParts = [
  { name: "The owner", link: "/concepts/stages-and-gates/" },
  { name: "The concierge", link: null },
  { name: "orc", link: "/concepts/escalations/" },
  { name: "Design agent", link: "/concepts/different-vendors/" },
  { name: "Test agent", link: "/concepts/frozen-tests/" },
  { name: "Engineering agent", link: "/concepts/different-vendors/" },
  { name: "Spec review agent", link: "/concepts/different-vendors/" },
  { name: "Code review agent", link: "/concepts/breaking-reviews/" },
  { name: "GitHub pull request and CI", link: "/concepts/pull-request-record/" },
  { name: "Event log", link: "/concepts/event-log/" },
  { name: "Flight Recorder export", link: "/concepts/event-log/" },
  { name: "This site", link: null },
  { name: "AI Gateway", link: null },
];
const archArrows = [
  { from: "The owner", to: "The concierge", label: "asks" },
  { from: "The concierge", to: "orc", label: "runs" },
  { from: "orc", to: "Design agent", label: "starts" },
  { from: "Design agent", to: "Test agent", label: "spec" },
  { from: "Test agent", to: "Engineering agent", label: "tests" },
  { from: "Engineering agent", to: "GitHub pull request and CI", label: "code" },
  { from: "Spec review agent", to: "Design agent", label: "reviews" },
  { from: "Code review agent", to: "Engineering agent", label: "reviews" },
  { from: "GitHub pull request and CI", to: "orc", label: "checks" },
  { from: "orc", to: "Event log", label: "every step" },
  { from: "Event log", to: "Flight Recorder export", label: "exports" },
  { from: "Flight Recorder export", to: "This site", label: "built from" },
  { from: "This site", to: "AI Gateway", label: "live questions" },
  { from: "orc", to: "The owner", label: "approve · judge · release" },
];
const gates = "approve · judge · release";

/** The trace's kinds (AC27): each event type's key; any other type is `other`. */
const kindKeys = {
  "orc.agent.finished.v1": "agent",
  "orc.command.finished.v1": "command",
  "orc.checks.recorded.v1": "checks",
  "orc.review.recorded.v1": "review",
  "orc.owner.decided.v1": "owner",
  "orc.owner.judged.v1": "owner",
  "orc.run.escalated.v1": "escalation",
  "orc.friction.noted.v1": "friction",
};
const legend = ["Agent run", "Command", "Checks", "Review", "Owner", "Escalation", "Friction note"];

/** The stories' status labels (AC28, AC44). */
const statuses = {
  "/stories/the-proposal-that-was-built/": "Fixed",
  "/stories/the-file-the-harness-would-not-write/": "Fixed",
  "/stories/guessed-event-values/": "Fixed",
  "/stories/adrs-that-piled-up/": "Fixed",
};
const statusLabels = ["Fixed", "Partly fixed", "Open"];

// --- The site ---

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

/** Whether `text` holds `phrase` as whole words, matching case. */
function holds(text, phrase) {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(phrase)}($|[^A-Za-z0-9])`).test(text);
}

/** Whether `text` names a part: its name as whole words in any case, allowing a plural or possessive ending. */
function names(text, name) {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(name)}(s|'s)?($|[^A-Za-z0-9])`, "i").test(straight(text));
}

const INLINE = new Set(
  "a abbr b bdi bdo cite code data del dfn em i ins kbd mark q s samp small span strong sub sup time u var".split(" "),
);

/** Whether an element runs on with the text around it: an inline one, but not a link styled as a button. */
function inline(node) {
  if (!INLINE.has(node.tag)) return false;
  return !(node.tag === "a" && (node.attrs.class ?? "").split(/\s+/).includes("sl-link-button"));
}

/** The text of the nodes numbered `from` to `to`, whitespace collapsed, with every element but an inline one starting
 * and ending a word; nodes inside an element `skip` picks are left out. */
function words(page, from, to, skip = () => false) {
  const ends = new Set();
  let text = "";
  for (let i = from; i <= to && i < page.all.length; i += 1) {
    const node = page.all[i];
    if (ends.has(i)) text += " ";
    if (node.type === "text") text += node.text;
    else if (skip(node)) {
      text += " ";
      i = node.end;
      continue;
    } else if (!inline(node)) {
      text += " ";
      ends.add(node.end + 1);
    }
  }
  return collapse(text);
}

const wordsOf = (page, node) => words(page, node.index, node.end);

const inRange = (node, range) => node.index >= range.from && node.index <= range.to;

const classes = (node) => (node.attrs?.class ?? "").split(/\s+/).filter(Boolean);

/** Whether a node is one of Starlight's anchor links after a heading: an `<a>` to `#<id>` of a heading on the page. */
function anchorLink(page) {
  const headingIds = new Set(
    page
      .elements()
      .filter((element) => /^h[1-6]$/.test(element.tag) && element.attrs.id)
      .map((element) => element.attrs.id),
  );
  return (node) => {
    if (node.type !== "element" || node.tag !== "a") return false;
    const href = (node.attrs.href ?? "").trim();
    return classes(node).includes("sl-anchor-link") || (href.startsWith("#") && headingIds.has(decodeURIComponent(href.slice(1))));
  };
}

/** The front page's <h2> with this text, and the first and last node of its section. */
function frontSection(page, title) {
  const found = page.elements("h2").filter((element) => page.text(element) === title);
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.equal(found.length, 1, `the front page has ${found.length} <h2> ${title}, not 1; its <h2>s are ${JSON.stringify(seen)}`);
  const [heading] = found;
  return { heading, ...page.section(heading) };
}

/** Where an element's href (or xlink:href) leads: `{ path, hash }` on the site, or null for another site or none. */
function target(page, element) {
  const href = (element.attrs.href ?? element.attrs["xlink:href"] ?? "").trim();
  if (!href) return null;
  let url;
  try {
    url = new URL(href, page.url);
  } catch {
    return null;
  }
  if (url.origin !== new URL(page.url).origin) return null;
  return { path: pagePath(url.pathname), hash: decodeURIComponent(url.hash.slice(1)) };
}

/** An element's address as the tests compare it: `/path/#hash` on the site, or the href as written elsewhere. */
function address(page, element) {
  const to = target(page, element);
  if (to) return `${to.path}${to.hash ? `#${to.hash}` : ""}`;
  return (element.attrs.href ?? element.attrs["xlink:href"] ?? "").trim();
}

/** Whether every one of `left` can be paired with a different one of `right` it fits: a small bipartite matching. */
function pairs(left, right, fits) {
  const owner = new Array(right.length).fill(-1);
  const place = (i, seen) => {
    for (let j = 0; j < right.length; j += 1) {
      if (seen.has(j) || !fits(left[i], right[j])) continue;
      seen.add(j);
      if (owner[j] === -1 || place(owner[j], seen)) {
        owner[j] = i;
        return true;
      }
    }
    return false;
  };
  return left.every((_, i) => place(i, new Set()));
}

/** The <figure>s inside the range that hold exactly one <svg>. */
function figuresWithOneSvg(page, range) {
  return page.all.filter(
    (node) => node.type === "element" && node.tag === "figure" && inRange(node, range) && page.elements("svg", node).length === 1,
  );
}

/** Why an <svg> breaks the diagrams' rules (a <title>; no image, foreignObject, script or style; no colour attribute;
 * no address off the site), or an empty list. */
function svgRules(page, svg) {
  const problems = [];
  const inside = page.elements(undefined, svg);
  if (!inside.some((element) => element.tag === "title")) problems.push("it has no <title>");
  for (const element of inside) {
    if (["image", "foreignobject", "script", "style"].includes(element.tag)) problems.push(`it holds a <${element.tag}>`);
    for (const name of ["fill", "stroke", "color", "style"]) {
      if (name in element.attrs) problems.push(`<${element.tag}> has a ${name} attribute (${JSON.stringify(element.attrs[name])})`);
    }
    for (const name of ["href", "xlink:href"]) {
      if (!(name in element.attrs)) continue;
      const href = element.attrs[name].trim();
      const onSite = href.startsWith("#") || (!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(href) && !href.startsWith("//") && href !== "");
      if (!onSite) problems.push(`<${element.tag}> has ${name}=${JSON.stringify(href)}, not a path on the site or a # fragment`);
    }
  }
  return problems;
}

/** Why an <svg>'s <a>s are not exactly one per part with an address, holding its name and linking to it (with its
 * fragment, if it has one), or an empty list. */
function svgLinks(page, svg, parts) {
  const linked = parts.filter((part) => part.link);
  const anchors = page.elements("a", svg).map((element) => ({ text: wordsOf(page, element), to: address(page, element) }));
  const fits = (anchor, part) => holds(anchor.text, part.name) && anchor.to === part.link;
  if (anchors.length === linked.length && pairs(linked, anchors, (part, anchor) => fits(anchor, part))) return [];
  return [
    `its <svg>'s <a> elements are not exactly one for each part with an address, holding its name and linking to it: ` +
      `it has ${anchors.length} (${JSON.stringify(anchors)}), and should have ${linked.length}: ` +
      JSON.stringify(linked.map((part) => `${part.name} → ${part.link}`)),
  ];
}

/** The elements of an <svg> with a data-from, each as [data-from, data-to, text], against the wanted arrows. */
function svgArrows(page, svg, arrows) {
  const found = page
    .elements(undefined, svg)
    .filter((element) => "data-from" in element.attrs)
    .map((element) => ({ from: element.attrs["data-from"], to: element.attrs["data-to"] ?? null, label: wordsOf(page, element) }));
  const key = (arrow) => JSON.stringify([arrow.from, arrow.to, arrow.label]);
  const wanted = arrows.map(key).sort();
  const got = found.map(key).sort();
  return {
    count: found.length,
    missing: wanted.filter((arrow) => !got.includes(arrow)),
    extra: got.filter((arrow, i) => !wanted.includes(arrow) || got.indexOf(arrow) !== i),
  };
}

/** The text inside <main> before the page's <h1>. */
function beforeTitle(page) {
  const main = page.main();
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, main), `${new URL(page.url).pathname} has no <h1> inside <main>`);
  return page.rangeText(main.index + 1, h1.index - 1);
}

/** The words in a text that hold a digit. */
const digits = (text) => [...text.matchAll(/[^\s]*[0-9][^\s]*/g)].map((match) => match[0]);

/** The record's five numbers, counted as AC26 defines them, in the figures' order. */
function counts() {
  const events = readEvents();
  const count = (type) => events.filter((event) => event.type === type).length;
  return [
    new Set(events.map((event) => event.delivery).filter((delivery) => delivery !== null)).size,
    events.length,
    count("orc.review.recorded.v1"),
    count("orc.run.escalated.v1"),
    count("orc.friction.noted.v1"),
  ];
}

/** AC100: the five items' text, each `<n> <label> <caption>`. */
const numberItems = () => counts().map((n, i) => `${n} ${figures[i].label} ${figures[i].caption}`);

/** The lists in a range of the page whose items' text reads `wanted`, with their items. */
function listsReading(page, range, wanted) {
  return page.all
    .filter((node) => node.type === "element" && (node.tag === "ul" || node.tag === "ol") && inRange(node, range))
    .map((list) => ({ list, items: list.children.filter((child) => child.tag === "li") }))
    .filter(({ items }) => JSON.stringify(items.map((item) => page.text(item))) === JSON.stringify(wanted));
}

/** The text of the nodes inside `node` that are not inside any <a>, whitespace collapsed. */
function textOutsideLinks(page, node) {
  return words(page, node.index + 1, node.end, (inner) => inner.type === "element" && inner.tag === "a");
}

/** Whether a page has Starlight's search, its theme selector and a Skip to content link to #_top, or why not. */
function starlightChrome(page, path) {
  const problems = [];
  if (page.elements("site-search").length === 0) problems.push(`${path} has no site-search element`);
  const selects = page.elements("starlight-theme-select").flatMap((element) => page.elements("select", element));
  const offers = selects.map((select) => page.elements("option", select).map((option) => page.text(option)));
  if (!offers.some((options) => ["Dark", "Light", "Auto"].every((option) => options.includes(option)))) {
    problems.push(`${path} has no starlight-theme-select whose <select> offers Dark, Light and Auto; it offers ${JSON.stringify(offers)}`);
  }
  if (!page.links().some((link) => link.href === "#_top" && page.text(link.element) === "Skip to content")) {
    problems.push(`${path} has no link Skip to content to #_top`);
  }
  if (!page.elements("h1").some((h1) => h1.attrs.id === "_top")) problems.push(`${path} has no <h1> whose id is _top`);
  return problems;
}

/** The sidebars of a page: its <nav>s outside <main>. */
function sidebarNavs(page) {
  const main = page.main();
  return page.elements("nav").filter((nav) => !page.inside(nav, main));
}

/** The group labels and the links to the menu's pages in a <nav>, in document order. */
function menuOrder(page, nav) {
  const found = [];
  for (let i = nav.index; i <= nav.end; i += 1) {
    const node = page.all[i];
    if (node.type === "text" && menuLabels.has(collapse(node.text))) found.push(collapse(node.text));
    if (node.type === "element" && node.tag === "a") {
      const to = target(page, node);
      if (to && !to.hash && menuPages.includes(to.path)) found.push(to.path);
      i = node.end;
    }
  }
  return found;
}

/** The page's sidebar: the <nav> outside <main> whose group labels and links read AC102's order, or null. */
function menuSidebar(page) {
  return sidebarNavs(page).find((nav) => JSON.stringify(menuOrder(page, nav)) === JSON.stringify(sidebarOrder)) ?? null;
}

// --- AC98: the front page's text ---

test("AC98 the front page's text from its <h1> to its first <h2> is the Approach's front-page text", async () => {
  const page = await open("/");
  const h1 = page.h1();
  assert.ok(h1 && page.text(h1) === "Flight Recorder", `the front page's <h1> is ${JSON.stringify(h1 ? page.text(h1) : null)}, not Flight Recorder`);
  const first = page.elements("h2")[0];
  assert.ok(first && first.index > h1.end, "the front page has no <h2> after its <h1>");
  assert.equal(
    straight(words(page, h1.end + 1, first.index - 1)),
    straight(frontText),
    "the front page's text from the end of its <h1> to the start of its first <h2>",
  );
});

test("AC98 the links between the front page's <h1> and its first <h2> are exactly the ten terms and the two buttons, in order", async () => {
  const page = await open("/");
  const h1 = page.h1();
  const first = page.elements("h2")[0];
  assert.ok(h1 && first && first.index > h1.end, "the front page has no <h1> followed by an <h2>");
  const links = page
    .links()
    .filter((link) => link.element.index > h1.end && link.element.index < first.index)
    .map((link) => ({ text: straight(wordsOf(page, link.element)), to: address(page, link.element) }));
  assert.deepEqual(links, frontLinks, "the links between the front page's <h1> and its first <h2>, in order");
});

// --- AC99: the overview ---

/** The one <figure> holding exactly one <svg> in the front page's How it fits together, and its <svg>. */
async function overview() {
  const page = await open("/");
  const section = frontSection(page, "How it fits together");
  const found = figuresWithOneSvg(page, section);
  assert.equal(found.length, 1, `How it fits together holds ${found.length} <figure>s holding exactly one <svg>, not 1`);
  return { page, svg: page.elements("svg", found[0])[0] };
}

test("AC99 the overview <svg> names its six parts, The Orc Factory among them, and links each part with an address, The Orc Factory to /terms/#factory", async () => {
  const { page, svg } = await overview();
  const problems = [];
  const text = wordsOf(page, svg);
  const missing = overviewParts.map((part) => part.name).filter((name) => !holds(text, name));
  if (missing.length) problems.push(`its text does not hold ${JSON.stringify(missing)}; it reads ${JSON.stringify(text)}`);
  problems.push(...svgLinks(page, svg, overviewParts));
  const orc = page.elements("a", svg).filter((a) => address(page, a) === "/terms/#factory").map((a) => wordsOf(page, a));
  if (!orc.some((anchorText) => holds(anchorText, "The Orc Factory"))) {
    problems.push(`no <a> in it to /terms/#factory holds The Orc Factory; those to /terms/#factory read ${JSON.stringify(orc)}`);
  }
  assert.deepEqual(problems, [], "the overview <svg> on the front page");
});

test("AC99 the overview <svg> has exactly the six arrows, the three naming the factory with The Orc Factory as their data-from or data-to", async () => {
  const { page, svg } = await overview();
  const { count, missing, extra } = svgArrows(page, svg, overviewArrows);
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `the elements with a data-from in the overview <svg>, as [data-from, data-to, text]: ${count} found, ${overviewArrows.length} wanted`,
  );
});

test("AC99 no element of the overview <svg> has The factory as its data-from or data-to", async () => {
  const { page, svg } = await overview();
  const old = page
    .elements(undefined, svg)
    .filter((element) => element.attrs["data-from"] === "The factory" || element.attrs["data-to"] === "The factory")
    .map((element) => `<${element.tag} data-from=${JSON.stringify(element.attrs["data-from"])} data-to=${JSON.stringify(element.attrs["data-to"])}>`);
  assert.deepEqual(old, [], "elements of the overview <svg> naming The factory");
});

// --- AC100: the numbers' captions ---

test("AC100 At a glance's list of the five numbers reads, item by item, each number, its label and its caption", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const wanted = numberItems();
  const found = listsReading(page, glance, wanted);
  const lists = page.all
    .filter((node) => node.type === "element" && (node.tag === "ul" || node.tag === "ol") && inRange(node, glance))
    .map((list) => list.children.filter((child) => child.tag === "li").map((item) => page.text(item)));
  assert.equal(
    found.length,
    1,
    `At a glance holds ${found.length} lists whose items read ${JSON.stringify(wanted)}, not 1; its lists read ${JSON.stringify(lists)}`,
  );
});

test("AC100 each of the five items links to /timeline/ and, by its label, to its term, with its caption in neither link", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const wanted = numberItems();
  const found = listsReading(page, glance, wanted);
  assert.equal(found.length, 1, `At a glance holds ${found.length} lists whose items read ${JSON.stringify(wanted)}, not 1`);
  const problems = [];
  found[0].items.forEach((item, i) => {
    const { label, term, caption } = figures[i];
    const links = page.links(item).map((link) => ({ text: wordsOf(page, link.element), to: address(page, link.element) }));
    if (!links.some((link) => link.to === timeline)) problems.push(`${page.text(item)}: holds no link to ${timeline}`);
    if (!links.some((link) => link.to === term && holds(link.text, label))) {
      problems.push(`${page.text(item)}: holds no link holding ${label} to ${term}; its links are ${JSON.stringify(links)}`);
    }
    const outside = textOutsideLinks(page, item);
    if (!holds(outside, caption)) {
      problems.push(`${page.text(item)}: its caption ${JSON.stringify(caption)} is not wholly outside its links; outside them it reads ${JSON.stringify(outside)}`);
    }
  });
  assert.deepEqual(problems, [], "the items of At a glance's list of numbers");
});

// --- AC101: the trace stays ---

test("AC101 At a glance still holds the trace <figure>: a row per delivery in order, each linking its title, with its count and one mark per event", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const events = readEvents();
  // Each delivery's events: an event with no delivery belongs to the delivery whose pull request it names (AC27).
  const byPull = new Map();
  const groups = deliveries.map((delivery) => {
    const own = events.filter((event) => event.change === delivery.name && event.delivery !== null);
    const group = { ...delivery, events: [] };
    for (const event of own) if (event.pull_request) byPull.set(event.pull_request, group);
    return group;
  });
  for (const event of events) {
    const group =
      event.delivery !== null ? groups.find((candidate) => candidate.name === event.change) : byPull.get(event.pull_request);
    assert.ok(group, `event ${event.id} belongs to no delivery of the timeline`);
    group.events.push(event);
  }
  const wanted = groups.map((group) => ({ to: `${timeline}#${group.name}`, text: group.title }));
  const figureNodes = page.elements("figure", page.main()).filter((figure) => inRange(figure, glance));
  assert.ok(figureNodes.length > 0, "At a glance holds no <figure>");
  const reasons = [];
  for (const figure of figureNodes) {
    const links = page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ element: link.element, to: `${link.path}#${link.hash}`, text: page.text(link.element) }));
    const got = links.map(({ to, text }) => ({ to, text }));
    if (JSON.stringify(got) !== JSON.stringify(wanted)) {
      reasons.push(`a <figure> links to ${JSON.stringify(got)}, not, in order, ${JSON.stringify(wanted)}`);
      continue;
    }
    const rows = links.map((link) => {
      let node = link.element;
      while (node !== figure && !page.elements("svg", node).length) node = node.parent;
      return node;
    });
    const problems = [];
    groups.forEach((group, i) => {
      const row = rows[i];
      if (row === figure || rows.some((other, j) => j !== i && page.inside(other, row))) {
        problems.push(`${group.name}: has no row of its own holding its link and an <svg>`);
        return;
      }
      const n = group.events.length;
      if (!new RegExp(`(^|\\D)${n} events($|[^A-Za-z])`).test(page.text(row))) problems.push(`${group.name}: its row does not show "${n} events"`);
      const svgs = page.elements("svg", row);
      if (svgs.length !== 1) {
        problems.push(`${group.name}: its row holds ${svgs.length} <svg>s, not 1`);
        return;
      }
      const got = page.elements("rect", svgs[0]).map((rect) => rect.attrs["data-kind"] ?? null);
      const kinds = group.events.map((event) => kindKeys[event.type] ?? "other");
      if (JSON.stringify(got) !== JSON.stringify(kinds)) {
        problems.push(`${group.name}: its <svg> holds ${got.length} <rect>s with data-kind ${JSON.stringify(got.slice(0, 12))}…, not ${n} with ${JSON.stringify(kinds.slice(0, 12))}…`);
      }
    });
    const text = page.text(figure);
    const unnamed = legend.filter((label) => !holds(text, label));
    if (unnamed.length) problems.push(`the figure does not name the legend's labels ${unnamed.join(", ")}`);
    if (problems.length === 0) return;
    reasons.push(...problems);
  }
  assert.fail(`no <figure> in At a glance holds what AC101 asks:\n${reasons.join("\n")}`);
});

// --- AC102: the sidebar ---

for (const path of menuPages) {
  test(`AC102 ${path} answers 200 and has a sidebar with the two groups, their subgroups and their 18 pages in the menu's order`, async () => {
    const page = await open(path);
    const orders = sidebarNavs(page).map((nav) => menuOrder(page, nav));
    assert.ok(
      menuSidebar(page),
      `${path} has no sidebar (a <nav> outside <main>) whose group labels and links read, in order, ${JSON.stringify(sidebarOrder)}; ` +
        `its <nav>s outside <main> read ${JSON.stringify(orders)}`,
    );
  });

  test(`AC102 ${path}'s sidebar reads ${ownLabels.map((own) => own.label).join(", ")} for ${ownLabels.map((own) => own.path).join(", ")}`, async () => {
    const page = await open(path);
    const nav = menuSidebar(page);
    assert.ok(nav, `${path} has no sidebar whose group labels and links read AC102's order`);
    const got = ownLabels.map((own) => ({
      path: own.path,
      labels: page
        .siteLinks(nav)
        .filter((link) => link.path === own.path && !link.hash)
        .map((link) => straight(page.text(link.element))),
    }));
    assert.deepEqual(
      got,
      ownLabels.map((own) => ({ path: own.path, labels: [own.label] })),
      `the text of ${path}'s sidebar links to those three pages`,
    );
  });
}

// --- AC103: the place line and the lede ---

for (const { path, group, place } of placed) {
  test(`AC103 ${path} shows ${group} and ${place} before its <h1>, and its description as the <p> after it`, async () => {
    const page = await open(path);
    const shown = beforeTitle(page);
    assert.ok(holds(shown, group), `${path} does not show ${group} inside <main> before its <h1>; there it reads: ${JSON.stringify(shown)}`);
    assert.ok(
      new RegExp(`(^|\\D)${escape(place)}($|\\D)`).test(shown),
      `${path} does not show ${place} inside <main> before its <h1>; there it reads: ${JSON.stringify(shown)}`,
    );
    const meta = page.elements("meta").find((element) => element.attrs.name === "description");
    assert.ok(meta && meta.attrs.content, `${path} has no <meta name="description"> with a content`);
    const h1 = page.h1();
    const next = page.all.slice(h1.end + 1).find((node) => node.type === "element");
    assert.ok(next, `${path} has no element after its <h1>`);
    assert.equal(next.tag, "p", `the first element after ${path}'s <h1> is a <${next.tag}>, not a <p>`);
    assert.equal(page.text(next), collapse(meta.attrs.content), `the text of the <p> after ${path}'s <h1>`);
  });
}

// --- AC104: the Explore cards ---

/** Each menu page's label in the sidebar of /timeline/. */
async function sidebarLabels() {
  const page = await open(timeline);
  const found = new Map();
  for (const nav of sidebarNavs(page)) {
    for (const link of page.siteLinks(nav)) {
      if (menuPages.includes(link.path) && !link.hash && !found.has(link.path)) found.set(link.path, straight(wordsOf(page, link.element)));
    }
  }
  const missing = menuPages.filter((path) => !found.has(path));
  assert.deepEqual(missing, [], `the sidebar on ${timeline} has no link to these pages of the menu`);
  return found;
}

/** The <h3>s under the front page's Explore, and each one's card: the largest element around it, under Explore, that
 * holds no other <h3> (or the <h3> itself, when it sits in none). */
async function exploreCards() {
  const page = await open("/");
  const explore = frontSection(page, "Explore");
  const h3s = page.all.filter((node) => node.type === "element" && node.tag === "h3" && inRange(node, explore));
  const cards = h3s.map((h3) => {
    let card = h3;
    while (card.parent && card.parent.index >= explore.from && page.elements("h3", card.parent).length === 1) card = card.parent;
    return card;
  });
  return { page, explore, h3s, cards };
}

test("AC104 under Explore are exactly two <h3>s, The Orc Factory then Flight Recorder, each in a card of its own holding its line", async () => {
  const { page, h3s, cards } = await exploreCards();
  assert.deepEqual(
    h3s.map((h3) => page.text(h3)),
    menu.map((group) => group.label),
    "the <h3>s under the front page's Explore",
  );
  const problems = [];
  menu.forEach((group, i) => {
    const card = cards[i];
    if (card === h3s[i]) {
      problems.push(`${group.label}: its <h3> sits in no element of its own under Explore`);
      return;
    }
    const texts = page.elements(undefined, card).map((element) => straight(page.text(element)));
    if (!texts.includes(group.line)) {
      problems.push(`${group.label}: no element of its card reads exactly ${JSON.stringify(group.line)}; the card reads ${JSON.stringify(page.text(card))}`);
    }
  });
  assert.deepEqual(problems, [], "the cards under the front page's Explore");
});

test("AC104 each card links to exactly its group's pages in the menu's order, each link holding the page's sidebar label, and every link under Explore is in a card", async () => {
  const { page, explore, h3s, cards } = await exploreCards();
  assert.equal(h3s.length, menu.length, `under Explore are ${h3s.length} <h3>s, not ${menu.length}`);
  const sidebar = await sidebarLabels();
  const problems = [];
  menu.forEach((group, i) => {
    const card = cards[i];
    if (card === h3s[i]) {
      problems.push(`${group.label}: its <h3> sits in no element of its own under Explore`);
      return;
    }
    const links = page.links(card).map((link) => ({ address: address(page, link.element), text: straight(wordsOf(page, link.element)) }));
    const addresses = links.map((link) => link.address);
    if (JSON.stringify(addresses) !== JSON.stringify(group.pages)) {
      problems.push(`${group.label}: its card links to ${JSON.stringify(addresses)}, not, in order, ${JSON.stringify(group.pages)}`);
      return;
    }
    links.forEach((link, j) => {
      const label = sidebar.get(group.pages[j]);
      if (!link.text.includes(label)) problems.push(`${group.label}: its link to ${link.address} reads ${JSON.stringify(link.text)}, not holding ${JSON.stringify(label)}`);
    });
  });
  const isAnchor = anchorLink(page);
  const stray = page
    .links()
    .filter((link) => inRange(link.element, explore))
    .filter((link) => !isAnchor(link.element))
    .filter((link) => !cards.some((card, i) => card !== h3s[i] && page.inside(link.element, card)))
    .map((link) => `${link.href} (${JSON.stringify(wordsOf(page, link.element))})`);
  if (stray.length) problems.push(`links under Explore outside the two cards: ${stray.join(", ")}`);
  assert.deepEqual(problems, [], "the cards under the front page's Explore");
});

test("AC104 the first card holds How it works before its first link to a concept page, and the second What it found before its first link to a story", async () => {
  const { page, h3s, cards } = await exploreCards();
  assert.equal(h3s.length, menu.length, `under Explore are ${h3s.length} <h3>s, not ${menu.length}`);
  const firstOf = [concepts.map((page) => page.path), stories.map((page) => page.path)];
  const problems = [];
  menu.forEach((group, i) => {
    const card = cards[i];
    const first = page.links(card).find((link) => firstOf[i].includes(address(page, link.element)));
    if (!first) {
      problems.push(`${group.label}: its card holds no link to ${i === 0 ? "a concept page" : "a story"}`);
      return;
    }
    const before = straight(words(page, card.index, first.element.index - 1));
    if (!holds(before, group.subgroup)) {
      problems.push(`${group.label}: its card does not hold ${group.subgroup} before its first such link; before it, it reads ${JSON.stringify(before)}`);
    }
  });
  assert.deepEqual(problems, [], "the cards' subgroup labels");
});

// --- AC105 and AC106: the Architecture page ---

/** /architecture/'s Markdown content, its diagram <figure> in it, and that figure's <svg>. */
async function architecturePage() {
  const page = await open(architecture);
  const contents = page.elements("div", page.main()).filter((element) => classes(element).includes("sl-markdown-content"));
  assert.equal(contents.length, 1, `${architecture}'s <main> holds ${contents.length} .sl-markdown-content elements, not 1`);
  const [content] = contents;
  const found = figuresWithOneSvg(page, { from: content.index, to: content.end });
  assert.equal(found.length, 1, `${architecture}'s Markdown content holds ${found.length} <figure>s holding exactly one <svg>, not 1`);
  const [figure] = found;
  return { page, content, figure, svg: page.elements("svg", figure)[0] };
}

test(`AC105 /architecture/'s <meta name="description"> is ${architectureDescription}`, async () => {
  const page = await open(architecture);
  const metas = page.elements("meta").filter((element) => element.attrs.name === "description").map((element) => element.attrs.content);
  assert.deepEqual(metas, [architectureDescription], `the content of ${architecture}'s <meta name="description">`);
});

test("AC105 /architecture/'s Markdown content before its diagram <figure> reads exactly the intro's other two sentences", async () => {
  const { page, content, figure } = await architecturePage();
  assert.equal(straight(words(page, content.index + 1, figure.index - 1)), architectureIntro, `${architecture}'s Markdown content before its diagram`);
});

test("AC105 each of the 13 parts of /architecture/'s diagram is one fr-arch-part element reading its name, its mark and what it runs on", async () => {
  const { page, svg } = await architecturePage();
  const parts = page.elements(undefined, svg).filter((element) => classes(element).includes("fr-arch-part"));
  const got = parts.map((part) => straight(wordsOf(page, part)));
  const wanted = marks.map((mark) => mark.text);
  const missing = wanted.filter((text) => got.filter((found) => found === text).length !== 1);
  assert.deepEqual(
    { count: parts.length, missing },
    { count: wanted.length, missing: [] },
    `the fr-arch-part elements of ${architecture}'s diagram read ${JSON.stringify(got)}`,
  );
});

test("AC106 /architecture/'s <h2>s inside <main> are, in order, the five sections", async () => {
  const page = await open(architecture);
  const got = page.elements("h2", page.main()).map((h2) => straight(page.text(h2)));
  assert.deepEqual(got, architectureHeadings, `the <h2>s in ${architecture}'s <main>`);
});

test("AC106 /architecture/'s Markdown content after its diagram <figure> reads exactly the Approach's architecture text", async () => {
  const { page, content, figure } = await architecturePage();
  const text = straight(words(page, figure.end + 1, content.end, anchorLink(page)));
  assert.equal(text, straight(architectureText), `${architecture}'s Markdown content after its diagram, Starlight's heading anchor links left out`);
});

test("AC106 under How a change moves, one <table> has the header Step, Done by, Kind, Runs on and the eleven rows of steps, cell for cell", async () => {
  const page = await open(architecture);
  const headings = page.elements("h2", page.main()).filter((h2) => straight(page.text(h2)) === "How a change moves");
  assert.equal(headings.length, 1, `${architecture} has ${headings.length} <h2> How a change moves in <main>, not 1`);
  const section = page.section(headings[0]);
  const tables = page.all.filter((node) => node.type === "element" && node.tag === "table" && inRange(node, section));
  const read = tables.map((table) => {
    const rows = page.elements("tr", table);
    const cells = (row) => row.children.filter((cell) => cell.tag === "td" || cell.tag === "th");
    const header = rows.filter((row) => cells(row).every((cell) => cell.tag === "th"));
    const body = rows.filter((row) => !header.includes(row));
    return {
      header: header.map((row) => cells(row).map((cell) => straight(page.text(cell)))),
      rows: body.map((row) => cells(row).map((cell) => straight(page.text(cell)))),
    };
  });
  const wanted = { header: [tableHeader], rows: tableRows.map((row) => row.map(straight)) };
  const matching = read.filter((table) => JSON.stringify(table) === JSON.stringify(wanted));
  assert.equal(
    matching.length,
    1,
    `How a change moves holds ${matching.length} <table>s reading ${JSON.stringify(wanted)}, not 1; its tables read ${JSON.stringify(read)}`,
  );
});

// --- AC107: the guide in AGENTS.md ---

test("AC107 AGENTS.md has exactly one line Who the site is for, and how it reads, followed by the Approach's guide text, line for line", () => {
  const lines = readFileSync(resolve(root, "AGENTS.md"), "utf8").split(/\r?\n/);
  const at = lines.map((line, i) => (line === guideHeading ? i : -1)).filter((i) => i >= 0);
  assert.equal(at.length, 1, `AGENTS.md has ${at.length} lines ${JSON.stringify(guideHeading)}, not 1`);
  const rest = lines.slice(at[0] + 1);
  const next = rest.findIndex((line) => line.startsWith("## "));
  const got = (next === -1 ? rest : rest.slice(0, next)).filter((line) => line.trim() !== "");
  const wanted = guideText.split("\n").filter((line) => line.trim() !== "");
  assert.deepEqual(got, wanted, `the lines of AGENTS.md after ${JSON.stringify(guideHeading)}, up to the next line starting with "## ", blank lines left out`);
});

// --- AC108: what stays on the front page ---

test("AC108 / still has Flight Recorder as its <h1> and the <h2>s How it fits together, At a glance and Explore, in order", async () => {
  const page = await open("/");
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Flight Recorder", "the front page's <h1>");
  assert.deepEqual(
    page.elements("h2").map((element) => page.text(element)),
    ["How it fits together", "At a glance", "Explore"],
    "the front page's <h2>s, in order",
  );
});

test("AC108 / still links to every concept page, story, /timeline/ and /answers/, each link to a story holding its status label and no other", async () => {
  const page = await open("/");
  const linked = new Set(page.siteLinks().map((link) => link.path));
  const missing = [...concepts.map((c) => c.path), ...stories.map((s) => s.path), timeline, answers].filter((path) => !linked.has(path));
  const problems = missing.map((path) => `no link to ${path}`);
  for (const story of stories) {
    const label = statuses[story.path];
    for (const link of page.siteLinks().filter((found) => found.path === story.path)) {
      const text = page.text(link.element);
      if (!holds(text, label)) problems.push(`a link to ${story.path} does not hold ${label}: ${JSON.stringify(text)}`);
      const others = statusLabels.filter((other) => other !== label && holds(text, other));
      if (others.length) problems.push(`a link to ${story.path} holds ${others.join(", ")}`);
    }
  }
  assert.deepEqual(problems, [], "the front page's links to the concept pages, the stories, the timeline and the answers");
});

test("AC108 the front page's <main> holds no digit outside At a glance, and no <svg> on / holds Design agent", async () => {
  const page = await open("/");
  const main = page.main();
  const glance = frontSection(page, "At a glance");
  const outside = `${page.rangeText(main.index, glance.from - 1)} ${page.rangeText(glance.to + 1, main.end)}`;
  assert.deepEqual(digits(outside), [], "words with a digit in the front page's <main> outside At a glance");
  const holding = page.elements("svg").filter((svg) => wordsOf(page, svg).includes("Design agent"));
  assert.equal(holding.length, 0, `${holding.length} <svg>s on the front page hold Design agent`);
});

test("AC108 every link on / to /terms/#<id> lands on a <dt> of /terms/ whose id is <id>", async () => {
  const page = await open("/");
  const ids = page
    .siteLinks()
    .filter((link) => link.path === terms && link.hash)
    .map((link) => link.hash);
  assert.ok(ids.length > 0, "the front page has no link to /terms/#<id>");
  const termsPage = await open(terms);
  const broken = [...new Set(ids)].filter((id) => !termsPage.byId(id).some((element) => element.tag === "dt"));
  assert.deepEqual(broken, [], "ids the front page links to on /terms/ that no <dt> there has");
});

test("AC108 no page in dist/ but / links to the GitHub profile, and none to another GitHub address outside Flight Recorder's repository", () => {
  const found = [];
  for (const { file, path, page } of builtPages()) {
    for (const { href, url } of page.hrefs()) {
      if (!url || !/^(www\.)?github\.com$/i.test(url.hostname)) continue;
      if (href === profile) {
        if (path !== "/") found.push(`${file} links to ${href}, which only / may`);
      } else if (href !== repository && !href.startsWith(`${repository}/`)) {
        found.push(`${file} links to ${href}`);
      }
    }
  }
  assert.deepEqual(found, []);
});

// --- AC109: what stays on /architecture/ ---

test("AC109 /architecture/ still has Architecture as its <h1>, Starlight's search, theme selector, Skip to content link and menu button", async () => {
  const page = await open(architecture);
  const h1 = page.h1();
  const problems = starlightChrome(page, architecture);
  if (!h1 || page.text(h1) !== "Architecture") problems.push(`its <h1> is ${JSON.stringify(h1 ? page.text(h1) : null)}, not Architecture`);
  const ids = new Set(page.elements().map((element) => element.attrs.id).filter(Boolean));
  const buttons = page
    .elements("button")
    .filter((button) => page.text(button) === "Menu")
    .filter((button) => ids.has(button.attrs.popovertarget) || ids.has(button.attrs["aria-controls"]));
  if (buttons.length === 0 && page.elements("starlight-menu-button").length === 0) {
    problems.push("it has no menu button: neither a starlight-menu-button element nor a <button> Menu that opens an element on the page");
  }
  assert.deepEqual(problems, [], `what ${architecture} lacks`);
});

/** The one <figure> in /architecture/'s <main> holding exactly one <svg>, and its <svg>. */
async function architectureFigure() {
  const page = await open(architecture);
  const main = page.main();
  const found = figuresWithOneSvg(page, { from: main.index, to: main.end });
  assert.equal(found.length, 1, `${architecture}'s <main> holds ${found.length} <figure>s holding exactly one <svg>, not 1`);
  return { page, figure: found[0], svg: page.elements("svg", found[0])[0] };
}

test(`AC109 the diagram's <svg> on /architecture/ has a <title>, names the 13 parts and ${gates}, links each part with an address, and has no colour attribute or outside link`, async () => {
  const { page, svg } = await architectureFigure();
  const problems = svgRules(page, svg);
  const text = wordsOf(page, svg);
  const missing = archParts.map((part) => part.name).filter((name) => !holds(text, name));
  if (missing.length) problems.push(`its text does not hold ${JSON.stringify(missing)}; it reads ${JSON.stringify(text)}`);
  if (!holds(text, gates)) problems.push(`its text does not hold the arrow label ${gates}`);
  problems.push(...svgLinks(page, svg, archParts));
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems with the diagram's <svg> on ${architecture}; the first 20 are listed`);
});

test("AC109 the diagram's <svg> on /architecture/ has exactly the 14 arrows, each with its data-from, data-to and label", async () => {
  const { page, svg } = await architectureFigure();
  const { count, missing, extra } = svgArrows(page, svg, archArrows);
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `the elements with a data-from in the diagram's <svg> on ${architecture}, as [data-from, data-to, text]: ${count} found, ${archArrows.length} wanted`,
  );
});

/** Why an <ol> does not hold AC67's text version, or an empty list. */
function wordsVersion(page, list) {
  const problems = [];
  const text = wordsOf(page, list);
  const unnamed = archParts.map((part) => part.name).filter((name) => !names(text, name));
  if (unnamed.length) problems.push(`it does not name ${JSON.stringify(unnamed)}`);
  const links = page.links(list).map((link) => ({ text: wordsOf(page, link.element), to: target(page, link.element) }));
  const unlinked = archParts
    .filter((part) => part.link)
    .filter((part) => !links.some((link) => names(link.text, part.name) && link.to?.path === part.link && !link.to.hash))
    .map((part) => `${part.name} → ${part.link}`);
  if (unlinked.length) problems.push(`it has no link holding the part's name to its address for ${JSON.stringify(unlinked)}`);
  let up = list.parent;
  while (up) {
    if (up.tag === "details" && !("open" in up.attrs)) problems.push("it sits in a <details> that is not open");
    up = up.parent;
  }
  return problems;
}

test("AC109 the diagram's <figure> on /architecture/ holds, outside its <svg>, an open <ol> naming and linking every part", async () => {
  const { page, figure, svg } = await architectureFigure();
  const lists = page.elements("ol", figure).filter((list) => !page.inside(list, svg));
  assert.ok(lists.length > 0, `the diagram's <figure> on ${architecture} holds no <ol> outside its <svg>`);
  const reasons = lists.map((list) => wordsVersion(page, list));
  assert.ok(
    reasons.some((problems) => problems.length === 0),
    `no <ol> in the diagram's <figure> on ${architecture} holds the text version:\n${reasons.map((r) => r.join("; ")).join("\n")}`,
  );
});
