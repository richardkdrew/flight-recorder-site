// The timeline, fetched from the running site, against data/events.jsonl. AC4, AC5 and AC7.
// AC4's sections are headed by their changes' titles now, not their names (AC82 of docs/specs/start-here.md), and there
// are sixteen of them, with 559 events (AC90 and AC95 of docs/specs/data-and-core-0-8.md).
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readEvents } from "./events.mjs";
import { costSentences, deliveries, timeline } from "./expected.mjs";
import { collapse } from "./html.mjs";
import { startSite } from "./site.mjs";
import { builtPages, visitor } from "./visitor.mjs";

let site;
let visit;
before(async () => {
  site = await startSite();
  visit = visitor(site);
});
after(() => site?.stop());

async function openTimeline() {
  const { status, page } = await visit(timeline);
  assert.equal(status, 200, `${timeline} answers ${status}, not 200`);
  return page;
}

/** Whether a heading's text names `name`: the name alone, or the name followed by anything that is not part of a name. */
function headedBy(text, name) {
  return text === name || (text.startsWith(name) && !/[A-Za-z0-9_-]/.test(text[name.length]));
}

/** The timeline's sections: each <h2> in <main>, with the range of nodes up to the next <h2>, its text and its links. */
function sections(page) {
  const headings = page.elements("h2", page.main());
  return headings.map((heading, i) => {
    const from = heading.index;
    const to = i + 1 < headings.length ? headings[i + 1].index - 1 : page.main().end;
    const links = page
      .links()
      .filter((link) => link.element.index >= from && link.element.index <= to && link.url)
      .map((link) => link.url.href.replace(/\/$/, ""));
    return { heading: page.text(heading), from, to, links: new Set(links), text: page.rangeText(from, to) };
  });
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** A data value as the timeline shows it: a string as it is, any other value as its JSON text. */
function shown(value) {
  return collapse(typeof value === "string" ? value : JSON.stringify(value));
}

test("AC4 the timeline answers 200 and holds the cost sentences", async () => {
  const page = await openTimeline();
  assert.ok(page.text().includes(costSentences), `the timeline does not hold: ${costSentences}`);
});

test("AC4 the timeline has sixteen sections, one per delivery, in order, each headed by its title and linking to its pull request", async () => {
  const page = await openTimeline();
  const found = sections(page);
  const headings = found.map((section) => section.heading);
  const wanted = deliveries.map((delivery) => delivery.title);
  assert.ok(
    headings.length === wanted.length && headings.every((heading, i) => headedBy(heading, wanted[i])),
    `the timeline's <h2> sections are ${JSON.stringify(headings)}, not ${JSON.stringify(wanted)}`,
  );
  deliveries.forEach((delivery, i) => {
    assert.ok(found[i].links.has(delivery.pullRequest), `the section ${delivery.name} does not link to ${delivery.pullRequest}`);
  });
});

test("AC5 each event appears exactly once, in its delivery's section, in the file's order, showing its time, type and data", async () => {
  const events = readEvents();
  assert.equal(events.length, 559, "the number of events in data/events.jsonl");
  const page = await openTimeline();
  const found = sections(page);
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

test("AC5 every friction note's text appears on the timeline as written", async () => {
  const notes = readEvents().filter((event) => typeof event.data?.note === "string");
  const text = (await openTimeline()).text();
  const missing = notes.filter((event) => !text.includes(collapse(event.data.note))).map((event) => event.id);
  assert.deepEqual(missing, [], "friction notes whose text is not on the timeline");
});

test("AC7 every link to /timeline/#<id> on any page lands on an element of the timeline with that id", async () => {
  const page = await openTimeline();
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
