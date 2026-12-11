// AC46 to AC48: README.md at the repository's root, read from disk as text, says what the site is and where it lives,
// where its data comes from and how it was built, and how to run it; the Makefile defines the targets it names.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "./events.mjs";

const live = "https://flight-recorder-site.richardkdrew.workers.dev";
const repository = "https://github.com/richardkdrew/flight-recorder";
const privatePaths = ["/Users/", "/home/", "/private/"];
const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/** README.md's text; fails with a plain message when the file is not there. */
function readme() {
  const file = join(root, "README.md");
  assert.ok(existsSync(file), "README.md does not exist at the repository's root");
  return readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

/** The README's paragraphs: its text split at blank lines, lower-cased. */
function paragraphs() {
  return readme()
    .split(/\n[ \t]*\n/)
    .map((paragraph) => paragraph.trim().toLowerCase())
    .filter((paragraph) => paragraph !== "");
}

function assertParagraphHolds(words) {
  const found = paragraphs().some((paragraph) => words.every((word) => paragraph.includes(word)));
  assert.ok(found, `no paragraph of README.md holds all of: ${words.join(", ")}`);
}

test("AC46 README.md's first line starts with '# '", () => {
  const first = readme().split("\n")[0];
  assert.ok(first.startsWith("# "), `README.md's first line is not a '# ' heading: ${JSON.stringify(first)}`);
});

test("AC46 README.md holds the live address within its first 10 lines", () => {
  const top = readme().split("\n").slice(0, 10).join("\n");
  assert.ok(top.includes(live), `README.md's first 10 lines do not hold ${live}`);
});

test("AC46 README.md holds Flight Recorder, factory, event log, stories and answers", () => {
  const text = readme().toLowerCase();
  const missing = ["Flight Recorder", "factory", "event log", "stories", "answers"].filter((word) => !text.includes(word.toLowerCase()));
  assert.deepEqual(missing, [], "words README.md does not hold");
});

test("AC47 one paragraph of README.md holds both flight export and data/events.jsonl", () => {
  assertParagraphHolds(["flight export", "data/events.jsonl"]);
});

test("AC47 one paragraph of README.md holds both flight prepare and data/prepared-answers.json", () => {
  assertParagraphHolds(["flight prepare", "data/prepared-answers.json"]);
});

test("AC47 one paragraph of README.md holds approve", () => {
  assertParagraphHolds(["approve"]);
});

test("AC47 one paragraph of README.md holds pull request, spec, test and review", () => {
  assertParagraphHolds(["pull request", "spec", "test", "review"]);
});

test("AC47 README.md holds no /Users/, /home/, /private/ or email address", () => {
  const text = readme();
  const found = privatePaths.filter((path) => text.includes(path)).map((path) => `README.md holds ${path}`);
  const match = email.exec(text);
  if (match) found.push(`README.md holds an email address: ${match[0]}`);
  assert.deepEqual(found, []);
});

test("AC47 every github.com address in README.md starts with Flight Recorder's repository", () => {
  const text = readme();
  // Each address that holds github.com, from its scheme (if it has one) through to the first space, quote or bracket.
  const addresses = [...text.matchAll(/(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[a-z0-9-]+\.)*github\.com[^\s"'<>()[\]]*/gi)].map((match) => match[0]);
  const mentions = text.match(/github\.com/gi) ?? [];
  assert.equal(addresses.length, mentions.length, "README.md mentions github.com outside an address the test could read");
  const outside = addresses.filter((address) => !address.startsWith(repository));
  assert.deepEqual(outside, [], `github.com addresses in README.md that do not start with ${repository}`);
});

/** The README's lines, with those inside fenced code blocks marked, so a comment in a code block is not a heading. */
function lines() {
  let fence = null;
  return readme()
    .split("\n")
    .map((line) => {
      const opener = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (fence === null && opener) {
        fence = opener[1];
        return { line, code: true };
      }
      if (fence !== null) {
        if (line.trim().startsWith(fence[0].repeat(fence.length)) && line.trim().replace(/[`~]/g, "") === "") fence = null;
        return { line, code: true };
      }
      return { line, code: false };
    });
}

const heading = /^ {0,3}#{1,6}(\s|$)/;

test("AC48 the text after README.md's last '## ' heading holds make setup, make check and make dev in that order, with no heading after it, and the Makefile defines setup, check and dev", () => {
  const all = lines();
  const last = all.findLastIndex(({ line, code }) => !code && line.startsWith("## "));
  assert.ok(last >= 0, "README.md has no '## ' heading");
  const after = all.slice(last + 1);
  const headings = after.filter(({ line, code }) => !code && heading.test(line)).map(({ line }) => line);
  assert.deepEqual(headings, [], `headings after README.md's last '## ' heading (${all[last].line})`);

  const text = after.map(({ line }) => line).join("\n");
  let from = 0;
  for (const command of ["make setup", "make check", "make dev"]) {
    const at = text.indexOf(command, from);
    assert.ok(at >= 0, `the text after '${all[last].line}' does not hold ${command}${from > 0 ? " after the commands before it" : ""}`);
    from = at + command.length;
  }

  // The commands the README names are the Makefile's own.
  const makefile = readFileSync(join(root, "Makefile"), "utf8");
  const missing = ["setup", "check", "dev"].filter(
    (target) => !new RegExp(`^(?:[^\\s:#=]+[ \\t]+)*${target}(?:[ \\t]+[^\\s:#=]+)*[ \\t]*::?(?!=)`, "m").test(makefile),
  );
  assert.deepEqual(missing, [], "targets the Makefile does not define");
});
