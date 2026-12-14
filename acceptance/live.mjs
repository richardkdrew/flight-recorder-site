// The live part's test seams (docs/specs/live-questions.md): `startLiveSite()` starts the site with Wrangler, with the
// Worker's five secrets and TURNSTILE_VERIFY_URL set to fakes in this process, so no test reaches Turnstile, AI Gateway
// or the model, and nothing spends money.
//
// The fakes listen on 127.0.0.1: `POST /siteverify` answers `{success}` as the test sets it, and
// `POST /gateway/v1/messages` answers from a queue of recorded replies (Anthropic message JSON written by hand, with
// chosen `usage` and an optional `cf-aig-cache-status` header), records every request with its headers and body, and
// can hold a reply until the test releases it.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { root } from "./events.mjs";

/** The model every live run names. */
export const MODEL = "claude-haiku-5-5";

/** The values the tests configure the Worker with; none is a real key. */
export const secrets = {
  ANTHROPIC_API_KEY: "acceptance-anthropic-key",
  AI_GATEWAY_TOKEN: "acceptance-gateway-token",
  TURNSTILE_SECRET_KEY: "acceptance-turnstile-secret",
  TURNSTILE_SITE_KEY: "acceptance-turnstile-site-key",
};

/** The token every accepted request sends; the fake siteverify decides whether it passes. */
export const TOKEN = "acceptance-turnstile-token";

// A real start bundles the Worker and opens its storage in well under a minute; two minutes is the margin.
const startSeconds = 120;

/** A port nothing listens on now. */
async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  await once(server, "close");
  return port;
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

let messages = 0;

/** A recorded reply of the model: an Anthropic message, as the Messages API sends it. */
export function message({ content, stopReason, usage }) {
  messages += 1;
  return {
    id: `msg_acceptance_${messages}`,
    type: "message",
    role: "assistant",
    model: MODEL,
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { cache_creation_input_tokens: 0, cache_read_input_tokens: 0, ...usage },
  };
}

/** A recorded reply that calls one tool with this input. */
export function toolCall(name, input, usage = { input_tokens: 1200, output_tokens: 60 }) {
  messages += 1;
  return message({
    content: [{ type: "tool_use", id: `toolu_acceptance_${messages}`, name, input }],
    stopReason: "tool_use",
    usage,
  });
}

/** A recorded reply whose text is this, and that calls no tool. */
export function textReply(text, usage = { input_tokens: 1500, output_tokens: 200 }) {
  return message({ content: [{ type: "text", text }], stopReason: "end_turn", usage });
}

/** The fake Turnstile and AI Gateway, on one server. */
async function startFakes() {
  const fake = {
    /** What siteverify answers as `success`. */
    verify: true,
    /** Every siteverify request, as `{ body }`. */
    verifications: [],
    /** Every request to the gateway, as `{ method, url, path, headers, text, body }`, in order. */
    requests: [],
    queue: [],
    /** Every reply queued with `hold`, which waits until the test releases it. */
    held: [],
    /** How many gateway requests are waiting on a held reply now. */
    holding: 0,
  };
  const server = createServer(async (request, response) => {
    const text = await readBody(request);
    const url = new URL(request.url, "http://127.0.0.1");
    const send = (status, body, headers = {}) => {
      response.writeHead(status, { "content-type": "application/json", ...headers });
      response.end(JSON.stringify(body));
    };
    if (url.pathname === "/siteverify") {
      fake.verifications.push({ method: request.method, text });
      send(200, fake.verify ? { success: true, "error-codes": [] } : { success: false, "error-codes": ["invalid-input-response"] });
      return;
    }
    if (url.pathname === "/gateway" || url.pathname.startsWith("/gateway/")) {
      fake.requests.push({
        method: request.method,
        url: `${fake.address}${request.url}`,
        path: url.pathname,
        headers: request.headers,
        text,
        body: parseJson(text),
      });
      if (request.method !== "POST" || url.pathname !== "/gateway/v1/messages") {
        send(404, { type: "error", error: { type: "not_found_error", message: "the fake gateway answers only POST /v1/messages" } });
        return;
      }
      const next = fake.queue.shift();
      if (!next) {
        // A 400 is not retried, so a request past the recorded replies is counted once.
        send(400, { type: "error", error: { type: "invalid_request_error", message: "the test recorded no more replies" } });
        return;
      }
      if (next.held) {
        fake.holding += 1;
        await next.held;
        fake.holding -= 1;
      }
      send(200, next.message, next.cache ? { "cf-aig-cache-status": next.cache } : {});
      return;
    }
    send(404, { error: "the fakes answer only /siteverify and /gateway/v1/messages" });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  fake.address = `http://127.0.0.1:${server.address().port}`;
  fake.stop = async () => {
    for (const item of fake.held) item.release();
    server.closeAllConnections();
    server.close();
  };
  return fake;
}

/** Start the site with the Worker configured against the fakes, wait until it answers, and return it. */
export async function startLiveSite() {
  const fake = await startFakes();
  const port = await freePort();
  const inspector = await freePort();
  const state = mkdtempSync(join(tmpdir(), "live-site-state-"));
  const vars = {
    ...secrets,
    AI_GATEWAY_URL: `${fake.address}/gateway`,
    TURNSTILE_VERIFY_URL: `${fake.address}/siteverify`,
  };
  const args = ["wrangler", "dev", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", state];
  for (const [name, value] of Object.entries(vars)) args.push("--var", `${name}:${value}`);
  const server = spawn("npx", args, {
    cwd: root,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
  });
  let output = "";
  const keep = (chunk) => {
    output = (output + chunk).slice(-8000);
  };
  server.stdout.on("data", keep);
  server.stderr.on("data", keep);
  let running = true;
  const exited = new Promise((done) => server.once("exit", (code) => {
    running = false;
    done(code);
  }));

  const address = `http://127.0.0.1:${port}`;
  const stop = async () => {
    if (running) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        // It has already stopped.
      }
      const stopped = await Promise.race([exited.then(() => true), new Promise((done) => setTimeout(() => done(false), 10_000))]);
      if (!stopped) {
        try {
          process.kill(-server.pid, "SIGKILL");
        } catch {
          // It has already stopped.
        }
        await exited;
      }
    }
    await fake.stop();
    rmSync(state, { recursive: true, force: true });
  };

  const deadline = Date.now() + startSeconds * 1000;
  for (;;) {
    if (!running) {
      await stop();
      throw new Error(`the site stopped before it answered (exit ${await exited}):\n${output}`);
    }
    try {
      await fetch(`${address}/`, { signal: AbortSignal.timeout(5_000) });
      break;
    } catch {
      if (Date.now() > deadline) {
        await stop();
        throw new Error(`the site did not answer on ${address} within ${startSeconds} seconds:\n${output}`);
      }
      await new Promise((done) => setTimeout(done, 500));
    }
  }

  const gateway = {
    /** Every request the fake gateway got, in order. */
    get requests() {
      return fake.requests;
    },
    /** How many gateway requests are waiting on a held reply now. */
    get holding() {
      return fake.holding;
    },
    /** Queue recorded replies; each is a message, or `{ message, cache, hold }`. */
    queue(...replies) {
      for (const reply of replies) {
        const item = reply.message ? { ...reply } : { message: reply };
        if (item.hold) {
          item.held = new Promise((release) => (item.release = release));
          fake.held.push(item);
        }
        fake.queue.push(item);
      }
    },
    /** Release every held reply. */
    release() {
      for (const item of fake.held) item.release();
    },
    /** Drop the replies no request took. */
    clear() {
      fake.queue.length = 0;
    },
  };

  return {
    address,
    gateway,
    /** Set what the fake siteverify answers. */
    set verify(value) {
      fake.verify = value;
    },
    get verifications() {
      return fake.verifications;
    },
    output: () => output,
    stop,
  };
}

/** Send a request to the site as a browser's script would, and read its answer. */
export async function call(site, method, path, body) {
  const init = { method, signal: AbortSignal.timeout(150_000), headers: {} };
  if (body !== undefined) {
    init.headers["content-type"] = "application/json";
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const response = await fetch(`${site.address}${path}`, init);
  const text = await response.text();
  return {
    status: response.status,
    type: (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase(),
    text,
    json: parseJson(text),
  };
}

export const ask = (site, body) => call(site, "POST", "/api/live/ask", body);
export const retro = (site, body) => call(site, "POST", "/api/live/retro", body);
export const status = (site) => call(site, "GET", "/api/live/status");
export const spending = (site) => call(site, "GET", "/api/live/spending");

/** Describe an answer for a failure message. */
export function described(answer) {
  return `${answer.status} ${answer.type || "(no content-type)"}: ${answer.text.slice(0, 600)}`;
}

/** The next UTC midnight after `ms`, as an ISO string. */
export function nextUtcMidnight(ms) {
  const day = new Date(ms);
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1)).toISOString();
}

/** `@flight/core`'s `costUsd`, or a plain failure when the core is not installed. */
export async function coreCostUsd() {
  let core;
  try {
    core = await import("@flight/core");
  } catch (error) {
    throw new Error(`@flight/core could not be loaded, so costUsd cannot give the expected amounts: ${error.message}`);
  }
  if (typeof core.costUsd !== "function") throw new Error("@flight/core exports no costUsd function");
  return (usage) => core.costUsd(MODEL, usage);
}
