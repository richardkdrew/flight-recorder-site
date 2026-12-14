// AC10: scripts/check_packages.py allows only exact versions of astro, @astrojs/starlight and wrangler,
// and make check runs it and the audit.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { root } from "./events.mjs";

const folder = mkdtempSync(join(tmpdir(), "check-packages-"));
after(() => rmSync(folder, { recursive: true, force: true }));

const allowed = {
  dependencies: { astro: "6.0.0", "@astrojs/starlight": "0.40.0" },
  devDependencies: { wrangler: "4.162.0" },
};

function checkPackages(file) {
  const result = spawnSync("python3", ["scripts/check_packages.py", file], { cwd: root, encoding: "utf8", timeout: 30_000 });
  return { status: result.status, output: `${result.stdout ?? ""}${result.stderr ?? ""}`, error: result.error };
}

let fixtures = 0;
/** A package.json that is the allowed one with one change, written to the temporary folder. */
function fixture(change) {
  const manifest = structuredClone({ name: "site", private: true, license: "MIT", ...allowed });
  change(manifest);
  fixtures += 1;
  const file = join(folder, `package-${fixtures}.json`);
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  return file;
}

function assertRefused(file, name, why) {
  const { status, output } = checkPackages(file);
  assert.equal(status, 1, `check_packages.py exited ${status}, not 1, when ${why}; it printed: ${output}`);
  assert.ok(output.includes(name), `check_packages.py did not name ${name} when ${why}; it printed: ${output}`);
}

for (const version of ["^6.0.0", "~6.0.0", ">=6", "*", "latest"]) {
  test(`AC10 check_packages.py exits 1 and names the package for the version ${version}`, () => {
    assertRefused(fixture((m) => (m.dependencies.astro = version)), "astro", `astro is ${version} in dependencies`);
    assertRefused(
      fixture((m) => (m.dependencies["@astrojs/starlight"] = version)),
      "@astrojs/starlight",
      `@astrojs/starlight is ${version} in dependencies`,
    );
    assertRefused(fixture((m) => (m.devDependencies.wrangler = version)), "wrangler", `wrangler is ${version} in devDependencies`);
  });
}

test("AC10 check_packages.py exits 1 and names a package it does not allow", () => {
  assertRefused(fixture((m) => (m.dependencies["left-pad"] = "1.3.0")), "left-pad", "left-pad is in dependencies");
  // docs/specs/live-questions.md allows typescript in devDependencies, so its refused example is now eslint.
  assertRefused(fixture((m) => (m.devDependencies.eslint = "9.39.1")), "eslint", "eslint is in devDependencies");
  assertRefused(
    fixture((m) => {
      delete m.devDependencies.wrangler;
      m.dependencies.wrangler = "4.162.0";
    }),
    "wrangler",
    "wrangler is in dependencies",
  );
  assertRefused(
    fixture((m) => {
      delete m.dependencies.astro;
      m.devDependencies.astro = "6.0.0";
    }),
    "astro",
    "astro is in devDependencies",
  );
});

test("AC10 check_packages.py exits 0 on the repository's own package.json", () => {
  const { status, output, error } = checkPackages("package.json");
  assert.equal(error, undefined, `check_packages.py could not run: ${error?.message}`);
  assert.equal(status, 0, `check_packages.py exited ${status} on package.json; it printed: ${output}`);
});

const audit = "npm audit --omit=dev --audit-level=high";
const ignoresFailure = /\|\|\s*(true|:|exit 0|echo)|;\s*(true|:)\s*$/;

test("AC10 make check runs check_packages.py and the audit, and fails when either fails", () => {
  const dryRun = spawnSync("make", ["-n", "check"], { cwd: root, encoding: "utf8", timeout: 60_000 });
  assert.equal(dryRun.status, 0, `make -n check exited ${dryRun.status}: ${dryRun.stderr}`);
  const lines = dryRun.stdout.split("\n");
  const packagesLine = lines.find((line) => /scripts\/check_packages\.py\s+(\.\/)?package\.json/.test(line));
  const auditLine = lines.find((line) => line.includes(audit));
  assert.ok(packagesLine, `make check does not run scripts/check_packages.py package.json; it runs:\n${dryRun.stdout}`);
  assert.ok(auditLine, `make check does not run ${audit}; it runs:\n${dryRun.stdout}`);
  for (const line of [packagesLine, auditLine]) assert.ok(!ignoresFailure.test(line), `make check ignores this command's failure: ${line}`);

  const makefile = readFileSync(join(root, "Makefile"), "utf8");
  assert.ok(!/^\.IGNORE\s*:/m.test(makefile), "the Makefile ignores every command's failure (.IGNORE)");
  const recipes = makefile.split("\n").filter((line) => line.startsWith("\t") && (line.includes("check_packages.py") || line.includes("npm audit")));
  for (const line of recipes) assert.ok(!/^\t[@+]*-/.test(line), `the Makefile ignores this command's failure: ${line.trim()}`);
});
