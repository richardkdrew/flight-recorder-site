// Start here: the five menu groups, the Terms page, the front page's text, overview and cards, the changes' titles, and
// the one GitHub profile link, fetched from the site served locally (and, for AC84, read from dist/).
// AC74 to AC85 of docs/specs/start-here.md. AC81 holds the /architecture/ half of AC66, AC67 and AC73
// (docs/specs/front-door-and-map.md), whose tests moved here from front-door.test.mjs.
//
// Text is read as a visitor sees it: entities decoded and whitespace collapsed. Where a criterion reads text that runs
// across elements, every element starts and ends a word except an inline one (such as <span>, <strong> or a link in
// a sentence); a link styled as a button (Starlight's `sl-link-button`) is a box of its own, so it starts and ends a
// word too, and two buttons never run into one word.
//
// Starlight puts an anchor link (`Section titled ...`, to `#<id>`) after each Markdown heading; under the front page's
// `Explore`, that link to the heading itself is Starlight's, not one of the page's links, so AC83 leaves it out.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readEvents } from "./events.mjs";
import { concepts, deliveries, menu, repository, stories, timeline } from "./expected.mjs";
import { collapse, pagePath, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

const architecture = "/architecture/";
const terms = "/terms/";
const answers = "/answers/";
const profile = "https://github.com/richardkdrew";

/** The Approach's table of terms: each <dt>'s text and id, in order. */
const termTable = [
  { term: "The factory", id: "factory" },
  { term: "orc", id: "orc" },
  { term: "The concierge", id: "concierge" },
  { term: "The owner", id: "owner" },
  { term: "Agent", id: "agent" },
  { term: "Harness", id: "harness" },
  { term: "Change (delivery)", id: "change" },
  { term: "Spec", id: "spec" },
  { term: "Gate", id: "gate" },
  { term: "Escalation", id: "escalation" },
  { term: "Friction note", id: "friction-note" },
  { term: "Review round", id: "review-round" },
  { term: "Retro", id: "retro" },
  { term: "The event log", id: "event-log" },
  { term: "Flight Recorder", id: "flight-recorder" },
];

/** The Approach's front-page text, from the end of the <h1> to the first <h2>. */
const frontText =
  "richardkdrew runs a software factory: AI agents that build software one change at a time, with richardkdrew as the " +
  "owner who approves each one. The factory records every step in its event log. Flight Recorder is a tool the factory " +
  "built to read that record. This site shows the factory through the record of building Flight Recorder, so you can " +
  "see how it works from what it did. Here you can look up the terms, see how the factory works, read stories of " +
  "problems it found in itself, browse every event, and ask the record a question. Why it matters: Flight Recorder " +
  "found a problem in the factory, and the factory fixed it. Read the story: Fixed The proposal that was built. Ask a " +
  "live question See how it works";

/** AC77's links, in order: each link's text and where it goes. */
const frontLinks = [
  { text: "richardkdrew", to: profile },
  { text: "software factory", to: "/terms/#factory" },
  { text: "AI agents", to: "/terms/#agent" },
  { text: "change", to: "/terms/#change" },
  { text: "owner", to: "/terms/#owner" },
  { text: "event log", to: "/terms/#event-log" },
  { text: "Flight Recorder", to: "/terms/#flight-recorder" },
  { text: "the terms", to: "/terms/" },
  { text: "Fixed The proposal that was built", to: "/stories/the-proposal-that-was-built/" },
  { text: "Ask a live question", to: "/live/" },
  { text: "See how it works", to: architecture },
];

/** AC78: each figure's label and the term it links to. */
const figureTerms = [
  { label: "deliveries", to: "/terms/#change" },
  { label: "events", to: "/terms/#event-log" },
  { label: "review rounds", to: "/terms/#review-round" },
  { label: "escalations", to: "/terms/#escalation" },
  { label: "friction notes", to: "/terms/#friction-note" },
];

/** The Approach's table of overview parts: each part's name, and the address it links to, if any. */
const overviewParts = [
  { name: "The owner", link: "/terms/#owner" },
  { name: "The factory", link: "/terms/#factory" },
  { name: "The pull request", link: "/concepts/pull-request-record/" },
  { name: "The event log", link: "/terms/#event-log" },
  { name: "Flight Recorder", link: "/terms/#flight-recorder" },
  { name: "This site", link: null },
];

/** The Approach's table of overview arrows. */
const overviewArrows = [
  { from: "The owner", to: "The factory", label: "asks · approves" },
  { from: "The factory", to: "The pull request", label: "opens" },
  { from: "The factory", to: "The event log", label: "every step" },
  { from: "The event log", to: "Flight Recorder", label: "read by" },
  { from: "Flight Recorder", to: "The owner", label: "proposes fixes" },
  { from: "Flight Recorder", to: "This site", label: "exports" },
];

/** The full diagram's parts (AC66 of docs/specs/front-door-and-map.md): each part's name and its page, if any. */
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

/** The full diagram's arrows (AC73). */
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

/** AC74's 18 pages, in order, each with its group's label and its place in the group. */
const placed = menu.flatMap((group) =>
  group.pages.map((path, i) => ({ path, group: group.label, place: `${i + 1} of ${group.pages.length}` })),
);
/** AC74's order of group labels and pages, as one list. */
const order = menu.flatMap((group) => [group.label, ...group.pages]);
const labels = new Set(menu.map((group) => group.label));
const menuPages = new Set(placed.map((page) => page.path));

/** The stories' status labels (AC28, AC44). */
const statuses = {
  "/stories/the-proposal-that-was-built/": "Fixed",
  "/stories/the-file-the-harness-would-not-write/": "Fixed",
  "/stories/guessed-event-values/": "Fixed",
  "/stories/adrs-that-piled-up/": "Fixed",
};
const statusLabels = ["Fixed", "Partly fixed", "Open"];
const legend = ["Agent run", "Command", "Checks", "Review", "Owner", "Escalation", "Friction note"];

/** The retro's changes under `Each change` on /answers/, in order (AC82): the new answers file's five (AC90 of
 * docs/specs/data-and-core-0-8.md). */
const retroChanges = ["live-questions", "release-files", "parallel-acceptance-tests", "audit-fix", "npmrc-note"];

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
 * and ending a word. */
function words(page, from, to) {
  const ends = new Set();
  let text = "";
  for (let i = from; i <= to && i < page.all.length; i += 1) {
    const node = page.all[i];
    if (ends.has(i)) text += " ";
    if (node.type === "text") text += node.text;
    else if (!inline(node)) {
      text += " ";
      ends.add(node.end + 1);
    }
  }
  return collapse(text);
}

const wordsOf = (page, node) => words(page, node.index, node.end);

const inRange = (node, range) => node.index >= range.from && node.index <= range.to;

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
 * and, unless `offSite` allows it, no address off the site), or an empty list. */
function svgRules(page, svg, { offSite = false } = {}) {
  const problems = [];
  const inside = page.elements(undefined, svg);
  if (!inside.some((element) => element.tag === "title")) problems.push("it has no <title>");
  for (const element of inside) {
    if (["image", "foreignobject", "script", "style"].includes(element.tag)) problems.push(`it holds a <${element.tag}>`);
    for (const name of ["fill", "stroke", "color", "style"]) {
      if (name in element.attrs) problems.push(`<${element.tag}> has a ${name} attribute (${JSON.stringify(element.attrs[name])})`);
    }
    if (offSite) continue;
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

/** The <nav>s outside <main> that hold the text On this page, each with its links as `{ href, text }`. */
function onThisPage(page) {
  const main = page.main();
  return page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: page.text(link.element) })));
}

/** The words in a text that hold a digit. */
const digits = (text) => [...text.matchAll(/[^\s]*[0-9][^\s]*/g)].map((match) => match[0]);

/** AC26's five numbers, as their items read. */
function fiveNumbers() {
  const events = readEvents();
  const count = (type) => events.filter((event) => event.type === type).length;
  return [
    `${new Set(events.map((event) => event.delivery).filter((delivery) => delivery !== null)).size} deliveries`,
    `${events.length} events`,
    `${count("orc.review.recorded.v1")} review rounds`,
    `${count("orc.run.escalated.v1")} escalations`,
    `${count("orc.friction.noted.v1")} friction notes`,
  ];
}

/** The lists in <main> whose items read AC26's five numbers, with their items. */
function numberLists(page) {
  const wanted = fiveNumbers();
  const lists = page.elements(undefined, page.main()).filter((element) => element.tag === "ul" || element.tag === "ol");
  const found = lists
    .map((list) => ({ list, items: list.children.filter((child) => child.tag === "li") }))
    .filter(({ items }) => JSON.stringify(items.map((item) => page.text(item))) === JSON.stringify(wanted));
  return { wanted, found };
}

/** The <figure>s in <main> whose links to /timeline/#<something> are, in order, one to each change's section by its
 * name: AC27's trace, found whatever its links read. */
function traceFigures(page) {
  const wanted = deliveries.map((delivery) => `${timeline}#${delivery.name}`);
  return page.elements("figure", page.main()).filter((figure) => {
    const got = page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => `${link.path}#${link.hash}`);
    return JSON.stringify(got) === JSON.stringify(wanted);
  });
}

/** The <figure>s in <main> whose one <svg> names all six overview parts: AC80's overview. */
function overviewFigures(page) {
  const main = page.main();
  return figuresWithOneSvg(page, { from: main.index, to: main.end }).filter((figure) => {
    const text = wordsOf(page, page.elements("svg", figure)[0]);
    return overviewParts.every((part) => holds(text, part.name));
  });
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

// --- AC74: the sidebar ---

/** The group labels and the links to AC74's pages in a <nav>, in document order. */
function menuOrder(page, nav) {
  const found = [];
  for (let i = nav.index; i <= nav.end; i += 1) {
    const node = page.all[i];
    if (node.type === "text" && labels.has(collapse(node.text))) found.push(collapse(node.text));
    if (node.type === "element" && node.tag === "a") {
      const to = target(page, node);
      if (to && !to.hash && menuPages.has(to.path)) found.push(to.path);
      i = node.end;
    }
  }
  return found;
}

for (const { path } of placed) {
  test(`AC74 ${path} answers 200 and has a sidebar with the five groups and their 18 pages in the menu's order`, async () => {
    const page = await open(path);
    const main = page.main();
    const navs = page.elements("nav").filter((nav) => !page.inside(nav, main));
    const orders = navs.map((nav) => menuOrder(page, nav));
    assert.ok(
      orders.some((found) => JSON.stringify(found) === JSON.stringify(order)),
      `${path} has no sidebar (a <nav> outside <main>) whose group labels and links read, in order, ${JSON.stringify(order)}; ` +
        `its <nav>s outside <main> read ${JSON.stringify(orders)}`,
    );
  });
}

// --- AC75: the place line and the lede ---

for (const { path, group, place } of placed) {
  test(`AC75 ${path} shows ${group} and ${place} before its <h1>, and its description as the <p> after it`, async () => {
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

// --- AC76: the Terms page ---

/** The <dl>s in a page's <main>, each with its <dt>s and <dd>s (those whose nearest <dl> it is), in document order. */
function termLists(page) {
  const main = page.main();
  return page.elements("dl", main).map((dl) => {
    const entries = page.elements(undefined, dl).filter((element) => {
      if (element.tag !== "dt" && element.tag !== "dd") return false;
      let up = element.parent;
      while (up && up.tag !== "dl") up = up.parent;
      return up === dl;
    });
    return { dl, entries };
  });
}

/** Why a <dl>'s entries are not AC76's terms, each <dt> followed by one <dd> of one or two sentences, or an empty list. */
function termProblems(page, entries) {
  const problems = [];
  const dts = entries.filter((entry) => entry.tag === "dt");
  const got = dts.map((dt) => ({ term: page.text(dt), id: dt.attrs.id ?? null }));
  if (JSON.stringify(got) !== JSON.stringify(termTable)) {
    problems.push(`its <dt>s are ${JSON.stringify(got)}, not, in order, ${JSON.stringify(termTable)}`);
  }
  entries.forEach((entry, i) => {
    if (entry.tag !== "dt") return;
    const term = page.text(entry);
    const dds = [];
    for (let j = i + 1; j < entries.length && entries[j].tag === "dd"; j += 1) dds.push(entries[j]);
    if (dds.length !== 1) {
      problems.push(`${term}: its <dt> is followed by ${dds.length} <dd>s, not 1`);
      return;
    }
    const text = collapse(page.text(dds[0]));
    const others = (text.slice(0, -1).match(/\. /g) ?? []).length;
    if (!text.endsWith(".") || others > 1) {
      problems.push(`${term}: its <dd> is not one or two sentences ending in a full stop: ${JSON.stringify(text)}`);
    }
  });
  const first = entries[0];
  if (first && first.tag !== "dt") problems.push("its first entry is a <dd>, not a <dt>");
  return problems;
}

test("AC76 /terms/ answers 200 with Terms as its <h1> and a <dl> of the 15 terms, each <dt> with its id and one <dd> of one or two sentences", async () => {
  const page = await open(terms);
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Terms", `the <h1> of ${terms}`);
  const lists = termLists(page);
  assert.ok(lists.length > 0, `${terms}'s <main> holds no <dl>`);
  const reasons = lists.map(({ entries }) => termProblems(page, entries));
  assert.ok(
    reasons.some((problems) => problems.length === 0),
    `no <dl> in ${terms}'s <main> holds AC76's terms:\n${reasons.map((problems) => problems.join("\n")).join("\n---\n")}`,
  );
});

// --- AC77: the front page's text ---

test("AC77 the front page's text from its <h1> to its first <h2> is the Approach's front-page text, with its eleven links in order", async () => {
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
  const links = page
    .links()
    .filter((link) => link.element.index > h1.end && link.element.index < first.index)
    .map((link) => ({ text: straight(wordsOf(page, link.element)), to: address(page, link.element) }));
  assert.deepEqual(links, frontLinks, "the links between the front page's <h1> and its first <h2>, in order");
});

// --- AC78: the figures' labels link to their terms ---

test("AC78 each item of At a glance's five numbers links to /timeline/ and, by its label, to its term", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const { wanted, found } = numberLists(page);
  const inGlance = found.filter(({ list }) => inRange(list, glance));
  assert.equal(inGlance.length, 1, `At a glance holds ${inGlance.length} lists whose items read ${JSON.stringify(wanted)}, not 1`);
  const problems = [];
  inGlance[0].items.forEach((item, i) => {
    const { label, to } = figureTerms[i];
    const links = page.links(item).map((link) => ({ text: wordsOf(page, link.element), to: address(page, link.element) }));
    if (!links.some((link) => link.to === timeline)) problems.push(`${page.text(item)}: holds no link to ${timeline}`);
    if (!links.some((link) => link.to === to && holds(link.text, label))) {
      problems.push(`${page.text(item)}: holds no link holding ${label} to ${to}; its links are ${JSON.stringify(links)}`);
    }
  });
  assert.deepEqual(problems, [], "the items of At a glance's list of numbers");
});

test("AC78 every link on / to /terms/#<id> lands on a <dt> of /terms/ whose id is <id>", async () => {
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

// --- AC79: the front page's sections ---

test("AC79 the front page's <h2>s are How it fits together, At a glance and Explore, with the overview in the first and the numbers and trace in the second", async () => {
  const page = await open("/");
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.deepEqual(seen, ["How it fits together", "At a glance", "Explore"], "the front page's <h2>s, in order");
  const fits = frontSection(page, "How it fits together");
  const glance = frontSection(page, "At a glance");

  const overviews = overviewFigures(page);
  assert.equal(overviews.length, 1, `the front page holds ${overviews.length} overview <figure>s (one <svg> naming the six parts), not 1`);
  assert.ok(inRange(overviews[0], fits), "the front page's overview <figure> is not in How it fits together");

  const { wanted, found } = numberLists(page);
  assert.equal(found.length, 1, `the front page holds ${found.length} lists reading ${JSON.stringify(wanted)}, not 1`);
  assert.ok(inRange(found[0].list, glance), "the front page's list of the record's numbers is not in At a glance");

  const traces = traceFigures(page);
  assert.equal(traces.length, 1, `the front page holds ${traces.length} trace <figure>s (one row linking to each change's section), not 1`);
  assert.ok(inRange(traces[0], glance), "the front page's trace <figure> is not in At a glance");
});

test("AC79 no <svg> on / holds the text Design agent", async () => {
  const page = await open("/");
  const holding = page.elements("svg").filter((svg) => wordsOf(page, svg).includes("Design agent"));
  assert.equal(holding.length, 0, `${holding.length} <svg>s on the front page hold Design agent`);
});

// --- AC80: the overview diagram ---

/** The one <figure> holding exactly one <svg> in the front page's How it fits together. */
async function overview() {
  const page = await open("/");
  const section = frontSection(page, "How it fits together");
  const figures = figuresWithOneSvg(page, section);
  assert.equal(figures.length, 1, `How it fits together holds ${figures.length} <figure>s holding exactly one <svg>, not 1`);
  const [figure] = figures;
  return { page, figure, svg: page.elements("svg", figure)[0] };
}

test("AC80 the overview <svg> has a <title>, names the six parts, links each part with an address, and holds no image, script, style or colour attribute", async () => {
  const { page, svg } = await overview();
  const problems = svgRules(page, svg, { offSite: true });
  const text = wordsOf(page, svg);
  const missing = overviewParts.map((part) => part.name).filter((name) => !holds(text, name));
  if (missing.length) problems.push(`its text does not hold ${JSON.stringify(missing)}; it reads ${JSON.stringify(text)}`);
  problems.push(...svgLinks(page, svg, overviewParts));
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems with the overview <svg>; the first 20 are listed`);
});

test("AC80 the overview <svg> has exactly the six arrows of the table, each with its data-from, data-to and label", async () => {
  const { page, svg } = await overview();
  const { count, missing, extra } = svgArrows(page, svg, overviewArrows);
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `the elements with a data-from in the overview <svg>, as [data-from, data-to, text]: ${count} found, ${overviewArrows.length} wanted`,
  );
});

test("AC80 the overview <figure> links to /architecture/", async () => {
  const { page, figure } = await overview();
  const to = page.links(figure).map((link) => address(page, link.element));
  assert.ok(to.includes(architecture), `the overview <figure> does not link to ${architecture}; it links to ${JSON.stringify(to)}`);
});

// --- AC81: the full diagram on /architecture/ ---

/** The architecture <figure> in /architecture/'s <main>, and its <svg>. */
async function architectureFigure() {
  const page = await open(architecture);
  const main = page.main();
  const figures = figuresWithOneSvg(page, { from: main.index, to: main.end });
  assert.equal(figures.length, 1, `${architecture}'s <main> holds ${figures.length} <figure>s holding exactly one <svg>, not 1`);
  const [figure] = figures;
  return { page, figure, svg: page.elements("svg", figure)[0] };
}

test("AC81 /architecture/ answers 200 with Architecture as its <h1>", async () => {
  const page = await open(architecture);
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Architecture", "the <h1> of /architecture/");
});

test(`AC81 the architecture <figure> on /architecture/ holds one <svg> naming the 13 parts and ${gates}, with one <a> per part with an address`, async () => {
  const { page, svg } = await architectureFigure();
  const problems = [];
  const text = wordsOf(page, svg);
  const missing = archParts.map((part) => part.name).filter((name) => !holds(text, name));
  if (missing.length) problems.push(`its <svg>'s text does not hold ${JSON.stringify(missing)}; it reads ${JSON.stringify(text)}`);
  if (!holds(text, gates)) problems.push(`its <svg>'s text does not hold the arrow label ${gates}`);
  problems.push(...svgLinks(page, svg, archParts));
  assert.deepEqual(problems, [], "the architecture <figure> on /architecture/");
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
  const items = page.elements("li", list).map((item) => wordsOf(page, item));
  const word = (text, w) => new RegExp(`(^|[^A-Za-z0-9])${w}($|[^A-Za-z0-9])`, "i").test(text);
  if (!items.some((item) => ["approve", "judge", "release"].every((w) => word(item, w)))) {
    problems.push("none of its items holds the words approve, judge and release");
  }
  if (!items.some((item) => item.includes("AI Gateway") && item.includes("Cloudflare"))) {
    problems.push("none of its items holds AI Gateway and Cloudflare");
  }
  return problems;
}

test("AC81 the architecture <figure> on /architecture/ holds, outside its <svg>, an <ol> naming and linking every part", async () => {
  const { page, figure, svg } = await architectureFigure();
  const lists = page.elements("ol", figure).filter((list) => !page.inside(list, svg));
  assert.ok(lists.length > 0, "the architecture <figure> on /architecture/ holds no <ol> outside its <svg>");
  const reasons = lists.map((list) => wordsVersion(page, list));
  assert.ok(
    reasons.some((problems) => problems.length === 0),
    `no <ol> in the architecture <figure> on /architecture/ holds AC67's text version:\n${reasons.map((r) => r.join("; ")).join("\n")}`,
  );
});

test("AC81 the architecture <svg> on /architecture/ has a <title>, no image, foreignObject, script or style, no outside href and no colour attribute", async () => {
  const { page, svg } = await architectureFigure();
  const problems = svgRules(page, svg);
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems with the architecture <svg> on /architecture/; the first 20 are listed`);
});

test("AC81 the architecture <svg> on /architecture/ has exactly the 14 arrows of the table, each with its data-from, data-to and label", async () => {
  const { page, svg } = await architectureFigure();
  const { count, missing, extra } = svgArrows(page, svg, archArrows);
  assert.deepEqual(
    { missing, extra },
    { missing: [], extra: [] },
    `the elements with a data-from in the architecture <svg> on /architecture/, as [data-from, data-to, text]: ` +
      `${count} found, ${archArrows.length} wanted`,
  );
});

test("AC81 /architecture/'s <main> holds no digit after its <h1>", async () => {
  const page = await open(architecture);
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, page.main()), "/architecture/ has no <h1> inside <main>");
  assert.deepEqual(digits(page.rangeText(h1.end + 1, page.main().end)), [], "words with a digit in /architecture/'s <main> after its <h1>");
});

// --- AC82: the changes' titles ---

test("AC82 /timeline/'s <h2>s read the sixteen titles in order, each with its change's name as its id, each section linking to its pull request", async () => {
  const page = await open(timeline);
  const headings = page.elements("h2", page.main());
  const got = headings.map((h2) => ({ title: page.text(h2), id: h2.attrs.id ?? null }));
  assert.deepEqual(
    got,
    deliveries.map((delivery) => ({ title: delivery.title, id: delivery.name })),
    `the <h2>s in ${timeline}'s <main>, with their ids`,
  );
  const problems = [];
  headings.forEach((heading, i) => {
    const to = i + 1 < headings.length ? headings[i + 1].index - 1 : page.main().end;
    const links = page
      .links()
      .filter((link) => link.element.index >= heading.index && link.element.index <= to && link.url)
      .map((link) => link.url.href.replace(/\/$/, ""));
    if (!links.includes(deliveries[i].pullRequest)) problems.push(`${deliveries[i].title}: its section does not link to ${deliveries[i].pullRequest}`);
  });
  assert.deepEqual(problems, [], "the timeline's sections and their pull requests");
});

test("AC82 /timeline/'s On this page list links, after Overview, to the sixteen sections by title, in order", async () => {
  const page = await open(timeline);
  const wanted = [
    { href: "#_top", text: "Overview" },
    ...deliveries.map((delivery) => ({ href: `#${delivery.name}`, text: delivery.title })),
  ];
  const navs = onThisPage(page);
  assert.ok(navs.length > 0, `${timeline} has no <nav> outside <main> holding On this page`);
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(wanted)),
    `no On this page <nav> on ${timeline} holds exactly the links ${JSON.stringify(wanted)}; their links are ${JSON.stringify(navs)}`,
  );
});

test("AC82 each row of the front page's trace has a link reading its change's title, to /timeline/#<change name>", async () => {
  const page = await open("/");
  const glance = frontSection(page, "At a glance");
  const figures = page.elements("figure", page.main()).filter((figure) => inRange(figure, glance));
  assert.ok(figures.length > 0, "At a glance holds no <figure>");
  const wanted = deliveries.map((delivery) => ({ to: `${timeline}#${delivery.name}`, text: delivery.title }));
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

test("AC82 the <h4>s under Each change on /answers/ read the titles of its five changes, in order", async () => {
  const page = await open(answers);
  const each = page.elements("h3", page.main()).filter((h3) => page.text(h3) === "Each change");
  assert.equal(each.length, 1, `${answers} has ${each.length} <h3> Each change in <main>, not 1`);
  const range = page.section(each[0]);
  const got = page.all
    .filter((node) => node.type === "element" && node.tag === "h4" && inRange(node, range))
    .map((h4) => page.text(h4));
  const wanted = retroChanges.map((name) => deliveries.find((delivery) => delivery.name === name).title);
  assert.deepEqual(got, wanted, `the <h4>s under Each change on ${answers}`);
});

// --- AC83: the Explore cards ---

/** Each page's label in the sidebar, from the sidebar of a page in the menu. */
async function sidebarLabels() {
  const page = await open(timeline);
  const main = page.main();
  const found = new Map();
  for (const nav of page.elements("nav").filter((nav) => !page.inside(nav, main))) {
    for (const link of page.siteLinks(nav)) {
      if (menuPages.has(link.path) && !link.hash && !found.has(link.path)) found.set(link.path, wordsOf(page, link.element));
    }
  }
  const missing = [...menuPages].filter((path) => !found.has(path));
  assert.deepEqual(missing, [], `the sidebar on ${timeline} has no link to these pages of the menu`);
  return found;
}

test("AC83 under Explore are five cards, one per group, each linking to exactly its group's pages in order, each link holding its sidebar label", async () => {
  const page = await open("/");
  const explore = frontSection(page, "Explore");
  const h3s = page.all.filter((node) => node.type === "element" && node.tag === "h3" && inRange(node, explore));
  assert.deepEqual(
    h3s.map((h3) => page.text(h3)),
    menu.map((group) => group.label),
    "the <h3>s under the front page's Explore",
  );
  // A card: the largest element around its <h3>, under Explore, that holds no other <h3>.
  const cards = h3s.map((h3) => {
    let card = h3;
    while (card.parent && card.parent.index >= explore.from && page.elements("h3", card.parent).length === 1) card = card.parent;
    return card;
  });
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
      const label = straight(sidebar.get(group.pages[j]));
      if (!link.text.includes(label)) problems.push(`${group.label}: its link to ${link.address} reads ${JSON.stringify(link.text)}, not holding ${JSON.stringify(label)}`);
    });
  });
  const own = `#${explore.heading.attrs.id ?? ""}`;
  const stray = page
    .links()
    .filter((link) => inRange(link.element, explore))
    .filter((link) => !(explore.heading.attrs.id && link.href === own))
    .filter((link) => !cards.some((card, i) => card !== h3s[i] && page.inside(link.element, card)))
    .map((link) => `${link.href} (${JSON.stringify(wordsOf(page, link.element))})`);
  if (stray.length) problems.push(`links under Explore outside the five cards: ${stray.join(", ")}`);
  assert.deepEqual(problems, [], "the cards under the front page's Explore");
});

// --- AC84: GitHub links ---

test("AC84 every link to github.com in dist/ is Flight Recorder's repository, an address inside it, or the profile, and only / links to the profile", () => {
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

// --- AC85: what stays on the front page ---

test("AC85 / still has Flight Recorder as its <h1>, the five numbers linking to /timeline/, the trace and legend, and links to every concept page, story, /timeline/ and /answers/", async () => {
  const page = await open("/");
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Flight Recorder", "the front page's <h1>");
  const { wanted, found } = numberLists(page);
  assert.ok(found.length > 0, `the front page holds no list reading ${JSON.stringify(wanted)}`);
  const unlinked = found[0].items.filter((item) => !page.siteLinks(item).some((link) => link.path === timeline && !link.hash));
  assert.deepEqual(unlinked.map((item) => page.text(item)), [], "items of the list of numbers that hold no link to /timeline/");
  const traces = traceFigures(page);
  assert.ok(traces.length > 0, "the front page holds no trace <figure> with one row linking to each change's section");
  const named = traces.filter((figure) => {
    const texts = page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => page.text(link.element));
    return JSON.stringify(texts) === JSON.stringify(deliveries.map((delivery) => delivery.title));
  });
  assert.ok(named.length > 0, "the front page's trace rows are not named by the changes' titles (AC82)");
  const unnamed = legend.filter((label) => !named.some((figure) => holds(page.text(figure), label)));
  assert.deepEqual(unnamed, [], "legend labels the trace <figure> does not show");
  const linked = new Set(page.siteLinks().map((link) => link.path));
  const missing = [...concepts.map((c) => c.path), ...stories.map((s) => s.path), timeline, answers].filter((path) => !linked.has(path));
  assert.deepEqual(missing, [], "pages the front page does not link to");
});

test("AC85 the front page's <main> holds no digit outside At a glance", async () => {
  const page = await open("/");
  const main = page.main();
  const glance = frontSection(page, "At a glance");
  const outside = `${page.rangeText(main.index, glance.from - 1)} ${page.rangeText(glance.to + 1, main.end)}`;
  assert.deepEqual(digits(outside), [], "words with a digit in the front page's <main> outside At a glance");
});

test("AC85 every link on / to a story, the front-page text's included, holds that story's status label and no other", async () => {
  const page = await open("/");
  const problems = [];
  for (const story of stories) {
    const label = statuses[story.path];
    const links = page.siteLinks().filter((link) => link.path === story.path);
    if (!links.length) problems.push(`no link to ${story.path}`);
    for (const link of links) {
      const text = page.text(link.element);
      if (!holds(text, label)) problems.push(`a link to ${story.path} does not hold ${label}: ${JSON.stringify(text)}`);
      const others = statusLabels.filter((other) => other !== label && holds(text, other));
      if (others.length) problems.push(`a link to ${story.path} holds ${others.join(", ")}`);
    }
  }
  assert.deepEqual(problems, [], "the front page's links to the stories");
});

for (const path of ["/", architecture, terms]) {
  test(`AC85 ${path} has Starlight's search, its theme selector and a Skip to content link to #_top`, async () => {
    const page = await open(path);
    assert.deepEqual(starlightChrome(page, path), [], `what ${path} lacks`);
  });
}
