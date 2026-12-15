---
title: New data, and Flight Recorder v0.8.0
status: draft
size: full
criteria:
  - id: AC86
    kind: new
    text: "`data/events.jsonl` is the approved export byte for byte: 559 events, one per line, each line ending in a newline, with the SHA-256 digest `6fee479e9f6264e2d276490e839a74552258b9f0fdff24499374633c6d530520`."
  - id: AC87
    kind: new
    text: "`data/prepared-answers.json` and `acceptance/prepared-answers.json` are each the approved answers file byte for byte, with the SHA-256 digest `cc42f8f7b5c5aba7588bf4f5081e72cc781c4e5c1f72819926d3eb9c1b0fd034`; its `dataSet.sha256` equals the SHA-256 digest of `data/events.jsonl`, and its `dataSet.events` is 559."
  - id: AC88
    kind: new
    text: "`package.json`'s `dependencies` give `@flight/core` as `https://github.com/richardkdrew/flight-recorder/releases/download/v0.8.0/flight-core-0.8.0.tgz`, and `package-lock.json`'s entry `packages[\"node_modules/@flight/core\"]` has that URL as its `resolved` and a non-empty `integrity`."
  - id: AC89
    kind: new
    text: "On the site started by `startLiveSite()`, with the fake `siteverify` accepting and the fake gateway answering first with a call of the `delivery_facts` tool with input `{}`, then with a call of the `answer` tool, `POST /api/live/ask` answers 200; the `system` text of the first request the fake gateway got holds the Approach's two prompt sentences (compared with backticks removed and whitespace collapsed); and the second request holds a `tool_result` for that tool call whose text parses as JSON whose `escalation_kinds` equals `[{\"kind\":\"frozen tests\",\"escalations\":2,\"ids\":[\"51ffe626bad74acaa3202604b547dd6f\",\"dd4c08a961be450ba45331643e4edca5\"]},{\"kind\":\"review rounds\",\"escalations\":2,\"ids\":[\"b553b5e12c9a441d9321fd848fffcf4e\",\"9444cce75f994ed9bbdc61a6a876b777\"]},{\"kind\":\"build attempts\",\"escalations\":1,\"ids\":[\"8edeb359e9ac4fd38f97737f16b4608a\"]},{\"kind\":\"rules\",\"escalations\":1,\"ids\":[\"502034be8b794d9a8abb6a7e5b94a3cf\"]}]` and whose `escalation_answers` equals `{\"answered\":6,\"unanswered\":0,\"answers\":[{\"answer\":\"allowed past review\",\"escalations\":4},{\"answer\":\"allowed\",\"escalations\":1},{\"answer\":\"corrected tests\",\"escalations\":1}]}`."
  - id: AC90
    kind: new
    text: "The sixteen changes are named by the Approach's table of change titles: the `<h2>`s in `/timeline/`'s `<main>` read exactly the sixteen titles in the table's order, each with its change's name as its `id`, each section linking to its pull request (`https://github.com/richardkdrew/flight-recorder/pull/` followed by the table's number), and the page's `On this page` list links to them by title, in that order, after `Overview`; each row of the front page's trace has a link whose text is exactly its change's title, to `/timeline/#<change name>`; and under `Each change` on `/answers/`, the `<h4>`s read exactly, in order, the titles of `live-questions`, `release-files`, `parallel-acceptance-tests`, `audit-fix` and `npmrc-note`."
  - id: AC91
    kind: new
    text: "On `/answers/`, no `<aside>` stands between the `<h2>` `Retro` and the `<h3>` `What went well`, and the page holds neither `Checked against the log` nor `Flight-propose's first code review passed too.`; text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones."
  - id: AC92
    kind: new
    text: "`/concepts/event-log/` has a link whose text is `release of v0.7.0` to `/timeline/#bcd03a6e2a5e4d7eb46ec90403f269fb`, a link to the data's last event, `/timeline/#85f372133bab426aa2182d2367b5d2d2`, and the sentence `Flight Recorder has since released v0.8.0, which adds changes this data does not cover.`; and it holds neither `release of v0.5.0` nor `v0.5.1, which this data does not cover`."
  - id: AC93
    kind: new
    text: "`/concepts/pull-request-record/` holds `The sixteen deliveries in the published data` and does not hold `The seven deliveries`; its table has sixteen body rows, in AC90's order, each holding the delivery's change name, a link to its pull request and a link to its first event, `/timeline/#<id>`, where `<id>` is the `id` of the first line of `data/events.jsonl` with that `change`."
  - id: AC94
    kind: new
    text: "`/concepts/escalations/` holds `The published data holds six escalations` and does not hold `four escalations`; it links to `/timeline/#<id>` for each of the six events in `data/events.jsonl` whose `type` is `orc.run.escalated.v1`, and to each of the owner's first answers after them: `93afe46694e74c95b20c0d028150ec62`, `9b972ead2772486a863b4e0d43e30ce2`, `b71c0b5b36184606a08dc7af45930f3e`, `18ca6fc0e7f540d9abe4262eeb8cc61e`, `fe98f351a7124abd95db2ec9ffb283da` and `8a4a60ed5c8248cfa73257ad9dbc8483`."
  - id: AC95
    kind: existing
    text: "Each of the 559 events in `data/events.jsonl` appears exactly once on `/timeline/`, in its delivery's section, in the file's order, with its time, type and data (AC5, AC38), and `/timeline/` has no `Not linked to a delivery` section; every link on any page to `/timeline/#<id>` lands on an element of `/timeline/` whose `id` is `<id>` (AC7); and the front page's five numbers are the counts of `data/events.jsonl` as AC26 defines them."
  - id: AC96
    kind: existing
    text: "Against the new answers file, `/answers/` still shows the five answers and the retro (its went-well items, causes and each change's accepted time, counts, notes and table) as the file holds them, each citation linked to its `href`, as AC51 describes; and its `On this page` list is still `Overview`, `Answers`, the five questions, `Retro`, `What went well`, `Causes` and `Each change`."
  - id: AC97
    kind: existing
    text: "With `@flight/core` v0.8.0, the live routes still behave as AC52, AC53, AC56 and AC57 describe: in particular `POST /api/live/ask` with a recorded answer citing an event a tool returned answers 200 `{kind: \"answer\", text, cites}` equal to it, every request the fake gateway gets is a `POST` to `<AI_GATEWAY_URL>/v1/messages` with `model` `claude-haiku-5-5`, and `POST /api/live/retro` streams `facts`, `request`, `retro`, `request` and `done`, in that order, with the recorded retro taken from the new approved answers file."
questions:
  - id: Q1
    question: "The note `Checked against the log` under the retro on `/answers/` belongs to the old answers file, so it must be rewritten or removed. I read the new retro (four causes, two went-well items, five changes) against the new export and found no error: its waits, counts, reopenings and escalations all match, and its \"passed CI and code review on the first round\" holds, since each failed CI run before it is the test agent's red run before any code was written. Shall the note go, or say the retro was checked and has no error?"
    recommendation: "Remove it: the note exists to correct the model, a sentence saying there is nothing to correct rests only on my reading, and the page already says the answers may be wrong and should be checked against their citations."
    answer: null
---

# New data, and Flight Recorder v0.8.0

## What

The site shows the new export, 559 events over sixteen deliveries, and the answers and retro written from it.
The nine new changes get readable titles, and the three concept pages whose counts the new data overtakes are corrected.
Live questions run on Flight Recorder v0.8.0, so a live question about escalations gets each kind's count and the owner's answers counted by code, as the prepared answers now are.

## Approach

A change of data, of one package version and of wording: no new page, component, style, route or package.
It follows ADR 0002 and ADR 0003 (the approved files are committed unchanged, as a pair), ADR 0006 and the rule in `AGENTS.md` that the core comes only from its release URL, checked by the lock file.

**The two files** (AC86, AC87).
The owner named both files and gave their digests; they are at the top level of the owner's home folder.
The agent that needs one looks only there, not in subfolders, and takes the file whose SHA-256 digest is AC86's or AC87's; if none has it, it stops and says so, and copies nothing.
No agent writes the source's path or file name anywhere: not in a file, a comment, a test, a command kept in the repo or a reply, since orc commits the build's reply.
The test agent copies the answers file to `acceptance/prepared-answers.json`, the copy the tests take their expected values from; the build copies both into `data/`.

What the build can rely on, checked against the two files:

- The export holds the same eight event types as now, so `src/timeline.ts`' kinds and `src/content.config.ts`' schema do not change; v0.7.0's release event carries a `files` list in its `data`, which the timeline shows as JSON like any other value.
- Every event with no delivery has the pull request of a delivery, so the timeline has no `Not linked to a delivery` section.
- The answers file is format 1 and fits `src/answers.schema.ts` as it is. Two of its first answers' citations carry a delivery's id with an `href` to that delivery's first event, which `checkPrepared` already allows (it checks the `href`, not the `id`).
- Two answers hold indented `- ` lines; `textBlocks` shows them as lines of a paragraph, by the owner's four rules, unchanged.

**The core** (AC88, AC89, AC97).
`package.json`'s `@flight/core` moves from `v0.7.0/flight-core-0.7.0.tgz` to `https://github.com/richardkdrew/flight-recorder/releases/download/v0.8.0/flight-core-0.8.0.tgz`, installed with `npm install --save-exact --ignore-scripts <that URL>` so `package-lock.json` gets its `resolved` URL and `integrity`; `make check` then audits it as it does every package.
`scripts/check_packages.py` already allows any release whose two versions match, so it does not change.
v0.8.0's core adds two keys to `delivery_facts`' result, `escalation_kinds` and `escalation_answers` (Flight Recorder's escalation-totals and escalation-answer-totals changes), and two sentences to its `ask.md`; the Worker passes the core's own prompt and runs its tools against the `EventLog` Durable Object, so it needs no code change to get them.
The two sentences (AC89):

- `Take each kind's number of escalations, and their total, from escalation_kinds and totals.escalations as they are: an escalation's count is how many attempts, rules, rounds or findings it stopped for, not how many escalations there were.`
- `Take how many escalations the owner gave each answer, and how many they answered in all, from escalation_answers as it is: only the owner's first answer after an escalation counts, and a later answer to the same escalation is not another answer to it.`

AC89's values are what the core's rules give for the new export: six escalations, in flight-ask, front-door (two), prepared-answers, live-questions and parallel-acceptance-tests; each kind's ids oldest first, kinds by count then by name; each escalation's answer is the first `orc.owner.decided.v1` (not `merged`) or `orc.owner.judged.v1` after it in its delivery.
They match the new prepared answer to "What did the factory escalate for, and how did the owner answer?".
The events table the Worker creates is still the one in Flight Recorder's `apps/cli/src/seed.ts`, which did not change.
The `EventLog` Durable Object is named by the digest of the bundled `data/events.jsonl`, so the new data loads into a new object on its first use, and the old one is left unused.

**Titles** (AC90).
`CHANGE_TITLES` in `src/timeline.ts` gains the nine new changes; the first seven stay as they are.
No title holds a digit, since the trace's rows are on the front page.

| # | Change name | Pull request | Title |
|---|---|---|---|
| 1 | `flight-ask` | 2 | Asking the record questions |
| 2 | `flight-retro` | 8 | A retro of recent changes |
| 3 | `flight-propose` | 14 | Proposals for the factory |
| 4 | `front-door` | 17 | A README and checks on every pull request |
| 5 | `curated-export` | 20 | Exporting the record for this site |
| 6 | `retro-private-detail` | 22 | Keeping private detail out of the retro |
| 7 | `prepared-answers` | 25 | Answers prepared ahead of time |
| 8 | `counted-answers` | 30 | Counts worked out by code, not the model |
| 9 | `site-link` | 32 | A link to this site from the README |
| 10 | `retro-facts` | 33 | Counted facts for the retro |
| 11 | `robust-timing-tests` | 34 | Timing tests that hold on a busy machine |
| 12 | `live-questions` | 35 | Packing the core for live questions |
| 13 | `release-files` | 36 | Attaching the core to each release |
| 14 | `parallel-acceptance-tests` | 37 | Acceptance tests run all at once |
| 15 | `audit-fix` | 38 | Clearing two security advisories |
| 16 | `npmrc-note` | 39 | Correcting the note on .npmrc |

`tests/timeline.test.ts` gains nothing new: its tests of `changeTitle` already cover a missing title.

**The note on the retro** (AC91, Q1).
As recommended in Q1, the `Aside` titled `Checked against the log` goes from `src/pages/answers.astro`, so the `Retro` heading is followed directly by `What went well`; the `On this page` list does not change, since the note was never in it.
If you answer that the note should stay, it becomes the two sentences `The model's retro is shown below unedited.` and `Checked against the log, it has no error.`, and AC91 changes to match.

**The concept pages** (AC92 to AC94).

- `src/content/docs/concepts/event-log.mdx`: the data runs from flight-ask's first event to the acceptance of npmrc-note (pull request #39), after the `release of v0.7.0` (`bcd03a6e2a5e4d7eb46ec90403f269fb`, pull request #36); a link to the last event, `85f372133bab426aa2182d2367b5d2d2`, says it ends the data; then AC92's sentence. v0.8.0 releases parallel-acceptance-tests, audit-fix and npmrc-note, which the data holds, and later changes, which it does not.
- `src/content/docs/concepts/pull-request-record.mdx`: `The seven deliveries` becomes `The sixteen deliveries`, and the table gains the nine rows of the titles table, each with its first event's agent as the link text (`design agent` for all nine).
- `src/content/docs/concepts/escalations.mdx`: `four escalations` becomes six, adding live-questions (pull request #35), where the review blocked on the frozen tests (`dd4c08a961be450ba45331643e4edca5`) and the owner allowed it past review (`fe98f351a7124abd95db2ec9ffb283da`), and parallel-acceptance-tests (pull request #37), where the build used all three of its attempts (`8edeb359e9ac4fd38f97737f16b4608a`) and the owner corrected the tests (`8a4a60ed5c8248cfa73257ad9dbc8483`). The opening's "who allows it or sends it back" becomes "who allows it, corrects the tests or sends it back".
  Change names stay in these pages' prose, as the `AGENTS.md` rule on titles allows until those pages are rewritten.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC35 | the export's count and digest | AC86 |
| AC49 | the answers file's digest and count | AC87 |
| AC4, AC37, and AC24 on `/timeline/` | seven sections become sixteen | AC90 |
| AC82 | seven titles become sixteen; the five `<h4>`s on `/answers/` are the new retro's changes | AC90 |
| AC5, AC23, AC38 | 353 events become 559 | AC95 |
| AC50 | the note goes | AC91 |
| AC41 | the release, the last event and the version sentence | AC92 |
| AC42 | seven rows become sixteen | AC93 |
| AC43 | four escalations become six | AC94 |
| AC51 | its titles of the retro's changes, now the new five | AC96 |

AC22 stands, but one of its tests alters the third note of the retro's second change, which has one note in the new file; it alters the first note of the first change (`retro.changes[0].notes[0]`) instead. Every other place AC22's tests alter exists in the new file.

The earlier acceptance files this changes:

- `acceptance/prepared-answers.json`: the new approved file.
- `acceptance/expected.mjs`: `deliveries` gains the nine changes, with their pull requests and titles.
- `acceptance/fresh-data.test.mjs`: AC35's test goes; the digests that guard `acceptance/prepared-answers.json` and `data/events.jsonl` become AC87's and AC86's, and the count 559; AC37's, AC41's, AC42's and AC43's tests go.
- `acceptance/retro-facts-data.test.mjs`: AC49's and AC50's tests go; its digests and count become AC86's, AC87's and 559; AC51's titles map holds the new five changes.
- `acceptance/answers.test.mjs`: AC14's digest becomes AC87's, AC23's count 559, and AC22's note alteration as above.
- `acceptance/timeline.test.mjs`: AC4's test name and AC5's count, 559.
- `acceptance/start-here.test.mjs`: `retroChanges` becomes the new five, and the AC82 tests' names say sixteen.
- `acceptance/live-routes.test.mjs`: only its opening comment, which names v0.7.0.

The new tests go in a new `acceptance/data-and-core.test.mjs`.

**Other files the build changes that orc watches:** `package.json` and `package-lock.json`.
`AGENTS.md` is updated by the build: AC86 and AC87 where it names AC35's and AC49's digest tests, and the rule on the retro's note, which now says a change that replaces the answers file adds a note only when its retro, checked against the log, gets something wrong.
`docs/ARCHITECTURE.md` says the same of the note; nothing else in it changes.
No ADR: every decision here follows ADR 0002, 0003 and 0006, and a new core release was the owner's to make, which the request does.

**Test seams.**

- `data/events.jsonl`, `data/prepared-answers.json` and `acceptance/prepared-answers.json` read from disk, with SHA-256 digests from `node:crypto` (AC86, AC87); `readEvents()` from `acceptance/events.mjs` for the expected events, escalations and first events (AC93 to AC95).
- `package.json` and `package-lock.json` read as JSON, and the repository's files searched as text (AC88).
- `startLiveSite()` from `acceptance/live.mjs`, `site.gateway.queue(...)` with `toolCall("delivery_facts", {})` then `toolCall("answer", ...)`, `ask(site, ...)`, and `site.gateway.requests`, each with its JSON body: the first request's `system` (a string, or text blocks joined), and the `tool_result` block in the second request's last message (AC89, AC97).
- The site served by `startSite()` from `acceptance/site.mjs`, fetched with `visitor()`: `/`, `/timeline/`, `/answers/` and the three concept pages (AC90 to AC96).

## Owner setup

Until this change is built, leave the two approved files at the top level of your home folder, unchanged, since the agents find them there by their digests.

## Out of scope

- Any edit to the model's text, and any check of, or note on, the five answers.
- The stories, the other concept pages, the front-page text and the live pages, beyond what the data changes through code.
- Anything v0.8.0 changes outside the core, such as the CLI's sign-in.
- Showing `escalation_kinds` or `escalation_answers` anywhere but in what the live model reads.
- Removing the old `EventLog` Durable Object.

## Assumptions

- The v0.8.0 release exists with `flight-core-0.8.0.tgz` attached by orc's release, as every release since v0.7.0 has; I could not see the release itself. Its core's exports, prompts' paths, tool names and the reply form the recorded replies use are as in the Flight Recorder checkout on this Mac, where the two totals are merged; if one differs, AC97's tests show it.
- AC89's values are worked out by me from the export with the core's rules as that checkout has them; the new prepared answer gives the same figures.
- I read the new retro against the export and found no error (Q1). The three changes it says passed CI on the first round each have one failed CI run, and each is the test agent's run before the engineering agent wrote code.
- The titles of the nine new changes are mine, from each change's spec; each is one line in `src/timeline.ts` to change.
- The event-log page says v0.8.0 "adds changes this data does not cover" rather than "is not covered", since the data already holds three of the changes v0.8.0 releases.
- The escalations page names the six first answers by the same rule as the core: the owner's first decision or verdict after each escalation in its delivery.
- The different-vendors page still holds: no builder in the new data runs on `codex` and no reviewer on `claude`.
- AI Gateway's cache cannot serve an answer from the old data or prompt, since v0.8.0's `ask.md` changes every request's `system` text.
- I could not compute the files' sizes or check the digests, since I run no programs; AC86 and AC87 check them.
- This is `full`: it has twelve criteria and changes eight earlier acceptance files.

## Later

- An eval of live escalation answers against `escalation_kinds` and `escalation_answers`.
- The concept pages rewritten so their counts come from the data at build time, so a new export does not need their sentences edited by hand.
