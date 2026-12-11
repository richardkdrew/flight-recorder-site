---
title: Fresh data
status: approved
size: full
criteria:
  - id: AC35
    kind: new
    text: "`data/events.jsonl` is the approved export byte for byte: 353 events, one per line, with the SHA-256 digest `6dffca538ca5d458d3c565bd08c3f62479d5525f7f205bc380238e2d25a56f94`."
  - id: AC36
    kind: new
    text: "`data/prepared-answers.json` is the approved file byte for byte, with the SHA-256 digest `7dbd3c2c03c517c4c39781c627eb76d4171e898011d6fa6b961ae5eabcced1a2`; its `dataSet.sha256` equals the SHA-256 digest of `data/events.jsonl`, and its `dataSet.events` is 353."
  - id: AC37
    kind: new
    text: "`/timeline/` has seven sections, one per delivery, in this order and headed by these names: `flight-ask`, `flight-retro`, `flight-propose`, `front-door`, `curated-export`, `retro-private-detail`, `prepared-answers`; each section links to its delivery's pull request, `https://github.com/richardkdrew/flight-recorder/pull/` followed by 2, 8, 14, 17, 20, 22 and 25 respectively; and the page's `On this page` list links to the seven, in that order, after `Overview`."
  - id: AC38
    kind: existing
    text: "Each of the 353 events in `data/events.jsonl` appears exactly once on `/timeline/`, as AC5 describes (its `id`, its delivery's section, the file's order, its time, type and data), and every link on `/answers/` to `/timeline/#<id>` lands on an element of `/timeline/` whose `id` is `<id>`."
  - id: AC39
    kind: new
    text: "On `/answers/`, between the `<h2>` `Retro` and the `<h3>` `What went well`, an `<aside>` holds `Checked against the log`, then `three errors`, then a list of three items that read, in order: `It says prepared-answers was sent back four times. The owner sent it back five times.`, `It says every change ended with a passing code review. Front-door's last review asked for changes, and the owner allowed it past.` and `It ties a note about the design agent citing docs the project can't see to flight-propose. The note is about prepared-answers.`; the second item links to `/timeline/#93d29171ba314df89ad522d619ccec0e` and `/timeline/#b71c0b5b36184606a08dc7af45930f3e`, and the third to `/timeline/#f26ce564b8514b8b87f860dd2cfb2fe3`; text is compared after decoding HTML entities and turning curly quotes into straight ones."
  - id: AC40
    kind: existing
    text: "Beside the note, `/answers/` still shows the five answers and the retro's items as the file holds them (AC16 and AC18), and its `On this page` list is still `Overview`, `Answers`, the five questions, `Retro`, `What went well`, `Causes` and `Each change`, with no entry for the note."
  - id: AC41
    kind: new
    text: "`/concepts/event-log/` has a link whose text is `release of v0.5.0` to `/timeline/#e71ac2a1009c4996b6201891734810d1`, a link to the data's last event, `/timeline/#896b79bfb342494bb6048789cc2b7836`, and the sentence `Flight Recorder has since released v0.5.1, which this data does not cover.`, and does not hold `v0.4.0`."
  - id: AC42
    kind: new
    text: "`/concepts/pull-request-record/` holds `The seven deliveries in the published data` and does not hold `five deliveries`; its table has seven body rows, in AC37's order, each holding the delivery's name, a link to its pull request and a link to its first event, `/timeline/#<id>`, where `<id>` is the `id` of the first line of `data/events.jsonl` with that delivery's `change` (`5a13d900360a45dabca0ecc762da896a` for `retro-private-detail` and `9da8bb74ad7e44669c3ff1061e896b90` for `prepared-answers`)."
  - id: AC43
    kind: new
    text: "`/concepts/escalations/` holds `The published data holds four escalations`, and links to `/timeline/#<id>` for each of the four events in `data/events.jsonl` whose `type` is `orc.run.escalated.v1`, and to `/timeline/#18ca6fc0e7f540d9abe4262eeb8cc61e`, the owner's answer to the fourth."
  - id: AC44
    kind: new
    text: "Each of `/stories/the-file-the-harness-would-not-write/`, `/stories/guessed-event-values/` and `/stories/adrs-that-piled-up/` shows the status label `Fixed` before its `<h1>` and on its front-page card, holds its status sentence and its fix sentence from the Approach's table (compared as AC39 compares text), and has no `<h2>` or `<h3>` whose text, trimmed, is `Still open`."
  - id: AC45
    kind: new
    text: "On `/concepts/evals/`, the section headed `What the factory does instead` holds the sentences `One eval runs today: it gives the code reviewer small changes with planted faults.` and `The step evals that replay merged changes are planned, not running yet.`; the page does not hold `the factory runs step evals`; and everything AC12 checks on the page still holds."
questions: []
---

# Fresh data

## What

The site shows the new export, 353 events over seven deliveries, and the answers and retro written from it, with a short note above the retro saying which three things it gets wrong.
The three stories that were open or partly fixed are marked fixed and say what fixed them, and the sentences the new data or the factory have overtaken are corrected.
The design and the page structure stay as they are.

## Approach

This is a change of data and wording: no new page, component, style or package.
It follows ADR 0002 and ADR 0003 (the approved files are committed unchanged, as a pair) and ADR 0004 (Starlight's own components and the one stylesheet).

**The two files** (AC35, AC36).
Each approved file is copied byte for byte over the one in `data/`.
Both approved files are at the top level of the owner's home folder.
The agent that needs one looks only there, not in subfolders or anywhere else, and takes the file whose SHA-256 digest is AC35's or AC36's; only that file is the approved one.
If no file there has the digest, it stops and says so, and copies nothing.
No agent writes a path or file name for either source: not in a file, a comment, a test, a command kept in the repo or a reply, since orc commits the build's reply.
So the paths stay out of every file and out of `main`.
The one place they appear is the change's first commit on its branch, which quotes the owner's request with them, by the owner's choice; orc's squash merge keeps that commit off `main`.
The test agent needs the answers file first, for `acceptance/prepared-answers.json`, the copy its tests take their expected values from; the build copies both into `data/`.
The answers file fits the schema of format 1 as it is, and the events hold no type or field the site does not already handle, so `src/timeline.ts` and the schemas do not change.

**The note on the retro** (AC39, AC40).
In `src/pages/answers.astro`, a Starlight `Aside` of type `caution`, titled `Checked against the log`, directly under the `Retro` heading: one sentence that the model's text is shown unedited and has three errors, then AC39's three items.
Its title is not an `<h2>` or `<h3>`, so the `On this page` list does not change.
It goes below the `Retro` heading rather than above it, where it would read as part of the fifth answer.
In the second item `last review` and `allowed it past` are the links, and in the third `note` is; the five send-backs are already linked, in prepared-answers' table under `Each change`.
The note is about this one file, so `AGENTS.md` gains a rule: a change that replaces `data/prepared-answers.json` writes the note again or removes it.

**The concept pages** (AC41 to AC43, AC45).

- `src/content/docs/concepts/event-log.mdx`: the data runs from flight-ask's first event to the release of v0.5.0 after prepared-answers (pull request #25), and the owner's two notes after it, of which the last event is one; then AC41's sentence about v0.5.1.
- `src/content/docs/concepts/pull-request-record.mdx`: `Flight Recorder's five deliveries so far` becomes `The seven deliveries in the published data`, since v0.5.1 is not in it, and the table gains retro-private-detail (#22) and prepared-answers (#25).
- `src/content/docs/concepts/escalations.mdx`: `three escalations` becomes four, adding prepared-answers (pull request #25), where the review still asked for changes after 3 review rounds (`9444cce75f994ed9bbdc61a6a876b777`) and the owner allowed it past review (`18ca6fc0e7f540d9abe4262eeb8cc61e`).
- `src/content/docs/concepts/evals.mdx`: the section `What the factory does instead` starts with AC45's two sentences in place of the claim that step evals run; what each step would be given stays, in the conditional, with its ordered list as it is, and so does the last paragraph.
  AC12's test matches `step evals` in lower case, so that sentence does not start with it.

**The stories** (AC44).
Each of the three gets `status: fixed`, its status sentence below in the closing `Aside` (type `tip`, as the fixed story has), and a short section headed `The factory's fix` that holds its fix sentence below.
The `Still open` sections go, headings and all; "ADRs that piled up" has none, so there the sentences that describe the old rule in the present tense move to the past.

| Story | Status sentence | Fix sentence |
|---|---|---|
| `the-file-the-harness-would-not-write` | `Fixed in Flight Recorder by pull request #19, and in the factory by its pull request #81: agents still may not write such files, and the design agent is now told to list them as jobs for the owner.` | `The factory's pull request #81 unlocked nothing: agents still may not write such files, and the design agent is now told to list any file its design needs from that list as a job for the owner.` |
| `guessed-event-values` | `Fixed in Flight Recorder by the table of orc's real event values in its ARCHITECTURE.md, and in the factory by its pull request #81: the values are written down, and the design agent is now told to take them from there.` | `The factory's pull request #81 wrote down its event log's values on a page a test keeps in step with its code, and the design agent is now told to take values from that page, never from test data.` |
| `adrs-that-piled-up` | `Fixed in the factory by its pull request #81: the design agent is now told to edit an unmerged ADR in place, and orc removes a draft the agent empties.` | `The factory's pull request #81 told the design agent to edit an ADR it wrote earlier in the same change instead of adding another, and made orc delete a draft the agent empties.` |

What else the sections may say of pull request #81, which merged on 2026-12-11 and is named but never linked:

- **The file the harness would not write:** nothing was unlocked.
  The factory now has the list of files agents may not write; the design agent is told to prefer a design that needs none of them, and otherwise to list the file, with its contents, as a job for the owner.
- **Guessed event values:** the factory now keeps a page of its event log's values, kept in step with its code by a test; the design agent is told to take values from it, never from test data, and to copy the ones it uses into the spec.
- **ADRs that piled up:** the design agent is told that an ADR it wrote earlier in the same change is still a draft, to edit rather than add to; it still cannot delete files, so it empties one it no longer needs and orc deletes it.

Each says what was changed, not that it has worked since: the published data ends before the fix.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC1 | the old file's size, lines, last id and digest | AC35 |
| AC4, and AC24 on `/timeline/` | five deliveries become seven | AC37 |
| AC5, AC23 | 237 events become 353 | AC38 |
| AC8 | three stories' status sentences | AC44 |
| AC14 | the old file's size and digest | AC36 |
| AC28 | three stories' labels, now `Fixed` | AC44 |

The earlier acceptance files this changes are `acceptance/data.test.mjs`, `acceptance/timeline.test.mjs`, `acceptance/expected.mjs`, `acceptance/answers.test.mjs`, `acceptance/design.test.mjs` and `acceptance/prepared-answers.json`.
AC22 stands, but one of its tests alters the third note of the first retro change, which has only two in the new file; it alters the second change's instead.
The new tests go in a new `acceptance/fresh-data.test.mjs`.

**Docs.** `AGENTS.md` names AC35 and AC36 where it names AC1's and AC14's digest tests.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`: `/`, `/timeline/`, `/answers/`, the four concept pages above and the three stories, fetched and parsed as HTML text (AC37 to AC45).
- `data/events.jsonl` and `data/prepared-answers.json` read from disk, with SHA-256 digests from `node:crypto` (AC35, AC36), and as the expected values (AC38, AC40, AC42, AC43).

## Owner setup

Until this change is built, leave the two approved files at the top level of your home folder, unchanged, since the agents find them there by their digests and copy them.

## Out of scope

- The effect report, and issues #3 and #6.
- Any edit to the model's text, or a note on the five answers, which were not checked here.
- The fourth story, the design, and any page not named above.
- Any link to the factory's repository.

## Assumptions

- The retro's three errors are the ones you gave; I checked each against the new export, and read the rest of the retro's text against it without finding a fourth.
- The escalations page is not on your list, but its count of three becomes wrong with the new data, so I count it among the out-of-date sentences.
- "Above the retro" means directly under its heading, above everything the model wrote.
- "ADRs that piled up" has no `Still open` section to remove; its status and its old-rule sentences change instead.
- "The file the harness would not write" also tells how the hand-merged file blocked releases; pull request #81 does not cover that, so the page does not say it is fixed.
- The site says Flight Recorder "has since released v0.5.1", on your word, rather than "is now at", so the sentence stays true after the next release.
- I could not compute the two digests, since I run no programs; AC35 and AC36 check them.
- No decision here is hard to reverse, so there is no new ADR; ADR 0002 and ADR 0003 still name AC1 and AC14 as what enforces them, and stay as merged.

## Later

- The retro's three errors as eval cases in Flight Recorder.
- The step evals on the evals page, once they run.
