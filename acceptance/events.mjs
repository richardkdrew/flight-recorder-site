// Reads data/events.jsonl, the published data, as the acceptance tests' expected values.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const eventsFile = resolve(root, "data/events.jsonl");

/** The file's bytes; fails with a plain message when the file is not there. */
export function eventBytes() {
  if (!existsSync(eventsFile)) throw new Error("data/events.jsonl does not exist");
  return readFileSync(eventsFile);
}

/** The file's events, in its order. */
export function readEvents() {
  return eventBytes()
    .toString("utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line));
}
