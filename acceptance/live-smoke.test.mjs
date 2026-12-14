// AC62 of docs/specs/live-questions.md: `acceptance/smoke <address>` checks, after the front page, that the live status
// answers and that both live POSTs refuse a request with no token, and never sends a token itself.
// Each test serves a small site of its own on a free port, and runs the check against it.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "./events.mjs";

// The check tries the front page 30 times, 2 seconds apart, before it fails; three minutes is well past that.
const limit = 3 * 60_000;

const frontPage = '<!doctype html>\n<html lang="en">\n<head><title>A site</title></head>\n<body><main><h1>A site</h1></main></body>\n</html>\n';
const refused = { status: 403, type: "application/problem+json", body: { type: "turnstile-failed", title: "The check that you are a person did not pass", status: 403 } };

/** What each route answers on a site that works as production does with no token. */
const working = {
  status: { status: 200, type: "application/json", body: { live: false, reason: "not_configured" } },
  ask: refused,
  retro: refused,
};

/** Serve a site whose live routes answer as `routes` says; every request is recorded. */
async function serve(routes) {
  const served = { requests: [] };
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const url = new URL(request.url, "http://127.0.0.1");
    served.requests.push({ method: request.method, url, headers: request.headers, body: Buffer.concat(chunks).toString("utf8") });
    const answer =
      request.method === "GET" && url.pathname === "/api/live/status"
        ? routes.status
        : request.method === "POST" && url.pathname === "/api/live/ask"
          ? routes.ask
          : request.method === "POST" && url.pathname === "/api/live/retro"
            ? routes.retro
            : request.method === "GET" && url.pathname === "/"
              ? { status: 200, type: "text/html; charset=utf-8", body: frontPage }
              : { status: 404, type: "text/html; charset=utf-8", body: "<h1>Page not found</h1>" };
    response.writeHead(answer.status, { "Content-Type": answer.type });
    response.end(typeof answer.body === "string" ? answer.body : JSON.stringify(answer.body));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  served.address = `http://127.0.0.1:${server.address().port}`;
  served.stop = () => {
    server.close();
    server.closeAllConnections();
  };
  return served;
}

/** Run the check on this address: how it exits and what it prints. */
function smoke(address) {
  const child = spawn(join(root, "acceptance/smoke"), [address], { detached: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));
  const timer = setTimeout(() => {
    output += `\n(stopped after ${limit / 60_000} minutes)`;
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // It has already stopped.
    }
  }, limit);
  return new Promise((done, failed) => {
    child.on("error", failed);
    child.on("close", (code) => done({ code, output }));
  }).finally(() => clearTimeout(timer));
}

/** No request the check sent carries a token, in its body or its address. */
function assertNoToken(served, output) {
  for (const request of served.requests) {
    const where = `${request.method} ${request.url.pathname}`;
    assert.ok(!request.url.searchParams.has("token"), `the check sent ${where} with a token in its address:\n${output}`);
    let body;
    try {
      body = request.body === "" ? undefined : JSON.parse(request.body);
    } catch {
      body = undefined;
    }
    if (body !== null && typeof body === "object") assert.ok(!("token" in body), `the check sent ${where} with a token: ${request.body}\n${output}`);
    else assert.ok(!/token/i.test(request.body), `the check sent ${where} with a token: ${request.body}\n${output}`);
  }
}

async function check(routes) {
  const served = await serve(routes);
  try {
    const result = await smoke(served.address);
    return { ...result, served };
  } finally {
    served.stop();
  }
}

for (const [what, status] of [
  ["live is false", working.status],
  ["live is true", { status: 200, type: "application/json", body: { live: true, left: 10, limit: 10, retryAt: null, siteKey: "a-site-key" } }],
]) {
  test(`AC62 the check passes on a site whose status answers with ${what} and whose POSTs refuse with turnstile-failed`, { timeout: limit + 30_000 }, async () => {
    const { code, output, served } = await check({ ...working, status });
    assert.equal(code, 0, `the check exited ${code}:\n${output}`);
    assert.match(output, /^PASS/m, `the check printed no line starting PASS:\n${output}`);
    const asked = served.requests.map((request) => `${request.method} ${request.url.pathname}`);
    for (const route of ["GET /api/live/status", "POST /api/live/ask", "POST /api/live/retro"]) {
      assert.ok(asked.includes(route), `the check never sent ${route}; it sent ${JSON.stringify(asked)}`);
    }
    assertNoToken(served, output);
  });
}

const broken = [
  ["POST /api/live/ask answers 200", "/api/live/ask", { ask: { status: 200, type: "application/json", body: { kind: "not_enough_data", needs: "more" } } }],
  ["POST /api/live/retro answers 200", "/api/live/retro", { retro: { status: 200, type: "application/x-ndjson", body: '{"kind":"done"}\n' } }],
  [
    "POST /api/live/ask answers 503 not-configured",
    "/api/live/ask",
    { ask: { status: 503, type: "application/problem+json", body: { type: "not-configured", title: "Live questions are off", status: 503 } } },
  ],
  [
    "POST /api/live/retro answers 403 as JSON of another type",
    "/api/live/retro",
    { retro: { status: 403, type: "application/problem+json", body: { type: "forbidden", title: "Forbidden", status: 403 } } },
  ],
  ["GET /api/live/status answers a page, not JSON", "/api/live/status", { status: { status: 200, type: "text/html; charset=utf-8", body: frontPage } }],
  ["GET /api/live/status answers JSON with no boolean live", "/api/live/status", { status: { status: 200, type: "application/json", body: { live: "yes" } } }],
  ["GET /api/live/status answers 404", "/api/live/status", { status: { status: 404, type: "application/json", body: { live: false } } }],
];

for (const [what, route, change] of broken) {
  test(`AC62 the check fails, naming ${route}, when ${what}`, { timeout: limit + 30_000 }, async () => {
    const { code, output, served } = await check({ ...working, ...change });
    assert.equal(code, 1, `the check exited ${code}, not 1:\n${output}`);
    const lines = output.split("\n").filter((line) => line.startsWith("FAIL"));
    assert.ok(lines.length > 0, `the check printed no line starting FAIL:\n${output}`);
    assert.ok(lines.some((line) => line.includes(route)), `no FAIL line names ${route}:\n${output}`);
    assertNoToken(served, output);
  });
}
