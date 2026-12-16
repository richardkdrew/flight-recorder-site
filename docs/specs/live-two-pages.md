---
title: Live questions on two pages
status: approved
size: full
criteria:
  - id: AC110
    kind: new
    text: "`/live/` answers 200 with the `<h1>` `Ask a question`, and the first element after it is a `<p>` reading exactly `Ask anything about how the Orc Factory's AI agents really built Flight Recorder, change by change.`; the first element of its page content (the `.sl-markdown-content` element in `<main>`) is a `<form>` whose text, whitespace collapsed, is exactly `Your question Ask Try one: Which change took the most build attempts, and why? When did the agents have to stop and ask the owner? How often did the reviewer send work back? What was the longest wait for the owner, and what for? Which problem kept coming back? An AI model reads the record and usually answers within a minute, linking each event it used so you can check.`, holding a `<label>` `Your question` for a `<textarea name=\"question\" maxlength=\"500\">` whose `placeholder` is `Which change took the most build attempts, and why?`, a `<button>` `Ask`, and the five examples each as a `<button type=\"button\">` reading exactly that example, in that order; and the text of `<main>` after the form, up to its `<details>`, is exactly `Questions and retros need JavaScript. The prepared answers work without it.`, with `work without it` a link to `/answers/`. Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones."
  - id: AC111
    kind: new
    text: "`/live/retro/` answers 200 with the `<h1>` `Run a retro`, and the first element after it is a `<p>` reading exactly `A retro is a quick review of the last five changes the owner accepted: what went well, what kept going wrong, and one proposal to improve the factory.`; the first element of its page content (as in AC110) has exactly the text `Run a retro It takes a minute or two, and you can read each part as it's written.`, its first element a `<button>` reading `Run a retro`; and the text of `<main>` after that element, up to its `<details>`, is exactly `Questions and retros need JavaScript. The prepared answers work without it.`, with `work without it` a link to `/answers/`. Text is compared as AC110 compares it."
  - id: AC112
    kind: new
    text: "Each of `/live/` and `/live/retro/` has in its page content (the `.sl-markdown-content` element in `<main>`) exactly one `<details>`, without an `open` attribute, after every other element there that holds text; its `<summary>` reads exactly `About live questions and retros`, and after the summary it holds one list of exactly five `<li>`s reading, in order: `Answers and retros are written by Claude Haiku 5.5, through Cloudflare's AI Gateway.`, `Questions are kept in the site's logs, so don't type anything private.`, `Each visitor gets 10 live runs an hour, questions and retros together, and the site spends no more than $0.50 a day in total.`, `A question asked again, word for word, within a day is answered from the cache for free.` and `See what live questions have cost so far.`, the last holding one link, reading `See what live questions have cost so far`, to `/live/paid-for/`. Text is compared as AC110 compares it."
  - id: AC113
    kind: new
    text: "Each of these 19 pages answers 200 and has a sidebar (a `<nav>` outside `<main>`) in which the group labels and the links to these pages come in exactly AC102's order with `/live/retro/` added straight after `/live/`; and in that sidebar the links to `/live/`, `/live/retro/`, `/answers/`, `/timeline/`, `/live/paid-for/` and `/concepts/frozen-tests/` read exactly `Ask a question`, `Run a retro`, `Prepared answers`, `Timeline`, `What live questions cost` and `Tests frozen before the build`, and the subgroup holding the four stories is labelled `What it found`."
  - id: AC114
    kind: new
    text: "Each of AC113's 19 pages shows, inside `<main>` before its `<h1>`, its top group's label and its place among that group's pages in AC113's order: `The Orc Factory` with `1 of 10` to `10 of 10` as AC103 gives them; `Flight Recorder` with `1 of 9` on `/live/`, `2 of 9` on `/live/retro/`, `3 of 9` on `/answers/`, `4 of 9` on `/timeline/`, `5 of 9` to `8 of 9` on the four stories in order and `9 of 9` on `/live/paid-for/`; and the first element after its `<h1>` is a `<p>` whose text is the `content` of its `<meta name=\"description\">`."
  - id: AC115
    kind: new
    text: "With A, B, C and D four different 32-character lowercase hex ids and `cite(x)` meaning `{id: x, href: \"/timeline/#\" + x}`, `citedBlocks([\"First `B`, then A and B.\\n- Not cited: C\", \"Last, D.\"], [cite(A), cite(B), cite(D)])` from `src/answers.ts` returns `blocks` equal to `[[{kind: \"paragraph\", lines: [[text \"First \", cite 1 to B's href, text \", then \", cite 2 to A's href, text \" and \", cite 1 to B's href, text \".\"]]}, {kind: \"list\", items: [[text \"Not cited: \" + C]]}], [{kind: \"paragraph\", lines: [[text \"Last, \", cite 3 to D's href, text \".\"]]}]]`, where text `t` is `{kind: \"text\", text: t}` and cite `n` to `h` is `{kind: \"cite\", n, href: h}`, and `sources` equal to `[{n: 1, id: B, href: B's href}, {n: 2, id: A, href: A's href}, {n: 3, id: D, href: D's href}]`; with the second text left out, D is still `{n: 3, ...}` in `sources`; and the text `x` + A (A straight after a letter) has no cite span."
  - id: AC116
    kind: new
    text: "On `/answers/`, for each of the five answers, each went-well item and each cause, in the file's order: its text is rendered by the owner's four rules (AC16) except that each whole-word occurrence of one of its citations' `id`s is an `<a>` reading `[n]` to that citation's `href`, numbered as `citedBlocks` numbers it; after the text come a `<p>` reading `Sources` and a `<ul>` whose `<li>`s, one per distinct citation in number order, each hold one link to its `href` reading exactly `[n] <kind> · <title>`, `<kind>` being the label AC25 shows for that event and `<title>` the `<h2>` of the `/timeline/` section holding it; and the page holds no paragraph starting `Cites:`."
  - id: AC117
    kind: new
    text: "`/live/events.json` answers 200 with JSON that is an object with exactly one key per event id of `data/events.jsonl`, each value being `{kind, title}` with `kind` the label AC25 shows for that event and `title` the `<h2>` of the `/timeline/` section holding it."
  - id: AC118
    kind: new
    text: "On the site started by `startLiveSite()`, with the fake `siteverify` accepting: two `POST /api/live/ask` with the same question, whose two recorded replies (a tool call, then the answer citing an event the tool returned) the fake gateway sends first both with `cf-aig-cache-status: MISS` and then both with `HIT`, answer 200 `{kind: \"answer\", text, cites, cached: false}` and then the same with `cached: true`, `text` and `cites` being the recorded answer's; an ask whose first reply is `HIT` and second `MISS` answers `cached: false`; and an ask whose recorded answer is `not_enough_data`, sent with `MISS`, answers 200 `{kind: \"not_enough_data\", needs, cached: false}`."
  - id: AC119
    kind: new
    text: "From `src/live/messages.ts`: `readingText(0)` and `readingText(42)` return exactly `Reading the record… 0 s` and `Reading the record… 42 s`; `retroStepText(\"reading\")`, `retroStepText(\"retro\")` and `retroStepText(\"proposal\")` return exactly `Reading the record…`, `Writing the retro…` and `Drafting a proposal…`; `CACHED_TEXT` is exactly `Asked before, so answered from the cache for free`; and `CANNOT_ANSWER_TEXT` is exactly `The record can't answer that. To answer it, it would need:` (each `…` being U+2026); and, with `{locale: \"en-GB\"}` and the time zone given, `liveMessage({kind: \"left\", left: 7}, ...)` in `Pacific/Auckland` and `liveMessage({kind: \"left\", left: 1}, ...)` in `America/New_York` return exactly `You have 7 of your 10 questions and retros left this hour.` and `You have 1 of your 10 questions and retros left this hour.`, and `liveMessage({kind: \"visitor_limit\", retryAt: \"2026-12-14T20:05:00.000Z\"}, ...)` returns exactly `You have used your 10 questions and retros for this hour. You can ask again at 09:05, your time.` in `Pacific/Auckland` and the same with `15:05` in `America/New_York`."
  - id: AC120
    kind: new
    text: "Every HTML page in `dist/` except `live/index.html` and `live/retro/index.html` loads nothing from another address, and no CSS in `dist/` loads anything from another address (AC60); and on each of those two pages the one address on another origin is the `src` of one `<script>`, which starts with `https://challenges.cloudflare.com/turnstile/v0/api.js`."
  - id: AC121
    kind: existing
    text: "`/live/paid-for/` still answers 200 with the `<h1>` `How live questions are paid for` and the seven sentences AC59 gives it; `/answers/` still holds AC59's notice, one `<h3>` per answer holding its question in the file's order, the `On this page` list and the `Each change` section as AC96 describes them; `POST /api/live/retro` still streams `facts`, `request`, `retro`, `request` and `done` as AC57 says; and every link on any page to `/timeline/#<id>` still lands on an element of `/timeline/` whose `id` is `<id>` (AC95)."
questions:
  - id: Q1
    question: "Today the live page shows a line the script fills in: how many live questions you have left this hour (`You have 7 of your 10 live questions left this hour.`), or why you can't ask (the hourly limit, the day's budget, Live questions are off). Your text doesn't mention this line. Should both pages keep it, under the box or button, in the place where the no-JavaScript line sits?"
    recommendation: "Keep it, worded as now: it is where a refusal is explained, the hourly limit or the spent budget with the time it comes back, and without it a visitor finds out only after pressing Ask."
    answer: "As recommended, with the line reworded to match the closed section: \"You have N of your 10 questions and retros left this hour.\", and when none are left, \"You have used your 10 questions and retros for this hour.\" followed by the rest of the line as now."
---

# Live questions on two pages

## What

The live page becomes two pages.
`/live/` is the Ask page: its one line, then the question box with five examples to try, a progress line while the model works, and the answer with small numbered links to the events it used, a Sources list and a label when the answer came free from the cache.
`/live/retro/` is the new Retro page: its one line, then the button, with the retro's steps shown as they run.
Both pages keep the details (model, logs, limits, cache, cost) in a closed "About live questions and retros" section.
The menu's Flight Recorder group gains `Run a retro`, and the prepared answers page shows its citations the same way as the live answers.

## Approach

**Your text is fixed.**
The request's text, from `# Change 2 copy: live questions` to the end of Part D, goes on the pages word for word; this spec carries it as given:

```text
# Change 2 copy: live questions

Two pages instead of one: asking a question, and running a retro.
Each opens with one line and its box or button; the details are behind an expandable section.

## A. The Ask page (/live/, menu label "Ask a question")

Title: Ask a question

Lede:
Ask anything about how the Orc Factory's AI agents really built Flight Recorder, change by change.

[The question box comes next, before any other text.]

Box label: Your question
Placeholder: Which change took the most build attempts, and why?
Button: Ask

Examples, under the box, each fills the box when chosen:
Try one:
- Which change took the most build attempts, and why?
- When did the agents have to stop and ask the owner?
- How often did the reviewer send work back?
- What was the longest wait for the owner, and what for?
- Which problem kept coming back?

One line under the examples:
An AI model reads the record and usually answers within a minute, linking each event it used so you can check.

While it runs:
Reading the record… [seconds so far] s

The answer:
- The model's text, with each event id in it shown as a small numbered link, such as [1], to that event on the timeline.
- Under it, a list headed "Sources": each cited event by its number, its kind and its change's title, linking to the timeline.
- When the answer came from the cache: a label "Asked before, so answered from the cache for free".

When the record cannot answer:
The record can't answer that. To answer it, it would need: [the model's text]

Expandable section, closed by default, titled "About live questions and retros":
- Answers and retros are written by Claude Haiku 5.5, through Cloudflare's AI Gateway.
- Questions are kept in the site's logs, so don't type anything private.
- Each visitor gets 10 live runs an hour, questions and retros together, and the site spends no more than $0.50 a day in total.
- A question asked again, word for word, within a day is answered from the cache for free.
- See what live questions have cost so far (link to /live/paid-for/).

## B. The Retro page (/live/retro/, menu label "Run a retro")

Title: Run a retro

Lede:
A retro is a quick review of the last five changes the owner accepted: what went well, what kept going wrong, and one proposal to improve the factory.

[The button comes next.]

Button: Run a retro

One line under it:
It takes a minute or two, and you can read each part as it's written.

While it runs, the current step:
Reading the record… · Writing the retro… · Drafting a proposal…

The retro, as now: the changes it covers, what went well, the causes, and the proposal with its approve and reject choice.
Its citations are shown the same way as the Ask page's: numbered links in the text, and a "Sources" list.

Expandable section: the same "About live questions and retros" as the Ask page, word for word.

## C. The menu: the Flight Recorder group

- Ask a question
- Run a retro
- Prepared answers
- Timeline
- What it found
- What live questions cost

## D. Without JavaScript

Both pages say:
Questions and retros need JavaScript. The prepared answers work without it.
```

The headings, the `Title:`, `Lede:`, `Box label:` and similar names, and the lines describing where or when text appears are instructions, not page text.
The text in square brackets and the one parenthesis, `(link to /live/paid-for/)`, are layout notes.
Only placement is added: elements, the link on `See what live questions have cost so far`, and the existing link on `work without it` to `/answers/`.

**What stays.**
Starlight, the one stylesheet, the tokens, orange for actions only, the Worker's routes and checks, the ledger, Turnstile, the messages of AC58 other than the two the status line rewords (below), the paid-for page, and the retro's content and its Approve and Reject buttons.
No package, font or outside address is added, and `package.json`, `package-lock.json`, `wrangler.json`, `Makefile`, `tsconfig.json` and `.github/` do not change.
This is the lightest way to meet the request: one new page and one new component for the retro, small changes to the ask page and its script, one pure renderer shared by the build and the browser, one static JSON file, and one boolean from the Worker.

**The Ask page** (`src/pages/live.astro`, `src/components/LiveQuestions.astro`; AC110, AC112).
`StarlightPage` with `title` `Ask a question` and `description` the lede, which `PageTitle.astro` shows after the `<h1>` as every menu page's lede; no `<h2>`s, and `tableOfContents: false`, since the page has no sections.
The old three paragraphs and the two `<h2>`s go.
In order, after the lede:

1. The `<form>`, `hidden` until the script shows it, as now: the `<label>` `Your question` for the `<textarea name="question" maxlength="500" required>` with the placeholder, Turnstile's container, the `Ask` button; then `<p>` `Try one:` and a `<ul>` of the five examples, each a `<button type="button">` that puts its text in the box and moves focus there, without asking; then the `<p>` with the one line.
   The examples and the line are inside the form, so a visitor without JavaScript sees none of the box's parts.
2. The status line, as now: `<p id="fr-live-status" aria-live="polite">` holding Part D's line, which the script replaces with `liveMessage`'s line, such as `You have 9 of your 10 questions and retros left this hour.` (Q1).
3. The answer area, empty in the HTML.
4. `<LiveAbout />`, the closed section.

While a question runs, the answer area shows `readingText(s)`, `s` the whole seconds since the request was sent, updated once a second; the counter's element is not a live region, so a screen reader is not told each second, and the answer area announces the answer.
An answer shows the model's text through `citedBlocks` (below), then the Sources list, then, when the body's `cached` is true, `CACHED_TEXT` in a `<p class="fr-live-cached">`.
A `not_enough_data` reply shows `CANNOT_ANSWER_TEXT` in a `<p>`, then the model's `needs` text rendered by `textBlocks`, then the label when cached.
A refusal or failure shows its message from `liveMessage`, as now.

**The Retro page** (new `src/pages/live/retro.astro`, new `src/components/LiveRetro.astro`; AC111, AC112).
`StarlightPage` with `title` `Run a retro` and `description` the lede, `tableOfContents: false`.
After the lede: a `<div>`, `hidden` until the script shows it, holding the `Run a retro` button and a `<p>` with the one line under it; then the status line holding Part D's line; then the retro's output area; then `<LiveAbout />`.
`LiveRetro.astro` also holds Turnstile's `<script>`, rendered explicitly as on `/live/`.
While it runs, a step line shows `retroStepText("reading")` from the click until the first `{kind: "request", purpose: "retro"}` line, then `retroStepText("retro")`, then `retroStepText("proposal")` from the `{kind: "request", purpose: "proposal"}` line; it goes when the `done` or `stopped` line arrives.
The retro shows what it shows now (the changes it covers, `What went well`, `Causes`, `Proposal` with Approve and Reject kept in `sessionStorage`), except that each went-well item, each cause and the proposal (its problem and its change together) shows its citations through `citedBlocks` and its own Sources list, in place of `Cites:`.

**The closed section** (new `src/components/LiveAbout.astro`, no script; AC112).
One `<details class="fr-live-about">` with no `open`, its `<summary>` `About live questions and retros`, then a `<ul>` of the five items; the fifth is `<a href="/live/paid-for/">See what live questions have cost so far</a>.`
Used by both pages, so the two cannot drift apart.

**Without JavaScript** (AC110, AC111).
Both status lines hold `Questions and retros need JavaScript. The prepared answers <a href="/answers/">work without it</a>.`, as the one live page holds its line today; the box, the examples and the retro's button stay hidden.

**Citations: numbered links and Sources** (`src/answers.ts`, pure and importing nothing; AC115, AC116, AC117).
`citedBlocks(texts, cites)` takes one or more texts and their citations (`{id, href}`) and returns `{blocks, sources}`: `blocks` holds, for each text, `textBlocks`' blocks whose spans may also be `{kind: "cite", n, href}`.
Each whole-word occurrence of a citation's `id` in any span (text, code or bold), that is, one with no letter or digit straight before or after it, becomes a cite span, and the rest of that span keeps its kind; a span left empty is dropped.
Citations are numbered from 1 by the first occurrence of their `id` across the texts in order, then the ones that never occur, in the order given; a repeated `id` keeps its number.
`sources` lists each distinct citation once, `{n, id, href}`, in number order.
An `id` in the text that is not a citation stays as text.
`sourceText(n, kind, title)` returns `[n] <kind> · <title>`.

`/answers/` (`src/pages/answers.astro`) renders each answer, went-well item and cause with `citedBlocks([text], cites)`; `src/components/ModelText.astro` shows a cite span as `<a class="fr-cite" href={href} aria-label={"Source " + n}>[n]</a>`, and a new `src/components/Sources.astro` shows `<p class="fr-sources-title">Sources</p>` and a `<ul class="fr-sources">` of `<li><a href={href}>{sourceText(...)}</a></li>`.
The kind and title of a cited event are those of the event its `href` names: its kind's label from `kindOf`, and the title of its timeline section from `groupByDelivery`, which puts an event with no delivery in its pull request's delivery; so a citation whose `id` is a delivery's id (two in the current file) shows its first event's kind and title.
`Sources` is a paragraph, not a heading, so the `On this page` list and the `<h4>`s under `Each change` do not change.
The `Cites:` paragraphs and the CSS that shortened the cited ids go.

The live pages' scripts need the same kind and title for the events a live answer cites, which only the build has.
A new Astro endpoint, `src/pages/live/events.json.ts`, writes `/live/events.json` at build time: `{"<id>": {"kind": "<label>", "title": "<title>"}}` for every event, about 40 kB (AC117).
The scripts fetch it once, from the site's own origin, the first time they show citations; if it cannot be read, a source's item reads `[n] <id>`.
This is lighter than a Worker change: no runtime cost, no change to the retro's stream, and the file is a static asset the Worker never sees.
The script builds each block and span with `textContent` and `createElement`, as now, never `innerHTML`.

**The cache label** (`src/worker/index.ts`; AC118).
The ask route's 200 bodies gain `cached`: true when the run got at least one model reply and every reply it got came with `cf-aig-cache-status: HIT`, which the Worker already notes per reply for the ledger; false otherwise.
A word-for-word repeat within a day gets every reply from AI Gateway's cache, since each request of the run is the same as before, so its `cached` is true; a run whose cache expired part-way is not labelled.
The retro's stream does not change: your text gives the label to the Ask page only.

**The page's words** (`src/live/messages.ts`, pure and importing nothing; AC119).
It gains `readingText(seconds)`, `retroStepText(step)`, `CACHED_TEXT` and `CANNOT_ANSWER_TEXT`, so the words the scripts show are tested without a browser.
`liveMessage` rewords two lines of its table (AC58), as the owner answered Q1, so the count matches the closed section's "10 live runs an hour, questions and retros together":

| State | Now |
|---|---|
| `{kind: "left", left}` | `You have <n> of your 10 questions and retros left this hour.` |
| `{kind: "visitor_limit", retryAt}` | `You have used your 10 questions and retros for this hour. You can ask again at <time>, your time.` |

Its other lines do not change.
The Worker's `visitor-limit` problem title in `src/worker/problems.ts` becomes `You have used your 10 questions and retros for this hour` to match, with its unit test in `tests/worker.test.ts`; no acceptance test reads it.
The new words replace the scripts' `Asking the model…`, `Starting the retro…`, `Asking the model for the retro…` and `The published data cannot answer this question. What it would need:`.

**The scripts** (ADR 0008, which supersedes ADR 0005).
`src/live/page.ts` stays the Ask page's script; a new `src/live/retro-page.ts` is the Retro page's; what both need (Turnstile, the status line, `textContent` rendering, citations and Sources, the events lookup) moves to a new `src/live/page-parts.ts`.
`src/components/LiveRetro.astro` joins `LiveQuestions.astro` and `LiveSpending.astro` as the only components with a `<script>`: `tests/design_rules_test.py`'s `SCRIPTED` set gains it.
The scripts call only `/api/live/*` and read only `/live/events.json` besides; `/live/retro/` loads Turnstile's script as `/live/` does (AC120).

**The menu** (`src/menu.mjs`; AC113, AC114).
The Flight Recorder group's items become, in order: `{ label: "Ask a question", link: "/live/" }`, `{ label: "Run a retro", link: "/live/retro/" }`, Prepared answers, Timeline, the `What it found` subgroup, What live questions cost.
`/live/`'s label now matches its title, and the comment saying the title stays `Live questions` goes.
The places, the sidebar and the front page's Flight Recorder card follow from the menu with no other change; the card's line stays.

**The look.**
New classes in `src/styles/site.css`, each value a token: `.fr-cite` (`--fr-text-xs`, no underline until hover or focus), `.fr-sources-title` and `.fr-sources` (`--fr-text-sm`, muted), `.fr-live-examples` (the examples as a wrapping row of small outlined buttons; buttons are actions, so the accent is allowed), `.fr-live-cached` (`--fr-text-sm`, muted), `.fr-live-about` (the `<details>` and its `<summary>`), and the progress line.
The examples wrap at phone width; the engineer screenshots both pages wide and at phone width in both themes, with the examples shown (the script running) and with JavaScript off.
The closed section's limits (`10 live runs`, `$0.50`) sit in sentences, as your text puts them: `/live/` and `/live/retro/` depart from "numbers are figures" as `/architecture/` does, for the same reason; `docs/ARCHITECTURE.md` says so.
The numbered links are references, like ids, not figures.

**Standards.**
It follows `UI.md`'s weight rule (no package, a static file instead of a runtime call), its accessibility section (native `<details>`, `<button>` and `<label>`; the examples reachable by keyboard; a counter that does not flood a screen reader) and its styling tokens.
It departs, as ADR 0005 already did, from `UI.md` section 5 on the two live pages: Turnstile and the model need JavaScript, so without it the pages say so and point to the prepared answers.
It follows `AGENT-APPS.md` sections 1 and 8 (each answer shows its citations beside it, checked by the core) and departs from section 6's "answers to suggested questions are generated ahead of time": your examples are asked live when chosen, and AI Gateway's cache answers each one free once it has been asked that day.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC59 | its `/live/` half: the `<h1>` `Live questions`, the three sentences, and the links to `/answers/` and `/live/paid-for/` (which stay, in the status line and the closed section); the `<textarea>`'s check moves to AC110; its `/live/paid-for/` and `/answers/` halves hold | AC110, AC112 |
| AC60 | `/live/retro/` may also load Turnstile's script | AC120 |
| AC102 | the sidebar's order and labels, with `/live/retro/` added | AC113 |
| AC103 | the Flight Recorder group's places, `of 8` becoming `of 9` | AC114 |
| AC104 | "AC102's order" becomes AC113's, so the Flight Recorder card also links to `/live/retro/` reading `Run a retro`; the rest holds | AC104, read with AC113 |
| AC16, AC17, AC18 | on `/answers/`, a cited id in the model's text is now an `<a>` reading `[n]`, the `Cites:` paragraphs go, and each item's links to `/timeline/` are its `[n]` links and its Sources links | AC116 |
| AC40, AC51, AC96 | their checks that the answers' and the retro items' text is shown as the file holds it, and that each cite is a link reading its id: a cited id now reads `[n]`, and the cites are AC116's links; the rest of each holds | AC116 |
| AC53, AC97 | the ask's 200 body gains `cached` | AC118 |
| AC58 | the texts for `left` and `visitor_limit`: `live questions` becomes `questions and retros`; its other states hold | AC119 |

The earlier acceptance files this changes:

- `acceptance/expected.mjs`: `menu`'s Flight Recorder group gains `/live/retro/` after `/live/`.
- `acceptance/orc-factory-first.test.mjs`: AC102's and AC103's tests removed (now AC113 and AC114); AC104's tests stay and read the new `menu`.
- `acceptance/live-pages.test.mjs`: AC59's three `/live/` tests removed (now AC110 and AC112).
- `acceptance/design.test.mjs`: AC60's two tests removed (now AC120).
- `acceptance/answers.test.mjs`: AC16's test reads each answer's text up to its Sources paragraph instead of `Cites:`, and allows an `<a>` reading `[n]` where a cited id stands in the text; AC17's and AC18's `citationLink` reads `[n]` and the Sources item instead of the id.
- `acceptance/fresh-data.test.mjs`: AC40's two text tests read each cited id in the file's text as `[n]`.
- `acceptance/retro-facts-data.test.mjs`: AC51's tests of the answers' and the retro items' cites, as for AC17.
- `acceptance/data-and-core.test.mjs`: AC96's tests of the answers' and the retro items' cites, as for AC17; AC97's ask body gains `cached: false`.
- `acceptance/live-routes.test.mjs`: AC53's ask body gains `cached: false`.
- `acceptance/messages.test.mjs`: AC58's four cases for `left` and `visitor_limit` removed (now AC119); its other six cases stay.

The new tests go in a new `acceptance/live-two-pages.test.mjs`.

**Files this change touches beyond the tests.**
`src/pages/live.astro`, `src/pages/live/retro.astro` (new), `src/pages/live/events.json.ts` (new), `src/pages/answers.astro`, `src/components/LiveQuestions.astro`, `src/components/LiveRetro.astro` (new), `src/components/LiveAbout.astro` (new), `src/components/Sources.astro` (new), `src/components/ModelText.astro`, `src/live/page.ts`, `src/live/retro-page.ts` (new), `src/live/page-parts.ts` (new), `src/live/messages.ts`, `src/answers.ts`, `src/menu.mjs`, `src/worker/index.ts`, `src/worker/problems.ts`, `src/styles/site.css`, `tests/answers.test.ts` and `tests/live-messages.test.ts` (unit tests of the new functions and the reworded lines), `tests/worker.test.ts` (the problem title), `tests/design_rules_test.py` (`SCRIPTED`), and `AGENTS.md`.
The build brings `AGENTS.md` up to date: the live pages and their files in "Where things are", the three scripted components and the Turnstile rule (ADR 0008), the scripts reading `/live/events.json`, the menu's Flight Recorder group, the renderer's cite span (the rule that AC16 checks the exact elements), and the rule on cited ids, since the CSS that shortened them goes.
This spec adds ADR 0008, marks ADR 0005 superseded, and updates `docs/ARCHITECTURE.md`.

**Mocks** (wide screen, dark theme, JavaScript on).

```
 FLIGHT RECORDER · 1 OF 9
 Ask a question
 Ask anything about how the Orc Factory's AI agents really built Flight Recorder, change by change.

 Your question
 ┌──────────────────────────────────────────────────────────────┐
 │ Which change took the most build attempts, and why?   (grey) │
 └──────────────────────────────────────────────────────────────┘
 [Turnstile]                                             [ Ask ]
 Try one:
 ( Which change took the most build attempts, and why? ) ( When did the agents … )
 ( How often did the reviewer send work back? ) ( What was the longest wait … ) ( … )
 An AI model reads the record and usually answers within a minute, linking each event it used so you can check.
 You have 9 of your 10 questions and retros left this hour.

 The change with the most build attempts was Acceptance tests run all at once,
 which used all three [1] before the owner corrected the tests [2].
 Sources
   [1] Escalation · Acceptance tests run all at once
   [2] Owner · Acceptance tests run all at once
 Asked before, so answered from the cache for free

 ▸ About live questions and retros
```

```
 FLIGHT RECORDER · 2 OF 9
 Run a retro
 A retro is a quick review of the last five changes the owner accepted: …

 [ Run a retro ]
 It takes a minute or two, and you can read each part as it's written.
 You have 9 of your 10 questions and retros left this hour.

 Writing the retro…
 The changes it covers …

 ▸ About live questions and retros
```

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched with `visitor()`: `/live/`, `/live/retro/`, `/answers/`, `/live/paid-for/`, `/timeline/`, `/live/events.json` and AC113's pages (AC110 to AC114, AC116, AC117, AC121).
- `citedBlocks` and `sourceText` from `src/answers.ts`, imported directly (AC115, AC116's expected numbering).
- `readingText`, `retroStepText`, `CACHED_TEXT`, `CANNOT_ANSWER_TEXT` and `liveMessage` from `src/live/messages.ts`, imported directly (AC119).
- `startLiveSite()` from `acceptance/live.mjs`, `site.gateway.queue(...)` with recorded replies and their `cf-aig-cache-status`, `ask(site, ...)` and `retro(site, ...)` (AC118, AC121).
- Every HTML and CSS file in `dist/` after `make build`, through `builtPages()` and `builtCss()` (AC120).
- `readEvents()` from `acceptance/events.mjs` and `acceptance/prepared-answers.json` for the expected ids, kinds and titles (AC116, AC117).

## Out of scope

- The paid-for page, the `/answers/` notice, the `Each change` section, and the messages of AC58 other than `left` and `visitor_limit` (the others keep their words `Live questions` and `live answers`).
- A cache label, or any other new text, for the retro.
- Showing the retro's covered changes by title rather than name; it shows them as now.
- Any change to the routes' checks, the ledger, the limits, the core, the data, the prepared answers file, `wrangler.json` or `.github/`.
- Browser-driven tests of the scripts; the owner tries them on the preview, as ADR 0005 already says.

## Assumptions

- The parenthesis `(link to /live/paid-for/)` is a layout note like the square brackets: the item reads `See what live questions have cost so far.`, and those words, without the full stop, are the link.
- Part D's line keeps today's link on `work without it` to `/answers/`, the one placement the old line had; the text does not change.
- The box, the examples and the line under them are `hidden` without JavaScript, as the form is today, so a visitor without it sees the lede, Part D's line and the closed section; "before any other text" is met in the HTML and on screen.
- Choosing an example fills the box and moves focus to it; it does not ask, so a visitor can change it and no run is spent by a stray click.
- "Small numbered link" is the link text `[n]` at `--fr-text-xs`, with an accessible name `Source n`; numbers follow the first occurrence in the text, and a cited event the text never names still gets a number and a place in Sources.
- On the retro, each went-well item, cause and the proposal has its own numbering and Sources list, as each had its own `Cites:` line; one list for the whole retro would put sources far from their text.
- A source's kind is the label the timeline and legend use (`Agent run`, `Command`, `Checks`, `Review`, `Owner`, `Escalation`, `Friction note`, `Other`), and its change's title is the title of the timeline section that holds it.
- `cached` is true only when every reply of the run came from the cache: a partly cached run cost something, so the label "for free" would be wrong.
- `/live/events.json` holds every event's kind and title, about 40 kB, read once per page visit; a smaller file per answer would need a Worker change.
- The status line (Q1) stays where the no-JavaScript line is, after the box or button and before the answer, so nothing stands between the lede and the box.
- "The rest of the line as now" is `You can ask again at <time>, your time.`, kept word for word on the Retro page too.
- The Worker's `visitor-limit` problem title is reworded to match the line; only API clients see it, and no criterion checks it.
- `/live/` stays `src/pages/live.astro`, and the new page is `src/pages/live/retro.astro`; Astro builds both, beside `/live/paid-for/` from the docs collection.
- This change reads no event type or value beyond `kindOf`'s existing table in `src/timeline.ts`, so it takes nothing new from orc's event log.
- `StarlightPage` wraps a page's own content in `.sl-markdown-content`, as Starlight's Markdown pages are, while the lede sits above it in the title's header; AC110 to AC112 read the content there. Not checked against the pinned Starlight; if it differs, the tests read the same elements inside `<main>` after the lede, before Starlight's footer.
- I could not check that AI Gateway marks every reply of a repeated multi-call run `HIT`; if a run's tool results differ from the first time, its later requests miss the cache and the label does not show, which is the honest outcome.
- ADR 0005 is on `main`, so it is accepted; ADR 0008 supersedes it, and 0005's status line is the one edit it gets.

## Later

- The retro's covered changes shown by title, with their names only on the timeline, as the guide asks.
- The rest of AC58's messages (the day's budget, `Live questions are off`) reworded for questions and retros together.
- A cache label for a repeated retro, if retros turn out to be repeated often.
- Prepared answers for the five examples, linked beside them, so the first ask of each example each day costs nothing.
