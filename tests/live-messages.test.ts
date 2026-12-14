// Unit tests of src/live/messages.ts and src/live/spending-lines.ts, run by Node's own test runner (make test).
import assert from "node:assert/strict";
import { test } from "node:test";
import { clockTime, liveMessage } from "../src/live/messages.ts";
import { dollars, spendingLines } from "../src/live/spending-lines.ts";

const london = { locale: "en-GB", timeZone: "Europe/London" };

test("clockTime gives HH:MM on a 24-hour clock in the time zone, past midnight too", () => {
  assert.equal(clockTime("2026-12-14T00:05:00.000Z", london), "00:05");
  assert.equal(clockTime("2026-12-14T23:59:00.000Z", london), "23:59");
  assert.equal(clockTime("2026-07-14T23:59:00.000Z", london), "00:59");
  assert.equal(clockTime("2026-12-14T13:30:00.000Z", { locale: "en-US", timeZone: "UTC" }), "13:30");
});

test("the page's own two messages, for a question it cannot send and a run that failed", () => {
  assert.equal(liveMessage({ kind: "bad_request" }, london), "Write a question of 1 to 500 characters, then ask again.");
  assert.match(liveMessage({ kind: "answer_failed" }, london), /none of it is shown/);
});

test("dollars shows an amount to the hundredth of a cent", () => {
  assert.equal(dollars(0.0004985), "0.0005 US dollars");
  assert.equal(dollars(0.5), "0.5000 US dollars");
});

test("spendingLines reads the spending route's figures into the page's lines", () => {
  const lines = spendingLines({
    day: "2026-12-14",
    capUsd: 0.5,
    spentTodayUsd: 0.0123,
    questionsToday: 1,
    retrosToday: 2,
    since: "2026-12-01",
    questions: 7,
    averageQuestionUsd: 0.002,
    retros: 1,
    averageRetroUsd: null,
    cachedReplies: 3,
  });
  assert.deepEqual(lines, [
    "Today, 2026-12-14 (UTC): 0.0123 US dollars spent of the day's 0.50 US dollars.",
    "Today: 1 live question and 2 retros.",
    "Since 2026-12-01: 7 live questions, 0.0020 US dollars each on average; 1 retro, no average yet.",
    "Replies served from AI Gateway's cache, at no cost: 3.",
  ]);
});

test("spendingLines says plainly when nothing has run yet, and when the figures could not be read", () => {
  const empty = spendingLines({
    day: "2026-12-14",
    capUsd: 0.5,
    spentTodayUsd: 0,
    questionsToday: 0,
    retrosToday: 0,
    since: null,
    questions: 0,
    averageQuestionUsd: null,
    retros: 0,
    averageRetroUsd: null,
    cachedReplies: 0,
  });
  assert.equal(empty[2], "No live question or retro has been run yet.");
  for (const figures of [null, "figures", [], { day: "2026-12-14" }]) {
    assert.deepEqual(spendingLines(figures), ["The spending ledger could not be read just now; reload the page to try again."]);
  }
});
