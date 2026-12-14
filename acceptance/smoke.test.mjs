// AC33 and AC34: `acceptance/smoke <address>` reads the whole front page before it decides whether the page opened.
// Each test serves a front page of its own on a free port, and runs the check against it. The servers also answer the
// live routes as production does with no token (AC62 of docs/specs/live-questions.md), since the check now asks them
// after the front page.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";
import { root } from "./events.mjs";

// The check tries 30 times, 2 seconds apart, before it fails; three minutes is well past that.
const limit = 3 * 60_000;

// 20 pieces of 64 KiB are 1.25 MiB; sent 100 ms apart, the last leaves 1.9 seconds after the first.
const pieceCount = 20;
const pieceSize = 64 * 1024;
const pieceGap = 100;
const pageSize = pieceCount * pieceSize;

/** A front page of exactly pageSize bytes, in lines ending in newlines, with this line near its top. */
function frontPage(line) {
  const top = `<!doctype html>\n<html lang="en">\n<head><title>A large page</title></head>\n<body>\n${line}\n`;
  const end = "</body>\n</html>\n";
  const filler = "<p>One of the many lines that make this page a large one.</p>\n";
  const space = pageSize - top.length - end.length;
  const lines = filler.repeat(Math.floor(space / filler.length));
  return Buffer.from(top + lines + "\n".repeat(space - lines.length) + end);
}

/** Answer a live route as production does to a request with no token; true when the request was for one. */
function liveRoute(request, response) {
  const path = new URL(request.url, "http://127.0.0.1").pathname;
  if (request.method === "GET" && path === "/api/live/status") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ live: false, reason: "not_configured" }));
    return true;
  }
  if (request.method === "POST" && (path === "/api/live/ask" || path === "/api/live/retro")) {
    request.resume();
    response.writeHead(403, { "Content-Type": "application/problem+json" });
    response.end(JSON.stringify({ type: "turnstile-failed", title: "The check that you are a person did not pass", status: 403 }));
    return true;
  }
  return false;
}

/** Serve a page made of these pieces, sent pieceGap apart, calling onRequest with the number of requests for it so far. */
async function serve(pieces, onRequest = () => {}) {
  const served = { requests: 0 };
  const server = createServer(async (request, response) => {
    if (liveRoute(request, response)) return;
    served.requests += 1;
    onRequest(served.requests);
    // The check may close the connection early.
    response.on("error", () => {});
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    for (const [index, piece] of pieces.entries()) {
      if (index > 0) await pause(pieceGap);
      if (response.destroyed) return;
      response.write(piece);
    }
    response.end();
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

/** Start the check on this address in its own process group: how it ends, and a way to stop the whole group. */
function smoke(address) {
  const child = spawn(join(root, "acceptance/smoke"), [address], { detached: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));
  const stop = () => {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // It has already stopped.
    }
  };
  const timer = setTimeout(() => {
    output += `\n(stopped after ${limit / 60_000} minutes)`;
    stop();
  }, limit);
  const ended = new Promise((done, failed) => {
    child.on("error", failed);
    child.on("close", (code) => done({ code, output }));
  }).finally(() => clearTimeout(timer));
  return { ended, stop };
}

test("AC33 a large front page sent slowly, with its <h1> near the top, passes on the first request", { timeout: limit + 30_000 }, async () => {
  const page = frontPage("<h1>A large page</h1>");
  const pieces = Array.from({ length: pieceCount }, (_, index) => page.subarray(index * pieceSize, (index + 1) * pieceSize));
  let check;
  // A second request already fails the criterion, so the check need not go on trying.
  const served = await serve(pieces, (requests) => {
    if (requests > 1) check.stop();
  });
  try {
    check = smoke(served.address);
    const { code, output } = await check.ended;
    assert.equal(served.requests, 1, `the check should request the page exactly once; it printed:\n${output}`);
    assert.equal(code, 0, `the check exited ${code}:\n${output}`);
    assert.match(output, /^PASS/m);
  } finally {
    served.stop();
  }
});

test("AC34 a large front page with no <h1> fails", { timeout: limit + 30_000 }, async () => {
  const served = await serve([frontPage("<p>A page with no heading</p>")]);
  try {
    const { code, output } = await smoke(served.address).ended;
    assert.ok(served.requests > 0, `the check never requested the page:\n${output}`);
    assert.equal(code, 1, `the check exited ${code}:\n${output}`);
    assert.match(output, /^FAIL/m);
  } finally {
    served.stop();
  }
});
