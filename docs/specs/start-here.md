---
title: Start here
status: approved
size: full
criteria:
  - id: AC74
    kind: new
    text: "Each of these 18 pages answers 200 and has a sidebar (a `<nav>` outside `<main>`) in which, read in document order, the group labels and the links to these pages come in exactly this order: `The factory: start here`, `/terms/`, `/architecture/`, `The factory: how it works`, `/concepts/stages-and-gates/`, `/concepts/different-vendors/`, `/concepts/frozen-tests/`, `/concepts/breaking-reviews/`, `/concepts/escalations/`, `/concepts/pull-request-record/`, `/concepts/event-log/`, `/concepts/evals/`, `The factory: stories`, `/stories/the-proposal-that-was-built/`, `/stories/the-file-the-harness-would-not-write/`, `/stories/guessed-event-values/`, `/stories/adrs-that-piled-up/`, `Flight Recorder: the record`, `/timeline/`, `Flight Recorder: answers`, `/live/`, `/answers/`, `/live/paid-for/`."
  - id: AC75
    kind: new
    text: "Each of AC74's 18 pages shows, inside `<main>` before its `<h1>`, its group's label and its place in that group as `<n> of <count>`, numbered in AC74's order (so `/terms/` shows `The factory: start here` and `1 of 2`, `/architecture/` `The factory: start here` and `2 of 2`, `/concepts/evals/` `The factory: how it works` and `8 of 8`, `/timeline/` `Flight Recorder: the record` and `1 of 1`, and `/live/paid-for/` `Flight Recorder: answers` and `3 of 3`); and the first element after its `<h1>` is a `<p>` whose text is the `content` of the page's `<meta name=\"description\">`."
  - id: AC76
    kind: new
    text: "`/terms/` answers 200 with `Terms` as its `<h1>`, and its `<main>` holds a `<dl>` whose `<dt>`s read exactly, in order, the 15 terms of the Approach's table of terms, each `<dt>` with the `id` the table gives it, and each `<dt>` followed by one `<dd>` whose text, whitespace collapsed, ends with `.` and holds at most one other `.` followed by a space (one or two sentences)."
  - id: AC77
    kind: new
    text: "On `/`, the text from the end of the `<h1>` `Flight Recorder` to the start of the first `<h2>`, whitespace collapsed, is exactly the Approach's front-page text (from `richardkdrew runs a software factory` to `Ask a live question See how it works`), and its links are exactly, in order: `richardkdrew` to `https://github.com/richardkdrew`, `software factory` to `/terms/#factory`, `AI agents` to `/terms/#agent`, `change` to `/terms/#change`, `owner` to `/terms/#owner`, `event log` to `/terms/#event-log`, `Flight Recorder` to `/terms/#flight-recorder`, `the terms` to `/terms/`, `Fixed The proposal that was built` to `/stories/the-proposal-that-was-built/`, `Ask a live question` to `/live/` and `See how it works` to `/architecture/`."
  - id: AC78
    kind: new
    text: "In the front page's `At a glance` list of the record's five numbers (AC26), each item still holds a link to `/timeline/` and also a link holding its label to that label's term: `deliveries` to `/terms/#change`, `events` to `/terms/#event-log`, `review rounds` to `/terms/#review-round`, `escalations` to `/terms/#escalation` and `friction notes` to `/terms/#friction-note`; and every link on `/` to `/terms/#<id>` lands on a `<dt>` of `/terms/` whose `id` is `<id>`."
  - id: AC79
    kind: new
    text: "The `<h2>`s of `/` are exactly, in order, `How it fits together`, `At a glance` and `Explore`; AC80's overview `<figure>` is in `How it fits together`, AC26's list of numbers and AC27's trace `<figure>` are in `At a glance`, and no `<svg>` on `/` holds the text `Design agent` (the full diagram is on `/architecture/` only)."
  - id: AC80
    kind: new
    text: "In the front page's `How it fits together` section, one `<figure>` holds exactly one `<svg>`, which has a `<title>`; the `<svg>`'s text, whitespace collapsed, holds each of the six names of the Approach's table of overview parts; its `<a>` elements are exactly one for each part that table gives an address, holding that part's name and linking to that address; its elements with a `data-from` attribute are exactly the six arrows of the Approach's table of overview arrows, each once, with `data-from` and `data-to` its two parts' names and its text, whitespace collapsed, exactly its label; it holds no `<image>`, `<foreignObject>`, `<script>` or `<style>`, and no `fill`, `stroke`, `color` or `style` attribute; and the `<figure>` links to `/architecture/`."
  - id: AC81
    kind: existing
    text: "`/architecture/` still has `Architecture` as its `<h1>` and the full diagram as AC66, AC67 and AC73 describe it there: one `<figure>` with one `<svg>` naming the 13 parts and `approve · judge · release`, one `<a>` per part with an address, exactly the 14 arrows with their `data-from`, `data-to` and labels, no colour attribute and no outside link, and the `<ol>` text version naming and linking every part; and its `<main>` holds no digit after its `<h1>` (AC71)."
  - id: AC82
    kind: new
    text: "The seven changes are named by the Approach's table of change titles, never by their change names: the `<h2>`s in `/timeline/`'s `<main>` read exactly the seven titles in the table's order, each with its change's name as its `id` (so `/timeline/#flight-ask` still lands on the first) and each section still linking to its pull request, and the page's `On this page` list links to them by title, in order, after `Overview`; each row of the front page's trace (AC27) has a link whose text is exactly its change's title, to `/timeline/#<change name>`; and under `Each change` on `/answers/`, the `<h4>`s read exactly, in order, the titles of `flight-propose`, `front-door`, `curated-export`, `retro-private-detail` and `prepared-answers`."
  - id: AC83
    kind: new
    text: "Under the front page's `<h2>` `Explore` are five cards, each an element holding one `<h3>`, whose `<h3>`s read, in order, AC74's five group labels; each card links to exactly the pages of its group in AC74, in AC74's order, each link's text holding that page's label in the sidebar; and every link under `Explore` is one of these."
  - id: AC84
    kind: new
    text: "On every HTML page in `dist/`, every link to `github.com` is `https://github.com/richardkdrew/flight-recorder`, an address inside it, or exactly `https://github.com/richardkdrew`; and only `/` links to `https://github.com/richardkdrew`."
  - id: AC85
    kind: existing
    text: "`/` still has `Flight Recorder` as its `<h1>` (AC2), holds AC26's five numbers each linking to `/timeline/` and AC27's trace and legend (its rows named as AC82 says), links to every concept page, story, `/timeline/` and `/answers/` (AC2, AC21), and holds no digit in `<main>` outside `At a glance` (AC71); every link on `/` to a story, the one in the front-page text included, holds that story's status label and no other (AC28, AC44); and `/`, `/architecture/` and `/terms/` have Starlight's search, its theme selector and a `Skip to content` link to `#_top` (AC72)."
questions:
  - id: Q1
    question: "Should the front page's `<h1>` stay `Flight Recorder`? The newcomer's confusion was whether the site is about the factory or the tool, and the biggest words on the page are the tool's name. The other way is an `<h1>` that names the factory, such as `A software factory, on the record`, with the site's name staying `Flight Recorder` in the header and the browser tab."
    recommendation: "Keep `Flight Recorder`: it is the site's name in the header, the tab and the repository, the first sentence under it now says plainly that the site shows the factory through the tool's record, and AC2's test keeps holding; change it at the preview if the page still reads as a product page."
    answer: "Keep `Flight Recorder` as the front page's `<h1>`. It is decided now and will not change at the preview."
  - id: Q2
    question: "Your rule is that no menu group mixes kinds of page. I put `How live questions are paid for` in `Flight Recorder: answers`, after `Live questions` and `Prepared answers`, since it explains the live answers. Is that a mix you accept, or should it have a group of its own, such as `Flight Recorder: what it costs`?"
    recommendation: "Keep it in `Flight Recorder: answers`: it is about those answers and nothing else, and a sixth group of one page would make the menu longer for a newcomer without telling them anything new."
    answer: "Keep `How live questions are paid for` in `Flight Recorder: answers`."
---

# Start here

## What

The second change of the design overhaul: the site explains itself to someone who knows software and AI but nothing about this project.
The front page opens by saying what this is, who made it and why it matters, then tells the story of the factory's own tool finding a problem in the factory, then shows a six-part picture.
A new Terms page defines the words the site uses, and the front page links each word to its definition.
The menu is regrouped so each group says whether it is about the factory or about Flight Recorder, the seven changes are shown by readable titles instead of names like `flight-ask`, and two layout faults are fixed.

## Approach

**What stays.**
Starlight, the one stylesheet, the site's components with no `<style>`, no `style` attribute and no new `<script>`, the tokens, orange for actions only, the trace and its colours, the figures, the full diagram on `/architecture/`, and every page and link (ADR 0005).
No package, no font, nothing from another address, and no new ADR: every part of this is content, a component, the menu module or the stylesheet, which the existing ADRs already allow.
This is the lightest way to meet the request: one new page, one new diagram component, one small link component, a table of titles, new menu data, new front-page text, and stylesheet fixes.

**The menu** (AC74, AC75, AC83; follows the existing rule that the menu is `src/menu.mjs` and nowhere else).
Five groups; each label starts with what it is about, and each holds one kind of page:

| Group | Pages, in order | Card's line |
|---|---|---|
| The factory: start here | Terms (`/terms/`), Architecture (`/architecture/`) | What the words mean, and every part of the factory in one picture. |
| The factory: how it works | the eight concept pages, in today's order | Each idea the factory rests on, a page each. |
| The factory: stories | the four stories, in today's order | Problems Flight Recorder found in the factory, and how each was fixed. |
| Flight Recorder: the record | Timeline (`/timeline/`) | Every published event of Flight Recorder's own changes, as it happened. |
| Flight Recorder: answers | Live questions (`/live/`), Prepared answers (`/answers/`), How live questions are paid for (`/live/paid-for/`) | Ask the record a question, read the answers a model prepared from it, and see what live questions cost. |

The stories are no longer grouped with the prepared answers; `Prepared answers` still comes after `Timeline` in the sidebar, so AC21 still holds.
`PageTitle.astro` and `MenuCards.astro` read the menu as they do now, so the place line and the five cards follow with no change of their own.

**The Terms page** (AC76).
`src/content/docs/terms.mdx`, at `/terms/`, titled `Terms`, with the description `The words this site uses, each in one or two plain sentences.`
It holds one `<dl>`, written as HTML in the MDX, with each `<dt>` carrying its `id` so the front page can link to it:

| Term (`<dt>`) | `id` | Definition (`<dd>`) |
|---|---|---|
| The factory | `factory` | richardkdrew's software factory: AI agents, run by orc, that build software one change at a time while the owner approves each step that matters. It writes down every step it takes in the event log. |
| orc | `orc` | The factory's program that runs a change from start to finish. It starts each agent in turn, stops at each gate for the owner, and writes every step to the event log. |
| The concierge | `concierge` | The AI assistant the owner talks to. It turns what the owner asks for into orc's commands and reports back what happened. |
| The owner | `owner` | The person the factory works for: richardkdrew. The owner asks for each change, approves its spec, judges its preview, and releases the project. |
| Agent | `agent` | An AI model given one job in a change, such as writing the spec, the tests or the code, or reviewing one of them. Each agent works inside a harness. |
| Harness | `harness` | The program an agent runs in, which gives it its tools and sets its limits. The factory builds with one vendor's harness and reviews with another's. |
| Change (delivery) | `change` | One piece of work the owner asks for, taken from its spec to its merge in one pull request. The record calls a change's run through the factory a delivery. |
| Spec | `spec` | The written plan for a change: what to build, how, and the criteria that say when it is done. The owner approves it before any code is written. |
| Gate | `gate` | A point where orc stops a change until the owner decides. There is one to approve the spec, one to judge the preview, and one to release the change. |
| Escalation | `escalation` | A stop orc makes when a change cannot go on by the factory's rules, such as a review that keeps failing. orc hands the decision to the owner and waits. |
| Friction note | `friction-note` | A short note the owner adds to the record when something in the factory got in the way. Flight Recorder reads these notes to find problems that repeat. |
| Review round | `review-round` | One review of a spec or of the code by a reviewing agent. It either passes the work or sends it back with findings to fix. |
| Retro | `retro` | A look back over recent changes: where they stopped, why, and what keeps happening. Flight Recorder writes one from the record, with a model's help. |
| The event log | `event-log` | The factory's record, one event for each step of each change, written by orc as it happens. This site shows the events about building Flight Recorder. |
| Flight Recorder | `flight-recorder` | A tool the factory built to read its own event log. It answers questions about the record, writes retros, and proposes fixes to the factory. |

`<dt>` is bold and each `<dd>` sits under it at the measure, through the stylesheet (`.fr-terms`); no number appears on the page.

**The front page** (AC77 to AC80, AC85).
`src/content/docs/index.mdx` keeps the splash template and its `Flight Recorder` `<h1>` (Q1), but the hero now holds only the title: no tagline and no actions in the frontmatter.
Its `description` becomes `richardkdrew's software factory of AI agents, shown through the record of building Flight Recorder.`
The text comes first in the page's Markdown, so its words can link to the terms; the two buttons follow it as Starlight's own `LinkButton` component (the same `sl-link-button` classes the stylesheet already colours: `Ask a live question` primary, orange; `See how it works` secondary, outlined).

The front-page text, as Markdown (the links are AC77's; quoted here only to set it apart, it is four plain paragraphs on the page, not a blockquote):

> [richardkdrew](https://github.com/richardkdrew) runs a [software factory](/terms/#factory): [AI agents](/terms/#agent) that build software one [change](/terms/#change) at a time, with richardkdrew as the [owner](/terms/#owner) who approves each one.
> The factory records every step in its [event log](/terms/#event-log).
>
> [Flight Recorder](/terms/#flight-recorder) is a tool the factory built to read that record.
> This site shows the factory through the record of building Flight Recorder, so you can see how it works from what it did.
>
> Here you can look up [the terms](/terms/), see how the factory works, read stories of problems it found in itself, browse every event, and ask the record a question.
>
> **Why it matters:** Flight Recorder found a problem in the factory, and the factory fixed it. Read the story: *(StoryLink to `stories/the-proposal-that-was-built`)*.

Whitespace collapsed, from the end of the `<h1>` to the first `<h2>`, that reads exactly:
`richardkdrew runs a software factory: AI agents that build software one change at a time, with richardkdrew as the owner who approves each one. The factory records every step in its event log. Flight Recorder is a tool the factory built to read that record. This site shows the factory through the record of building Flight Recorder, so you can see how it works from what it did. Here you can look up the terms, see how the factory works, read stories of problems it found in itself, browse every event, and ask the record a question. Why it matters: Flight Recorder found a problem in the factory, and the factory fixed it. Read the story: Fixed The proposal that was built. Ask a live question See how it works`

The story's link is a new `src/components/StoryLink.astro`: a link to a story holding its status badge, a space, then its title, read from the story's frontmatter (failing the build for a story with no status), so it holds `Fixed` as AC28 asks of every front-page link to a story.
`MenuCards.astro` uses it for its story links too, so the two cannot drift.

Then, in order:

1. `## How it fits together`: the overview, a new `src/components/OverviewDiagram.astro` (below).
2. `## At a glance`: `AtAGlance.astro`, its five figures and the trace, as now, except that each figure's label becomes a link to its term (AC78) and each trace row's link reads its change's title (AC82).
   In each figure, the number keeps its link to `/timeline/` and the label gets its own link beside it (two links in one `<li>`, never one inside the other), so the item's text still reads `353 events` and AC26 still holds.
   The label's link is the muted text colour, underlined, and lifts to the text colour on hover, as the group cards' links do; not orange.
3. `## Explore`: the five cards, from `src/menu.mjs`.

The full diagram leaves the front page; it stays on `/architecture/` only.

**The overview diagram** (AC80).
Inline SVG like the full diagram, by the same rules (no colour attribute, no `<style>`, only paths on the site, frames and arrows `aria-hidden`, colours from the stylesheet through the existing `fr-arch…` classes and `data-kind`, nothing orange), with a `viewBox` about 720 by 260, three rows, no frames:

| Part | Colour bar | Links to |
|---|---|---|
| `The owner` | `owner` | `/terms/#owner` |
| `The factory` | `agent` | `/terms/#factory` |
| `The pull request` | `checks` | `/concepts/pull-request-record/` |
| `The event log` | the text colour | `/terms/#event-log` |
| `Flight Recorder` | the text colour | `/terms/#flight-recorder` |
| `This site` | the text colour | none |

| From | To | Label | Line |
|---|---|---|---|
| `The owner` | `The factory` | `asks · approves` | heavier |
| `The factory` | `The pull request` | `opens` | heavier |
| `The factory` | `The event log` | `every step` | heavier |
| `The event log` | `Flight Recorder` | `read by` | heavier |
| `Flight Recorder` | `The owner` | `proposes fixes` | thin |
| `Flight Recorder` | `This site` | `exports` | thin |

```
 ▌The owner ━━━ asks · approves ━━▶ ▌The factory ━━━ opens ━━▶ ▌The pull request
      ▲                                    ┃
      │ proposes fixes                     ┃ every step
      │                                    ▼
 ▌Flight Recorder ◀━━━━ read by ━━━━ ▌The event log
      │
      │ exports
      ▼
 ▌This site
```

The loop (the owner asks, the factory builds and records, Flight Recorder reads the record and proposes fixes to the owner) is the hook drawn as a picture.
Its `<figcaption>`, after the `<svg>`, reads `The factory in brief. Every part is on the Architecture page.`, with `Architecture page` a link to `/architecture/`.
It has no `The diagram in words` of its own: the front-page text above it says the same in words, and each part's name is a link a screen reader reads.
It is at most `--fr-arch-max` wide, so its labels stay near the type scale on the wide front page.
The drawing helpers the two diagrams share (the arrow heads, the lines of a part's text, the label plates below) may move into one module of plain functions, if that is simpler than repeating them.

**The full diagram on `/architecture/`** (AC81).
Its parts, arrows, links and text version stay as they are.

- It fills the content column: `.fr-arch-svg` loses its `max-inline-size`, so on `/architecture/` it is as wide as the column; it keeps `--fr-arch-min` and scrolls sideways below it.
- Its small labels (the frames' and the arrows') move from `--fr-text-xs` to `--fr-text-sm` and from `--sl-color-gray-3` to `--sl-color-gray-2`, so they hold at least 4.5:1 in both themes at a size that reads; positions move where the larger labels need room.
- Each label's outline is drawn behind its letters: the stroke halo (`paint-order: stroke`) is replaced by a plate, a `<rect class="fr-arch-plate">` drawn before the label's `<text>` in the same `<g>`, the label's estimated width plus a little padding, filled with the page's colour (`--sl-color-bg`) by the stylesheet. A plate is a shape under the text, so no browser can paint it over the letters, and it still breaks the lines and frame edges under the label.
  The arrow's `<g>` then holds its line, its head, its plate and its label; its text is still only the label (AC73).
- After the change, the engineer screenshots `/architecture/` and `/` with headless Chrome in both themes, at a wide window and at the narrowest Chrome allows, and checks nothing overflows or collides.

**Readable titles for changes** (AC82).
The data holds only each change's name, so the site keeps its own table of titles, `CHANGE_TITLES` in `src/timeline.ts`, with `changeTitle(name)`, which throws for a change it has no title for, so an export with a new change fails the build until its title is added.
`groupByDelivery` gives each section a `title` beside its `name`; the `name` still makes the heading's `id`, so every existing link to `/timeline/#<change name>` keeps working.
The timeline's `<h2>`s and its `headings` for `On this page`, the trace's row links, and the `<h4>` of each change under `Each change` on `/answers/` show the title.
The titles are the site's own text, still shown through Astro's expressions.

| Change name | Title |
|---|---|
| `flight-ask` | Asking the record questions |
| `flight-retro` | A retro of recent changes |
| `flight-propose` | Proposals for the factory |
| `front-door` | A README and checks on every pull request |
| `curated-export` | Exporting the record for this site |
| `retro-private-detail` | Keeping private detail out of the retro |
| `prepared-answers` | Answers prepared ahead of time |

**The two layout fixes** (judged at the preview; tests read HTML, so no criterion can see a layout).

- The figures on a phone: each dividing rule is drawn in the gap before its figure, as a pseudo-element half a gap before it, and the list clips what falls outside it (`overflow: hidden`), so the first figure of every row has no rule however many fit on a row, at any width; the first-child rule goes.
- The Explore cards: the grid becomes CSS columns (`columns` of at least `--fr-menu-card-min`, cards `break-inside: avoid`, a `--fr-space-md` gap below each), so each card sits directly under the one above it and no short card leaves a tall empty space beside it. On a phone it is one column, as now. The cards keep the menu's order in the page's source, which is the order a screen reader and the keyboard follow; on a wide screen the eye reads them down the first column, then the second.

**Mock of the front page** (wide screen, dark theme; `nn` a number from the data, `[Fixed]` the status badge, `_x_` a link in the text colour):

```
 Flight Recorder                                               ← display size
 _richardkdrew_ runs a _software factory_: _AI agents_ that build software one
 _change_ at a time, with richardkdrew as the _owner_ who approves each one. The
 factory records every step in its _event log_.
 _Flight Recorder_ is a tool the factory built to read that record. This site …
 Here you can look up _the terms_, see how the factory works, …
 Why it matters: Flight Recorder found a problem in the factory, and the factory
 fixed it. Read the story: _[Fixed] The proposal that was built_.
 [ Ask a live question → ] (orange)   [ See how it works ] (outlined)

 How it fits together
   (the overview, above)
   The factory in brief. Every part is on the _Architecture page_.

 At a glance
   nn          │ 353      │ nn            │ nn           │ nn
   _DELIVERIES_│ _EVENTS_ │ _REVIEW ROUNDS_│ _ESCALATIONS_│ _FRICTION NOTES_
   Every published event, one mark each, by delivery
   Asking the record questions   ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮      nn events
   …

 Explore
   ┌ The factory: start here ──┐  ┌ The factory: stories ─────┐
   │ · Terms  · Architecture   │  │ · [Fixed] … four stories  │
   └───────────────────────────┘  └───────────────────────────┘
   ┌ The factory: how it works ┐  ┌ Flight Recorder: the record┐
   │ · … eight concept pages   │  │ · Timeline                 │
   └───────────────────────────┘  └───────────────────────────┘
                                  ┌ Flight Recorder: answers ──┐
                                  │ · Live questions  · …      │
                                  └───────────────────────────┘
```

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC64 | the menu's groups and order | AC74 |
| AC65 | each page's group label and place | AC75 |
| AC66, AC67, AC73 | their front-page half: the full diagram leaves the front page | AC79, AC80; their `/architecture/` half is AC81 |
| AC68 | the front page's text and links before its first `<h2>` | AC77 |
| AC69 | the front page's `<h2>`s and what each holds | AC79 |
| AC70 | the Explore cards (five, not four) | AC83 |
| AC72 | its front-page test, which finds the trace by change names | AC85; its `/architecture/` test still holds |
| AC4, AC37 | the timeline's headings, and AC37's `On this page` entries, named by change name | AC82; the sections, their order and pull requests still hold |
| AC27 | the trace rows' link text (the change name) | AC82; the rest of AC27 still holds |
| AC19 | the `<h4>`s under `Each change` holding the change name | AC82; the rest of AC19 still holds |
| AC9 | its GitHub test: the maker's profile is now linked from `/` | AC84; its test for private paths and email addresses still holds |

AC2's front-page `<h1>` stands: Q1 is answered `keep`.
The earlier acceptance files this changes: `acceptance/front-door.test.mjs` (the tests of AC64, AC65, AC68, AC69, AC70, the front-page halves of AC66, AC67 and AC73, and AC72's front-page test, replaced or removed), `acceptance/expected.mjs` (`menu` becomes the five groups, and `deliveries` gains each change's title), `acceptance/timeline.test.mjs` (AC4's heading test), `acceptance/fresh-data.test.mjs` (AC37's two tests), `acceptance/design.test.mjs` (AC27's link text), `acceptance/answers.test.mjs` (AC19's `<h4>` check) and `acceptance/privacy.test.mjs` (AC9's GitHub test).
The new tests go in a new `acceptance/start-here.test.mjs`.

**Files this change touches beyond the pages and components.**
`src/menu.mjs`, `src/timeline.ts` (the titles), `src/pages/timeline.astro`, `src/pages/answers.astro`, `src/styles/site.css`, `tests/timeline.test.ts` (unit tests of `changeTitle` and the sections' titles) and `tests/design_rules_test.py` (the no-orange check also covers `fr-overview…` and `fr-terms…`, and `fr-arch-plate` must be filled from the page's colour token).
No package, lock file, CI, deploy, lint or type setting changes: `package.json`, `package-lock.json`, `tsconfig.json`, `Makefile`, `wrangler.json`, `astro.config.mjs` and `.github/` stay as they are.
`AGENTS.md` is updated by the build: the Terms page, the overview, `StoryLink.astro`, the titles table and its rule (a new change in an export needs a title), the five groups, and the diagram's label plates in place of the halo.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched and parsed with `visitor()` from `acceptance/visitor.mjs`: `/`, `/terms/`, `/architecture/`, `/timeline/`, `/answers/` and AC74's other pages (AC74 to AC83, AC85).
- Starlight's sidebar `<nav>` outside `<main>`, in document order (AC74); the text inside `<main>` before and after the `<h1>` (AC75, AC77, AC85).
- `/terms/`'s `<dl>`, its `<dt>`s with their `id`s and their `<dd>`s (AC76, AC78).
- The front page's `<h2>`s and the elements between them; the `<figure>` in `How it fits together` with its `<svg>`, its `<a>`s and its elements with `data-from`; the list of numbers and the trace `<figure>` in `At a glance`; the cards under `Explore` (AC77 to AC80, AC83, AC85).
- `/timeline/`'s `<h2>`s with their `id`s and its `On this page` `<nav>`; the `<h4>`s under `/answers/`'s `Each change` (AC82).
- Every HTML file in `dist/` after `make build`, through `builtPages()` (AC84).
- `changeTitle` and `groupByDelivery` from `src/timeline.ts`, for the unit tests.

## Out of scope

- Live questions: ask and retro on pages of their own, progress while a question runs, a label for an answer from AI Gateway's cache, and how live and prepared answers read (short citations instead of inline ids).
- The timeline's summary and readable rows.
- Rewriting the concept pages and the stories for outsiders; the change names in their prose (such as `flight-ask` in a story, or AC42's table on `/concepts/pull-request-record/`) stay until then.
- Change names inside the model's text on `/answers/` and `/live/`, and in the note on the retro, which quote the model.
- Any change to the data, the prepared answers, the live routes or the Worker.

## Assumptions

- The menu's five groups, their names, their order and the cards' lines are mine, as you asked me to propose them; you judge them at the preview. `The factory: …` groups come first, since a newcomer needs the factory before the record.
- The Terms page sits first in the menu, with Architecture, in `The factory: start here`, because both are where a newcomer starts; Architecture moves there from `How it works`.
- The definitions are my wording, each checked only for being one or two sentences; read them at the preview. Where a definition names something that changes (the vendors), it says "one vendor's harness and another's", not a name.
- The front-page text is my wording of your what, who and why; it names you only as `richardkdrew`, linked to your GitHub profile, and gives nothing else about you. AC84 allows that one profile link, and only on `/`, so nothing else of yours is linked.
- "Each term the front page uses links to its definition": the text links the six terms it uses, the five figures' labels link theirs, and the overview's parts link theirs; the legend's kind labels are not linked, since the figures above them already are, and the cards link pages, not terms.
- The hook's link to the story holds its `Fixed` badge, like every other front-page link to a story, so AC28 and AC44 stand unchanged.
- The buttons stay `Ask a live question` (primary) and `See how it works` (secondary), now after the text rather than in the hero, so a visitor reads what the site is before being asked to act.
- "The cards" that name changes are the retro's change cards on `/answers/` (the only cards that name a change); the front page's group cards name none.
- The titles of the seven changes are mine, from what each change did; they are in one table in `src/timeline.ts` and can be changed in one line each.
- A new change in a future export fails the build until it has a title; the data change that brings it adds the title, which is cheaper than a slug slipping back onto the page.
- The overview has no text version of its own, since the front-page text says the same thing; the full diagram keeps its `The diagram in words`.
- The label plate replaces the halo because a halo is a stroke on the letters themselves, which some browsers can paint over them; this follows your "outline behind the letters, not over them" rather than trying to fix the stroke.
- The layout fixes, the diagram's size and its labels' legibility have no criterion, since the tests read HTML, not pixels; the engineer screenshots them and you judge them at the preview, as with the previous change.
- `LinkButton` is Starlight's own component in 0.43.2, so the buttons need no component of the site's own; if it differs, two plain links with Starlight's `sl-link-button` classes do the same.

## Later

- Live questions, as their own change: ask and retro on separate pages, each opening with its box; progress while a question runs; a label when an answer came from AI Gateway's cache; answers and prepared answers that read well, with short citations instead of inline ids.
- The timeline, as its own change: a summary first, then readable rows.
- The concept pages and the stories rewritten for outsiders, with insider detail moved out or explained, and their change names replaced by titles.
- Links from the definitions on `/terms/` to the concept page that explains each term further.
