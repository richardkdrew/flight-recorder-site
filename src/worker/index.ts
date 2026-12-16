// The site's Worker (ADR 0006): it answers /api/live/* only, since wrangler.json sends only those paths to it, and
// every page is served from dist/ as before. Each POST is checked in the spec's order: the body, a Turnstile token,
// the configuration, Turnstile's siteverify, then the ledger, which refuses once the day's 0.50 US dollars are spent
// or the visitor has begun 10 runs this hour; only then does the core run, through AI Gateway.
//
// This is the entry point: it alone reads the clock and the runtime's randomness, and passes them in.
import { ask, propose, type LogReader, type ProposeResult, type RetroProgress } from "@flight/core";
import askPrompt from "@flight/core/prompts/ask.md";
import proposePrompt from "@flight/core/prompts/propose.md";
import retroPrompt from "@flight/core/prompts/retro.md";
import * as z from "zod";
import { nextMidnight, openLedger, runSpending, type Ledger, type RunKind, type RunSpending, type Sql } from "../live/ledger";
import { bindings, readConfig, type Config } from "./config";
import { EVENTS_TEXT, sha256 } from "./event-log";
import { gatewayRunner, MODEL_ID } from "./model";
import { problem, problemResponse, type Problem } from "./problems";

export { EventLog } from "./event-log";

/** How long Turnstile's siteverify may take. */
const VERIFY_MS = 10_000;
/** The most a POST body may hold: a 500-character question and a token, with room to spare. */
const BODY_BYTES = 16_384;

const Token = z.string().max(4096).optional();
const AskBody = z.object({ question: z.string().trim().min(1).max(500), token: Token });
const RetroBody = z.object({ token: Token });
const Verified = z.object({ success: z.boolean() });
const Rows = z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()])));

const clock = (): number => Date.now();
const random = (bytes: number): Uint8Array => crypto.getRandomValues(new Uint8Array(bytes));

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** D1 as the ledger's `sql`. */
function d1Sql(db: D1Database): Sql {
  return {
    run: async (statement, params = []) => (await db.prepare(statement).bind(...params).all()).results,
  };
}

/** The visitor's address, as Cloudflare gives it; only ever passed to the ledger, which keeps a salted hash of it. */
function addressOf(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}

/** The request's JSON body parsed with `schema`, or null when it is not one. */
async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > BODY_BYTES) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Whether Turnstile's siteverify accepts `token`; false too when it cannot be reached. */
async function verified(config: Config, token: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(config.turnstileVerifyUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: config.turnstileSecretKey, response: token }).toString(),
      signal: AbortSignal.any([signal, AbortSignal.timeout(VERIFY_MS)]),
    });
    if (!response.ok) return false;
    const parsed = Verified.safeParse(await response.json());
    return parsed.success && parsed.data.success;
  } catch {
    return false;
  }
}

/** The published events, as the core's LogReader, in the Durable Object named by the bundled file's digest. */
async function eventLog(env: Env): Promise<LogReader> {
  const stub = bindings(env).events.getByName(await sha256(EVENTS_TEXT));
  return {
    all: async (sql, params) => Rows.parse(await stub.all(sql, [...params])),
  };
}

/** What one run spent, for its log line: the cost of the replies that were not cached, how many were, and of how many. */
interface Tally {
  usd: number;
  cached: number;
  replies: number;
}

/** Whether a run got at least one model reply and every reply it got came from AI Gateway's cache, so it cost nothing. */
const allCached = (tally: Tally): boolean => tally.replies > 0 && tally.cached === tally.replies;

/**
 * The ledger as the core's Spending for one run: each call holds its share of the day's budget before it is sent,
 * and a reply that came from AI Gateway's cache costs nothing.
 */
function tallied(ledger: Ledger, run: number, lastWasHit: () => boolean, tally: Tally): RunSpending {
  const spending = runSpending(ledger, run, clock, lastWasHit);
  return {
    allow: spending.allow,
    release: spending.release,
    spend: async (usd) => {
      tally.replies += 1;
      if (lastWasHit()) tally.cached += 1;
      else tally.usd += usd;
      await spending.spend(usd);
    },
  };
}

/** Gives back a hold left by a call that ended with no reply; one not given back lapses on its own. */
async function release(spending: RunSpending): Promise<void> {
  try {
    await spending.release();
  } catch (error) {
    console.error(JSON.stringify({ level: "error", message: "live hold not released", error: String(error) }));
  }
}

/** One JSON log line for a run: never the question, the reply or the address. */
function logRun(fields: {
  route: RunKind;
  promptHash: string | null;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  tally: Tally;
  started: number;
  outcome: string;
}): void {
  console.log(
    JSON.stringify({
      level: "info",
      message: "live run",
      route: fields.route,
      model: MODEL_ID,
      promptHash: fields.promptHash,
      calls: fields.calls,
      inputTokens: fields.inputTokens,
      outputTokens: fields.outputTokens,
      costUsd: fields.tally.usd,
      cachedReplies: fields.tally.cached,
      seconds: (clock() - fields.started) / 1000,
      outcome: fields.outcome,
    }),
  );
}

/** A POST's checks before its run: the body, the token, the configuration, siteverify, then the ledger. */
async function admit<T extends { token?: string | undefined }>(
  request: Request,
  env: Env,
  kind: RunKind,
  schema: z.ZodType<T>,
): Promise<{ ok: true; body: T; config: Config; ledger: Ledger; run: number } | { ok: false; refusal: Problem }> {
  const body = await readBody(request, schema);
  if (body === null) return { ok: false, refusal: problem("bad-request") };
  const token = body.token ?? "";
  if (token === "") return { ok: false, refusal: problem("turnstile-failed") };
  const config = readConfig(env);
  if (config === null) return { ok: false, refusal: problem("not-configured") };
  if (!(await verified(config, token, request.signal))) return { ok: false, refusal: problem("turnstile-failed") };
  const ledger = await openLedger(d1Sql(bindings(env).ledger), random);
  const begun = await ledger.begin(addressOf(request), kind, clock());
  if (!begun.ok) {
    return {
      ok: false,
      refusal:
        begun.reason === "budget_spent"
          ? problem("budget-spent", { resetsAt: begun.resetsAt })
          : problem("visitor-limit", { retryAt: begun.retryAt }),
    };
  }
  return { ok: true, body, config, ledger, run: begun.run };
}

/** Why a run stopped, as the visitor's problem: the day's budget, or any other failure. */
function stopped(kind: string): Problem {
  return kind === "budget_spent" ? problem("budget-stopped", { resetsAt: nextMidnight(clock()) }) : problem("answer-failed");
}

async function askRoute(request: Request, env: Env): Promise<Response> {
  const admitted = await admit(request, env, "ask", AskBody);
  if (!admitted.ok) return problemResponse(admitted.refusal);
  const { body, config, ledger, run } = admitted;
  const started = clock();
  const tally: Tally = { usd: 0, cached: 0, replies: 0 };
  const { model, cache } = gatewayRunner(config);
  const spending = tallied(ledger, run, cache.lastWasHit, tally);
  try {
    const result = await ask(body.question, {
      log: await eventLog(env),
      model,
      modelId: MODEL_ID,
      spending,
      prompt: askPrompt,
      clock,
      signal: request.signal,
    });
    const record = result.ok ? result.value.record : result.error.record;
    logRun({ route: "ask", ...record, tally, started, outcome: record.outcome });
    if (!result.ok) return problemResponse(stopped(result.error.kind));
    const outcome = result.value;
    const cached = allCached(tally);
    return outcome.kind === "answer"
      ? json({ kind: "answer", text: outcome.text, cites: outcome.cites, cached })
      : json({ kind: "not_enough_data", needs: outcome.needs, cached });
  } catch (error) {
    logRun({ route: "ask", promptHash: null, calls: 0, inputTokens: 0, outputTokens: 0, tally, started, outcome: "error" });
    console.error(JSON.stringify({ level: "error", message: "live ask failed", error: String(error) }));
    return problemResponse(problem("answer-failed"));
  } finally {
    await release(spending);
  }
}

/** The last line of a retro's stream: its proposal, or why it stopped. */
function lastLine(result: ProposeResult): unknown {
  const { retro, proposal } = result;
  if (!retro.ok) return { kind: "stopped", problem: stopped(retro.error.kind) };
  if (proposal === null) {
    // No proposal was drafted (the retro printed no cause), so no retro line was sent: the retro goes with this one.
    return { kind: "done", retro: retro.value, proposal: null };
  }
  if (!proposal.ok) return { kind: "stopped", problem: stopped(proposal.error.kind) };
  const outcome = proposal.value;
  return {
    kind: "done",
    proposal:
      outcome.kind === "proposal" ? { kind: "proposal", ...outcome.proposal } : { kind: "not_enough_data", needs: outcome.needs },
  };
}

async function retroRoute(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const admitted = await admit(request, env, "retro", RetroBody);
  if (!admitted.ok) return problemResponse(admitted.refusal);
  const { config, ledger, run } = admitted;
  const started = clock();
  const tally: Tally = { usd: 0, cached: 0, replies: 0 };
  const { model, cache } = gatewayRunner(config);
  const spending = tallied(ledger, run, cache.lastWasHit, tally);
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  // Lines are queued in order; a visitor who leaves early only stops the stream, not the ledger's records.
  const send = (value: unknown): Promise<void> => writer.write(encoder.encode(`${JSON.stringify(value)}\n`)).catch(() => undefined);

  const running = (async () => {
    try {
      const result = await propose({
        log: await eventLog(env),
        model,
        modelId: MODEL_ID,
        spending,
        prompt: retroPrompt,
        proposePrompt,
        clock,
        signal: request.signal,
        onProgress: (step: RetroProgress) => {
          void send(step);
        },
      });
      const retroRecord = result.retro.ok ? result.retro.value.record : result.retro.error.record;
      const proposalRecord = result.proposal === null ? null : result.proposal.ok ? result.proposal.value.record : result.proposal.error.record;
      const records = [result.retroFirstAttempt, retroRecord, proposalRecord].flatMap((record) => (record === null ? [] : [record]));
      logRun({
        route: "retro",
        promptHash: retroRecord?.promptHash ?? null,
        calls: records.reduce((sum, record) => sum + record.calls, 0),
        inputTokens: records.reduce((sum, record) => sum + record.inputTokens, 0),
        outputTokens: records.reduce((sum, record) => sum + record.outputTokens, 0),
        tally,
        started,
        outcome: records.map((record) => record.outcome).join(",") || "none",
      });
      await send(lastLine(result));
    } catch (error) {
      logRun({ route: "retro", promptHash: null, calls: 0, inputTokens: 0, outputTokens: 0, tally, started, outcome: "error" });
      console.error(JSON.stringify({ level: "error", message: "live retro failed", error: String(error) }));
      await send({ kind: "stopped", problem: problem("answer-failed") });
    } finally {
      await release(spending);
      await writer.close().catch(() => undefined);
    }
  })();
  ctx.waitUntil(running);
  return new Response(readable, {
    status: 200,
    headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" },
  });
}

async function statusRoute(request: Request, env: Env): Promise<Response> {
  const config = readConfig(env);
  if (config === null) return json({ live: false, reason: "not_configured" });
  const ledger = await openLedger(d1Sql(bindings(env).ledger), random);
  const status = await ledger.status(addressOf(request), clock());
  if (status.budgetLeft <= 0) return json({ live: false, reason: "budget_spent", resetsAt: status.resetsAt });
  return json({ live: true, left: status.left, limit: 10, retryAt: status.retryAt, siteKey: config.turnstileSiteKey });
}

async function spendingRoute(env: Env): Promise<Response> {
  const ledger = await openLedger(d1Sql(bindings(env).ledger), random);
  return json(await ledger.spending(clock()));
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const route = `${request.method} ${pathname}`;
    try {
      switch (route) {
        case "GET /api/live/status":
          return await statusRoute(request, env);
        case "POST /api/live/ask":
          return await askRoute(request, env);
        case "POST /api/live/retro":
          return await retroRoute(request, env, ctx);
        case "GET /api/live/spending":
          return await spendingRoute(env);
        default:
          return problemResponse(problem("not-found"));
      }
    } catch (error) {
      console.error(JSON.stringify({ level: "error", message: "live route failed", route, error: String(error) }));
      return problemResponse(problem("answer-failed"));
    }
  },
} satisfies ExportedHandler<Env>;
