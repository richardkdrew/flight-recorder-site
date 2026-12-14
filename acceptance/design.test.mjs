// The site design: the served pages, the pages and CSS in dist/, and src/styles/site.css, against data/events.jsonl.
// AC24 to AC32 of docs/specs/site-design.md.
//
// Starlight 0.43.2 renders its menu button as a <button popovertarget="starlight__sidebar"> with the text Menu, not as a
// starlight-menu-button element; AC32 checks that button, the same feature (the spec's Assumptions allow for this).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { after, before, test } from "node:test";
import { readEvents, root } from "./events.mjs";
import { concepts, deliveries, stories, timeline } from "./expected.mjs";
import { collapse, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

const answers = "/answers/";
const stylesheet = resolve(root, "src/styles/site.css");
const approved = JSON.parse(readFileSync(resolve(root, "acceptance/prepared-answers.json"), "utf8"));

/** The Approach's table of kinds: each event type's label and key; any other type is Other (`other`). */
const kinds = {
  "orc.agent.finished.v1": { label: "Agent run", key: "agent" },
  "orc.command.finished.v1": { label: "Command", key: "command" },
  "orc.checks.recorded.v1": { label: "Checks", key: "checks" },
  "orc.review.recorded.v1": { label: "Review", key: "review" },
  "orc.owner.decided.v1": { label: "Owner", key: "owner" },
  "orc.owner.judged.v1": { label: "Owner", key: "owner" },
  "orc.run.escalated.v1": { label: "Escalation", key: "escalation" },
  "orc.friction.noted.v1": { label: "Friction note", key: "friction" },
};
const kindOf = (type) => kinds[type] ?? { label: "Other", key: "other" };
const legend = ["Agent run", "Command", "Checks", "Review", "Owner", "Escalation", "Friction note"];

/** The Approach's table of stories' status labels, in AC2's order of the stories; three are now AC44's
 * (docs/specs/fresh-data.md). */
const statuses = {
  "/stories/the-proposal-that-was-built/": "Fixed",
  "/stories/the-file-the-harness-would-not-write/": "Fixed",
  "/stories/guessed-event-values/": "Fixed",
  "/stories/adrs-that-piled-up/": "Fixed",
};
const labels = ["Fixed", "Partly fixed", "Open"];

/** Every page in a sidebar group, with its group's label and its place in that group. */
const placed = [
  ...concepts.map((page, i) => ({ path: page.path, group: "How the factory works", place: `${i + 1} of 8` })),
  ...stories.map((page, i) => ({ path: page.path, group: "Stories", place: `${i + 1} of 4` })),
  { path: timeline, group: "The record", place: "1 of 2" },
  { path: answers, group: "The record", place: "2 of 2" },
];

/** Every page the site serves, and those of them that have a sidebar. */
const sidebarPages = placed.map((page) => page.path);
const served = ["/", ...sidebarPages, "/no-such-page"];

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

/** The text inside <main> before the page's <h1>. */
function beforeTitle(page) {
  const main = page.main();
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, main), `${new URL(page.url).pathname} has no <h1> inside <main>`);
  return page.rangeText(main.index + 1, h1.index - 1);
}

/** The events of each delivery as the timeline groups them: by delivery, in the order of each delivery's first event,
 * named by its change; an event with no delivery joins the delivery with the same pull request. In the file's order. */
function byDelivery(events) {
  const groups = new Map();
  for (const event of events) {
    if (event.delivery === null) continue;
    if (!groups.has(event.delivery)) groups.set(event.delivery, { name: event.change, pullRequest: null, events: [] });
    groups.get(event.delivery).pullRequest ??= event.pull_request;
  }
  const list = [...groups.values()];
  for (const event of events) {
    const group =
      event.delivery !== null
        ? groups.get(event.delivery)
        : list.find((candidate) => event.pull_request !== null && candidate.pullRequest === event.pull_request);
    assert.ok(group, `event ${event.id} belongs to no delivery`);
    group.events.push(event);
  }
  return list;
}

// --- AC24: the On this page list ---

/** The <nav>s outside <main> that hold the text On this page, each with its links as `{ href, text }`. */
function onThisPage(page) {
  const main = page.main();
  return page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: page.text(link.element) })));
}

/** The <h2> and <h3> headings inside <main>, in the page's order, as `{ id, text }`. */
function headings(page) {
  return page
    .elements(undefined, page.main())
    .filter((element) => element.tag === "h2" || element.tag === "h3")
    .map((element) => ({ id: element.attrs.id, text: page.text(element) }));
}

async function checkOnThisPage(path, wanted) {
  const page = await open(path);
  const found = headings(page);
  assert.deepEqual(
    found.map((heading) => straight(heading.text)),
    wanted.map((text) => straight(collapse(text))),
    `the <h2> and <h3> headings inside <main> on ${path}`,
  );
  const missing = found.filter((heading) => !heading.id).map((heading) => heading.text);
  assert.deepEqual(missing, [], `headings on ${path} with no id, so nothing can link to them`);
  const expected = [{ href: "#_top", text: "Overview" }, ...found.map((heading) => ({ href: `#${heading.id}`, text: heading.text }))];
  const navs = onThisPage(page);
  assert.ok(navs.length > 0, `${path} has no <nav> outside <main> holding On this page`);
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(expected)),
    `no On this page <nav> on ${path} holds, in order, the links ${JSON.stringify(expected)}; ` +
      `their links are ${JSON.stringify(navs)}`,
  );
}

test("AC24 /answers/ has an On this page list linking, after Overview, to each <h2> and <h3> in <main>, in order", async () => {
  await checkOnThisPage(answers, [
    "Answers",
    ...approved.answers.map((answer) => answer.question),
    "Retro",
    "What went well",
    "Causes",
    "Each change",
  ]);
});

test("AC24 /timeline/ has an On this page list linking, after Overview, to each delivery's <h2>, in order", async () => {
  await checkOnThisPage(
    timeline,
    deliveries.map((delivery) => delivery.name),
  );
});

// --- AC25: the kind of each event on the timeline ---

test("AC25 each event on /timeline/ shows its kind's label and has data-kind set to its kind's key", async () => {
  const page = await open(timeline);
  const problems = [];
  for (const event of readEvents()) {
    const kind = kindOf(event.type);
    const elements = page.byId(event.id);
    if (elements.length !== 1) {
      problems.push(`${event.id}: ${elements.length} elements have this id, not 1`);
      continue;
    }
    const [element] = elements;
    if (element.attrs["data-kind"] !== kind.key) {
      problems.push(`${event.id} (${event.type}): data-kind is ${JSON.stringify(element.attrs["data-kind"] ?? null)}, not "${kind.key}"`);
    }
    if (!holds(page.text(element), kind.label)) problems.push(`${event.id} (${event.type}): does not show the label ${kind.label}`);
  }
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems; the first 20 are listed`);
});

// --- AC26 and AC27: At a glance ---

/** The front page's <h2> At a glance, and the nodes of its section. */
async function atAGlance() {
  const page = await open("/");
  const heading = page.elements("h2", page.main()).find((element) => page.text(element) === "At a glance");
  const seen = page.elements("h2", page.main()).map((element) => page.text(element));
  assert.ok(heading, `the front page has no <h2> At a glance inside <main>; its <h2>s are ${JSON.stringify(seen)}`);
  const range = page.section(heading);
  const within = (node) => node.index >= range.from && node.index <= range.to;
  return { page, range, within };
}

test("AC26 the front page's At a glance section lists the record's five numbers, each linking to /timeline/", async () => {
  const events = readEvents();
  const count = (type) => events.filter((event) => event.type === type).length;
  const wanted = [
    `${new Set(events.map((event) => event.delivery).filter((delivery) => delivery !== null)).size} deliveries`,
    `${events.length} events`,
    `${count("orc.review.recorded.v1")} review rounds`,
    `${count("orc.run.escalated.v1")} escalations`,
    `${count("orc.friction.noted.v1")} friction notes`,
  ];
  const { page, within } = await atAGlance();
  const lists = page.all
    .filter((node) => within(node) && node.type === "element" && (node.tag === "ul" || node.tag === "ol"))
    .map((list) => list.children.filter((child) => child.tag === "li"));
  const found = lists.map((items) => items.map((item) => page.text(item)));
  const index = found.findIndex((items) => JSON.stringify(items) === JSON.stringify(wanted));
  assert.ok(index >= 0, `the At a glance section has no list whose items read ${JSON.stringify(wanted)}; its lists read ${JSON.stringify(found)}`);
  const unlinked = lists[index]
    .filter((item) => !page.siteLinks(item).some((link) => link.path === timeline && !link.hash))
    .map((item) => page.text(item));
  assert.deepEqual(unlinked, [], "items of the At a glance list that hold no link to /timeline/");
});

test("AC27 the At a glance <figure> has one row per delivery, each linking to its section with its count and one mark per event", async () => {
  const groups = byDelivery(readEvents());
  const timelinePage = await open(timeline);
  const anchors = new Map(timelinePage.elements("h2", timelinePage.main()).map((h2) => [timelinePage.text(h2), h2.attrs.id]));
  const { page, within } = await atAGlance();
  const figures = page.all.filter((node) => within(node) && node.type === "element" && node.tag === "figure");
  assert.ok(figures.length > 0, "the At a glance section holds no <figure>");

  const targets = groups.map((group) => {
    const id = anchors.get(group.name);
    assert.ok(id, `/timeline/ has no <h2> ${group.name} with an id`);
    return `${timeline}#${id}`;
  });
  const reasons = [];
  for (const figure of figures) {
    const links = page
      .siteLinks(figure)
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ element: link.element, address: `${link.path}#${link.hash}`, text: page.text(link.element) }));
    const wanted = groups.map((group, i) => ({ address: targets[i], text: group.name }));
    const got = links.map(({ address, text }) => ({ address, text }));
    if (JSON.stringify(got) !== JSON.stringify(wanted)) {
      reasons.push(`a <figure> links to ${JSON.stringify(got)}, not, in order, ${JSON.stringify(wanted)}`);
      continue;
    }
    // A row: the closest element around a delivery's link, inside the figure, that also holds an <svg>.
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
      const marks = page.elements("rect", svgs[0]).map((rect) => rect.attrs["data-kind"] ?? null);
      const kindsWanted = group.events.map((event) => kindOf(event.type).key);
      if (JSON.stringify(marks) !== JSON.stringify(kindsWanted)) {
        problems.push(
          `${group.name}: its <svg> holds ${marks.length} <rect>s with data-kind ${JSON.stringify(marks.slice(0, 12))}…, ` +
            `not ${n} with ${JSON.stringify(kindsWanted.slice(0, 12))}…`,
        );
      }
    });
    // The figure's text outside its rows: the text of each stretch of the figure between rows.
    const pieces = [];
    let from = figure.index;
    for (const row of [...rows].sort((a, b) => a.index - b.index)) {
      if (row.index > from) pieces.push(page.rangeText(from, row.index - 1));
      from = Math.max(from, row.end + 1);
    }
    pieces.push(page.rangeText(from, figure.end));
    const outside = collapse(pieces.join(" "));
    const unnamed = legend.filter((label) => !holds(outside, label));
    if (unnamed.length) problems.push(`outside its rows, the figure does not name ${unnamed.join(", ")}`);
    if (problems.length === 0) return;
    reasons.push(...problems);
  }
  assert.fail(`no <figure> in At a glance holds what AC27 asks:\n${reasons.join("\n")}`);
});

// --- AC28: the stories' status ---

for (const story of stories) {
  const label = statuses[story.path];
  test(`AC28 ${story.path} shows its status ${label} before its <h1>, and the front page's link to it holds ${label}`, async () => {
    const others = labels.filter((other) => other !== label);
    const page = await open(story.path);
    const before = beforeTitle(page);
    assert.ok(holds(before, label), `${story.path} does not show ${label} inside <main> before its <h1>; there it reads: ${JSON.stringify(before)}`);
    const wrong = others.filter((other) => holds(before, other));
    assert.deepEqual(wrong, [], `${story.path} shows other status labels before its <h1>`);
    const front = await open("/");
    const links = front.siteLinks(front.main()).filter((link) => link.path === story.path);
    assert.ok(links.length > 0, `the front page has no link to ${story.path}`);
    for (const link of links) {
      const text = front.text(link.element);
      assert.ok(holds(text, label), `the front page's link to ${story.path} does not hold ${label}: ${JSON.stringify(text)}`);
      const shown = others.filter((other) => holds(text, other));
      assert.deepEqual(shown, [], `the front page's link to ${story.path} holds other status labels`);
    }
  });
}

// --- AC29: the place and the lede ---

for (const { path, group, place } of placed) {
  test(`AC29 ${path} shows ${group} and ${place} before its <h1>, and its description as the <p> after it`, async () => {
    const page = await open(path);
    const before = beforeTitle(page);
    assert.ok(holds(before, group), `${path} does not show ${group} inside <main> before its <h1>; there it reads: ${JSON.stringify(before)}`);
    assert.ok(
      new RegExp(`(^|\\D)${escape(place)}($|\\D)`).test(before),
      `${path} does not show ${place} inside <main> before its <h1>; there it reads: ${JSON.stringify(before)}`,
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

// --- AC60 (which replaces AC30, docs/specs/live-questions.md): nothing from another address but Turnstile's script ---

/** Every CSS file in dist/, as `{ file, css }`. */
function builtCss() {
  const dist = join(root, "dist");
  const files = [];
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".css")) files.push(path);
    }
  };
  walk(dist);
  return files.sort().map((file) => ({ file: relative(root, file), css: readFileSync(file, "utf8") }));
}

/** The contents of a page's <style> elements. */
function styleElements(html) {
  return [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map((match) => match[1]);
}

/** Why a piece of CSS loads something from another address, or nothing when it does not. */
function outsideCss(css) {
  const found = [];
  if (/@import/i.test(css)) found.push("@import");
  for (const match of css.matchAll(/url\(\s*(['"]?)\s*((?:https?:|\/\/)[^'")\s]*)/gi)) found.push(`url(${match[2]})`);
  return found;
}

/** Turnstile's script, the one address on another origin that /live/ may load. */
const turnstile = "https://challenges.cloudflare.com/turnstile/v0/api.js";

/** The addresses on another origin that an element loads: its src, and a <link>'s href. */
function outsideAddresses(page) {
  const origin = new URL(page.url).origin;
  const found = [];
  for (const element of page.elements()) {
    const addresses = [];
    if ("src" in element.attrs) addresses.push(["src", element.attrs.src.trim()]);
    if (element.tag === "link" && "href" in element.attrs) addresses.push(["<link href>", element.attrs.href.trim()]);
    for (const [where, address] of addresses) {
      let url = null;
      try {
        url = new URL(address, page.url);
      } catch {
        // Not an address at all; reported as one from elsewhere.
      }
      if (!url || url.origin !== origin) found.push({ element, where, address });
    }
  }
  return found;
}

test("AC60 no page in dist/ but live/index.html loads anything from another address, and no CSS in dist/ does", () => {
  const pages = builtPages();
  assert.ok(pages.length > 0, "dist/ holds no HTML page");
  const problems = [];
  for (const { file, page, html } of pages) {
    if (file !== join("dist", "live", "index.html")) {
      for (const { element, where, address } of outsideAddresses(page)) problems.push(`${file}: <${element.tag}> ${where} ${address}`);
    }
    for (const css of styleElements(html)) for (const found of outsideCss(css)) problems.push(`${file}: <style> holds ${found}`);
  }
  for (const { file, css } of builtCss()) for (const found of outsideCss(css)) problems.push(`${file} holds ${found}`);
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} things loaded from another address; the first 20 are listed`);
});

test("AC60 on live/index.html the one address on another origin is one <script>'s src, Turnstile's script", () => {
  const live = builtPages().find(({ file }) => file === join("dist", "live", "index.html"));
  assert.ok(live, "dist/live/index.html does not exist");
  const found = outsideAddresses(live.page);
  const shown = found.map(({ element, where, address }) => `<${element.tag}> ${where} ${address}`);
  assert.equal(found.length, 1, `live/index.html loads ${found.length} addresses from another origin, not 1: ${JSON.stringify(shown)}`);
  const [{ element, where, address }] = found;
  assert.ok(element.tag === "script" && where === "src", `live/index.html's one address on another origin is not a <script>'s src: ${shown[0]}`);
  assert.ok(address.startsWith(turnstile), `live/index.html's one <script> from another origin does not start with ${turnstile}: ${address}`);
});

// --- AC31: the accent colour and the stylesheet on every page ---

/** The CSS rules of a stylesheet with no rule nested inside them, as `{ selectors, body }`, comments removed. */
function rules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found = [];
  const starts = [];
  let selectorFrom = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "{") {
      starts.push({ selector: text.slice(selectorFrom, i), from: i + 1, nested: false });
      if (starts.length > 1) starts[starts.length - 2].nested = true;
      selectorFrom = i + 1;
    } else if (text[i] === "}") {
      const open = starts.pop();
      if (open && !open.nested) {
        found.push({ selectors: open.selector.split(",").map((selector) => selector.trim().replace(/\s+/g, " ")), body: text.slice(open.from, i) });
      }
      selectorFrom = i + 1;
    } else if (text[i] === ";" && starts.length === 0) {
      selectorFrom = i + 1;
    }
  }
  return found;
}

/** The last value a stylesheet gives `property` in the rules for `selector`, or null. */
function declared(css, selectors, property) {
  let value = null;
  for (const rule of rules(css)) {
    if (!rule.selectors.some((selector) => selectors.includes(selector))) continue;
    for (const match of rule.body.matchAll(new RegExp(`(?:^|[;\\s])${escape(property)}\\s*:\\s*([^;]*)`, "g"))) value = match[1].trim();
  }
  return value;
}

/** WCAG 2's contrast ratio between two six-digit hex colours. */
function contrast(first, second) {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
    const linear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const themes = [
  { name: "dark", selectors: [":root"], background: "#17181c" },
  { name: "light", selectors: [":root[data-theme='light']", ':root[data-theme="light"]', ":root[data-theme=light]"], background: "#ffffff" },
];

for (const theme of themes) {
  test(`AC31 src/styles/site.css sets --sl-color-accent-high in ${theme.selectors[0]} to a hex colour with at least 4.5:1 contrast against ${theme.background}`, () => {
    assert.ok(existsSync(stylesheet), "src/styles/site.css does not exist");
    const value = declared(readFileSync(stylesheet, "utf8"), theme.selectors, "--sl-color-accent-high");
    assert.ok(value !== null, `src/styles/site.css does not set --sl-color-accent-high in its ${theme.selectors[0]} block`);
    assert.match(value, /^#[0-9a-fA-F]{6}$/, `--sl-color-accent-high in ${theme.selectors[0]} is ${JSON.stringify(value)}, not a six-digit hex colour`);
    const ratio = contrast(value, theme.background);
    assert.ok(ratio >= 4.5, `${value} against ${theme.background} has a contrast ratio of ${ratio.toFixed(2)}:1, under 4.5:1`);
  });
}

test("AC31 every HTML page in dist/ gets the site's stylesheet: its <style> or linked CSS declares --fr-accent", () => {
  const dist = join(root, "dist");
  const pages = builtPages();
  assert.ok(pages.length > 0, "dist/ holds no HTML page");
  const declares = (css) => /(^|[{;\s])--fr-accent\s*:/.test(css.replace(/\/\*[\s\S]*?\*\//g, ""));
  const cache = new Map();
  const without = [];
  for (const { file, page } of pages) {
    const origin = new URL(page.url).origin;
    const linked = page
      .elements("link")
      .filter((link) => (link.attrs.rel ?? "").toLowerCase().split(/\s+/).includes("stylesheet") && link.attrs.href)
      .map((link) => new URL(link.attrs.href.trim(), page.url))
      .filter((url) => url.origin === origin)
      .map((url) => join(dist, decodeURIComponent(url.pathname)));
    const sheets = linked.map((path) => {
      if (!cache.has(path)) cache.set(path, existsSync(path) ? readFileSync(path, "utf8") : "");
      return cache.get(path);
    });
    if (![...styleElements(page.html), ...sheets].some(declares)) without.push(file);
  }
  assert.deepEqual(without, [], "pages in dist/ whose CSS does not declare --fr-accent");
});

// --- AC32: Starlight's own features stay ---

for (const path of served) {
  test(`AC32 ${path} still has Starlight's search, its theme selector and its Skip to content link${sidebarPages.includes(path) ? ", and its menu button" : ""}`, async () => {
    const { status, page } = await visit(path);
    assert.equal(status, path === "/no-such-page" ? 404 : 200, `${path} answers ${status}`);
    assert.ok(page.elements("site-search").length > 0, `${path} has no site-search element`);
    const selects = page.elements("starlight-theme-select").flatMap((element) => page.elements("select", element));
    const offers = selects.map((select) => page.elements("option", select).map((option) => page.text(option)));
    assert.ok(
      offers.some((options) => ["Dark", "Light", "Auto"].every((option) => options.includes(option))),
      `${path} has no starlight-theme-select whose <select> offers Dark, Light and Auto; it offers ${JSON.stringify(offers)}`,
    );
    const skip = page.links().filter((link) => link.href === "#_top" && page.text(link.element) === "Skip to content");
    assert.ok(skip.length > 0, `${path} has no link Skip to content to #_top`);
    assert.ok(
      page.elements("h1").some((h1) => h1.attrs.id === "_top"),
      `${path} has no <h1> whose id is _top, where Skip to content lands`,
    );
    if (!sidebarPages.includes(path)) return;
    const ids = new Set(page.elements().map((element) => element.attrs.id).filter(Boolean));
    const buttons = page
      .elements("button")
      .filter((button) => page.text(button) === "Menu")
      .filter((button) => ids.has(button.attrs.popovertarget) || ids.has(button.attrs["aria-controls"]));
    const menus = page.elements("starlight-menu-button");
    assert.ok(
      buttons.length > 0 || menus.length > 0,
      `${path} has no menu button: neither a starlight-menu-button element nor a <button> Menu that opens an element on the page`,
    );
  });
}
