// The answers page's logic: checking that data/prepared-answers.json was written from data/events.jsonl, and the site's
// own small renderer for the model's text. Pure, with no imports, so Node's own test runner can run its tests directly
// (tests/answers.test.ts), as src/timeline.ts does.

/** A citation: the id the model cited, and the timeline address it links to. */
export interface Citation {
  id: string;
  href: string;
}

/** The parts of a prepared file that name events, which checkPrepared checks. */
export interface PreparedLinks {
  dataSet: { sha256: string; events: number };
  answers: readonly { cites: readonly Citation[] }[];
  retro: {
    wentWell: readonly { cites: readonly Citation[] }[];
    causes: readonly { cites: readonly Citation[] }[];
    changes: readonly {
      change: string;
      accepted: { id: string };
      notes: readonly { id: string }[];
      rows: readonly { answerId: string; stop: { kind: string; id?: string } }[];
    }[];
  };
}

/** What checkPrepared checks a prepared file against: the events file's SHA-256 digest and its event ids. */
export interface PublishedData {
  digest: string;
  ids: ReadonlySet<string>;
}

const TIMELINE = "/timeline/#";

/**
 * The prepared file, unchanged, when it was written from the published data: its `dataSet` names the events file's
 * digest and number of events, and every citation's `href`, retro change's accepted id, note id, stop id (except a stop
 * of kind `none`, which has no event) and answer id names an event in it. Throws an error naming the first problem otherwise, so answers about other data, or citations
 * that would land nowhere, fail the build (ADR 0003). A citation's `id` is not checked: two cite a delivery.
 */
export function checkPrepared<T extends PreparedLinks>(prepared: T, { digest, ids }: PublishedData): T {
  const { dataSet, answers, retro } = prepared;
  if (dataSet.sha256 !== digest) {
    throw new Error(
      `data/prepared-answers.json was written from data whose dataSet.sha256 is ${dataSet.sha256}, ` +
        `but the SHA-256 digest of data/events.jsonl is ${digest}`,
    );
  }
  if (dataSet.events !== ids.size) {
    throw new Error(
      `data/prepared-answers.json says dataSet.events is ${String(dataSet.events)}, ` +
        `but data/events.jsonl holds ${String(ids.size)} events`,
    );
  }
  const checkCites = (where: string, cites: readonly Citation[]): void => {
    cites.forEach((cite, i) => {
      const id = cite.href.startsWith(TIMELINE) ? cite.href.slice(TIMELINE.length) : null;
      if (id === null || !ids.has(id)) {
        throw new Error(
          `${where}, citation ${String(i + 1)} (id ${cite.id}), links to ${cite.href}, ` +
            `which is not ${TIMELINE} followed by an event id of data/events.jsonl`,
        );
      }
    });
  };
  const checkId = (where: string, id: string | undefined): void => {
    if (id === undefined || !ids.has(id)) {
      throw new Error(`${where} is ${String(id)}, which is not an event id of data/events.jsonl`);
    }
  };
  answers.forEach((answer, i) => {
    checkCites(`answer ${String(i + 1)}`, answer.cites);
  });
  retro.wentWell.forEach((item, i) => {
    checkCites(`the retro's went-well item ${String(i + 1)}`, item.cites);
  });
  retro.causes.forEach((item, i) => {
    checkCites(`the retro's cause ${String(i + 1)}`, item.cites);
  });
  for (const change of retro.changes) {
    checkId(`the retro change ${change.change}'s accepted.id`, change.accepted.id);
    change.notes.forEach((note, i) => {
      checkId(`the retro change ${change.change}'s note ${String(i + 1)} id`, note.id);
    });
    change.rows.forEach((row, i) => {
      // A stop of kind "none" was not recorded, so it has no event to name; every other stop must name one.
      if (row.stop.kind !== "none") {
        checkId(`the retro change ${change.change}'s row ${String(i + 1)} stop.id`, row.stop.id);
      }
      checkId(`the retro change ${change.change}'s row ${String(i + 1)} answerId`, row.answerId);
    });
  }
  return prepared;
}

/** A run of a line's text: plain text, text that was between backticks, or text that was between `**`. */
export interface Span {
  kind: "text" | "code" | "bold";
  text: string;
}

/** A block of the model's text: a paragraph of lines, or a list of items; each line or item is a list of spans. */
export type Block = { kind: "paragraph"; lines: Span[][] } | { kind: "list"; items: Span[][] };

/**
 * A line's spans, read left to right: a backtick opens a `code` span that ends at the next backtick on the line, and
 * `**` opens a `bold` span that ends at the next `**`; a span's content is plain text (no nesting), and a marker with
 * no closing one on the line stays as text.
 */
export function spans(line: string): Span[] {
  const found: Span[] = [];
  let text = "";
  let at = 0;
  while (at < line.length) {
    const marker = line.startsWith("`", at) ? "`" : line.startsWith("**", at) ? "**" : null;
    const close = marker === null ? -1 : line.indexOf(marker, at + marker.length);
    if (marker !== null && close !== -1) {
      if (text !== "") found.push({ kind: "text", text });
      text = "";
      found.push({ kind: marker === "`" ? "code" : "bold", text: line.slice(at + marker.length, close) });
      at = close + marker.length;
    } else {
      const plain = marker ?? line.charAt(at);
      text += plain;
      at += plain.length;
    }
  }
  if (text !== "") found.push({ kind: "text", text });
  return found;
}

/**
 * The model's text as blocks for the page to show, never HTML (the owner's four rules): blank lines (empty or only
 * whitespace) separate blocks; within a block, each run of lines starting `- ` is a list with one item per line, the
 * `- ` removed, and each run of other lines is a paragraph with one entry per line. Anything else, such as `1. `, a
 * heading or HTML, stays as text.
 */
export function textBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let previousBlank = true;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") {
      previousBlank = true;
      continue;
    }
    const last = previousBlank ? undefined : blocks.at(-1);
    if (line.startsWith("- ")) {
      const item = spans(line.slice(2));
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else {
      const entry = spans(line);
      if (last?.kind === "paragraph") last.lines.push(entry);
      else blocks.push({ kind: "paragraph", lines: [entry] });
    }
    previousBlank = false;
  }
  return blocks;
}
