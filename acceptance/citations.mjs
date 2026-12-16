// Citations as docs/specs/live-two-pages.md shows them (AC116, and the earlier answers tests it changes): each
// whole-word occurrence of a cited id in the model's text is a link reading `[n]` to the citation's href, and a Sources
// list follows, one item per distinct citation reading `[n] <kind> · <title>`.
//
// The numbering is worked out here from the Approach's rule, not by the site's code: citations are numbered from 1 by
// the first occurrence of their id across the texts in order, then the ones that never occur, in the order given; a
// repeated id keeps its number. An occurrence is whole-word when no letter or digit stands straight before or after it.
import { collapse, straight } from "./html.mjs";

/** The Approach's table of kinds (AC25): each event type's label; any other type is Other. */
const kindLabels = {
  "orc.agent.finished.v1": "Agent run",
  "orc.command.finished.v1": "Command",
  "orc.checks.recorded.v1": "Checks",
  "orc.review.recorded.v1": "Review",
  "orc.owner.decided.v1": "Owner",
  "orc.owner.judged.v1": "Owner",
  "orc.run.escalated.v1": "Escalation",
  "orc.friction.noted.v1": "Friction note",
};

/** The label AC25 shows for an event of this type. */
export const kindLabel = (type) => kindLabels[type] ?? "Other";

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The whole-word occurrences of `id` in `text`, as `{ at, length }`. */
export function occurrences(text, id) {
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(id)}(?![\\p{L}\\p{N}])`, "gu");
  return [...text.matchAll(pattern)].map((match) => ({ at: match.index, length: id.length }));
}

/** The numbered sources of `texts` and their citations: `[{ n, id, href }]` in number order, one per distinct id. */
export function numbered(texts, cites) {
  const distinct = [];
  for (const cite of cites) if (!distinct.some((other) => other.id === cite.id)) distinct.push(cite);
  const firsts = distinct.map((cite, given) => {
    for (const [t, text] of texts.entries()) {
      const found = occurrences(text, cite.id)[0];
      if (found) return { cite, key: [0, t, found.at, given] };
    }
    return { cite, key: [1, 0, 0, given] };
  });
  firsts.sort((a, b) => {
    for (let i = 0; i < a.key.length; i += 1) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i];
    return 0;
  });
  return firsts.map(({ cite }, i) => ({ n: i + 1, id: cite.id, href: cite.href }));
}

/** `text` split at the whole-word occurrences of the sources' ids: `[{ text }]` and `[{ source }]` parts, in order. */
export function splitCited(text, sources) {
  const found = sources
    .flatMap((source) => occurrences(text, source.id).map((hit) => ({ ...hit, source })))
    .sort((a, b) => a.at - b.at);
  const parts = [];
  let at = 0;
  for (const hit of found) {
    if (hit.at < at) continue;
    if (hit.at > at) parts.push({ text: text.slice(at, hit.at) });
    parts.push({ source: hit.source });
    at = hit.at + hit.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** `text` with each whole-word occurrence of a source's id read as `[n]`, as a visitor reads it. */
export function withNumbers(text, sources) {
  return splitCited(text, sources)
    .map((part) => (part.source ? `[${part.source.n}]` : part.text))
    .join("");
}

/** The links a text's citations should make, in document order: one `[n]` link per whole-word occurrence of a cited
 * id in the text, then one Sources link per source, `[n] <kind> · <title>`, as `{ address, text }`. `label(href)`
 * gives the `<kind> · <title>` of the event an href names. */
export function citationLinks(text, cites, label) {
  const sources = numbered([text], cites);
  const inText = splitCited(text, sources)
    .filter((part) => part.source)
    .map((part) => ({ address: part.source.href, text: `[${part.source.n}]` }));
  const listed = sources.map((source) => ({ address: source.href, text: `[${source.n}] ${label(source.href)}` }));
  return [...inText, ...listed];
}

const plain = (text) => straight(collapse(text));

/** For a `/timeline/` page and the published events: a function giving `<kind> · <title>` for an href
 * `/timeline/#<event id>`, `<kind>` the label AC25 shows for that event and `<title>` the `<h2>` of the `/timeline/`
 * section holding its element. */
export function sourceLabels(timelinePage, events) {
  const facts = eventFacts(timelinePage, events);
  return (href) => {
    const id = decodeURIComponent(href.split("#")[1] ?? "");
    const fact = facts.get(id);
    if (!fact) return `(no event ${id} on /timeline/)`;
    return `${fact.kind} · ${fact.title}`;
  };
}

/** For a `/timeline/` page and the published events: each event's `{ kind, title }` by its id, `title` being the text
 * of the last `<h2>` in `<main>` before the event's element (null when the page has no element with its id). */
export function eventFacts(timelinePage, events) {
  const main = timelinePage.main();
  const h2s = timelinePage.elements("h2", main);
  const facts = new Map();
  for (const event of events) {
    const [element] = timelinePage.byId(event.id);
    const h2 = element ? h2s.filter((heading) => heading.index < element.index).at(-1) : undefined;
    facts.set(event.id, { kind: kindLabel(event.type), title: h2 ? plain(timelinePage.text(h2)) : null });
  }
  return facts;
}
