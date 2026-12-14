// The front door and the map: the menu, the place line, the Architecture page and its diagram, and the new front page,
// fetched from the site served locally. AC64 to AC73 of docs/specs/front-door-and-map.md.
//
// Text is read as a visitor sees it: entities decoded and whitespace collapsed. Where a criterion reads text that runs
// across separate elements (the hero's two buttons, an SVG's <text> and <tspan> lines), every element but an inline
// one (such as <span> or <strong>) starts and ends a word, so two buttons or two lines never run into one word.
//
// Starlight puts an anchor link (`Section titled ...`, to `#<id>`) after each Markdown heading; under the front page's
// `Explore`, that link to the heading itself is Starlight's, not one of the page's links, so AC70 leaves it out.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readEvents } from "./events.mjs";
import { deliveries, menu, stories, timeline } from "./expected.mjs";
import { collapse, pagePath, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

const architecture = "/architecture/";

/** The Approach's table of parts: each part's name as the diagram writes it, and the page it links to, if any. */
const parts = [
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
const linked = parts.filter((part) => part.link);

/** The Approach's table of arrows: every arrow the diagram draws, from, to and label. */
const arrows = [
  { from: "The owner", to: "The concierge", label: "asks" },
  { from: "The concierge", to: "orc", label: "runs" },
  { from: "orc", to: "Design agent", label: "starts" },
  { from: "Design agent", to: "Test agent", label: "spec" },
  { from: "Test agent", to: "Engineering agent", label: "tests" },
  { from: "Engineering agent", to: "GitHub pull request and CI", label: "opens" },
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

const tagline =
  "A software factory of AI agents that turns approved specs into merged pull requests, records every step, and built " +
  "Flight Recorder to read that record back.";

/** AC64's 17 pages, in order, each with its group's label, its place in the group, and the group's size. */
const placed = menu.flatMap((group) =>
  group.pages.map((path, i) => ({ path, group: group.label, place: `${i + 1} of ${group.pages.length}` })),
);
/** AC64's order of group labels and pages, as one list. */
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
  "abbr b bdi bdo cite code data del dfn em i ins kbd mark q s samp small span strong sub sup time u var".split(" "),
);

/** The text of the nodes numbered `from` to `to`, whitespace collapsed, with every element but an inline one starting
 * and ending a word. */
function words(page, from, to) {
  const ends = new Set();
  let text = "";
  for (let i = from; i <= to && i < page.all.length; i += 1) {
    const node = page.all[i];
    if (ends.has(i)) text += " ";
    if (node.type === "text") text += node.text;
    else if (!INLINE.has(node.tag)) {
      text += " ";
      ends.add(node.end + 1);
    }
  }
  return collapse(text);
}

const wordsOf = (page, node) => words(page, node.index, node.end);

/** The page's <h2>s with the given text. */
function h2s(page, text) {
  return page.elements("h2").filter((element) => page.text(element) === text);
}

/** The front page's <h2> with this text, and the first and last node of its section. */
function frontSection(page, title) {
  const found = h2s(page, title);
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.equal(found.length, 1, `the front page has ${found.length} <h2> ${title}, not 1; its <h2>s are ${JSON.stringify(seen)}`);
  const [heading] = found;
  return { heading, ...page.section(heading) };
}

const inRange = (node, range) => node.index >= range.from && node.index <= range.to;

/** The <figure>s inside the range that hold exactly one <svg>: the architecture figure's candidates. */
function figuresWithOneSvg(page, range) {
  return page.all.filter(
    (node) => node.type === "element" && node.tag === "figure" && inRange(node, range) && page.elements("svg", node).length === 1,
  );
}

/** The architecture <figure>: on /architecture/, in its <main>; on /, in its Architecture section. */
async function architectureFigure(path) {
  const page = await open(path);
  let range;
  if (path === "/") {
    const section = frontSection(page, "Architecture");
    range = { from: section.from, to: section.to };
  } else {
    const main = page.main();
    range = { from: main.index, to: main.end };
  }
  const figures = figuresWithOneSvg(page, range);
  const where = path === "/" ? "the front page's Architecture section" : `${path}'s <main>`;
  assert.equal(figures.length, 1, `${where} holds ${figures.length} <figure>s holding exactly one <svg>, not 1`);
  const [figure] = figures;
  const [svg] = page.elements("svg", figure);
  return { page, figure, svg };
}

/** The address an element's href (or xlink:href) leads to on the site, as `{ path, hash }`, or null. */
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

/** Why the architecture figure's <svg> does not hold AC66's names and links, or an empty list. */
function svgNamesAndLinks(page, svg) {
  const problems = [];
  const text = wordsOf(page, svg);
  const missing = parts.map((part) => part.name).filter((name) => !holds(text, name));
  if (missing.length) problems.push(`its <svg>'s text does not hold ${JSON.stringify(missing)}; it reads ${JSON.stringify(text)}`);
  if (!holds(text, gates)) problems.push(`its <svg>'s text does not hold the arrow label ${gates}`);
  const anchors = page.elements("a", svg).map((element) => ({ text: wordsOf(page, element), to: target(page, element) }));
  const shown = JSON.stringify(anchors.map((a) => ({ text: a.text, to: a.to && `${a.to.path}${a.to.hash ? `#${a.to.hash}` : ""}` })));
  const fits = (anchor, part) => holds(anchor.text, part.name) && anchor.to?.path === part.link && !anchor.to.hash;
  if (anchors.length !== linked.length || !pairs(linked, anchors, (part, anchor) => fits(anchor, part))) {
    problems.push(
      `its <svg>'s <a> elements are not exactly one for each part with an address, holding its name and linking to it: ` +
        `it has ${anchors.length} (${shown}), and should have ${linked.length}: ` +
        JSON.stringify(linked.map((part) => `${part.name} → ${part.link}`)),
    );
  }
  return problems;
}

// --- AC64: the sidebar ---

/** The group labels and the links to AC64's pages in a <nav>, in document order. */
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
  test(`AC64 ${path} answers 200 and has a sidebar with the four groups and their 17 pages in the menu's order`, async () => {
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

// --- AC65: the place line and the lede ---

/** The text inside <main> before the page's <h1>. */
function beforeTitle(page) {
  const main = page.main();
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, main), `${new URL(page.url).pathname} has no <h1> inside <main>`);
  return page.rangeText(main.index + 1, h1.index - 1);
}

for (const { path, group, place } of placed) {
  test(`AC65 ${path} shows ${group} and ${place} before its <h1>, and its description as the <p> after it`, async () => {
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

// --- AC66: the Architecture page and the diagram's names and links ---

test("AC66 /architecture/ answers 200 with Architecture as its <h1>", async () => {
  const page = await open(architecture);
  const h1 = page.h1();
  assert.equal(h1 ? page.text(h1) : "(no <h1>)", "Architecture", "the <h1> of /architecture/");
});

for (const path of [architecture, "/"]) {
  test(`AC66 the architecture <figure> on ${path} holds one <svg> naming the 13 parts and ${gates}, with one <a> per part with an address`, async () => {
    const { page, svg } = await architectureFigure(path);
    const problems = svgNamesAndLinks(page, svg);
    assert.deepEqual(problems, [], `the architecture <figure> on ${path}`);
  });
}

// --- AC67: the diagram in words, and what the <svg> may hold ---

/** Why an <ol> does not hold AC67's text version, or an empty list. */
function wordsVersion(page, list) {
  const problems = [];
  const text = wordsOf(page, list);
  const unnamed = parts.map((part) => part.name).filter((name) => !names(text, name));
  if (unnamed.length) problems.push(`it does not name ${JSON.stringify(unnamed)}`);
  const links = page.links(list).map((link) => ({ text: wordsOf(page, link.element), to: target(page, link.element) }));
  const unlinked = linked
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

for (const path of [architecture, "/"]) {
  test(`AC67 the architecture <figure> on ${path} holds, outside its <svg>, an <ol> naming and linking every part`, async () => {
    const { page, figure, svg } = await architectureFigure(path);
    const lists = page.elements("ol", figure).filter((list) => !page.inside(list, svg));
    assert.ok(lists.length > 0, `the architecture <figure> on ${path} holds no <ol> outside its <svg>`);
    const reasons = lists.map((list) => wordsVersion(page, list));
    assert.ok(
      reasons.some((problems) => problems.length === 0),
      `no <ol> in the architecture <figure> on ${path} holds AC67's text version:\n${reasons.map((r) => r.join("; ")).join("\n")}`,
    );
  });

  test(`AC67 the architecture <svg> on ${path} has a <title>, no image, foreignObject, script or style, no outside href and no colour attribute`, async () => {
    const { page, svg } = await architectureFigure(path);
    const problems = [];
    const inside = page.elements(undefined, svg);
    if (!inside.some((element) => element.tag === "title")) problems.push("it has no <title>");
    for (const element of inside) {
      if (["image", "foreignobject", "script", "style"].includes(element.tag)) problems.push(`it holds a <${element.tag}>`);
      for (const name of ["href", "xlink:href"]) {
        if (!(name in element.attrs)) continue;
        const href = element.attrs[name].trim();
        const onSite = href.startsWith("#") || (!/^[A-Za-z][A-Za-z0-9+.-]*:/.test(href) && !href.startsWith("//") && href !== "");
        if (!onSite) problems.push(`<${element.tag}> has ${name}=${JSON.stringify(href)}, not a path on the site or a # fragment`);
      }
      for (const name of ["fill", "stroke", "color", "style"]) {
        if (name in element.attrs) problems.push(`<${element.tag}> has a ${name} attribute (${JSON.stringify(element.attrs[name])})`);
      }
    }
    assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems with the architecture <svg> on ${path}; the first 20 are listed`);
  });
}

// --- AC73: the arrows ---

for (const path of [architecture, "/"]) {
  test(`AC73 the architecture <svg> on ${path} has exactly the 14 arrows of the table, each with its data-from, data-to and label`, async () => {
    const { page, svg } = await architectureFigure(path);
    const found = page
      .elements(undefined, svg)
      .filter((element) => "data-from" in element.attrs)
      .map((element) => ({ from: element.attrs["data-from"], to: element.attrs["data-to"] ?? null, label: wordsOf(page, element) }));
    const key = (arrow) => JSON.stringify([arrow.from, arrow.to, arrow.label]);
    const wanted = arrows.map(key).sort();
    const got = found.map(key).sort();
    const missing = wanted.filter((arrow) => !got.includes(arrow));
    const extra = got.filter((arrow, i) => !wanted.includes(arrow) || got.indexOf(arrow) !== i);
    assert.deepEqual(
      { missing, extra },
      { missing: [], extra: [] },
      `the elements with a data-from in the architecture <svg> on ${path}, as [data-from, data-to, text]: ` +
        `${found.length} found, ${arrows.length} wanted`,
    );
  });
}

// --- AC68: the hero ---

test("AC68 the front page's text from its <h1> to its first <h2> is the one sentence and the two actions, linking to /live/ and /architecture/", async () => {
  const page = await open("/");
  const h1 = page.h1();
  assert.ok(h1 && page.text(h1) === "Flight Recorder", `the front page's <h1> is ${JSON.stringify(h1 ? page.text(h1) : null)}, not Flight Recorder`);
  const first = page.elements("h2")[0];
  assert.ok(first && first.index > h1.end, "the front page has no <h2> after its <h1>");
  assert.equal(
    straight(words(page, h1.end + 1, first.index - 1)),
    straight(`${tagline} Ask a live question See how it works`),
    "the front page's text from the end of its <h1> to the start of its first <h2>",
  );
  const links = page
    .links()
    .filter((link) => link.element.index > h1.end && link.element.index < first.index)
    .map((link) => {
      const to = target(page, link.element);
      return { text: wordsOf(page, link.element), to: to ? `${to.path}${to.hash ? `#${to.hash}` : ""}` : link.href };
    });
  assert.deepEqual(
    links,
    [
      { text: "Ask a live question", to: "/live/" },
      { text: "See how it works", to: architecture },
    ],
    "the links between the front page's <h1> and its first <h2>",
  );
});

// --- AC69: the front page's sections ---

/** The front page's lists whose items read AC26's five numbers. */
function numberLists(page) {
  const events = readEvents();
  const count = (type) => events.filter((event) => event.type === type).length;
  const wanted = [
    `${new Set(events.map((event) => event.delivery).filter((delivery) => delivery !== null)).size} deliveries`,
    `${events.length} events`,
    `${count("orc.review.recorded.v1")} review rounds`,
    `${count("orc.run.escalated.v1")} escalations`,
    `${count("orc.friction.noted.v1")} friction notes`,
  ];
  const lists = page.elements(undefined, page.main()).filter((element) => element.tag === "ul" || element.tag === "ol");
  return {
    wanted,
    found: lists.filter((list) => {
      const items = list.children.filter((child) => child.tag === "li").map((item) => page.text(item));
      return JSON.stringify(items) === JSON.stringify(wanted);
    }),
  };
}

/** The <figure>s whose links to the timeline's sections are, in order, one to each delivery's section: AC27's trace. */
async function traceFigures(page) {
  const timelinePage = await open(timeline);
  const anchors = new Map(timelinePage.elements("h2", timelinePage.main()).map((h2) => [timelinePage.text(h2), h2.attrs.id]));
  const wanted = deliveries.map((delivery) => ({ address: `${timeline}#${anchors.get(delivery.name)}`, text: delivery.name }));
  return page.elements("figure", page.main()).filter((figure) => {
    const got = page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ address: `${link.path}#${link.hash}`, text: page.text(link.element) }));
    return JSON.stringify(got) === JSON.stringify(wanted);
  });
}

test("AC69 the front page's <h2>s are At a glance, Architecture and Explore, with the numbers and the trace in the first and the diagram in the second", async () => {
  const page = await open("/");
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.deepEqual(seen, ["At a glance", "Architecture", "Explore"], "the front page's <h2>s, in order");
  const glance = frontSection(page, "At a glance");
  const diagram = frontSection(page, "Architecture");

  const { wanted, found } = numberLists(page);
  assert.equal(found.length, 1, `the front page holds ${found.length} lists reading ${JSON.stringify(wanted)}, not 1`);
  assert.ok(inRange(found[0], glance), "the front page's list of the record's numbers is not in At a glance");

  const traces = await traceFigures(page);
  assert.equal(traces.length, 1, `the front page holds ${traces.length} trace <figure>s (one row linking to each delivery), not 1`);
  assert.ok(inRange(traces[0], glance), "the front page's trace <figure> is not in At a glance");

  const main = page.main();
  const diagrams = figuresWithOneSvg(page, { from: main.index, to: main.end }).filter(
    (figure) => svgNamesAndLinks(page, page.elements("svg", figure)[0]).length === 0,
  );
  assert.equal(diagrams.length, 1, `the front page holds ${diagrams.length} architecture <figure>s (AC66's), not 1`);
  assert.ok(inRange(diagrams[0], diagram), "the front page's architecture <figure> is not in Architecture");
});

// --- AC70: the group cards ---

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

test("AC70 under Explore are four cards, one per group, each linking to exactly its group's pages in order, each link holding its sidebar label", async () => {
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
    const links = page.links(card).map((link) => {
      const to = target(page, link.element);
      return { address: to ? `${to.path}${to.hash ? `#${to.hash}` : ""}` : link.href, text: straight(wordsOf(page, link.element)) };
    });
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
  if (stray.length) problems.push(`links under Explore outside the four cards: ${stray.join(", ")}`);
  assert.deepEqual(problems, [], "the cards under the front page's Explore");
});

// --- AC71: no digits outside the figures ---

test("AC71 the front page's <main> holds no digit outside At a glance, and /architecture/'s <main> none after its <h1>", async () => {
  const front = await open("/");
  const main = front.main();
  const glance = frontSection(front, "At a glance");
  const outside = `${front.rangeText(main.index, glance.from - 1)} ${front.rangeText(glance.to + 1, main.end)}`;
  const digits = (text) => [...text.matchAll(/[^\s]*[0-9][^\s]*/g)].map((match) => match[0]);
  assert.deepEqual(digits(outside), [], "words with a digit in the front page's <main> outside At a glance");
  const page = await open(architecture);
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, page.main()), "/architecture/ has no <h1> inside <main>");
  assert.deepEqual(digits(page.rangeText(h1.end + 1, page.main().end)), [], "words with a digit in /architecture/'s <main> after its <h1>");
});

// --- AC72: what stays ---

for (const path of [architecture, "/"]) {
  test(`AC72 ${path} still has Starlight's search, its theme selector and its Skip to content link${path === architecture ? ", and its menu button" : ""}`, async () => {
    const page = await open(path);
    assert.ok(page.elements("site-search").length > 0, `${path} has no site-search element`);
    const selects = page.elements("starlight-theme-select").flatMap((element) => page.elements("select", element));
    const offers = selects.map((select) => page.elements("option", select).map((option) => page.text(option)));
    assert.ok(
      offers.some((options) => ["Dark", "Light", "Auto"].every((option) => options.includes(option))),
      `${path} has no starlight-theme-select whose <select> offers Dark, Light and Auto; it offers ${JSON.stringify(offers)}`,
    );
    const skip = page.links().filter((link) => link.href === "#_top" && page.text(link.element) === "Skip to content");
    assert.ok(skip.length > 0, `${path} has no link Skip to content to #_top`);
    assert.ok(page.elements("h1").some((h1) => h1.attrs.id === "_top"), `${path} has no <h1> whose id is _top`);
    if (path !== architecture) return;
    const ids = new Set(page.elements().map((element) => element.attrs.id).filter(Boolean));
    const buttons = page
      .elements("button")
      .filter((button) => page.text(button) === "Menu")
      .filter((button) => ids.has(button.attrs.popovertarget) || ids.has(button.attrs["aria-controls"]));
    assert.ok(
      buttons.length > 0 || page.elements("starlight-menu-button").length > 0,
      `${path} has no menu button: neither a starlight-menu-button element nor a <button> Menu that opens an element on the page`,
    );
  });
}

test("AC72 the front page still holds AC26's five numbers, AC27's trace and legend, and each story link's status label", async () => {
  const page = await open("/");
  const { wanted, found } = numberLists(page);
  assert.ok(found.length > 0, `the front page holds no list reading ${JSON.stringify(wanted)}`);
  const traces = await traceFigures(page);
  assert.ok(traces.length > 0, "the front page holds no trace <figure> with one row linking to each delivery's section");
  const unnamed = legend.filter((label) => !traces.some((figure) => holds(page.text(figure), label)));
  assert.deepEqual(unnamed, [], "legend labels the trace <figure> does not show");
  const problems = [];
  for (const story of stories) {
    const label = statuses[story.path];
    const links = page.siteLinks(page.main()).filter((link) => link.path === story.path);
    if (!links.length) problems.push(`no link to ${story.path}`);
    for (const link of links) {
      const text = page.text(link.element);
      if (!holds(text, label)) problems.push(`the link to ${story.path} does not hold ${label}: ${JSON.stringify(text)}`);
      const others = statusLabels.filter((other) => other !== label && holds(text, other));
      if (others.length) problems.push(`the link to ${story.path} holds ${others.join(", ")}`);
    }
  }
  assert.deepEqual(problems, [], "the front page's links to the stories");
});
