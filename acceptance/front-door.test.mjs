// The front door and the map: what stays of AC64 to AC73 of docs/specs/front-door-and-map.md, fetched from the site
// served locally.
//
// docs/specs/start-here.md replaces the rest: AC64 by AC74, AC65 by AC75, AC68 by AC77, AC69 by AC79, AC70 by AC83, the
// front-page half of AC66, AC67 and AC73 by AC79 and AC80, their /architecture/ half by AC81, and AC72's front-page test
// of the numbers, the trace and the story links by AC85. Their tests are in start-here.test.mjs.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

const architecture = "/architecture/";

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

/** The front page's <h2> with this text, and the first and last node of its section. */
function frontSection(page, title) {
  const found = page.elements("h2").filter((element) => page.text(element) === title);
  const seen = page.elements("h2").map((element) => page.text(element));
  assert.equal(found.length, 1, `the front page has ${found.length} <h2> ${title}, not 1; its <h2>s are ${JSON.stringify(seen)}`);
  const [heading] = found;
  return { heading, ...page.section(heading) };
}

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
