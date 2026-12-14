// The live pages and the answers page's notice, fetched from the site served locally: AC59 of
// docs/specs/live-questions.md; the two pages' places are now AC65's (docs/specs/front-door-and-map.md,
// front-door.test.mjs). Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes
// into straight ones.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { collapse, straight } from "./html.mjs";
import { startSite } from "./site.mjs";
import { visitor } from "./visitor.mjs";

const live = "/live/";
const paidFor = "/live/paid-for/";
const answers = "/answers/";

const liveSentences = [
  "A model, claude-haiku-5-5, answers live questions from the published data as you ask them. Its answers may be wrong, so check each one against the events it cites.",
  "Your question is sent to the model through Cloudflare's AI Gateway, which keeps it in the site's logs, so do not type anything private.",
  "Live questions need JavaScript. The prepared answers work without it.",
];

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

const plain = (text) => straight(collapse(text));

function assertHolds(page, path, sentences) {
  const text = plain(page.text());
  const missing = sentences.filter((sentence) => !text.includes(plain(sentence)));
  assert.deepEqual(missing, [], `sentences ${path} does not hold`);
}

function assertTitle(page, path, title) {
  const h1 = page.h1();
  assert.equal(h1 ? plain(page.text(h1)) : "(no <h1>)", title, `${path}'s <h1>`);
}

test("AC59 /live/ answers 200 with the <h1> Live questions and the Approach's three sentences", async () => {
  const page = await open(live);
  assertTitle(page, live, "Live questions");
  assertHolds(page, live, liveSentences);
});

test("AC59 /live/ has a <textarea> named question with maxlength 500", async () => {
  const page = await open(live);
  const areas = page.elements("textarea").filter((element) => element.attrs.name === "question");
  assert.equal(areas.length, 1, `/live/ has ${areas.length} <textarea name="question">, not 1`);
  assert.equal(areas[0].attrs.maxlength, "500", "the <textarea>'s maxlength");
});

test("AC59 /live/ links to /answers/ and /live/paid-for/ in its <main>", async () => {
  const page = await open(live);
  const paths = new Set(page.siteLinks(page.main()).map((link) => link.path));
  for (const path of [answers, paidFor]) assert.ok(paths.has(path), `/live/'s <main> holds no link to ${path}; it links to ${JSON.stringify([...paths])}`);
});

test("AC59 /live/paid-for/ answers 200 with the <h1> How live questions are paid for and the Approach's seven sentences", async () => {
  const page = await open(paidFor);
  assertTitle(page, paidFor, "How live questions are paid for");
  assertHolds(page, paidFor, paidForSentences);
});

test("AC59 /answers/ holds the new notice and not No model runs on this site", async () => {
  const page = await open(answers);
  assertHolds(page, answers, [notice]);
  assert.ok(!plain(page.text()).includes("No model runs on this site"), "/answers/ still holds No model runs on this site");
});
