// AC63 of docs/specs/live-questions.md: the deploy still works from dist/ and wrangler.json alone, and the site served
// locally still answers unknown pages, the Worker's bundle and unknown API routes with 404.
// acceptance/run runs `make build` before any test.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { root } from "./events.mjs";
import { Page } from "./html.mjs";
import { startSite } from "./site.mjs";

let site;
before(async () => {
  site = await startSite();
});
after(() => site?.stop());

test("AC63 wrangler deploy --dry-run exits 0 in a folder holding only a copy of dist/ and wrangler.json", { timeout: 5 * 60_000 }, () => {
  const wrangler = join(root, "node_modules/.bin/wrangler");
  assert.ok(existsSync(wrangler), "node_modules/.bin/wrangler does not exist: the locked packages are not installed");
  assert.ok(existsSync(join(root, "dist")), "dist/ does not exist: make build has not run");
  const folder = mkdtempSync(join(tmpdir(), "deploy-dry-run-"));
  try {
    cpSync(join(root, "dist"), join(folder, "dist"), { recursive: true });
    cpSync(join(root, "wrangler.json"), join(folder, "wrangler.json"));
    const result = spawnSync(wrangler, ["deploy", "--dry-run"], {
      cwd: folder,
      encoding: "utf8",
      timeout: 4 * 60_000,
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    });
    assert.equal(result.error, undefined, `wrangler could not run: ${result.error?.message}`);
    assert.equal(result.status, 0, `wrangler deploy --dry-run exited ${result.status}:\n${`${result.stdout}${result.stderr}`.slice(-4000)}`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("AC63 /no-such-page answers 404 with a page that holds Page not found", async () => {
  const response = await fetch(`${site.address}/no-such-page`, { signal: AbortSignal.timeout(30_000) });
  const page = new Page(await response.text(), `${site.address}/no-such-page`);
  assert.equal(response.status, 404, "/no-such-page's status");
  assert.ok(page.text().includes("Page not found"), "the page /no-such-page answers with does not hold Page not found");
});

test("AC63 /_worker/index.js answers 404", async () => {
  const response = await fetch(`${site.address}/_worker/index.js`, { signal: AbortSignal.timeout(30_000) });
  await response.arrayBuffer();
  assert.equal(response.status, 404, "/_worker/index.js's status");
});

test("AC63 /api/no-such-route answers 404 application/problem+json of type not-found", async () => {
  const response = await fetch(`${site.address}/api/no-such-route`, { signal: AbortSignal.timeout(30_000) });
  const text = await response.text();
  const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  assert.equal(response.status, 404, `/api/no-such-route answered ${response.status} ${type}: ${text.slice(0, 300)}`);
  assert.equal(type, "application/problem+json", `/api/no-such-route answered ${response.status} ${type}: ${text.slice(0, 300)}`);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    assert.fail(`/api/no-such-route's body is not JSON: ${text.slice(0, 300)}`);
  }
  assert.equal(body.type, "not-found", `/api/no-such-route's problem type; its body is ${text.slice(0, 300)}`);
});
