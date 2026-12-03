// The front page, the concept pages, the stories and the not-found page, fetched from the running site.
// AC2, AC3, AC8, AC11 and AC12.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readEvents } from "./events.mjs";
import { concepts, sidebar, stories, timeline } from "./expected.mjs";
import { collapse, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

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

function h1Text(page) {
  const h1 = page.h1();
  return h1 ? page.text(h1) : "(no <h1>)";
}

/** The addresses outside the site a page links to, without a trailing slash. */
function outsideLinks(page) {
  const origin = new URL(page.url).origin;
  return new Set(page.links().filter((link) => link.url && link.url.origin !== origin).map((link) => link.url.href.replace(/\/$/, "")));
}

/** The event ids a page links to on the timeline, as /timeline/#<id>. */
function timelineIds(page) {
  return new Set(page.siteLinks().filter((link) => link.path === timeline && link.hash).map((link) => link.hash));
}

test("AC2 the front page answers 200 with Flight Recorder as its <h1>", async () => {
  const page = await open("/");
  assert.equal(h1Text(page), "Flight Recorder");
});

test("AC2 the front page links to every concept page, every story and the timeline", async () => {
  const page = await open("/");
  const linked = new Set(page.siteLinks().map((link) => link.path));
  const missing = sidebar.filter((path) => !linked.has(path));
  assert.deepEqual(missing, [], `the front page does not link to: ${missing.join(", ")}`);
});

test("AC2 every concept page, story and the timeline has a sidebar linking to all of them in the Approach's order", async () => {
  const wanted = new Set(sidebar);
  for (const path of sidebar) {
    const page = await open(path);
    const main = page.main();
    const navs = page.elements("nav").filter((nav) => !page.inside(nav, main));
    const orders = navs.map((nav) => [
      ...new Set(page.siteLinks(nav).map((link) => link.path).filter((linked) => wanted.has(linked))),
    ]);
    const found = orders.some((order) => JSON.stringify(order) === JSON.stringify(sidebar));
    assert.ok(
      found,
      `${path} has no sidebar (a <nav> outside <main>) linking to all ${sidebar.length} pages in order; ` +
        `its navs link to: ${JSON.stringify(orders)}`,
    );
  }
});

for (const concept of concepts) {
  test(`AC3 ${concept.path} answers 200 with "${concept.title}" as its <h1>`, async () => {
    const page = await open(concept.path);
    assert.equal(h1Text(page), concept.title);
  });

  if (concept.path === "/concepts/evals/") continue;

  test(`AC3 ${concept.path} links to an event on the timeline and to a pull request in the data`, async () => {
    const events = readEvents();
    const page = await open(concept.path);
    const ids = new Set(events.map((event) => event.id));
    const pullRequests = new Set(events.map((event) => event.pull_request).filter(Boolean));
    const linkedIds = [...timelineIds(page)];
    assert.ok(
      linkedIds.some((id) => ids.has(id)),
      `${concept.path} links to no /timeline/#<id> whose id is an event in data/events.jsonl (it links to: ${linkedIds.join(", ") || "none"})`,
    );
    const linkedPulls = [...outsideLinks(page)];
    assert.ok(
      linkedPulls.some((address) => pullRequests.has(address)),
      `${concept.path} links to no pull request that appears in data/events.jsonl`,
    );
  });
}

for (const story of stories) {
  test(`AC8 ${story.path} answers 200 with "${story.title}" as its <h1>`, async () => {
    const page = await open(story.path);
    assert.equal(straight(h1Text(page)), story.title);
  });

  test(`AC8 ${story.path} links to its notes on the timeline and to ${story.links.join(", ")}`, async () => {
    const page = await open(story.path);
    const ids = timelineIds(page);
    for (const note of story.notes) assert.ok(ids.has(note), `${story.path} does not link to /timeline/#${note}`);
    const outside = outsideLinks(page);
    for (const address of story.links) assert.ok(outside.has(address), `${story.path} does not link to ${address}`);
  });

  test(`AC8 ${story.path} holds its status sentence`, async () => {
    const page = await open(story.path);
    const text = straight(page.text());
    assert.ok(text.includes(story.status), `${story.path} does not hold: ${story.status}`);
  });
}

test("AC11 an unknown address answers 404 with a page that holds Page not found", async () => {
  const { status, page } = await visit("/no-such-page");
  assert.equal(status, 404);
  assert.ok(page.text().includes("Page not found"), "the page does not hold Page not found");
});

/** The heading in a page's <main> whose text is `title`, and its section's text and elements. */
function section(page, title) {
  const heading = page
    .elements(undefined, page.main())
    .find((element) => /^h[1-6]$/.test(element.tag) && page.text(element) === title);
  assert.ok(heading, `there is no heading "${title}"`);
  const { from, to } = page.section(heading);
  const elements = page.all.slice(from, to + 1).filter((node) => node.type === "element");
  return { text: page.rangeText(from, to), elements };
}

test("AC12 /concepts/evals/ says the published data holds no eval runs yet", async () => {
  const page = await open("/concepts/evals/");
  assert.ok(page.text().includes("The published data holds no eval runs yet."));
});

test("AC12 /concepts/evals/ has a section What the evals cannot measure with its five points", async () => {
  const page = await open("/concepts/evals/");
  const { text } = section(page, "What the evals cannot measure");
  const lower = text.toLowerCase();
  for (const phrase of ["small samples", "favour their own vendor", "tuned to their cases", "under the same name", "one run proves little"]) {
    assert.ok(lower.includes(phrase), `the section What the evals cannot measure does not hold "${phrase}"`);
  }
});

test("AC12 /concepts/evals/ has a section What the factory does instead with step evals in order", async () => {
  const page = await open("/concepts/evals/");
  const { text, elements } = section(page, "What the factory does instead");
  for (const phrase of ["step evals", "replay merged changes"]) {
    assert.ok(text.includes(phrase), `the section What the factory does instead does not hold "${phrase}"`);
  }
  const lists = elements
    .filter((element) => element.tag === "ol")
    .map((list) => list.children.filter((child) => child.tag === "li").map((item) => collapse(page.text(item))));
  const steps = ["Test", "Spec review", "Design", "Engineering"];
  const found = lists.some((items) => items.length === 4 && items.every((item, i) => item.startsWith(steps[i])));
  assert.ok(found, `the section has no ordered list whose four items start with ${steps.join(", ")}; its lists: ${JSON.stringify(lists)}`);
});
