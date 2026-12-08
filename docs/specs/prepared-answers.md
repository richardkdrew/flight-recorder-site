---
title: Prepared answers
status: approved
size: full
criteria:
  - id: AC14
    kind: new
    text: "`data/prepared-answers.json` is the approved file byte for byte: 46,895 bytes with the SHA-256 digest `d6cbf37e439c5242869ee596c0d75bb1e9f16030104fffc70d236c4baecfd727`; its `dataSet.sha256` equals the SHA-256 digest of `data/events.jsonl`, and its `dataSet.events` equals the number of lines in `data/events.jsonl`."
  - id: AC15
    kind: new
    text: "`/answers/` answers 200 with `Prepared answers` as its `<h1>`, and holds the sentences `A model wrote these answers and the retro from the published data. No model runs on this site: they are shown as the model wrote them, and may be wrong, so check each one against the events it cites.`, the file's `model`, `claude-sonnet-5-5`, and the file's `dataSet.sha256`."
  - id: AC16
    kind: new
    text: "`/answers/` has an `<h2>` `Answers` followed by one `<h3>` per answer in the file, five, in the file's order, each holding the answer's `question`; between that `<h3>` and the answer's `Cites:` paragraph, the answer's `text` is rendered so that each blank-line-separated block gives, in order, a `<p>` for each run of lines not starting `- `, its lines separated by `<br>`, and a `<ul>` for each run of lines starting `- `, with one `<li>` per line holding the line without its `- `; within a line, text between a pair of backticks is in a `<code>` and text between a pair of `**` is in a `<strong>`, without the markers; there is no other element, and every other character (`1. `, quotes and `…` included) reads, with HTML entities decoded, as the file holds it."
  - id: AC17
    kind: new
    text: "Between each answer's `<h3>` and the next heading, the links to `/timeline/` are exactly the answer's `cites`, one each, in the file's order, each with the citation's `href` as its address and the citation's `id`, as the file holds it, as its text."
  - id: AC18
    kind: new
    text: "`/answers/` has an `<h2>` `Retro` with an `<h3>` `What went well` that holds each `retro.wentWell` item's `text` and an `<h3>` `Causes` that holds each `retro.causes` item's `text` with `<changes> changes` and `<events> events` from that item, each `text` rendered as AC16 renders an answer's; under each item, in the file's order, the links to `/timeline/` are exactly its `cites`, with the citation's `href` as address and `id` as text."
  - id: AC19
    kind: new
    text: "Under an `<h3>` `Each change` in the Retro section, each of the five `retro.changes` has an `<h4>` holding its `change`, in the file's order; under it, before the next heading, a link to `/timeline/#<accepted.id>` whose text is `accepted.time`, its five counts as `build attempts`, `code reviews`, `spec reviews`, `rule stops` and `timeouts` each with its number, and each of its `notes`' `note`, as the file holds it, as a link to `/timeline/#<that note's id>`."
  - id: AC20
    kind: new
    text: "Under each change's `<h4>`, a table has one body row per item of the change's `rows`, in the file's order, showing its `waitedMinutes`, its `answer` as a link to `/timeline/#<answerId>`, and its stop as a link to `/timeline/#<stop.id>` whose text holds the stop's `command` and `outcome`, or, for a stop whose `kind` is `escalated`, its `escalation` and `count`."
  - id: AC21
    kind: new
    text: "Every page whose sidebar AC2 checks, and `/answers/`, has a sidebar that lists `Prepared answers`, linking to `/answers/`, after the link to `/timeline/`; the front page `/` links to `/answers/`."
  - id: AC22
    kind: new
    text: "`checkPrepared(prepared, { digest, ids })` from `src/answers.ts` returns `prepared` for the repository's own two data files, and throws an error naming the problem when `dataSet.sha256` is not `digest`, when `dataSet.events` is not the number of `ids`, when any citation's `href` is not `/timeline/#` followed by one of `ids`, or when a retro change's `accepted.id`, a note's `id`, a row's `stop.id` or a row's `answerId` is not one of `ids`."
  - id: AC23
    kind: existing
    text: "Every link on `/answers/` to `/timeline/#<id>` lands on an element of `/timeline/` whose `id` is `<id>`, and `/timeline/` still holds 237 event elements, one for each line of `data/events.jsonl`."
questions:
  - id: Q1
    question: "The answers' text is written like Markdown (`**bold**`, backticks, lines starting `- `). Should the page show it as plain text, exactly as the file holds it, or render it as Markdown?"
    recommendation: "Plain text, each blank-line-separated block a paragraph and each line on its own line, with the asterisks and backticks showing: it is exactly what the file holds, it needs no Markdown renderer, and model-written Markdown can carry raw HTML that Astro's Markdown would pass into the page; AC16 is written for this and changes if you choose Markdown."
    answer: "Show the text with a small renderer of your own in src/answers.ts, unit-tested, with no new package and never set:html: a run of lines starting \"- \" becomes a list, text in backticks becomes code, text in double asterisks becomes bold, blank lines separate paragraphs, and everything else stays plain text, escaped by Astro's expressions; AC16 checks the text that way."
  - id: Q2
    question: "Two citations name a delivery rather than an event (`2d8870ce…`, flight-retro's delivery, in the first answer; `a7f85d93…`, curated-export's, in the second), and their `href` points at that delivery's first event (`abc92f12…`, `9c6c8c66…`). Should each link's text be the citation's `id`, as the file holds it, or the event id its `href` lands on?"
    recommendation: "The citation's `id`, as the file holds it, linking to the file's `href`: the page stays exactly the approved file and the link still lands on the start of that delivery; if you would rather the link text and its event agree, that is better fixed in `flight prepare` and a new file, which is a change of its own."
    answer: "The citation's id, as the file holds it, linking to its href."
---

# Prepared answers

## What

A new page, `/answers/`, shows the five answers and the retro that a model wrote from the site's published data with Flight Recorder's `flight prepare`, each citation a link to its event on the timeline.
The page says that a model wrote them from the published data, names the model, and says they may be wrong.
The file is committed byte for byte as `data/prepared-answers.json`, and the build fails if it was not written from the `data/events.jsonl` the site shows; no model runs on the site.

## Approach

**The data** (AC14, AC22; ADR 0003, which extends ADR 0002).
The approved file is copied in unchanged as `data/prepared-answers.json`; no code writes it, and a new one is a change of its own.
The answers page imports it as text (`?raw`, as the timeline imports `data/events.jsonl`), parses it, and checks it in two steps at build time:

- a strict schema of format 1 from `astro/zod` (no new package), in a new `src/answers.schema.ts`, for the parts the page shows: `format` exactly 1, `model`, `dataSet`, `prompts`, `answers` (each `kind` `answer`, `question`, `text`, `cites`), and `retro` (`kind` `retro`, `causes`, `wentWell`, `changes` with `accepted`, `change`, `counts`, `delivery`, `notes`, `project`, `rows`, and `leftOut`, `otherNotes`, `since`); a citation is `{ id, href }`;
- `checkPrepared(prepared, { digest, ids })` in a new `src/answers.ts`, pure and with no imports like `src/timeline.ts`, given the SHA-256 digest of `data/events.jsonl` (computed in the page with Node's `node:crypto` from the same `?raw` text) and the set of event ids: it throws, naming the problem, unless the digest and count match and every `href`, accepted id, note id, stop id and answer id names an event in the file (AC22).

Either failing fails the build, so answers about other data, or citations that would land nowhere, never deploy.
The citation's `id` is not checked against `href`, and is shown as the link's text as the file holds it (Q2), since the file holds two citations whose `id` is a delivery.

**The text** (AC16, AC18; Q1).
`textBlocks(text)` in `src/answers.ts`, pure, is the site's own small renderer (no new package): it returns the text as blocks for the page to show, never HTML.

- Blank lines (empty or only whitespace) separate blocks; within a block, each run of lines starting `- ` is a list block with one item per line, the `- ` removed, and each run of other lines is a paragraph block with one entry per line.
- Each line or item is a list of spans, `text`, `code` or `bold`: read left to right, a backtick opens a `code` span that ends at the next backtick on that line, and `**` opens a `bold` span that ends at the next `**` on that line; a span's content is plain text (no nesting), and a marker with no closing one on its line stays as text.

The page maps a paragraph to `<p>` with its lines joined by `<br>`, a list to `<ul>` and `<li>`, `code` to `<code>`, `bold` to `<strong>`, and every string through Astro's `{expressions}`, never `set:html`, so any HTML a model writes shows as text.
`textBlocks` is unit-tested in a new `tests/answers.test.ts` (lists after a paragraph line, unpaired markers, a `<script>` in the text staying text), with `checkPrepared`; `make test` already picks the file up.
It renders the model's writing: the answers' `text` and the retro's `wentWell` and `causes` `text`; questions, change names and the notes, which are the owner's own words from the events, are shown as plain text, as the timeline shows them.

**The page** (AC15 to AC21).
`src/pages/answers.astro` renders inside Starlight's `StarlightPage`, as the timeline does, titled `Prepared answers`, with no CSS and no JavaScript (follows ADR 0001).
At the top, a Starlight `Aside` written in the `.astro` file holds AC15's sentences and the provenance: the file's `model`, and that it was written with `flight prepare` from the published data whose SHA-256 is the file's `dataSet.sha256`.
Then:

- `## Answers`, and for each answer an `### <question>`, its rendered text, and a paragraph `Cites:` followed by one link per citation, `href` as address and `id` as text, in the file's order;
- `## Retro`, with `### What went well` and `### Causes` (each item's rendered text, then for causes `<changes> changes, <events> events`, then its citation links), and `### Each change`, with an `#### <change>` per change: `Accepted <accepted.time>` linked to its event, a list of its five counts, a plain HTML table (stop, minutes waited, answer, each stop and answer linked to its event), and its notes, each `note` linked to its event.

`leftOut` (false), `otherNotes` (empty), `since` (null) and the `prompts` digests are read by the schema but not shown.

**Navigation** (AC21).
`astro.config.mjs` adds `{ label: "Prepared answers", link: "/answers/" }` to the sidebar after the timeline, which keeps AC2's order of the earlier pages, since AC2's test looks only at the pages it names.
`src/content/docs/index.mdx` adds a `LinkCard` to `/answers/` after the timeline's.

**Files this change touches beyond the site's own.**
No package, lock file, CI, deploy or lint setting changes: `package.json`, `package-lock.json`, `wrangler.json`, `tsconfig.json`, the `Makefile` and `.github/` stay as they are.
No earlier acceptance file changes: the tests go in a new `acceptance/answers.test.mjs`, which imports the existing helpers (`site.mjs`, `visitor.mjs`, `html.mjs`, `events.mjs`) unchanged.
`AGENTS.md` gains that `data/prepared-answers.json` is never written by code (ADR 0003), and the answers page in "Where things are".

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`: `/answers/`, `/timeline/`, `/` and the pages AC2 names, fetched and parsed as HTML text (AC15 to AC21, AC23).
- `data/prepared-answers.json` and `data/events.jsonl` read from disk, with SHA-256 digests from `node:crypto`, as the expected values (AC14, and AC16 to AC20); the acceptance test works out AC16's expected elements from the file's text itself, not with `textBlocks`.
- `checkPrepared` imported from `src/answers.ts`, called with the parsed repository file and with altered copies of it (AC22).

## Out of scope

- Running a model on the site, asking new questions, or any code on Cloudflare: the live part is its own change.
- Changing `data/prepared-answers.json` or `data/events.jsonl`, or `flight prepare` itself.
- Any Markdown beyond the owner's four rules: numbered lines (`1. `), headings, links, single asterisks and nested formatting stay plain text.
- Linking the shortened ids inside the answers' text (`73c57c9e…`); only the `cites` are links.
- Showing the prompts' digests, and a page per answer.

## Assumptions

- The page lives at `/answers/`, titled `Prepared answers`, last in the sidebar; each is a one-line change.
- The whole retro is shown (went well, causes, and each change's counts, waits and notes), since you asked for "the retro"; the notes repeat what the timeline holds, linked to it.
- AC15's sentences, including that the answers may be wrong and should be checked against their citations, are my wording; the first answer, for one, says flight-retro's six runs "all succeeded" and then lists setbacks, so a visitor should be told to check.
- The lines of a paragraph that are not list items keep their line breaks (`<br>`), so a line such as `1. **Agent usage limit with no way forward.**` stays on its own line above the list that follows it; the file's numbered items are each already their own blank-line-separated paragraph.
- The renderer is applied to the retro's `wentWell` and `causes` text as well as the answers', since it is the same model's writing and holds backticks (`.npmrc`); the notes are the owner's words from the events and are shown plain, as on the timeline.
- `flight-recorder v0.5.0` is not shown, because the file does not hold it; the page names `flight prepare` and the file's `model` and digest.
- The two digests are the ones you gave; I did not compute them, since I run no programs, and AC14 checks both.
- I checked by search that the two delivery-id citations' `href`s and a sample of the retro's stop and answer ids are event ids in `data/events.jsonl`, but not all of them; `checkPrepared` fails the build on any that is not, which would need a new file from you.
- The strict schema makes any new field from a later `flight prepare` fail the build, as the events' schema does, rather than be ignored.
- The page hashes the `?raw` text of `data/events.jsonl` as UTF-8, which equals the file's bytes because it is UTF-8 with no byte-order mark (AC1 pins those bytes).
- No earlier criterion is replaced: AC2's sidebar test filters to the pages it names, so the new sidebar entry after the timeline does not break it, and AC7 and AC9 already cover every built page, `/answers/` included.

## Later

- Link the shortened event ids in the answers' text to the timeline, if `flight prepare` writes them as citations.
- A new `data/prepared-answers.json` with each new export, as its own change.
- The live part: asking questions and running the retro on the site.
