// /live/events.json, written once at build time (docs/specs/live-two-pages.md, AC117; ADR 0008): every published event's
// kind and the title of the timeline section holding it, by id, `{"<id>": {"kind": "<label>", "title": "<title>"}}`.
// The live pages' scripts read it to name a live answer's sources, since only the build knows each event's section.
import { getCollection } from "astro:content";
import exported from "../../../data/events.jsonl?raw";
import { eventLabels, groupByDelivery, inFileOrder, parseLines } from "../../timeline";

export async function GET(): Promise<Response> {
  const events = inFileOrder((await getCollection("events")).map((entry) => entry.data), parseLines(exported));
  return new Response(JSON.stringify(eventLabels(groupByDelivery(events))), {
    headers: { "content-type": "application/json" },
  });
}
