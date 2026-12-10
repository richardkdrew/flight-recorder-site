---
title: Smoke check
status: approved
size: small
criteria:
  - id: AC33
    kind: new
    text: "Given the address of a server whose front page is at least 1 MB, holds its `<h1>` in the first 1 KB, and is sent in at least 10 pieces over 1 to 3 seconds, `acceptance/smoke <address>` exits 0 and prints a line starting `PASS`, having requested the page exactly once."
  - id: AC34
    kind: existing
    text: "Given the address of a server whose front page is at least 1 MB and holds no `<h1>`, `acceptance/smoke <address>` exits 1 and prints a line starting `FAIL`."
questions: []
---

# Smoke check

## What

The smoke check stops failing on a page that opened.
It now reads the whole front page before it decides, so a large page sent slowly passes, and a page with no heading still fails.

## Approach

**The fix**, as you gave it: in `acceptance/smoke`, the function `opens` ends in `grep -E "<h1[ >]" > /dev/null` instead of `grep -q -E "<h1[ >]"`; nothing else in the file changes.
`grep` then reads to the end of the page, so `curl` is never cut off and `pipefail` has no false failure to report.
GNU grep (CI) and BSD grep (the Mac) both read piped input to the end when their output is `/dev/null`, unlike with `-q`; I checked GNU grep's source and release notes (since 2.27) and FreeBSD's source.

**The tests** go in a new `acceptance/smoke.test.mjs`, which `acceptance/run` already picks up; no earlier criterion is replaced, and no other acceptance file changes.

**Order of work.**
`acceptance/smoke` is in the folder orc freezes: the build may not change it, and orc refuses to freeze tests that already pass.
So the fix goes in as your correction to the frozen tests:

1. The test agent writes `acceptance/smoke.test.mjs` and leaves `acceptance/smoke` as it is, so AC33's test fails and orc freezes the tests (`orc tests-write`).
2. You give the fix above as the correction (`orc tests-fix`), and the test agent makes it.
3. `orc run` carries on. The build has nothing to change, and changes nothing.

**Test seams.**

- The command `acceptance/smoke <address>`: its exit code and what it prints, run with Node's `spawn`, not `spawnSync`, which would block the test's own server.
- A `node:http` server in the test, on a free port at `http://127.0.0.1:<port>`, which counts its requests and ignores a connection that closes early.
  The page is lines ending in newlines; AC33's pieces are about equal in size, and AC34's page is sent at once.
- Each test may take up to 3 minutes, since the check tries 30 times, 2 seconds apart, before it fails; AC33's may stop at the second request, which already fails it.

## Out of scope

- The v0.3.0 release, which is your step after this merges.
- Any other change to `acceptance/smoke`, such as its retries, time limits or messages.

## Assumptions

- "Passes" means on the first request, so a check that only passes on a retry, as the preview's rerun did, counts as broken.
- The tests give the check an address, as the release does; the `make dev` mode uses the same `opens`, so it gets the same fix without a test of its own.
- CI runs AC33 against GNU grep only; this change's preview runs the fixed check on your Mac before you release.

## Later

- A way for orc to take a change that only edits `acceptance/`, without the correction step.
