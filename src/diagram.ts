// The drawing helpers the site's two diagrams share (src/components/ArchitectureDiagram.astro on /architecture/ and
// src/components/OverviewDiagram.astro on the front page): an arrow's line and head, a part's lines of text, and the
// plate drawn behind a small label (docs/specs/start-here.md).
// Pure, with no imports, so Node's own test runner can run its tests directly (tests/diagram.test.ts).
//
// Every number is in the viewBox's units, which are about a CSS pixel at the diagrams' natural width (the docs column,
// 45rem), so a label's size in the stylesheet (--fr-text-sm, 0.875rem) is about 14 units.

/** A point in the viewBox. */
export type Point = readonly [number, number];

/** Which end of a label sits at its point: its start, or its middle. */
export type Anchor = "start" | "middle";

/** A rectangle in the viewBox. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The size of the diagrams' small labels (the arrows' and the frames'), --fr-text-sm in the viewBox's units. */
export const LABEL_SIZE = 14;

/**
 * How wide a label's characters are, on average, in ems: an arrow's label in the system font, and a frame's in bold
 * capitals with the label tracking (--fr-label-tracking, 0.08em). Generous, so a plate covers its label in any of the
 * system fonts.
 */
export const LABEL_EM = 0.56;
export const FRAME_LABEL_EM = 0.8;

const HEAD = 7;
const WING = 4;
/**
 * How far a plate reaches past its label's ends, and above its capitals and below its descenders, in units: little below,
 * so the plate of a label set just above its own line (6 units above it, as the diagrams set them) stays clear of it.
 */
const PLATE_PAD_X = 4;
const PLATE_PAD_Y = 1;
const ASCENT = 0.8;
const DESCENT = 0.25;

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * An arrow through `points`, from its start to the tip of its head: the line, stopping where the head begins, and the
 * head, a small triangle whose tip is the last point, pointing along the last segment. Both are SVG path data.
 */
export function arrowPaths(points: readonly Point[]): { line: string; tip: string } {
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  if (!last || !before) throw new Error("an arrow needs at least two points");
  const [x1, y1] = before;
  const [x2, y2] = last;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length <= HEAD) throw new Error(`an arrow's last segment, from ${before.join(",")} to ${last.join(",")}, is too short for its head`);
  const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
  const [bx, by] = [round(x2 - dx * HEAD), round(y2 - dy * HEAD)];
  const line = [...points.slice(0, -1), [bx, by] as const].map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  const tip = `M${x2} ${y2} L${round(bx - dy * WING)} ${round(by + dx * WING)} L${round(bx + dy * WING)} ${round(by - dx * WING)} Z`;
  return { line, tip };
}

/** A part's text: its name, one entry per line, and muted notes beneath it, at the part's top. */
export interface PartText {
  name: readonly string[];
  note?: readonly string[] | undefined;
  y: number;
}

const NAME_TOP = 22;
const NAME_STEP = 17;
const NOTE_GAP = 16;
const NOTE_STEP = 15;
/** How far a part's card reaches below its last line's baseline: the descenders, and the same padding as above. */
const CARD_BOTTOM = 12;

/** Each line of a part's name and notes, with its baseline, and the height of the card that holds them. */
export function partLines(part: PartText): {
  names: { text: string; y: number }[];
  notes: { text: string; y: number }[];
  height: number;
} {
  const names = part.name.map((text, i) => ({ text, y: part.y + NAME_TOP + i * NAME_STEP }));
  const last = names[names.length - 1];
  if (!last) throw new Error("a part needs a name");
  const notes = (part.note ?? []).map((text, i) => ({ text, y: last.y + NOTE_GAP + i * NOTE_STEP }));
  const bottom = notes[notes.length - 1] ?? last;
  return { names, notes, height: bottom.y - part.y + CARD_BOTTOM };
}

/** A label's estimated width, from its length and its characters' average width in ems. */
export function labelWidth(text: string, em: number): number {
  return round(text.length * em * LABEL_SIZE);
}

/**
 * The plate behind a label whose baseline starts (or is centred) at `at`: the label's estimated width and height plus a
 * little padding. Drawn before the label, in the page's colour, it breaks the lines and frame edges under the label
 * without painting over its letters.
 */
export function plate(text: string, at: Point, anchor: Anchor, em: number = LABEL_EM): Box {
  const width = labelWidth(text, em) + 2 * PLATE_PAD_X;
  const [x, y] = at;
  return {
    x: round(anchor === "middle" ? x - width / 2 : x - PLATE_PAD_X),
    y: round(y - ASCENT * LABEL_SIZE - PLATE_PAD_Y),
    width: round(width),
    height: round((ASCENT + DESCENT) * LABEL_SIZE + 2 * PLATE_PAD_Y),
  };
}
