// Unit tests of the Worker's pure parts, run by Node's own test runner (make test): its configuration, its problem
// responses and the event log's guard. The routes themselves are checked by the acceptance tests against wrangler dev.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readConfig } from "../src/worker/config.ts";
import { problem, problemResponse } from "../src/worker/problems.ts";
import { isOneQuery } from "../src/worker/queries.ts";

const secrets = {
  ANTHROPIC_API_KEY: "key",
  AI_GATEWAY_URL: "https://gateway.ai.cloudflare.com/v1/account/flight-recorder-site/anthropic/",
  AI_GATEWAY_TOKEN: "gateway-token",
  TURNSTILE_SECRET_KEY: "turnstile-secret",
  TURNSTILE_SITE_KEY: "turnstile-site",
};

test("readConfig reads the five secrets, trims the gateway's trailing slash, and defaults siteverify", () => {
  assert.deepEqual(readConfig({ ...secrets, LEDGER: {}, EVENTS: {} }), {
    anthropicApiKey: "key",
    gatewayUrl: "https://gateway.ai.cloudflare.com/v1/account/flight-recorder-site/anthropic",
    gatewayToken: "gateway-token",
    turnstileSecretKey: "turnstile-secret",
    turnstileSiteKey: "turnstile-site",
    turnstileVerifyUrl: "https://challenges.cloudflare.com/turnstile/v0/siteverify",
  });
  assert.equal(readConfig({ ...secrets, TURNSTILE_VERIFY_URL: "http://127.0.0.1:9/siteverify" })?.turnstileVerifyUrl, "http://127.0.0.1:9/siteverify");
});

test("readConfig turns live questions off when any secret is missing, empty or not a web address", () => {
  for (const name of Object.keys(secrets)) {
    const missing: Record<string, string> = { ...secrets };
    delete missing[name];
    assert.equal(readConfig(missing), null, `with ${name} missing`);
    assert.equal(readConfig({ ...secrets, [name]: "  " }), null, `with ${name} blank`);
  }
  assert.equal(readConfig({ ...secrets, AI_GATEWAY_URL: "file:///etc/passwd" }), null);
  assert.equal(readConfig({}), null);
  assert.equal(readConfig(undefined), null);
});

test("a problem response is problem+json with its type, title, status and times, and no stack", async () => {
  const response = problemResponse(problem("visitor-limit", { retryAt: "2026-12-14T11:00:00.000Z" }));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("content-type"), "application/problem+json");
  const body: unknown = await response.json();
  assert.deepEqual(body, {
    type: "visitor-limit",
    title: "You have used your 10 questions and retros for this hour",
    status: 429,
    retryAt: "2026-12-14T11:00:00.000Z",
  });
  for (const [type, status] of [
    ["bad-request", 400],
    ["turnstile-failed", 403],
    ["not-configured", 503],
    ["budget-spent", 503],
    ["budget-stopped", 503],
    ["answer-failed", 502],
    ["not-found", 404],
  ] as const) {
    assert.equal(problem(type).status, status, type);
  }
});

test("the event log runs only a single SELECT or WITH statement", () => {
  assert.equal(isOneQuery("SELECT id FROM events WHERE type = ?1"), true);
  assert.equal(isOneQuery("  with x AS (SELECT 1) SELECT * FROM x;  "), true);
  for (const sql of [
    "DELETE FROM events",
    "SELECT 1; DROP TABLE events",
    "INSERT INTO events (id) VALUES ('x')",
    "PRAGMA table_info(events)",
    "selection",
    "",
  ]) {
    assert.equal(isOneQuery(sql), false, sql);
  }
});

test("the event log reads through a WITH clause but rejects a write after one", () => {
  for (const sql of [
    "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 3) SELECT i FROM n",
    "WITH a AS MATERIALIZED (SELECT ')' AS p), \"b c\" AS NOT MATERIALIZED (SELECT 2) SELECT * FROM a, \"b c\"",
    "WITH a AS (SELECT 1) -- a comment ( DELETE\nSELECT * FROM a",
    "WITH a AS (SELECT replace(type, 'x', 'y') AS t FROM events) SELECT t FROM a",
  ]) {
    assert.equal(isOneQuery(sql), true, sql);
  }
  for (const sql of [
    "WITH selected AS (SELECT id FROM events) DELETE FROM events WHERE id IN (SELECT id FROM selected)",
    "WITH selected AS (SELECT id FROM events) INSERT INTO events (id) SELECT id || 'x' FROM selected",
    "WITH selected AS (SELECT id FROM events) UPDATE events SET type = 'x' WHERE id IN (SELECT id FROM selected)",
    "WITH selected AS (SELECT id FROM events) REPLACE INTO events (id) SELECT id FROM selected",
    "with a(x) as (select 1), b as (select 2) delete from events",
    "WITH a AS (SELECT ')') /* ( */ DELETE FROM events",
    "WITH a AS (SELECT 1",
    "WITH a AS (SELECT 1)) SELECT 1",
    "WITH a AS (SELECT 1) SELECT 'open",
    "WITH SELECT 1",
  ]) {
    assert.equal(isOneQuery(sql), false, sql);
  }
});
