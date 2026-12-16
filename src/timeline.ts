// The timeline's logic: reading the export's lines, grouping its events into one section per delivery, each change's
// readable title, the kind of each event, and the record's numbers for the front page.
// Pure, with no imports, so Node's own test runner can run its tests directly (tests/timeline.test.ts).

/** One event of the published format, as data/events.jsonl holds it. */
export interface PublishedEvent {
  change: string | null;
  data: Record<string, unknown>;
  delivery: string | null;
  id: string;
  project: string;
  pull_request: string | null;
  source: string;
  time: string;
  type: string;
}

/** One section of the timeline: a delivery's events, in the file's order. */
export interface Section {
  /** The change's name, or `Not linked to a delivery`. */
  name: string;
  /** The heading a visitor reads: the change's title from `CHANGE_TITLES`, or `Not linked to a delivery`. */
  title: string;
  /** The heading's `id`: the change's name, made unique if two deliveries share it. */
  anchor: string;
  /** The delivery's pull request, or null when its events have none. */
  pullRequest: string | null;
  events: PublishedEvent[];
}

export const UNLINKED = "Not linked to a delivery";

/**
 * The site's own readable title for each change, by its name (docs/specs/start-here.md). The data holds only the names,
 * such as `flight-ask`; every page shows the title instead, and the name stays only in the section's anchor.
 */
export const CHANGE_TITLES: ReadonlyMap<string, string> = new Map([
  ["flight-ask", "Asking the record questions"],
  ["flight-retro", "A retro of recent changes"],
  ["flight-propose", "Proposals for the factory"],
  ["front-door", "A README and checks on every pull request"],
  ["curated-export", "Exporting the record for this site"],
  ["retro-private-detail", "Keeping private detail out of the retro"],
  ["prepared-answers", "Answers prepared ahead of time"],
  ["counted-answers", "Counts worked out by code, not the model"],
  ["site-link", "A link to this site from the README"],
  ["retro-facts", "Counted facts for the retro"],
  ["robust-timing-tests", "Timing tests that hold on a busy machine"],
  ["live-questions", "Packing the core for live questions"],
  ["release-files", "Attaching the core to each release"],
  ["parallel-acceptance-tests", "Acceptance tests run all at once"],
  ["audit-fix", "Clearing two security advisories"],
  ["npmrc-note", "Correcting the note on .npmrc"],
]);

/** A change's title. Throws for a change with no title, so an export with a new change fails the build until it has one. */
export function changeTitle(name: string): string {
  const title = CHANGE_TITLES.get(name);
  if (title === undefined) {
    throw new Error(`the change ${JSON.stringify(name)} has no title: add one to CHANGE_TITLES in src/timeline.ts`);
  }
  return title;
}

/**
 * The export's lines, each parsed as JSON, for Astro's `file()` loader.
 * Only the empty text after the final newline is dropped; any other blank line fails, like any line that is not an
 * event, so a malformed export never builds (ADR 0002).
 */
export function parseLines(text: string): Record<string, unknown>[] {
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines.map((line, index) => {
    if (line.trim() === "") throw new Error(`data/events.jsonl line ${index + 1} is blank`);
    const value: unknown = JSON.parse(line);
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error(`data/events.jsonl line ${index + 1} is not a JSON object`);
    }
    // A JSON object parses to a plain record; the schema in src/content.config.ts checks its keys.
    return value as Record<string, unknown>;
  });
}

/**
 * The events in the order the export's lines hold them. Astro's content store does not keep a file's order, so the
 * timeline puts the collection's events back in the order of their ids in the file. Fails when the two do not hold the
 * same events, so a partly read export never builds.
 */
export function inFileOrder<T extends { id: string }>(events: readonly T[], lines: readonly Record<string, unknown>[]): T[] {
  const position = new Map(lines.map((line, index) => [String(line["id"]), index]));
  if (position.size !== lines.length || events.length !== lines.length || events.some((event) => !position.has(event.id))) {
    throw new Error(
      `data/events.jsonl has ${lines.length} lines with ${position.size} distinct ids, ` +
        `but the events collection holds ${events.length} events, not one for each line`,
    );
  }
  return [...events].sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
}

/** A kind of event: its key (the `data-kind` attribute the stylesheet colours by) and the label a visitor reads. */
export interface Kind {
  key: string;
  label: string;
}

/** The kinds the legend names, in its order; any type they do not cover is `OTHER`. */
export const KINDS = [
  { key: "agent", label: "Agent run" },
  { key: "command", label: "Command" },
  { key: "checks", label: "Checks" },
  { key: "review", label: "Review" },
  { key: "owner", label: "Owner" },
  { key: "escalation", label: "Escalation" },
  { key: "friction", label: "Friction note" },
] as const satisfies readonly Kind[];

export const OTHER: Kind = { key: "other", label: "Other" };

const REVIEW = "orc.review.recorded.v1";
const ESCALATION = "orc.run.escalated.v1";
const FRICTION = "orc.friction.noted.v1";

const KIND_OF_TYPE: ReadonlyMap<string, Kind> = new Map<string, Kind>([
  ["orc.agent.finished.v1", KINDS[0]],
  ["orc.command.finished.v1", KINDS[1]],
  ["orc.checks.recorded.v1", KINDS[2]],
  [REVIEW, KINDS[3]],
  ["orc.owner.decided.v1", KINDS[4]],
  ["orc.owner.judged.v1", KINDS[4]],
  [ESCALATION, KINDS[5]],
  [FRICTION, KINDS[6]],
]);

/** The kind of an event, from its `type`, as the spec's table of kinds gives it; any other type is `Other`. */
export function kindOf(type: string): Kind {
  return KIND_OF_TYPE.get(type) ?? OTHER;
}

/** The record's numbers, as the front page shows them. */
export interface RecordCounts {
  /** Distinct non-null `delivery` values. */
  deliveries: number;
  /** Every event, one per line of the export. */
  events: number;
  /** Review rounds: events of type `orc.review.recorded.v1`. */
  reviews: number;
  /** Events of type `orc.run.escalated.v1`. */
  escalations: number;
  /** Events of type `orc.friction.noted.v1`. */
  frictionNotes: number;
}

/** Count the record for the front page's At a glance section. */
export function recordCounts(events: readonly Pick<PublishedEvent, "delivery" | "type">[]): RecordCounts {
  const count = (type: string) => events.filter((event) => event.type === type).length;
  return {
    deliveries: new Set(events.flatMap((event) => (event.delivery === null ? [] : [event.delivery]))).size,
    events: events.length,
    reviews: count(REVIEW),
    escalations: count(ESCALATION),
    frictionNotes: count(FRICTION),
  };
}

/** A data value as the timeline shows it: a string as it is, any other value as its JSON text (so null is `null`). */
export function shown(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
}

/** How many fields an event's data holds, as the timeline's fold over them says: `1 field`, `12 fields`. */
export function fieldCount(data: Record<string, unknown>): string {
  const count = Object.keys(data).length;
  return `${count} ${count === 1 ? "field" : "fields"}`;
}

/**
 * Group events into the timeline's sections.
 * One section per distinct delivery, in the order of each delivery's first event, named by its change and titled by
 * `changeTitle` (so a change with no title fails); an event with no delivery joins the delivery with the same pull
 * request, and one that matches none goes in a last section, `Not linked to a delivery`. Within a section, events keep
 * the order they are given in.
 */
export function groupByDelivery(events: readonly PublishedEvent[]): Section[] {
  const byDelivery = new Map<string, Section>();
  for (const event of events) {
    if (event.delivery === null) continue;
    const section = byDelivery.get(event.delivery);
    if (section) {
      section.pullRequest ??= event.pull_request;
    } else {
      const name = event.change ?? event.delivery;
      byDelivery.set(event.delivery, {
        name,
        title: changeTitle(name),
        anchor: "",
        pullRequest: event.pull_request,
        events: [],
      });
    }
  }
  const sections = [...byDelivery.values()];
  const unlinked: Section = { name: UNLINKED, title: UNLINKED, anchor: "", pullRequest: null, events: [] };
  for (const event of events) {
    const section =
      event.delivery !== null
        ? byDelivery.get(event.delivery)
        : sections.find((candidate) => event.pull_request !== null && candidate.pullRequest === event.pull_request);
    (section ?? unlinked).events.push(event);
  }
  if (unlinked.events.length > 0) sections.push(unlinked);
  const used = new Set<string>();
  for (const section of sections) {
    const base = section.name === UNLINKED ? "not-linked-to-a-delivery" : section.name;
    let anchor = base;
    for (let n = 2; used.has(anchor); n += 1) anchor = `${base}-${n}`;
    used.add(anchor);
    section.anchor = anchor;
  }
  return sections;
}

/** What a citation's Sources item names of the event it links to: its kind's label and its timeline section's title. */
export interface EventLabel {
  kind: string;
  title: string;
}

/**
 * Each event's kind label (`kindOf`) and the title of the timeline section that holds it, by event id, from the
 * sections `groupByDelivery` makes; an event with no delivery has its pull request's section's title, as on the page.
 */
export function eventLabels(sections: readonly Section[]): Record<string, EventLabel> {
  const labels: Record<string, EventLabel> = {};
  for (const section of sections) {
    for (const event of section.events) labels[event.id] = { kind: kindOf(event.type).label, title: section.title };
  }
  return labels;
}
