// The live routes, on the site started by startLiveSite() with fakes for Turnstile and AI Gateway:
// AC52 (refusals), AC53 (an answer, a stopped answer and the call cap), AC56 (cached replies cost nothing) and
// AC57 (the retro's stream) of docs/specs/live-questions.md. No test reaches the model or spends money.
// AC53's ask body gains `cached: false` (AC118 of docs/specs/live-two-pages.md).
//
// Each test starts its own copy of the site, with its own storage, so one test's spending or hourly count cannot
// reach another's. The recorded replies are written by hand in the form `@flight/core` v0.8.0 reads: a question's
// final reply is a call of its `answer` tool, a retro's is a call of the retro's `answer` tool, and a proposal's is
// JSON text.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { readEvents, root } from "./events.mjs";
import {
  ask,
  coreCostUsd,
  described,
  MODEL,
  nextUtcMidnight,
  retro,
  secrets,
  spending,
  startLiveSite,
  status,
  textReply,
  TOKEN,
  toolCall,
} from "./live.mjs";

const limit = { timeout: 6 * 60_000 };
const within = 0.000001;

/** Run `body` against a fresh copy of the live site, and stop it afterwards. */
async function withSite(body) {
  const site = await startLiveSite();
  try {
    await body(site);
  } finally {
    site.gateway.release();
    await site.stop();
  }
}

/** Assert an answer is a problem response of this type and status. */
function assertProblem(answer, type, code, what) {
  assert.equal(answer.status, code, `${what} answered ${described(answer)}; it should answer ${code} ${type}`);
  assert.equal(answer.type, "application/problem+json", `${what} answered ${described(answer)}; its content-type should be application/problem+json`);
  assert.ok(answer.json && typeof answer.json === "object", `${what}'s body is not JSON: ${answer.text.slice(0, 300)}`);
  assert.equal(answer.json.type, type, `${what}'s problem type; its body is ${answer.text.slice(0, 300)}`);
  assert.equal(answer.json.status, code, `${what}'s problem status; its body is ${answer.text.slice(0, 300)}`);
}

/** The `left` that GET /api/live/status gives now, checked to be a number. */
async function left(site) {
  const answer = await status(site);
  assert.equal(answer.status, 200, `GET /api/live/status answered ${described(answer)}`);
  assert.equal(answer.json?.live, true, `GET /api/live/status should say live is true on a configured site: ${answer.text.slice(0, 300)}`);
  assert.equal(typeof answer.json.left, "number", `GET /api/live/status gave no number left: ${answer.text.slice(0, 300)}`);
  return answer.json.left;
}

/** The figures GET /api/live/spending gives now. */
async function figures(site) {
  const answer = await spending(site);
  assert.equal(answer.status, 200, `GET /api/live/spending answered ${described(answer)}`);
  assert.equal(answer.type, "application/json", `GET /api/live/spending answered ${described(answer)}`);
  assert.equal(typeof answer.json?.spentTodayUsd, "number", `GET /api/live/spending gave no number spentTodayUsd: ${answer.text.slice(0, 300)}`);
  return answer.json;
}

/** A reply that ends a question with not_enough_data, through the answer tool, at this usage. */
const notEnough = (usage) => toolCall("answer", { kind: "not_enough_data", needs: "Events the published data does not hold." }, usage);

// --- AC52: refusals ---

test("AC52 a bad question answers 400 bad-request, and no token or a failed check 403 turnstile-failed, on both routes", limit, async () => {
  await withSite(async (site) => {
    const before = await left(site);
    const asked = site.gateway.requests.length;
    site.verify = true;
    const bad = [
      ["a question that is missing", { token: TOKEN }],
      ["a blank question", { question: "   \n\t  ", token: TOKEN }],
      ["a question of 501 characters", { question: "a".repeat(501), token: TOKEN }],
    ];
    for (const [what, body] of bad) {
      assertProblem(await ask(site, body), "bad-request", 400, `POST /api/live/ask with ${what}`);
      assert.equal(await left(site), before, `left changed after POST /api/live/ask with ${what}`);
    }

    assertProblem(await ask(site, { question: "How many deliveries are there?" }), "turnstile-failed", 403, "POST /api/live/ask with no token");
    assert.equal(await left(site), before, "left changed after POST /api/live/ask with no token");
    assertProblem(await retro(site, {}), "turnstile-failed", 403, "POST /api/live/retro with no token");
    assert.equal(await left(site), before, "left changed after POST /api/live/retro with no token");

    site.verify = false;
    assertProblem(
      await ask(site, { question: "How many deliveries are there?", token: TOKEN }),
      "turnstile-failed",
      403,
      "POST /api/live/ask with a token siteverify refuses",
    );
    assert.equal(await left(site), before, "left changed after POST /api/live/ask with a token siteverify refuses");
    assertProblem(await retro(site, { token: TOKEN }), "turnstile-failed", 403, "POST /api/live/retro with a token siteverify refuses");
    assert.equal(await left(site), before, "left changed after POST /api/live/retro with a token siteverify refuses");

    assert.equal(site.gateway.requests.length, asked, "the fake gateway got a request for a refused POST");
  });
});

test("AC52 once 10 asks by the same visitor were accepted this hour, both routes answer 429 visitor-limit with a retryAt within the hour", limit, async () => {
  await withSite(async (site) => {
    site.verify = true;
    for (let i = 1; i <= 10; i += 1) {
      site.gateway.queue(notEnough({ input_tokens: 1000, output_tokens: 40 }));
      const answer = await ask(site, { question: `Question number ${i} about the deliveries?`, token: TOKEN });
      assert.equal(answer.status, 200, `ask ${i} of 10 should be accepted; it answered ${described(answer)}`);
    }
    const asked = site.gateway.requests.length;
    for (const [what, send] of [
      ["POST /api/live/ask", () => ask(site, { question: "An eleventh question?", token: TOKEN })],
      ["POST /api/live/retro", () => retro(site, { token: TOKEN })],
    ]) {
      const answer = await send();
      const now = Date.now();
      assertProblem(answer, "visitor-limit", 429, `${what} after 10 accepted asks`);
      const retryAt = Date.parse(answer.json.retryAt);
      assert.ok(Number.isFinite(retryAt), `${what}'s retryAt is not a time: ${JSON.stringify(answer.json.retryAt)}`);
      assert.ok(retryAt > now, `${what}'s retryAt ${answer.json.retryAt} is not later than now, ${new Date(now).toISOString()}`);
      assert.ok(retryAt <= now + 3_600_000, `${what}'s retryAt ${answer.json.retryAt} is more than an hour from now, ${new Date(now).toISOString()}`);
    }
    assert.equal(site.gateway.requests.length, asked, "the fake gateway got a request for a refused POST");
  });
});

test("AC52 once the UTC day's spending is 0.50 US dollars, both routes answer 503 budget-spent with resetsAt the next UTC midnight", limit, async () => {
  const cost = await coreCostUsd();
  // 1,000,000 input tokens in one reply cost exactly 0.50 US dollars by costUsd.
  const usage = { input_tokens: 1_000_000, output_tokens: 0 };
  assert.ok(Math.abs(cost(usage) - 0.5) < within, `the recorded reply should cost 0.50 US dollars by costUsd, not ${cost(usage)}`);
  await withSite(async (site) => {
    site.verify = true;
    site.gateway.queue(notEnough(usage));
    const first = await ask(site, { question: "What does the published data hold?", token: TOKEN });
    assert.equal(site.gateway.requests.length, 1, `the first ask should reach the fake gateway once; it answered ${described(first)}`);
    const asked = site.gateway.requests.length;
    for (const [what, send] of [
      ["POST /api/live/ask", () => ask(site, { question: "And another question?", token: TOKEN })],
      ["POST /api/live/retro", () => retro(site, { token: TOKEN })],
    ]) {
      const sent = Date.now();
      const answer = await send();
      const midnights = new Set([nextUtcMidnight(sent), nextUtcMidnight(Date.now())]);
      assertProblem(answer, "budget-spent", 503, `${what} once the day's 0.50 US dollars are spent`);
      assert.ok(
        typeof answer.json.resetsAt === "string" && midnights.has(new Date(Date.parse(answer.json.resetsAt)).toISOString()),
        `${what}'s resetsAt is ${JSON.stringify(answer.json.resetsAt)}, not the next UTC midnight, ${[...midnights].join(" or ")}`,
      );
    }
    assert.equal(site.gateway.requests.length, asked, "the fake gateway got a request for a refused POST");
  });
});

// --- AC53: an answer through the fake gateway ---

/** An event whose time no other event shares, so a find_events call between its time and a second later returns it alone. */
function lonelyEvent() {
  const events = readEvents();
  const times = new Map();
  for (const event of events) times.set(event.time, (times.get(event.time) ?? 0) + 1);
  const event = events.find((candidate) => times.get(candidate.time) === 1);
  assert.ok(event, "data/events.jsonl has no event with a time of its own");
  return event;
}

/** A recorded reply calling find_events for exactly that event's second. */
function findIt(event, usage) {
  const until = new Date(Date.parse(event.time) + 1000).toISOString();
  return toolCall("find_events", { since: event.time, until }, usage);
}

const answerText = "The published data starts with one agent run, which this answer cites.";

test("AC53 an ask whose recorded replies call a tool and then answer answers 200 with the answer and its cites, through the gateway as configured", limit, async () => {
  const event = lonelyEvent();
  await withSite(async (site) => {
    site.verify = true;
    const before = await left(site);
    site.gateway.queue(
      findIt(event, { input_tokens: 2400, output_tokens: 80 }),
      toolCall("answer", { kind: "answer", text: answerText, cites: [event.id] }, { input_tokens: 3100, output_tokens: 120 }),
    );
    const answer = await ask(site, { question: "What is the first thing the published data records?", token: TOKEN });
    assert.equal(answer.status, 200, `POST /api/live/ask answered ${described(answer)}`);
    assert.equal(answer.type, "application/json", `POST /api/live/ask answered ${described(answer)}`);
    assert.deepEqual(answer.json, { kind: "answer", text: answerText, cites: [event.id], cached: false }, "POST /api/live/ask's body");

    const requests = site.gateway.requests;
    assert.ok(requests.length > 0, "the fake gateway got no request");
    requests.forEach((request, i) => {
      const where = `the fake gateway's request ${i + 1} of ${requests.length}`;
      assert.equal(request.method, "POST", `${where}'s method`);
      assert.equal(request.path, "/gateway/v1/messages", `${where} went to ${request.url}, not <AI_GATEWAY_URL>/v1/messages`);
      assert.equal(request.body?.model, MODEL, `${where}'s JSON model`);
      assert.equal(request.headers["x-api-key"], secrets.ANTHROPIC_API_KEY, `${where}'s x-api-key header`);
      assert.equal(request.headers["cf-aig-authorization"], `Bearer ${secrets.AI_GATEWAY_TOKEN}`, `${where}'s cf-aig-authorization header`);
    });

    assert.equal(await left(site), before - 1, "left from GET /api/live/status should be one lower after the ask");
  });
});

test("AC53 an ask whose first reply costs 1 US dollar answers 503 budget-stopped and shows no part of the answer", limit, async () => {
  const cost = await coreCostUsd();
  const usage = { input_tokens: 2_000_000, output_tokens: 0 };
  assert.ok(Math.abs(cost(usage) - 1) < within, `the first recorded reply should cost 1 US dollar by costUsd, not ${cost(usage)}`);
  const event = lonelyEvent();
  await withSite(async (site) => {
    site.verify = true;
    site.gateway.queue(
      findIt(event, usage),
      toolCall("answer", { kind: "answer", text: answerText, cites: [event.id] }, { input_tokens: 3100, output_tokens: 120 }),
    );
    const answer = await ask(site, { question: "What is the first thing the published data records?", token: TOKEN });
    assertProblem(answer, "budget-stopped", 503, "POST /api/live/ask whose first reply spends the day's budget");
    assert.ok(!answer.text.includes(answerText), `the budget-stopped body holds the recorded answer's text: ${answer.text.slice(0, 600)}`);
    assert.ok(!("cites" in answer.json), `the budget-stopped body has a cites field: ${answer.text.slice(0, 600)}`);
  });
});

test("AC53 an ask whose every recorded reply calls a tool makes exactly 10 requests, answers 502 answer-failed, and spends all 10 replies", limit, async () => {
  const cost = await coreCostUsd();
  await withSite(async (site) => {
    site.verify = true;
    const before = await figures(site);
    // More replies than the cap, so a run that went past 10 calls would be seen.
    const replies = Array.from({ length: 12 }, (_, i) =>
      toolCall("find_events", { type: "orc.friction.noted.v1", limit: 1 + i }, { input_tokens: 4000 + 500 * i, output_tokens: 90 + 7 * i }),
    );
    site.gateway.queue(...replies);
    const answer = await ask(site, { question: "Which friction notes are there?", token: TOKEN });
    assert.equal(site.gateway.requests.length, 10, `the fake gateway got ${site.gateway.requests.length} requests, not 10; the ask answered ${described(answer)}`);
    assertProblem(answer, "answer-failed", 502, "POST /api/live/ask that reaches the call cap");
    assert.ok(!("text" in answer.json), `the answer-failed body has a text field: ${answer.text.slice(0, 600)}`);
    assert.ok(!("cites" in answer.json), `the answer-failed body has a cites field: ${answer.text.slice(0, 600)}`);
    const after = await figures(site);
    const spent = replies.slice(0, 10).reduce((sum, reply) => sum + cost(reply.usage), 0);
    const rise = after.spentTodayUsd - before.spentTodayUsd;
    assert.ok(Math.abs(rise - spent) <= within, `spentTodayUsd rose by ${rise}, not by ${spent}, the cost of the 10 replies`);
  });
});

// --- AC56: cached replies ---

test("AC56 after the same question twice, first MISS then HIT, the spending counts only the MISS replies' cost", limit, async () => {
  const cost = await coreCostUsd();
  const event = lonelyEvent();
  const usages = [
    { input_tokens: 2600, output_tokens: 70 },
    { input_tokens: 3300, output_tokens: 150 },
  ];
  const recorded = [findIt(event, usages[0]), toolCall("answer", { kind: "answer", text: answerText, cites: [event.id] }, usages[1])];
  await withSite(async (site) => {
    site.verify = true;
    site.gateway.queue(...recorded.map((reply) => ({ message: reply, cache: "MISS" })));
    site.gateway.queue(...recorded.map((reply) => ({ message: reply, cache: "HIT" })));
    const question = "What is the first thing the published data records?";
    for (const which of ["first", "second"]) {
      const answer = await ask(site, { question, token: TOKEN });
      assert.equal(answer.status, 200, `the ${which} ask answered ${described(answer)}`);
    }
    const answer = await spending(site);
    assert.equal(answer.status, 200, `GET /api/live/spending answered ${described(answer)}`);
    assert.equal(answer.type, "application/json", `GET /api/live/spending answered ${described(answer)}`);
    const got = answer.json;
    const spent = usages.reduce((sum, usage) => sum + cost(usage), 0);
    assert.equal(got.capUsd, 0.5, "capUsd");
    assert.equal(got.questionsToday, 2, "questionsToday");
    assert.equal(got.questions, 2, "questions");
    assert.equal(got.cachedReplies, 2, "cachedReplies, the number of HIT replies");
    assert.equal(typeof got.spentTodayUsd, "number", `spentTodayUsd is not a number: ${answer.text.slice(0, 300)}`);
    assert.ok(Math.abs(got.spentTodayUsd - spent) <= within, `spentTodayUsd is ${got.spentTodayUsd}, not ${spent}, the cost of the MISS replies`);
    assert.equal(typeof got.averageQuestionUsd, "number", `averageQuestionUsd is not a number: ${answer.text.slice(0, 300)}`);
    assert.ok(
      Math.abs(got.averageQuestionUsd - got.spentTodayUsd / 2) <= within,
      `averageQuestionUsd is ${got.averageQuestionUsd}, not spentTodayUsd / 2, ${got.spentTodayUsd / 2}`,
    );
  });
});

// --- AC57: the retro's stream ---

/** The prepared retro's causes and what went well, as the model gave them: the recorded retro reply. */
function recordedRetro() {
  const prepared = JSON.parse(readFileSync(resolve(root, "acceptance/prepared-answers.json"), "utf8")).retro;
  const item = (entry) => ({ text: entry.text, cites: entry.cites.map((cite) => cite.id) });
  return { kind: "retro", causes: prepared.causes.map(item), went_well: prepared.wentWell.map(item) };
}

/** Read an NDJSON body line by line. */
function lines(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  return async function next() {
    for (;;) {
      const end = buffer.indexOf("\n");
      if (end >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        if (line.trim() === "") continue;
        return line;
      }
      const { done, value } = await reader.read();
      if (done) {
        const rest = buffer.trim();
        buffer = "";
        return rest === "" ? null : rest;
      }
      buffer += decoder.decode(value, { stream: true });
    }
  };
}

test("AC57 POST /api/live/retro streams facts, request, retro, request and done as NDJSON, the facts while the gateway holds its reply", limit, async () => {
  const reply = recordedRetro();
  const proposal = {
    kind: "proposal",
    title: "Review the plan before the first build",
    problem: "Builds went back for another round after the code review in several changes.",
    change: "Ask the reviewer to read the plan before the first build starts, so fewer builds go back.",
    cites: [reply.causes[0].cites[0]],
  };
  await withSite(async (site) => {
    site.verify = true;
    site.gateway.queue(
      { message: toolCall("answer", reply, { input_tokens: 40_000, output_tokens: 900 }), hold: true },
      textReply(JSON.stringify(proposal), { input_tokens: 5000, output_tokens: 300 }),
    );
    const response = await fetch(`${site.address}/api/live/retro`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: TOKEN }),
      signal: AbortSignal.timeout(5 * 60_000),
    });
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (response.status !== 200 || type !== "application/x-ndjson") {
      const text = await response.text();
      assert.fail(`POST /api/live/retro answered ${response.status} ${type || "(no content-type)"}, not 200 application/x-ndjson: ${text.slice(0, 600)}`);
    }
    const next = lines(response);

    // The facts must come while the retro's reply is held, so the visitor sees them before the model answers.
    const waited = await Promise.race([
      next().then((line) => ({ line })),
      new Promise((done) => setTimeout(() => done({ late: true }), 60_000)),
    ]);
    site.gateway.release();
    assert.ok(!waited.late, "no line arrived within a minute while the fake gateway held its reply to the retro's request");
    assert.notEqual(waited.line, null, "the stream ended before its first line");

    const received = [waited.line];
    for (let line = await next(); line !== null; line = await next()) received.push(line);
    const parsed = received.map((line, i) => {
      try {
        return JSON.parse(line);
      } catch {
        assert.fail(`line ${i + 1} of the stream is not JSON: ${line.slice(0, 300)}`);
      }
    });
    const kinds = parsed.map((line) => (line.kind === "request" ? `request ${line.purpose}` : line.kind));
    assert.deepEqual(kinds, ["facts", "request retro", "retro", "request proposal", "done"], "the stream's lines, in order");
    const [facts, , retroLine, , done] = parsed;
    assert.ok(facts.facts !== null && typeof facts.facts === "object", `the facts line has no facts object: ${received[0].slice(0, 300)}`);
    assert.equal(retroLine.result?.ok, true, `the retro line's result.ok: ${received[2].slice(0, 600)}`);
    assert.ok(done.proposal !== null && typeof done.proposal === "object", `the done line has no proposal: ${received[4].slice(0, 600)}`);
  });
});
