// The site's collections: Starlight's pages, and the events of the approved export, read through a schema of the
// published format so that a line which does not fit fails the build (ADR 0002).
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";
import { parseLines } from "./timeline";

const pullRequest = z.string().regex(/^https:\/\/github\.com\/richardkdrew\/flight-recorder\/pull\/[0-9]+$/);

export const eventSchema = z.strictObject({
  change: z.string().nullable(),
  data: z.record(z.string(), z.unknown()),
  delivery: z.string().nullable(),
  id: z.string().min(1),
  project: z.literal("flight-recorder"),
  pull_request: pullRequest.nullable(),
  source: z.string(),
  time: z.string(),
  type: z.string(),
});

/** A story's status, shown as a badge above its title and in its link on the front page's card
 * (src/components/StatusBadge.astro). Optional here, since only stories have one; PageTitle and MenuCards fail the
 * build for a story without it. */
export const storyStatus = z.enum(["fixed", "partly-fixed", "open"]);

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: z.object({ status: storyStatus.optional() }) }),
  }),
  events: defineCollection({ loader: file("data/events.jsonl", { parser: parseLines }), schema: eventSchema }),
};
