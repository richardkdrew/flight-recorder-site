---
title: Retro facts data
status: approved
size: small
criteria:
  - id: AC49
    kind: new
    text: "`data/prepared-answers.json` is the approved file byte for byte, with the SHA-256 digest `21327ad72621168e65a0d90ac9d8dbe0088fb193e97639f182e75f8412598e2a`; its `dataSet.sha256` equals the SHA-256 digest of `data/events.jsonl`, which is still AC35's `6dffca538ca5d458d3c565bd08c3f62479d5525f7f205bc380238e2d25a56f94`, and its `dataSet.events` is 353."
  - id: AC50
    kind: new
    text: "On `/answers/`, between the `<h2>` `Retro` and the `<h3>` `What went well`, an `<aside>` holds, in this order, `Checked against the log`, `The model's retro is shown below unedited, and it has one error.` and `It says only retro-private-detail passed review on its first run. Flight-propose's first code review passed too.`; in that `<aside>`, a link whose text is `first code review` goes to `/timeline/#5611ea56bbca4833b03a2c05271c5fb3`; and `/answers/` holds neither `three errors` nor any of the three items AC39 listed. Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones."
  - id: AC51
    kind: existing
    text: "Against the new file, `/answers/` still shows the five answers and the retro (its went-well items, causes and each change's counts, table and notes) as the file holds them, each citation linked to its event (AC16 to AC20 and AC40); its `On this page` list is still `Overview`, `Answers`, the five questions, `Retro`, `What went well`, `Causes` and `Each change`, with no entry for the note; and every link on `/answers/` to `/timeline/#<id>` lands on the element of `/timeline/` whose `id` is `<id>` (AC38)."
questions: []
---

# Retro facts data

## What

The answers page shows the new answers and retro the owner approved, written from the same 353 events.
The note under the `Retro` heading is rewritten for the new retro: it has one error, not three, since the retro says only retro-private-detail passed review on its first run, when flight-propose's first code review passed too; the note links that review.
The events, the design and every other page stay as they are.

## Approach

A change of data and of one note: no new page, component, style or package.
It follows ADR 0003 (the approved answers file is committed unchanged, tied to the events it was written from) and the rule in `AGENTS.md` that a change replacing the file writes the note again.

**The file** (AC49).
The approved file is copied byte for byte over `data/prepared-answers.json`, and to `acceptance/prepared-answers.json`, the copy the acceptance tests take their expected values from.
It is at the top level of the owner's home folder: the agent that needs it looks only there, not in subfolders, and takes the file whose SHA-256 digest is AC49's; if none has it, it stops and says so, and copies nothing.
No agent writes the source's path or file name anywhere: not in a file, a comment, a test, a command kept in the repo or a reply, since orc commits the build's reply.
The one place it appears is the change's first commit on its branch, which quotes the owner's request; orc's squash merge keeps that commit off `main`.
`data/events.jsonl` does not change.
The new file fits the schema of format 1 as it is (its rows' `answer` values, such as `sent back (problems)`, are strings like any other), and every event it cites is in `data/events.jsonl`, so `src/answers.ts`, `src/answers.schema.ts` and the page's markup for the answers do not change.

**The note** (AC50).
In `src/pages/answers.astro`, the `Aside` of type `caution` titled `Checked against the log` stays where it is, directly under the `Retro` heading, and its contents become two paragraphs, with no list:

- `The model's retro is shown below unedited, and it has one error.`
- `It says only retro-private-detail passed review on its first run. Flight-propose's first code review passed too.`, where `first code review` links to `/timeline/#5611ea56bbca4833b03a2c05271c5fb3`.

The facts, from `data/events.jsonl`: event `5611ea56bbca4833b03a2c05271c5fb3`, of type `orc.review.recorded.v1` at `2026-11-28T05:09:15+00:00`, for `flight-propose`, has `data.kind` `code` and `data.verdict` `pass`, and is that change's first code review; event `07052f27f91b48589e2fd36f7c80780e`, the `orc.command.finished.v1` 21 seconds later, is the `run` it belongs to, which the retro's own table already links.
The retro's error is in its first cause, under `Causes`.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC14 | the approved file's digest; its size check goes, since AC49 gives none and the digest already pins every byte | AC49 |
| AC36 | the approved file's digest | AC49 |
| AC39 | the note: one error instead of three | AC50 |

The earlier acceptance files this changes are `acceptance/prepared-answers.json` (the new approved file), `acceptance/answers.test.mjs` (AC14's digest, and its size check removed) and `acceptance/fresh-data.test.mjs` (the digest that guards `acceptance/prepared-answers.json`, AC36's test, and AC39's two tests, which go).
AC22's altered copies still apply: each place they alter exists in the new file.
The new tests go in a new `acceptance/retro-facts-data.test.mjs`.

**Docs.** `AGENTS.md` names AC49 where it names AC36's digest test.
`docs/ARCHITECTURE.md` already describes the note without counting its errors, so it does not change.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`: `/answers/` and `/timeline/`, fetched and parsed as HTML text (AC50, AC51).
- `data/prepared-answers.json`, `acceptance/prepared-answers.json` and `data/events.jsonl` read from disk, with SHA-256 digests from `node:crypto` (AC49), and the approved file as the expected values (AC51).

## Owner setup

Until this change is built, leave the approved answers file at the top level of your home folder, unchanged, since the agents find it there by its digest.

## Out of scope

- Any change to `data/events.jsonl`, or to any page but `/answers/`.
- Any edit to the model's text, and any note on the five answers, which were not checked here.
- Any link to the factory's repository.

## Assumptions

- The retro's one error is the one you gave; I checked it against `data/events.jsonl`: flight-propose's first code review passed, and the first code review of each of flight-ask, flight-retro, front-door, curated-export and prepared-answers asked for changes, so flight-propose is the only change the sentence leaves out.
- The note links only the review event, as you asked; the run `07052f27f91b48589e2fd36f7c80780e` is named here as context and is already linked in flight-propose's table.
- With one error, the note says it in a paragraph rather than a list of one.
- "Rewrite the note" keeps its place, type and title, so the `On this page` list does not change.
- The size check in AC14's test goes rather than gaining a new size: I run no programs, so I could not measure the file, and the digest checks the same thing.
- This is small: one file copied and one note rewritten, and every earlier acceptance file it changes is named above.
- No decision here is hard to reverse, so there is no new ADR.

## Later

- The retro's error as an eval case in Flight Recorder.
