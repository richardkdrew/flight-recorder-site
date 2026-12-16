// Live questions on two pages: AC110 to AC121 of docs/specs/live-two-pages.md.
//
// The pages are fetched from the site served by startSite(); `citedBlocks` (src/answers.ts) and the page's words
// (src/live/messages.ts) are imported directly; the ask's cache label and the retro's stream are read from the site
// started by startLiveSite(), with fakes for Turnstile and AI Gateway, so no test reaches the model or spends money;
// AC120 reads every HTML and CSS file in dist/ after `make build`.
//
// Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones.
// The expected ids, kinds and titles come from data/events.jsonl and acceptance/prepared-answers.json; a cited event's
// title is the <h2> of the /timeline/ section holding its element, read from /timeline/.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import { eventFacts, numbered, sourceLabels, splitCited } from "./citations.mjs";
import { readEvents, root } from "./events.mjs";
import { changeTitle, concepts, menu, stories, timeline } from "./expected.mjs";
import { collapse, pagePath, straight } from "./html.mjs";
import { ask, described, retro, startLiveSite, TOKEN, textReply, toolCall } from "./live.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

const live = "/live/";
const liveRetro = "/live/retro/";
const answers = "/answers/";
const paidFor = "/live/paid-for/";

const plain = (text) => straight(collapse(text));

const approved = JSON.parse(readFileSync(resolve(root, "acceptance/prepared-answers.json"), "utf8"));

// --- The Approach's fixed text ---

const askLede = "Ask anything about how the Orc Factory's AI agents really built Flight Recorder, change by change.";
const retroLede =
  "A retro is a quick review of the last five changes the owner accepted: what went well, what kept going wrong, and one proposal to improve the factory.";
const examples = [
  "Which change took the most build attempts, and why?",
  "When did the agents have to stop and ask the owner?",
  "How often did the reviewer send work back?",
  "What was the longest wait for the owner, and what for?",
  "Which problem kept coming back?",
];
const formText =
  "Your question Ask Try one: Which change took the most build attempts, and why? When did the agents have to stop and " +
  "ask the owner? How often did the reviewer send work back? What was the longest wait for the owner, and what for? " +
  "Which problem kept coming back? An AI model reads the record and usually answers within a minute, linking each " +
  "event it used so you can check.";
const retroBlockText = "Run a retro It takes a minute or two, and you can read each part as it's written.";
const noScript = "Questions and retros need JavaScript. The prepared answers work without it.";
const aboutSummary = "About live questions and retros";
const aboutItems = [
  "Answers and retros are written by Claude Haiku 5.5, through Cloudflare's AI Gateway.",
  "Questions are kept in the site's logs, so don't type anything private.",
  "Each visitor gets 10 live runs an hour, questions and retros together, and the site spends no more than $0.50 a day in total.",
  "A question asked again, word for word, within a day is answered from the cache for free.",
  "See what live questions have cost so far.",
];

// --- The site, started once for the page tests, on first use ---

let siteStarting;
let visit;
let liveStarting;
after(async () => {
  if (siteStarting) (await siteStarting.catch(() => null))?.stop();
  if (liveStarting) {
    const site = await liveStarting.catch(() => null);
    if (site) {
      site.gateway.release();
      await site.stop();
    }
  }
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

/** The site started by startLiveSite(), shared by the live tests, started on first use. */
async function liveSite() {
  if (!liveStarting) liveStarting = startLiveSite();
  const site = await liveStarting;
  site.gateway.clear();
  site.verify = true;
  return site;
}

// --- Reading pages ---

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whether `text` holds `phrase` as whole words, matching case. */
function holds(text, phrase) {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(phrase)}($|[^A-Za-z0-9])`).test(text);
}

const classes = (node) => (node.attrs?.class ?? "").split(/\s+/).filter(Boolean);

/** The element children of a node. */
const elementChildren = (node) => node.children.filter((child) => child.type === "element");

/** The page's content: the one `.sl-markdown-content` element inside `<main>`. */
function content(page, path) {
  const found = page.elements(undefined, page.main()).filter((element) => classes(element).includes("sl-markdown-content"));
  assert.equal(found.length, 1, `${path}'s <main> holds ${found.length} .sl-markdown-content elements, not 1`);
  return found[0];
}

/** Check the page's <h1> and that the first element after it is a <p> reading `lede`. */
function assertTitleAndLede(page, path, title, lede) {
  const h1 = page.h1();
  assert.equal(h1 ? plain(page.text(h1)) : "(no <h1>)", title, `${path}'s <h1>`);
  const next = page.all.slice(h1.end + 1).find((node) => node.type === "element");
  assert.ok(next, `${path} has no element after its <h1>`);
  assert.equal(next.tag, "p", `the first element after ${path}'s <h1> is a <${next.tag}>, not a <p>`);
  assert.equal(plain(page.text(next)), plain(lede), `the text of the <p> after ${path}'s <h1>`);
}

/** The first `<details>` in `<main>` after node `from`. */
function detailsAfter(page, path, from) {
  const found = page.elements("details", page.main()).find((element) => element.index > from.end);
  assert.ok(found, `${path}'s <main> holds no <details> after the element it checks`);
  return found;
}

/** Check that the text of `<main>` after `element`, up to its `<details>`, is Part D's line, with `work without it` its
 * one link, to /answers/. */
function assertNoScriptLine(page, path, element, what) {
  const details = detailsAfter(page, path, element);
  const text = plain(page.rangeText(element.end + 1, details.index - 1));
  assert.equal(text, noScript, `the text of ${path}'s <main> after ${what}, up to its <details>`);
  const links = page
    .siteLinks()
    .filter((link) => link.element.index > element.end && link.element.index < details.index)
    .map((link) => ({ text: plain(page.text(link.element)), path: link.path, hash: link.hash }));
  assert.deepEqual(links, [{ text: "work without it", path: answers, hash: "" }], `the links in ${path}'s <main> after ${what}, up to its <details>`);
}

// --- AC110: the Ask page ---

/** /live/ and the <form> that is the first element of its content. */
async function askForm() {
  const page = await open(live);
  const box = content(page, live);
  const [first] = elementChildren(box);
  assert.ok(first, `${live}'s .sl-markdown-content holds no element`);
  assert.equal(first.tag, "form", `the first element of ${live}'s .sl-markdown-content is a <${first.tag}>, not a <form>`);
  return { page, form: first };
}

test("AC110 /live/ answers 200 with the <h1> Ask a question, and the first element after it is the lede", async () => {
  const page = await open(live);
  assertTitleAndLede(page, live, "Ask a question", askLede);
});

test("AC110 the first element of /live/'s content is a <form> whose text is exactly the Approach's", async () => {
  const { page, form } = await askForm();
  assert.equal(plain(page.text(form)), plain(formText), "the text of the <form>");
});

test("AC110 /live/'s <form> holds a <label> Your question for a <textarea name=question maxlength=500> with the placeholder", async () => {
  const { page, form } = await askForm();
  const areas = page.elements("textarea", form).filter((element) => element.attrs.name === "question");
  assert.equal(areas.length, 1, `the <form> holds ${areas.length} <textarea name="question">, not 1`);
  const [area] = areas;
  assert.equal(area.attrs.maxlength, "500", "the <textarea>'s maxlength");
  assert.equal(area.attrs.placeholder, examples[0], "the <textarea>'s placeholder");
  const labels = page.elements("label", form).filter((label) => plain(page.text(label)) === "Your question");
  assert.equal(labels.length, 1, `the <form> holds ${labels.length} <label>s reading Your question, not 1`);
  const [label] = labels;
  const byFor = Boolean(label.attrs.for) && label.attrs.for === area.attrs.id;
  const byNesting = page.inside(area, label);
  assert.ok(
    byFor || byNesting,
    `the <label> Your question is not for the <textarea>: its for is ${JSON.stringify(label.attrs.for ?? null)}, the <textarea>'s id ${JSON.stringify(area.attrs.id ?? null)}`,
  );
});

test("AC110 /live/'s <form> holds a <button> Ask and the five examples as <button type=button>s, in order", async () => {
  const { page, form } = await askForm();
  const buttons = page.elements("button", form);
  assert.ok(
    buttons.some((button) => plain(page.text(button)) === "Ask"),
    `the <form> holds no <button> reading Ask; its buttons read ${JSON.stringify(buttons.map((button) => page.text(button)))}`,
  );
  const typed = buttons.filter((button) => button.attrs.type === "button").map((button) => plain(page.text(button)));
  assert.deepEqual(typed, examples, "the <button type=\"button\">s in the <form>, in order");
});

test("AC110 the text of /live/'s <main> after the form, up to its <details>, is Part D's line, linking work without it to /answers/", async () => {
  const { page, form } = await askForm();
  assertNoScriptLine(page, live, form, "the <form>");
});

// --- AC111: the Retro page ---

test("AC111 /live/retro/ answers 200 with the <h1> Run a retro, and the first element after it is the lede", async () => {
  const page = await open(liveRetro);
  assertTitleAndLede(page, liveRetro, "Run a retro", retroLede);
});

test("AC111 the first element of /live/retro/'s content reads the button and its line, its first element a <button> Run a retro, then Part D's line up to its <details>", async () => {
  const page = await open(liveRetro);
  const box = content(page, liveRetro);
  const [first] = elementChildren(box);
  assert.ok(first, `${liveRetro}'s .sl-markdown-content holds no element`);
  assert.equal(plain(page.text(first)), plain(retroBlockText), `the text of the first element (<${first.tag}>) of ${liveRetro}'s content`);
  const [inner] = elementChildren(first);
  assert.ok(inner, `the first element of ${liveRetro}'s content holds no element`);
  assert.equal(inner.tag, "button", `the first element inside it is a <${inner.tag}>, not a <button>`);
  assert.equal(plain(page.text(inner)), "Run a retro", "the text of its <button>");
  assertNoScriptLine(page, liveRetro, first, "that element");
});

// --- AC112: the closed section on both pages ---

for (const path of [live, liveRetro]) {
  test(`AC112 ${path}'s content holds exactly one closed <details>, after every other element holding text`, async () => {
    const page = await open(path);
    const box = content(page, path);
    const all = page.elements("details", box);
    assert.equal(all.length, 1, `${path}'s content holds ${all.length} <details>, not 1`);
    const [details] = all;
    assert.ok(!("open" in details.attrs), `${path}'s <details> has an open attribute`);
    const later = page
      .elements(undefined, box)
      .filter((element) => element !== box && !page.inside(element, details) && !page.inside(details, element))
      .filter((element) => element.index > details.index && page.text(element) !== "")
      .map((element) => `<${element.tag}> ${JSON.stringify(page.text(element).slice(0, 80))}`);
    assert.deepEqual(later, [], `elements of ${path}'s content holding text after its <details>`);
  });

  test(`AC112 ${path}'s <details> reads ${aboutSummary}, then one list of the five items, the last linking to /live/paid-for/`, async () => {
    const page = await open(path);
    const [details] = page.elements("details", content(page, path));
    assert.ok(details, `${path}'s content holds no <details>`);
    const summaries = page.elements("summary", details);
    assert.ok(summaries.length >= 1, `${path}'s <details> has no <summary>`);
    const summary = summaries[0];
    assert.equal(plain(page.text(summary)), aboutSummary, `the text of ${path}'s <summary>`);
    const lists = page.elements(undefined, details).filter((element) => (element.tag === "ul" || element.tag === "ol") && element.index > summary.end);
    assert.equal(lists.length, 1, `${path}'s <details> holds ${lists.length} lists after its <summary>, not 1`);
    const items = page.elements("li", lists[0]);
    assert.deepEqual(items.map((item) => plain(page.text(item))), aboutItems.map(plain), `the <li>s of ${path}'s <details>`);
    const last = items.at(-1);
    const links = page.links(last).map((link) => ({ text: plain(page.text(link.element)), path: link.url ? pagePath(link.url.pathname) : link.href, hash: link.url?.hash ?? "" }));
    assert.deepEqual(links, [{ text: "See what live questions have cost so far", path: paidFor, hash: "" }], `the links in the last <li> of ${path}'s <details>`);
  });
}

// --- AC113: the sidebar ---

/** AC113: the group labels and pages of the sidebar, in order, as one list: AC102's with /live/retro/ after /live/. */
const sidebarOrder = menu.flatMap((group) => [
  group.label,
  ...group.items.flatMap((item) => (typeof item === "string" ? [item] : [item.label, ...item.pages])),
]);
const menuLabels = new Set(sidebarOrder.filter((entry) => !entry.startsWith("/")));
const menuPages = menu.flatMap((group) => group.pages);

const expectedOrder = [
  "The Orc Factory",
  "/architecture/",
  "How it works",
  ...concepts.map((page) => page.path),
  "/terms/",
  "Flight Recorder",
  live,
  liveRetro,
  answers,
  timeline,
  "What it found",
  ...stories.map((page) => page.path),
  paidFor,
];

/** AC113: the six pages whose sidebar label it names. */
const sidebarLabels = [
  { path: live, label: "Ask a question" },
  { path: liveRetro, label: "Run a retro" },
  { path: answers, label: "Prepared answers" },
  { path: timeline, label: "Timeline" },
  { path: paidFor, label: "What live questions cost" },
  { path: "/concepts/frozen-tests/", label: "Tests frozen before the build" },
];

/** The sidebars of a page: its <nav>s outside <main>. */
function sidebarNavs(page) {
  const main = page.main();
  return page.elements("nav").filter((nav) => !page.inside(nav, main));
}

/** Where a link leads on the site, as `{ path, hash }`, or null for another site. */
function target(page, element) {
  const href = (element.attrs.href ?? "").trim();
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

/** The page's sidebar whose group labels and links read AC113's order, or null. */
function menuSidebar(page) {
  return sidebarNavs(page).find((nav) => JSON.stringify(menuOrder(page, nav)) === JSON.stringify(expectedOrder)) ?? null;
}

for (const path of menuPages) {
  test(`AC113 ${path} answers 200 and has a sidebar with the groups and the 19 pages in order, /live/retro/ after /live/`, async () => {
    const page = await open(path);
    const orders = sidebarNavs(page).map((nav) => menuOrder(page, nav));
    assert.ok(
      menuSidebar(page),
      `${path} has no sidebar (a <nav> outside <main>) whose group labels and links read, in order, ${JSON.stringify(expectedOrder)}; ` +
        `its <nav>s outside <main> read ${JSON.stringify(orders)}`,
    );
  });

  test(`AC113 ${path}'s sidebar reads the six labels AC113 names, and What it found for the stories' subgroup`, async () => {
    const page = await open(path);
    const nav = menuSidebar(page);
    assert.ok(nav, `${path} has no sidebar whose group labels and links read AC113's order`);
    const got = sidebarLabels.map((own) => ({
      path: own.path,
      labels: page
        .siteLinks(nav)
        .filter((link) => link.path === own.path && !link.hash)
        .map((link) => plain(page.text(link.element))),
    }));
    assert.deepEqual(got, sidebarLabels.map((own) => ({ path: own.path, labels: [own.label] })), `the text of ${path}'s sidebar links to those six pages`);
    // The subgroup's label is the text that comes before the first story's link and after the link to /timeline/.
    const order = menuOrder(page, nav);
    const first = order.indexOf(stories[0].path);
    assert.equal(order[first - 1], "What it found", `the label before the first story in ${path}'s sidebar`);
  });
}

// --- AC114: the place line and the lede ---

/** The text inside <main> before the page's <h1>. */
function beforeTitle(page) {
  const main = page.main();
  const h1 = page.h1();
  assert.ok(h1 && page.inside(h1, main), `${new URL(page.url).pathname} has no <h1> inside <main>`);
  return page.rangeText(main.index + 1, h1.index - 1);
}

const flightPlaces = [
  [live, "1 of 9"],
  [liveRetro, "2 of 9"],
  [answers, "3 of 9"],
  [timeline, "4 of 9"],
  ...stories.map((story, i) => [story.path, `${5 + i} of 9`]),
  [paidFor, "9 of 9"],
];
const factoryPages = menu[0].pages;
const placed = [
  ...factoryPages.map((path, i) => ({ path, group: "The Orc Factory", place: `${i + 1} of ${factoryPages.length}` })),
  ...flightPlaces.map(([path, place]) => ({ path, group: "Flight Recorder", place })),
];

/** Why a page does not show its group and place before its <h1> and its description as the <p> after it, or nothing. */
async function placeProblems({ path, group, place }) {
  await open("/");
  const { status, page } = await visit(path);
  if (status !== 200) return [`${path} answers ${status}, not 200`];
  const problems = [];
  const h1 = page.h1();
  if (!h1 || !page.inside(h1, page.main())) return [`${path} has no <h1> inside <main>`];
  const shown = beforeTitle(page);
  if (!holds(shown, group)) problems.push(`${path} does not show ${group} inside <main> before its <h1>; there it reads: ${JSON.stringify(shown)}`);
  if (!new RegExp(`(^|\\D)${escape(place)}($|\\D)`).test(shown)) {
    problems.push(`${path} does not show ${place} inside <main> before its <h1>; there it reads: ${JSON.stringify(shown)}`);
  }
  const meta = page.elements("meta").find((element) => element.attrs.name === "description");
  const next = page.all.slice(h1.end + 1).find((node) => node.type === "element");
  if (!meta || !meta.attrs.content) problems.push(`${path} has no <meta name="description"> with a content`);
  else if (!next || next.tag !== "p") problems.push(`the first element after ${path}'s <h1> is ${next ? `a <${next.tag}>` : "missing"}, not a <p>`);
  else if (page.text(next) !== collapse(meta.attrs.content)) {
    problems.push(`the <p> after ${path}'s <h1> reads ${JSON.stringify(page.text(next))}, not its description ${JSON.stringify(collapse(meta.attrs.content))}`);
  }
  return problems;
}

test("AC114 each of the 19 pages shows its top group and its place (1 of 10 to 10 of 10, 1 of 9 to 9 of 9) before its <h1>, and its description as the <p> after it", async () => {
  assert.equal(placed.length, 19, "the pages AC114 places");
  const problems = [];
  for (const entry of placed) problems.push(...(await placeProblems(entry)));
  assert.deepEqual(problems, [], "the pages' place lines and ledes");
});

// --- AC115: citedBlocks ---

const answersFile = resolve(root, "src/answers.ts");

async function loadCitedBlocks() {
  assert.ok(existsSync(answersFile), "src/answers.ts does not exist");
  const module = await import(pathToFileURL(answersFile).href);
  assert.equal(typeof module.citedBlocks, "function", "src/answers.ts exports no citedBlocks function");
  return module.citedBlocks;
}

const A = "0a1b2c3d4e5f60718293a4b5c6d7e8f9";
const B = "b0c1d2e3f405162738495a6b7c8d9e0f";
const C = "c9d8e7f60514233241505f6e7d8c9bab";
const D = "d1e2f3a4b5c6d7e8f90a1b2c3d4e5f60";
const cite = (x) => ({ id: x, href: `/timeline/#${x}` });
const text = (t) => ({ kind: "text", text: t });
const citeSpan = (n, href) => ({ kind: "cite", n, href });
const texts = ["First `" + B + "`, then " + A + " and " + B + ".\n- Not cited: " + C, "Last, " + D + "."];
const cites = [cite(A), cite(B), cite(D)];

test("AC115 citedBlocks gives each text's blocks with each whole-word cited id as a numbered cite span", async () => {
  const citedBlocks = await loadCitedBlocks();
  const result = citedBlocks(texts, cites);
  assert.deepEqual(
    result?.blocks,
    [
      [
        {
          kind: "paragraph",
          lines: [[text("First "), citeSpan(1, cite(B).href), text(", then "), citeSpan(2, cite(A).href), text(" and "), citeSpan(1, cite(B).href), text(".")]],
        },
        { kind: "list", items: [[text("Not cited: " + C)]] },
      ],
      [{ kind: "paragraph", lines: [[text("Last, "), citeSpan(3, cite(D).href), text(".")]] }],
    ],
    "citedBlocks(...).blocks",
  );
});

test("AC115 citedBlocks gives the sources in number order, by first occurrence", async () => {
  const citedBlocks = await loadCitedBlocks();
  const result = citedBlocks(texts, cites);
  assert.deepEqual(
    result?.sources,
    [
      { n: 1, id: B, href: cite(B).href },
      { n: 2, id: A, href: cite(A).href },
      { n: 3, id: D, href: cite(D).href },
    ],
    "citedBlocks(...).sources",
  );
});

test("AC115 with the second text left out, the citation that never occurs is still number 3 in the sources", async () => {
  const citedBlocks = await loadCitedBlocks();
  const result = citedBlocks([texts[0]], cites);
  const found = (result?.sources ?? []).find((source) => source.id === D);
  assert.deepEqual(found, { n: 3, id: D, href: cite(D).href }, "D's entry in citedBlocks(...).sources");
});

test("AC115 an id straight after a letter is not a cite span", async () => {
  const citedBlocks = await loadCitedBlocks();
  const result = citedBlocks(["x" + A], [cite(A)]);
  assert.ok(Array.isArray(result?.blocks), `citedBlocks(...).blocks is not an array: ${JSON.stringify(result)}`);
  const spans = result.blocks.flat().flatMap((block) => (block.kind === "list" ? block.items : block.lines)).flat();
  assert.ok(spans.length > 0, `citedBlocks(["x" + A], ...) gives no spans: ${JSON.stringify(result.blocks)}`);
  const found = spans.filter((span) => span.kind === "cite");
  assert.deepEqual(found, [], "the cite spans of citedBlocks([\"x\" + A], [cite(A)])");
});

// --- AC116: citations on /answers/ ---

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

/** The blocks whose elements start in a node range and sit directly in it, and anything else found there. */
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

/** A piece of a line as the owner's four rules render it, with each cited id an <a> reading [n] to its href. */
function citedPiece(piece, sources, tag) {
  return splitCited(piece, sources)
    .map((part) => {
      if (part.source) return `<a href="${part.source.href}">[${part.source.n}]</a>`;
      return tag ? `<${tag}>${part.text}</${tag}>` : part.text;
    })
    .join("");
}

/** A line's spans as one string: text as it is, code and bold as tags, cited ids as links, whitespace collapsed. */
function expectedLine(line, sources) {
  let out = "";
  let plainText = "";
  let at = 0;
  const flush = () => {
    out += citedPiece(plainText, sources, null);
    plainText = "";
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
        plainText += marker;
        at += marker.length;
      }
      continue;
    }
    plainText += line[at];
    at += 1;
  }
  flush();
  return collapse(out);
}

/** The blocks a text renders as under the owner's four rules, with its cited ids as numbered links. */
function expectedBlocks(itemText, sources) {
  const blocks = [];
  let previousBlank = true;
  for (const line of itemText.split("\n")) {
    if (line.trim() === "") {
      previousBlank = true;
      continue;
    }
    const kind = line.startsWith("- ") ? "ul" : "p";
    const lineText = expectedLine(kind === "ul" ? line.slice(2) : line, sources);
    const last = blocks.at(-1);
    if (!previousBlank && last && last.kind === kind) last.lines.push(lineText);
    else blocks.push({ kind, lines: [lineText] });
    previousBlank = false;
  }
  return blocks;
}

/** The heading of the given tag in <main>, after node `after` when given, whose text is exactly `title`. */
function headingNamed(page, tag, title, after = -1) {
  const candidates = page.elements(tag, page.main()).filter((element) => element.index > after);
  const found = candidates.find((element) => plain(page.text(element)) === title);
  assert.ok(found, `there is no <${tag}> "${title}" where one should be; the <${tag}> headings there read ${JSON.stringify(candidates.map((element) => page.text(element)))}`);
  return found;
}

/** The node range after `heading`, up to the next heading of any level or the end of <main>. */
function underHeading(page, heading) {
  const last = page.main().end;
  for (let i = heading.end + 1; i <= last; i += 1) if (/^h[1-6]$/.test(page.all[i].tag ?? "")) return { from: heading.end + 1, to: i - 1 };
  return { from: heading.end + 1, to: last };
}

/** The elements whose start lies in a node range, of the given tag. */
function elementsIn(page, range, tag) {
  return page.all.slice(range.from, range.to + 1).filter((node) => node.type === "element" && (!tag || node.tag === tag));
}

/** The next element sibling of a node. */
function nextSibling(node) {
  const siblings = node.parent.children;
  return siblings.slice(siblings.indexOf(node) + 1).find((child) => child.type === "element");
}

/** Check the Sources paragraph and list for an item: the first <p> reading Sources in `range` after node `from`, and
 * the <ul> after it, each <li> holding one link to its source's href reading `[n] <kind> · <title>`. */
function assertSources(page, range, from, sources, label, where) {
  const title = elementsIn(page, range, "p").find((element) => element.index > from && plain(page.text(element)) === "Sources");
  assert.ok(title, `${where}: no <p> reading Sources after its text`);
  const list = nextSibling(title);
  assert.ok(list && list.tag === "ul", `${where}: the element after its Sources <p> is ${list ? `a <${list.tag}>` : "missing"}, not a <ul>`);
  const items = list.children.filter((child) => child.type === "element");
  const got = items.map((item) => ({
    tag: item.tag,
    links: page.links(item).map((link) => ({ href: link.href, text: plain(page.text(link.element)) })),
  }));
  const wanted = sources.map((source) => ({ tag: "li", links: [{ href: source.href, text: plain(`[${source.n}] ${label(source.href)}`) }] }));
  assert.deepEqual(got, wanted, `${where}: its Sources list`);
  return title;
}

/** The labels of /timeline/'s events, by href. */
async function labels() {
  return sourceLabels(await open(timeline), readEvents());
}

/** The Answers section's <h3>s, one per answer. */
async function answerHeadings(page) {
  const section = page.section(headingNamed(page, "h2", "Answers"));
  const headings = elementsIn(page, section, "h3");
  assert.equal(headings.length, approved.answers.length, `the number of <h3>s under Answers on ${answers}`);
  return headings;
}

approved.answers.forEach((answer, i) => {
  test(`AC116 answer ${i + 1}'s text is rendered with each cited id as a link reading [n], then Sources and its list`, async () => {
    const label = await labels();
    const page = await open(answers);
    const heading = (await answerHeadings(page))[i];
    const range = underHeading(page, heading);
    const sources = numbered([answer.text], answer.cites);
    const title = assertSources(page, range, heading.end, sources, label, `answer ${i + 1}`);
    const found = renderedBlocks(page, { from: heading.end + 1, to: title.index - 1 });
    assert.deepEqual(found, expectedBlocks(answer.text, sources), `answer ${i + 1}'s text, as the page renders it`);
  });
});

/** The items of a Retro list found in order in a heading's section, each with its text's last node and the node range
 * up to the next item's text; fails unless every item's text is rendered as AC116 renders it. */
function retroItems(page, heading, items) {
  const section = page.section(heading);
  const candidates = elementsIn(page, section).filter((element) => element.tag === "p" || element.tag === "ul");
  const found = [];
  let cursor = section.from - 1;
  items.forEach((item, number) => {
    const sources = numbered([item.text], item.cites);
    const wanted = expectedBlocks(item.text, sources).map((block) => JSON.stringify(block));
    const first = candidates.find((element) => element.index > cursor && JSON.stringify(blockOf(element)) === wanted[0]);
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
    found.push({ item, sources, start: first.index, textEnd: end });
    cursor = end;
  });
  return found.map((entry, i) => ({ ...entry, range: { from: entry.start, to: i + 1 < found.length ? found[i + 1].start - 1 : section.to } }));
}

for (const [title, items, what] of [
  ["What went well", approved.retro.wentWell, "went-well item"],
  ["Causes", approved.retro.causes, "cause"],
]) {
  test(`AC116 each ${what} under ${title} is rendered, then Sources and its list`, async () => {
    const label = await labels();
    const page = await open(answers);
    const retroHeading = headingNamed(page, "h2", "Retro");
    const heading = headingNamed(page, "h3", title, retroHeading.index);
    for (const [number, entry] of retroItems(page, heading, items).entries()) {
      assertSources(page, entry.range, entry.textEnd, entry.sources, label, `${what} ${number + 1}`);
    }
  });
}

test("AC116 /answers/ holds no paragraph starting Cites:", async () => {
  const page = await open(answers);
  const found = page.elements("p").filter((element) => plain(page.text(element)).startsWith("Cites:"));
  assert.deepEqual(found.map((element) => page.text(element).slice(0, 80)), [], `paragraphs on ${answers} starting Cites:`);
});

// --- AC117: /live/events.json ---

test("AC117 /live/events.json answers 200 with each event's kind and the title of its /timeline/ section, by id", async () => {
  await open(timeline);
  const response = await fetch(`${(await siteStarting).address}/live/events.json`, { signal: AbortSignal.timeout(30_000) });
  const body = await response.text();
  assert.equal(response.status, 200, `/live/events.json answers ${response.status}, not 200: ${body.slice(0, 300)}`);
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    assert.fail(`/live/events.json is not JSON: ${body.slice(0, 300)}`);
  }
  assert.ok(json !== null && typeof json === "object" && !Array.isArray(json), `/live/events.json is not a JSON object: ${body.slice(0, 300)}`);
  const events = readEvents();
  const facts = eventFacts(await open(timeline), events);
  const untitled = events.filter((event) => facts.get(event.id).title === null).map((event) => event.id);
  assert.deepEqual(untitled.slice(0, 10), [], "events with no element on /timeline/, so no section title to expect");
  const wantedKeys = events.map((event) => event.id).sort();
  const gotKeys = Object.keys(json).sort();
  assert.deepEqual(
    { missing: wantedKeys.filter((id) => !(id in json)).slice(0, 10), extra: gotKeys.filter((id) => !facts.has(id)).slice(0, 10) },
    { missing: [], extra: [] },
    "the keys of /live/events.json against the event ids of data/events.jsonl",
  );
  const wrong = events
    .filter((event) => JSON.stringify(json[event.id]) !== JSON.stringify(facts.get(event.id)))
    .map((event) => `${event.id}: ${JSON.stringify(json[event.id])}, not ${JSON.stringify(facts.get(event.id))}`);
  assert.deepEqual(wrong.slice(0, 10), [], `${wrong.length} events whose value is not {kind, title}; the first 10 are listed`);
});

// --- AC118: the cache label on the ask ---

const limit = { timeout: 6 * 60_000 };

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

/** The two recorded replies of an answer citing an event its tool call returned. */
function recordedAnswer(event) {
  const until = new Date(Date.parse(event.time) + 1000).toISOString();
  return [
    toolCall("find_events", { since: event.time, until }, { input_tokens: 2400, output_tokens: 80 }),
    toolCall("answer", { kind: "answer", text: answerText, cites: [event.id] }, { input_tokens: 3100, output_tokens: 120 }),
  ];
}

/** Check an ask answered 200 JSON with exactly `wanted`. */
function assertBody(answer, wanted, what) {
  assert.equal(answer.status, 200, `${what} answered ${described(answer)}`);
  assert.equal(answer.type, "application/json", `${what} answered ${described(answer)}`);
  assert.deepEqual(answer.json, wanted, `${what}'s body`);
}

test("AC118 the same question twice, its replies first MISS then HIT, answers cached false and then cached true", limit, async () => {
  const event = lonelyEvent();
  const site = await liveSite();
  const recorded = recordedAnswer(event);
  site.gateway.queue(...recorded.map((reply) => ({ message: reply, cache: "MISS" })));
  site.gateway.queue(...recorded.map((reply) => ({ message: reply, cache: "HIT" })));
  const question = "What is the first thing the published data records?";
  const first = await ask(site, { question, token: TOKEN });
  assertBody(first, { kind: "answer", text: answerText, cites: [event.id], cached: false }, "the first ask, its replies MISS");
  const second = await ask(site, { question, token: TOKEN });
  assertBody(second, { kind: "answer", text: answerText, cites: [event.id], cached: true }, "the second ask, its replies HIT");
});

test("AC118 an ask whose first reply is HIT and second MISS answers cached false", limit, async () => {
  const event = lonelyEvent();
  const site = await liveSite();
  const [find, answer] = recordedAnswer(event);
  site.gateway.queue({ message: find, cache: "HIT" }, { message: answer, cache: "MISS" });
  const got = await ask(site, { question: "Which event does the published data record first?", token: TOKEN });
  assertBody(got, { kind: "answer", text: answerText, cites: [event.id], cached: false }, "the ask, its replies HIT then MISS");
});

test("AC118 an ask whose recorded answer is not_enough_data, sent with MISS, answers its needs with cached false", limit, async () => {
  const site = await liveSite();
  const needs = "Events the published data does not hold.";
  site.gateway.queue({
    message: toolCall("answer", { kind: "not_enough_data", needs }, { input_tokens: 1000, output_tokens: 40 }),
    cache: "MISS",
  });
  const got = await ask(site, { question: "What did the owner have for breakfast?", token: TOKEN });
  assertBody(got, { kind: "not_enough_data", needs, cached: false }, "the not_enough_data ask");
});

// --- AC119: the page's words ---

const messagesFile = resolve(root, "src/live/messages.ts");

async function loadMessages() {
  assert.ok(existsSync(messagesFile), "src/live/messages.ts does not exist");
  return import(pathToFileURL(messagesFile).href);
}

test("AC119 readingText gives Reading the record… and the seconds", async () => {
  const { readingText } = await loadMessages();
  assert.equal(typeof readingText, "function", "src/live/messages.ts exports no readingText function");
  assert.equal(readingText(0), "Reading the record… 0 s");
  assert.equal(readingText(42), "Reading the record… 42 s");
});

test("AC119 retroStepText gives the three steps' words", async () => {
  const { retroStepText } = await loadMessages();
  assert.equal(typeof retroStepText, "function", "src/live/messages.ts exports no retroStepText function");
  assert.equal(retroStepText("reading"), "Reading the record…");
  assert.equal(retroStepText("retro"), "Writing the retro…");
  assert.equal(retroStepText("proposal"), "Drafting a proposal…");
});

test("AC119 CACHED_TEXT and CANNOT_ANSWER_TEXT are the Approach's words", async () => {
  const { CACHED_TEXT, CANNOT_ANSWER_TEXT } = await loadMessages();
  assert.equal(CACHED_TEXT, "Asked before, so answered from the cache for free");
  assert.equal(CANNOT_ANSWER_TEXT, "The record can't answer that. To answer it, it would need:");
});

const retryAt = "2026-12-14T20:05:00.000Z";
const messageCases = [
  { state: { kind: "left", left: 7 }, timeZone: "Pacific/Auckland", text: "You have 7 of your 10 questions and retros left this hour." },
  { state: { kind: "left", left: 1 }, timeZone: "America/New_York", text: "You have 1 of your 10 questions and retros left this hour." },
  {
    state: { kind: "visitor_limit", retryAt },
    timeZone: "Pacific/Auckland",
    text: "You have used your 10 questions and retros for this hour. You can ask again at 09:05, your time.",
  },
  {
    state: { kind: "visitor_limit", retryAt },
    timeZone: "America/New_York",
    text: "You have used your 10 questions and retros for this hour. You can ask again at 15:05, your time.",
  },
];

for (const { state, timeZone, text: wanted } of messageCases) {
  test(`AC119 liveMessage(${JSON.stringify(state)}) in ${timeZone} gives the reworded line`, async () => {
    const { liveMessage } = await loadMessages();
    assert.equal(typeof liveMessage, "function", "src/live/messages.ts exports no liveMessage function");
    assert.equal(liveMessage(state, { locale: "en-GB", timeZone }), wanted);
  });
}

// --- AC120: nothing from another address but Turnstile's script on the two live pages ---

const turnstile = "https://challenges.cloudflare.com/turnstile/v0/api.js";
const livePages = [join("dist", "live", "index.html"), join("dist", "live", "retro", "index.html")];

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

test("AC120 no page in dist/ but the two live pages loads anything from another address, no CSS does, and each live page loads only Turnstile's script from another origin", () => {
  const pages = builtPages();
  assert.ok(pages.length > 0, "dist/ holds no HTML page");
  const problems = [];
  for (const file of livePages) {
    const built = pages.find((candidate) => candidate.file === file);
    if (!built) {
      problems.push(`${file} does not exist`);
      continue;
    }
    const found = outsideAddresses(built.page);
    const shown = found.map(({ element, where, address }) => `<${element.tag}> ${where} ${address}`);
    const [only] = found;
    if (found.length !== 1) problems.push(`${file} loads ${found.length} addresses from another origin, not 1: ${JSON.stringify(shown)}`);
    else if (only.element.tag !== "script" || only.where !== "src") problems.push(`${file}'s one address on another origin is not a <script>'s src: ${shown[0]}`);
    else if (!only.address.startsWith(turnstile)) problems.push(`${file}'s one <script> from another origin does not start with ${turnstile}: ${only.address}`);
  }
  for (const { file, page, html } of pages) {
    if (!livePages.includes(file)) {
      for (const { element, where, address } of outsideAddresses(page)) problems.push(`${file}: <${element.tag}> ${where} ${address}`);
    }
    for (const css of styleElements(html)) for (const found of outsideCss(css)) problems.push(`${file}: <style> holds ${found}`);
  }
  for (const { file, css } of builtCss()) for (const found of outsideCss(css)) problems.push(`${file} holds ${found}`);
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} things loaded from another address; the first 20 are listed`);
});

// --- AC121: what still holds ---

const paidForSentences = [
  "Live questions are answered by claude-haiku-5-5, through Cloudflare's AI Gateway.",
  "Cloudflare's Turnstile checks that each live question comes from a person's browser.",
  "Each visitor can ask 10 live questions or retros an hour.",
  "A question asked again word for word within a day is answered from AI Gateway's cache, which costs nothing.",
  "The site spends at most 0.50 US dollars a day on live answers, counted by UTC day, and its previews spend from the same 0.50 US dollars.",
  "Anthropic stops the site's key at 16 US dollars a month, whatever the site's own code does.",
  "The prepared answers cost nothing to show: a model wrote them once, ahead of time, and they are served as files.",
];

const notice =
  "A model wrote these answers and the retro from the published data, once, ahead of time. They are shown as the model " +
  "wrote them, and may be wrong, so check each one against the events it cites.";

test("AC121 /live/paid-for/ still answers 200 with the <h1> How live questions are paid for and AC59's seven sentences", async () => {
  const page = await open(paidFor);
  const h1 = page.h1();
  assert.equal(h1 ? plain(page.text(h1)) : "(no <h1>)", "How live questions are paid for", `${paidFor}'s <h1>`);
  const shown = plain(page.text());
  assert.deepEqual(paidForSentences.filter((sentence) => !shown.includes(plain(sentence))), [], `sentences ${paidFor} does not hold`);
});

test("AC121 /answers/ still holds AC59's notice and one <h3> per answer holding its question, in the file's order", async () => {
  const page = await open(answers);
  assert.ok(plain(page.text()).includes(plain(notice)), `${answers} does not hold AC59's notice`);
  const headings = await answerHeadings(page);
  approved.answers.forEach((answer, i) => {
    assert.ok(plain(page.text(headings[i])).includes(plain(answer.question)), `the <h3> of answer ${i + 1} does not hold its question`);
  });
});

test("AC121 /answers/'s On this page list is still Overview, Answers, the five questions, Retro, What went well, Causes and Each change", async () => {
  const page = await open(answers);
  const wanted = ["Answers", ...approved.answers.map((answer) => plain(answer.question)), "Retro", "What went well", "Causes", "Each change"];
  const headings = page
    .elements(undefined, page.main())
    .filter((element) => element.tag === "h2" || element.tag === "h3")
    .map((element) => ({ id: element.attrs.id, text: plain(page.text(element)) }));
  assert.deepEqual(headings.map((heading) => heading.text), wanted, `the <h2> and <h3> headings inside <main> on ${answers}`);
  const expected = [{ href: "#_top", text: "Overview" }, ...headings.map((heading) => ({ href: `#${heading.id}`, text: heading.text }))];
  const main = page.main();
  const navs = page
    .elements("nav")
    .filter((nav) => !page.inside(nav, main) && page.text(nav).includes("On this page"))
    .map((nav) => page.links(nav).map((link) => ({ href: link.href, text: plain(page.text(link.element)) })));
  assert.ok(
    navs.some((links) => JSON.stringify(links) === JSON.stringify(expected)),
    `no On this page <nav> on ${answers} holds exactly the links ${JSON.stringify(expected)}; their links are ${JSON.stringify(navs)}`,
  );
});

test("AC121 /answers/'s Each change still has one <h4> per retro change, its title, each with its accepted link and a table of its rows", async () => {
  const page = await open(answers);
  const retroHeading = headingNamed(page, "h2", "Retro");
  const each = headingNamed(page, "h3", "Each change", retroHeading.index);
  const headings = elementsIn(page, page.section(each), "h4");
  const changes = approved.retro.changes;
  assert.deepEqual(
    headings.map((heading) => plain(page.text(heading))),
    changes.map((change) => changeTitle(change.change)),
    "the <h4>s under Each change: the titles of the file's changes, in order",
  );
  changes.forEach((change, i) => {
    const range = underHeading(page, headings[i]);
    const accepted = page
      .siteLinks()
      .filter((link) => link.element.index >= range.from && link.element.index <= range.to)
      .some((link) => link.path === timeline && link.hash === change.accepted.id && plain(page.text(link.element)) === change.accepted.time);
    assert.ok(accepted, `under ${change.change}, no link to ${timeline}#${change.accepted.id} reads ${change.accepted.time}`);
    const table = elementsIn(page, range, "table")[0];
    assert.ok(table, `there is no table under ${change.change}'s <h4>`);
    const rows = page.elements("tr", table).filter((row) => row.children.some((cell) => cell.tag === "td"));
    assert.equal(rows.length, change.rows.length, `the number of body rows in ${change.change}'s table`);
  });
});

/** The prepared retro's causes and what went well, as the model gave them: the recorded retro reply. */
function recordedRetro() {
  const item = (entry) => ({ text: entry.text, cites: entry.cites.map((c) => c.id) });
  return { kind: "retro", causes: approved.retro.causes.map(item), went_well: approved.retro.wentWell.map(item) };
}

test("AC121 POST /api/live/retro still streams facts, request, retro, request and done", limit, async () => {
  const reply = recordedRetro();
  const proposal = {
    kind: "proposal",
    title: "Review the plan before the first build",
    problem: "Builds went back for another round after the code review in several changes.",
    change: "Ask the reviewer to read the plan before the first build starts, so fewer builds go back.",
    cites: [reply.causes[0].cites[0]],
  };
  const site = await liveSite();
  site.gateway.queue(
    toolCall("answer", reply, { input_tokens: 40_000, output_tokens: 900 }),
    textReply(JSON.stringify(proposal), { input_tokens: 5000, output_tokens: 300 }),
  );
  const answer = await retro(site, { token: TOKEN });
  assert.equal(answer.status, 200, `POST /api/live/retro answered ${described(answer)}`);
  assert.equal(answer.type, "application/x-ndjson", `POST /api/live/retro answered ${described(answer)}`);
  const parsed = answer.text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line, i) => {
      try {
        return JSON.parse(line);
      } catch {
        assert.fail(`line ${i + 1} of the stream is not JSON: ${line.slice(0, 300)}`);
      }
    });
  const kinds = parsed.map((line) => (line.kind === "request" ? `request ${line.purpose}` : line.kind));
  assert.deepEqual(kinds, ["facts", "request retro", "retro", "request proposal", "done"], "the stream's lines, in order");
});

test("AC121 every link on any page in dist/ to /timeline/#<id> lands on an element of /timeline/ whose id is <id>", async () => {
  const page = await open(timeline);
  const links = builtPages().flatMap(({ path, page: built }) =>
    built
      .siteLinks()
      .filter((link) => link.path === timeline && link.hash)
      .map((link) => ({ from: path, id: link.hash })),
  );
  assert.ok(links.length > 0, "no page links to /timeline/#<id>");
  const broken = links.filter((link) => page.byId(link.id).length === 0).map((link) => `${link.from} -> #${link.id}`);
  assert.deepEqual(broken.slice(0, 20), [], `${broken.length} links to the timeline that land on no element; the first 20 are listed`);
});
