// AC13: in a copy of the repository's files with no node_modules/, `make build` alone installs the locked packages
// and writes the site. It needs the npm registry, as CI has.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { root } from "./events.mjs";

// npm ci and astro build take a few minutes at most; give up well before the ten-minute limit.
const limit = 8 * 60_000;

/** The repository's files: those git tracks, and new ones it would track (not ignored), that are on disk. */
function repositoryFiles() {
  const listed = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: root,
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.equal(listed.status, 0, `git ls-files failed: ${listed.stderr}`);
  return listed.stdout
    .split("\0")
    .filter((path) => path && !path.startsWith("node_modules/") && !path.startsWith("dist/"))
    .filter((path) => existsSync(join(root, path)) && statSync(join(root, path)).isFile());
}

/** Run a command in its own process group, and stop the whole group if it outlives the limit. */
function run(command, args, cwd) {
  return new Promise((done) => {
    const env = { ...process.env };
    for (const name of ["MAKEFLAGS", "MAKELEVEL", "MFLAGS", "MAKEOVERRIDES"]) delete env[name];
    const child = spawn(command, args, { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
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
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, output });
    });
  });
}

test("AC13 make build alone, in a copy with no node_modules/, installs the locked packages and writes the site", { timeout: limit + 60_000 }, async () => {
  const copy = mkdtempSync(join(tmpdir(), "fresh-build-"));
  try {
    for (const path of repositoryFiles()) {
      mkdirSync(dirname(join(copy, path)), { recursive: true });
      copyFileSync(join(root, path), join(copy, path));
    }
    assert.ok(!existsSync(join(copy, "node_modules")), "the copy has no node_modules/");
    const { code, output } = await run("make", ["build"], copy);
    assert.equal(code, 0, `make build exited ${code}:\n${output.slice(-4000)}`);
    assert.ok(existsSync(join(copy, "node_modules/.package-lock.json")), "make build left no node_modules/.package-lock.json");
    for (const file of ["dist/index.html", "dist/404.html", "dist/timeline/index.html"]) {
      assert.ok(existsSync(join(copy, file)), `make build did not write ${file}`);
    }
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
