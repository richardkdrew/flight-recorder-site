// The live page's messages, `liveMessage` from src/live/messages.ts: AC58 of docs/specs/live-questions.md.
// The expected texts are the Approach's table of messages; each time is written out by hand for its time zone.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { root } from "./events.mjs";

const messagesFile = resolve(root, "src/live/messages.ts");

async function loadMessages() {
  assert.ok(existsSync(messagesFile), "src/live/messages.ts does not exist");
  const module = await import(pathToFileURL(messagesFile).href);
  assert.equal(typeof module.liveMessage, "function", "src/live/messages.ts exports no liveMessage function");
  return module.liveMessage;
}

const auckland = "Pacific/Auckland";
const newYork = "America/New_York";

// 20:05 UTC on 14 December is 09:05 the next morning in Auckland (UTC+13) and 15:05 in New York (UTC-5).
const retryAt = "2026-12-14T20:05:00.000Z";
const resetsAt = "2026-12-15T00:00:00.000Z";

const cases = [
  { state: { kind: "left", left: 7 }, timeZone: auckland, text: "You have 7 of your 10 live questions left this hour." },
  { state: { kind: "left", left: 1 }, timeZone: newYork, text: "You have 1 of your 10 live questions left this hour." },
  {
    state: { kind: "visitor_limit", retryAt },
    timeZone: auckland,
    text: "You have used your 10 live questions for this hour. You can ask again at 09:05, your time.",
  },
  {
    state: { kind: "visitor_limit", retryAt },
    timeZone: newYork,
    text: "You have used your 10 live questions for this hour. You can ask again at 15:05, your time.",
  },
  {
    state: { kind: "budget_spent", resetsAt },
    timeZone: auckland,
    text:
      "Live questions are off for today: the site spends at most 0.50 US dollars a day on live answers, and today's is spent. " +
      "They are back at 13:00, your time. The prepared answers still work.",
  },
  {
    state: { kind: "budget_spent", resetsAt },
    timeZone: newYork,
    text:
      "Live questions are off for today: the site spends at most 0.50 US dollars a day on live answers, and today's is spent. " +
      "They are back at 19:00, your time. The prepared answers still work.",
  },
  {
    state: { kind: "budget_stopped", resetsAt },
    timeZone: auckland,
    text:
      "The answer stopped because the day's 0.50 US dollars for live answers ran out, so none of it is shown. " +
      "Live questions are back at 13:00, your time. The prepared answers still work.",
  },
  {
    state: { kind: "budget_stopped", resetsAt },
    timeZone: newYork,
    text:
      "The answer stopped because the day's 0.50 US dollars for live answers ran out, so none of it is shown. " +
      "Live questions are back at 19:00, your time. The prepared answers still work.",
  },
  {
    state: { kind: "turnstile_failed" },
    timeZone: auckland,
    text: "The check that you are a person did not pass. Reload the page and try again.",
  },
  { state: { kind: "not_configured" }, timeZone: newYork, text: "Live questions are off. The prepared answers still work." },
];

for (const { state, timeZone, text } of cases) {
  test(`AC58 liveMessage(${JSON.stringify(state)}) in ${timeZone} gives the Approach's text`, async () => {
    const liveMessage = await loadMessages();
    assert.equal(liveMessage(state, { locale: "en-GB", timeZone }), text);
  });
}
