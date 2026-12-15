// The schema of data/prepared-answers.json, format 1, as Flight Recorder's `flight prepare` writes it. Strict, so a
// different format or a new field fails the build instead of showing partly (ADR 0003).
import { z } from "astro/zod";

const citation = z.strictObject({ href: z.string(), id: z.string().min(1) });
const count = z.number().int().nonnegative();

const stop = z.discriminatedUnion("kind", [
  z.strictObject({ command: z.string(), id: z.string().min(1), kind: z.literal("command"), outcome: z.string() }),
  z.strictObject({ count: z.string(), escalation: z.string(), id: z.string().min(1), kind: z.literal("escalated") }),
  // No stop was recorded before the owner's answer (such as a spec approved with nothing stopping for it): no event,
  // and the row's waitedMinutes is null.
  z.strictObject({ kind: z.literal("none") }),
]);

const change = z.strictObject({
  accepted: z.strictObject({ id: z.string().min(1), time: z.string() }),
  change: z.string(),
  counts: z.strictObject({
    buildAttempts: count,
    codeReviews: count,
    ruleStops: count,
    specReviews: count,
    timeouts: count,
  }),
  delivery: z.string(),
  notes: z.array(z.strictObject({ id: z.string().min(1), note: z.string(), time: z.string() })),
  project: z.string(),
  rows: z.array(
    z.strictObject({ answer: z.string(), answerId: z.string().min(1), stop, waitedMinutes: count.nullable() }),
  ),
});

export const preparedSchema = z.strictObject({
  answers: z.array(
    z.strictObject({ cites: z.array(citation), kind: z.literal("answer"), question: z.string(), text: z.string() }),
  ),
  dataSet: z.strictObject({ events: count, sha256: z.string().regex(/^[0-9a-f]{64}$/) }),
  format: z.literal(1),
  model: z.string().min(1),
  prompts: z.strictObject({ ask: z.string(), retro: z.string() }),
  retro: z.strictObject({
    causes: z.array(z.strictObject({ changes: count, cites: z.array(citation), events: count, text: z.string() })),
    changes: z.array(change),
    kind: z.literal("retro"),
    leftOut: z.boolean(),
    otherNotes: z.array(z.unknown()),
    since: z.string().nullable(),
    wentWell: z.array(z.strictObject({ cites: z.array(citation), text: z.string() })),
  }),
});

export type Prepared = z.infer<typeof preparedSchema>;

/** The prepared file's text, parsed and read through the schema; fails, saying what does not fit, otherwise. */
export function parsePrepared(text: string): Prepared {
  const result = preparedSchema.safeParse(JSON.parse(text));
  if (!result.success) {
    throw new Error(`data/prepared-answers.json does not fit format 1:\n${z.prettifyError(result.error)}`, {
      cause: result.error,
    });
  }
  return result.data;
}
