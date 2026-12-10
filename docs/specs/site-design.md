---
title: Site design
status: approved
size: full
criteria:
  - id: AC24
    kind: new
    text: "On `/answers/` and on `/timeline/`, a `<nav>` outside `<main>` that holds `On this page` links, after its `Overview` link, to every `<h2>` and `<h3>` inside `<main>`, in the page's order, each link's address `#<id>` of its heading and each link's text the heading's text: on `/answers/` these are `Answers`, the five questions, `Retro`, `What went well`, `Causes` and `Each change`; on `/timeline/` the five deliveries' names."
  - id: AC25
    kind: new
    text: "On `/timeline/`, each event's element (the element whose `id` is the event's `id`) shows the label of its kind and has a `data-kind` attribute set to its kind's key, both from the Approach's table of kinds and chosen by the event's `type`: `Agent run` (`agent`), `Command` (`command`), `Checks` (`checks`), `Review` (`review`), `Owner` (`owner`), `Escalation` (`escalation`), `Friction note` (`friction`), or `Other` (`other`) for any type the table does not list."
  - id: AC26
    kind: new
    text: "The front page has an `<h2>` `At a glance` whose section holds a list whose items, whitespace collapsed, read in this order `<d> deliveries`, `<e> events`, `<r> review rounds`, `<x> escalations` and `<f> friction notes`, each item holding a link to `/timeline/`; `<d>` is the number of distinct non-null `delivery` values in `data/events.jsonl`, `<e>` its number of lines, and `<r>`, `<x>` and `<f>` its numbers of events whose `type` is `orc.review.recorded.v1`, `orc.run.escalated.v1` and `orc.friction.noted.v1`."
  - id: AC27
    kind: new
    text: "In the front page's `At a glance` section, a `<figure>` holds one row per delivery, in the timeline's order; each row has a link to `/timeline/#<id>`, where `<id>` is the `id` of that delivery's `<h2>` on `/timeline/`, whose text is the delivery's change name, the text `<n> events` where n is the delivery's number of events, and an `<svg>` holding exactly n `<rect>` elements, one per event of the delivery in the file's order, each with `data-kind` set to that event's kind key (as AC25); the figure also names, outside the rows, the labels `Agent run`, `Command`, `Checks`, `Review`, `Owner`, `Escalation` and `Friction note`."
  - id: AC28
    kind: new
    text: "Each story's page holds its status label from the Approach's table of stories (`Fixed`, `Partly fixed` or `Open`) inside `<main>` before its `<h1>`, and the front page's link to that story holds the same label."
  - id: AC29
    kind: new
    text: "Every concept page, every story, `/timeline/` and `/answers/` holds, inside `<main>` before its `<h1>`, its sidebar group's label and its place in that group as `<n> of <count>`: `How the factory works` and `of 8` for the concept pages and `Stories` and `of 4` for the stories, numbered in AC2's order, and `The record` with `1 of 2` on `/timeline/` and `2 of 2` on `/answers/`; and the first element after its `<h1>` is a `<p>` whose text is the `content` of the page's `<meta name=\"description\">`."
  - id: AC30
    kind: new
    text: "No page in `dist/` loads anything from another address: on every HTML page, every `src` attribute and every `<link>` element's `href` is a path on the site or an address on the site's own origin, and no CSS, in a CSS file in `dist/` or a `<style>` element on any page, holds `@import` or a `url(` whose address starts with `http:`, `https:` or `//`."
  - id: AC31
    kind: new
    text: "`src/styles/site.css` sets `--sl-color-accent-high` to a six-digit hex colour in its `:root` block and in its `:root[data-theme='light']` block, with a WCAG 2 contrast ratio of at least 4.5:1 against `#17181c` and against `#ffffff` respectively; and every HTML page in `dist/` gets that stylesheet: CSS that the page holds in a `<style>` element or links from the site declares the custom property `--fr-accent`."
  - id: AC32
    kind: existing
    text: "Every page the site serves (`/`, each concept page, each story, `/timeline/`, `/answers/`, and the page an unknown address such as `/no-such-page` gets) still has Starlight's search (a `site-search` element), its theme selector (a `starlight-theme-select` element whose `<select>` offers `Dark`, `Light` and `Auto`), and a link `Skip to content` to `#_top` where an `<h1>` has the `id` `_top`; and every page with a sidebar (each concept page, each story, `/timeline/` and `/answers/`) still has its menu button (a `starlight-menu-button` element)."
questions:
  - id: Q1
    question: "The mocks use flight-recorder orange as the accent on Starlight's own dark and light greys, a set of seven colours for the kinds of event, system fonts and no logo image. Is that the look you want, before it is built?"
    recommendation: "Yes: real flight recorders are painted orange, so the accent says what the site is about; it needs no font files, images or outside service, and every colour is one token in `src/styles/site.css`, so a different accent later is a few lines."
    answer: "Yes."
  - id: Q2
    question: "I read \"no subheadings in the menu\" as the page's own `On this page` list (on the right on a wide screen, a drop-down at the top on a phone), which Starlight's other pages have and `/answers/` and `/timeline/` lack. Did you mean that, or entries under `Prepared answers` in the left sidebar?"
    recommendation: "The `On this page` list: it is where Starlight shows a page's subheadings on every other page and follows the reader as they scroll, while Starlight's sidebar lists pages, and entries that all point into one page would all be marked as the current page."
    answer: "Yes, the On this page list."
  - id: Q3
    question: "Each story gets a short status label, shown above its title and on its front-page card: `Fixed` (The proposal that was built), `Partly fixed` (The file the harness would not write; Guessed event values: fixed in Flight Recorder, open in the factory) and `Open` (ADRs that piled up). Are these labels right?"
    recommendation: "Yes: they summarise the status sentences you approved, which stay word for word at the end of each story, and they let a visitor see at a glance which problems the factory has closed."
    answer: "Yes, those labels."
---

# Site design

## What

A design pass over the whole site, so it reads as a showcase of the factory rather than a set of default documentation pages, without changing any of its content.
The front page gains an "At a glance" section built from the published data: the record's numbers, and a trace of every event, delivery by delivery, coloured by kind.
Every page kind gets a designed look of its own, and `/answers/` and `/timeline/` get the `On this page` list of their subheadings that the other pages already have, so neither is one long scroll with nothing to jump to.
The rough mocks below show the front page and one page of each kind in the look you approved (Q1); the real look is on this change's preview before you accept it.

## Approach

**What stays** (ADR 0004, which supersedes ADR 0001, as you chose in option B).
Astro with Starlight, which keeps its header, sidebar, search, dark and light themes, mobile layout, skip link and accessibility; no new package, no UI framework, no CSS framework, no JavaScript of the site's own, nothing on Cloudflare but static files.
What is new is one stylesheet, `src/styles/site.css`, loaded on every page through Starlight's `customCss`, and a few Astro components of the site's own in `src/components/`.
The content stays word for word: every heading, sentence, link and value the earlier specs check stays where it is.
This is the lightest way to meet the request: Starlight's own table of contents gives the subheadings, CSS gives the look, and components appear only where the page needs something Starlight does not have (the data on the front page, the place and lede above a title, a story's status).

**The look** (as you approved in Q1; follows the UI standard: tokens as CSS custom properties, no CSS framework, WCAG AA).

- **Accent:** flight-recorder orange, `--fr-accent: #e8590c`, set as Starlight's `--sl-color-accent` in both themes; the accent text colour, `--sl-color-accent-high`, is `#ffcfb3` in the dark theme (`:root`) and `#8f3504` in the light theme (`:root[data-theme='light']`), so links and the primary button keep a contrast ratio of at least 4.5:1 (about 12.6:1 and 7.8:1 by my reckoning; AC31 checks it); `--sl-color-accent-low` is `#3a1a08` (dark) and `#ffe3d1` (light), for badges and highlights.
- **Greys and fonts:** Starlight's own greys and system font stacks, unchanged; no font files.
  Headings get a heavier weight and tighter letter spacing; ids, event types and times use Starlight's monospace font.
- **Kinds of event:** one token per kind, used for the trace's marks, the timeline's kind badges and the legend: agent `#4c8dff` (blue), command `#8b93a7` (grey), checks `#2fb67c` (green), review `#a77bff` (violet), owner `#f2c94c` (yellow), escalation `#e5484d` (red), friction `#ff7a1a` (orange), other `#5c6370`.
  Colour is never the only signal: every badge has its label, and the legend names each colour.
- **Links to the record:** every link to `/timeline/#<id>`, on any page, is styled by one attribute selector (`a[href^="/timeline/#"]`) as a small monospace chip with an orange dot, so "this is in the record" looks the same on concept pages, stories and answers; no markup changes for it.
- **Cards:** one card style (border, radius, padding from tokens) for the front page's cards, each answer, each retro item and each retro change.
- **Motion:** none beyond Starlight's own; anything added animates only `opacity` or `transform` and stops under `prefers-reduced-motion`.
- **Phone width:** Starlight's mobile layout, unchanged; the site's tables sit in a wrapper that scrolls sideways on a narrow screen, and the front page's rows and tiles stack.

**The kinds of event** (AC25, AC27).
A pure function `kindOf(type)` in `src/timeline.ts`, which still imports nothing, maps an event's `type` to a kind; `recordCounts(events)` beside it gives the front page's numbers.
Both are unit-tested in `tests/timeline.test.ts`.

| `type` | Label | Key |
|---|---|---|
| `orc.agent.finished.v1` | Agent run | `agent` |
| `orc.command.finished.v1` | Command | `command` |
| `orc.checks.recorded.v1` | Checks | `checks` |
| `orc.review.recorded.v1` | Review | `review` |
| `orc.owner.decided.v1`, `orc.owner.judged.v1` | Owner | `owner` |
| `orc.run.escalated.v1` | Escalation | `escalation` |
| `orc.friction.noted.v1` | Friction note | `friction` |
| any other | Other | `other` |

**Navigation** (AC24, AC29; the `On this page` list, as you confirmed in Q2).
The sidebar keeps every link, label and its order, and puts the timeline and the prepared answers in a group, `The record`, matching the front page's section of that name; AC2's and AC21's orders do not change.
`src/pages/answers.astro` and `src/pages/timeline.astro` pass their headings to `StarlightPage` (its `headings` prop), so Starlight's own `On this page` list appears beside them on a wide screen and as a drop-down at the top on a phone, highlighting the section being read.
The answers page's headings get ids (`answers`, `answer-1` to `answer-5`, `retro`, `what-went-well`, `causes`, `each-change`); the timeline's `<h2>`s keep theirs.
Starlight's default depth stays (`<h2>` and `<h3>`), so the five retro changes (`<h4>`) are reached through `Each change`.

**The place and lede above a title** (AC28, AC29).
`src/components/PageTitle.astro` overrides Starlight's `PageTitle` through the `components` setting and renders Starlight's own `PageTitle` inside it, so the `<h1 id="_top">` is unchanged.
On a page in a sidebar group it adds, before the `<h1>`, a small orange line with the group's label and the page's place (`How the factory works · 5 of 8`), worked out from Starlight's sidebar for the page, so it follows `astro.config.mjs`; after the `<h1>`, a lede paragraph with the page's `description`, which today is only in the page's metadata.
On a story it adds the status label, a Starlight `Badge` (`success` for Fixed, `caution` for Partly fixed, `danger` for Open), from a new `status` field in the story's frontmatter (`fixed`, `partly-fixed` or `open`), added to the `docs` schema with `docsSchema({ extend })` in `src/content.config.ts`, so a story without one fails the build.
Pages outside a group (the front page and the not-found page, which use Starlight's hero) are left as Starlight renders them.
The status labels are the ones you approved in Q3:

| Story | Status label |
|---|---|
| `/stories/the-proposal-that-was-built/` | Fixed |
| `/stories/the-file-the-harness-would-not-write/` | Partly fixed |
| `/stories/guessed-event-values/` | Partly fixed |
| `/stories/adrs-that-piled-up/` | Open |

**Front page** (AC26 to AC28).
Starlight's splash hero stays, with `Flight Recorder` as its `<h1>`, the tagline and the two actions, restyled by the stylesheet (larger title, orange primary button).
Below it, in `src/content/docs/index.mdx`, the sections are, in order:

1. `## At a glance`: `src/components/AtAGlance.astro`, which reads the `events` collection in the file's order (`inFileOrder`, as the timeline does) and shows a list of five number tiles linked to `/timeline/` (AC26; each tile's number and label are separated by a space in the markup, so it reads `237 events`), then a `<figure>`, "Every published event, one mark each, by delivery", with one row per delivery: its name linking to its section on the timeline, an inline `<svg>` with one `<rect>` per event coloured by kind, and `<n> events`, then the legend of the seven kinds (AC27).
   The `<svg>`s are `aria-hidden`, since each row's name and count, and the legend, say what they show; the marks' positions are SVG attributes, their colours come from the stylesheet through `data-kind`.
2. `## How the factory works`: the eight cards as today, numbered 01 to 08 by a CSS counter.
3. `## Stories`: the four cards as today, each now `src/components/StoryCard.astro`, which keeps the card's title, description and link and adds the story's status badge, read from the story's frontmatter, inside the link (AC28).
4. `## The record`: the timeline's and the answers' cards, as today.

**Concept pages.**
No markup change beyond the place and lede: the stylesheet gives the body a readable measure, the `In the record` lists the chip style for their event links, and Starlight's own `Steps`, `Aside` and previous and next links its accent.

**Stories.**
The place and status above the title, the lede below it; each friction note quoted from the log (a `<blockquote>`) is styled as a log entry, monospace on a tinted card with an orange left rule; the closing status `Aside` keeps its sentence.

**Timeline** (AC24, AC25).
Each event's row gains its kind badge (a dot in the kind's colour and its label) before its type, and `data-kind` on the row; a friction note's row gets an orange left rule and a tinted background, so notes stand out in 237 rows.
The time and type stay as the file holds them, in monospace; each event's data stays a list of key and value pairs, set in two compact columns.
Each table sits in a wrapper that scrolls sideways on a phone.

**Prepared answers** (AC24).
The `Written by a model` notice stays at the top; each answer is a card holding its `<h3>`, its text and its `Cites:` paragraph, whose links take the chip style; each went-well and cause item is a card, the cause's `<changes> changes, <events> events` set as two small badges; each retro change is a card with its counts as a row of small tiles and its table in the scrolling wrapper.

**Mocks.**
Rough wireframes, wide screen, dark theme; `◉` marks a link to the record (the orange chip), `▮` a mark in the trace, `[ ]` a button or badge, `nn` a number the build works out from the data.

The front page:

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ [FR] Flight Recorder              [ Search             ⌘K ]        GitHub   ◐ Auto │
├────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                    │
│    Flight Recorder                                          ← h1, large, bold      │
│    The factory built the thing that critiques the factory. Flight Recorder reads   │
│    the software factory's own event log, and the factory built Flight Recorder; …  │
│                                                                                    │
│    [ How the factory works → ]  (orange)     The timeline                          │
│                                                                                    │
│  At a glance ─────────────────────────────────────────────────────────────────     │
│    ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐           │
│    │ 5         │ │ 237       │ │ nn        │ │ 3         │ │ nn        │  ← tiles, │
│    │ deliveries│ │ events    │ │ review    │ │ escalat-  │ │ friction  │  each a   │
│    │           │ │           │ │ rounds    │ │ ions      │ │ notes     │  link     │
│    └───────────┘ └───────────┘ └───────────┘ └───────────┘ └───────────┘           │
│                                                                                    │
│    Every published event, one mark each, by delivery                               │
│    flight-ask      ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮      nn events  │
│    flight-retro    ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮                   nn events  │
│    flight-propose  ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮             nn events  │
│    front-door      ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮                nn events  │
│    curated-export  ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮                            nn events  │
│    ● Agent run ● Command ● Checks ● Review ● Owner ● Escalation ● Friction note    │
│      (blue)     (grey)    (green)  (violet) (yellow) (red)        (orange)         │
│                                                                                    │
│  How the factory works ───────────────────────────────────────────────────────     │
│    ┌ 01 ─────────────────────────────┐  ┌ 02 ─────────────────────────────┐        │
│    │ Stages and gates              → │  │ Builders and reviewers from     │        │
│    │ From spec to release, and where │  │ different vendors             → │        │
│    │ the owner decides.              │  │ One vendor's model builds; …    │        │
│    └─────────────────────────────────┘  └─────────────────────────────────┘        │
│    … 03 to 08, two per row                                                         │
│                                                                                    │
│  Stories ─────────────────────────────────────────────────────────────────────     │
│    ┌─────────────────────────────────┐  ┌─────────────────────────────────┐        │
│    │ [Fixed] (green)                 │  │ [Partly fixed] (amber)          │        │
│    │ The proposal that was built   → │  │ The file the harness would not  │        │
│    │ A note became a proposal, and   │  │ write                         → │        │
│    │ the proposal became a fix.      │  │ A spec asked for a file no …    │        │
│    └─────────────────────────────────┘  └─────────────────────────────────┘        │
│    [Partly fixed] Guessed event values   [Open] (red) ADRs that piled up           │
│                                                                                    │
│  The record ──────────────────────────────────────────────────────────────────     │
│    ┌ The timeline ─────────────────┐  ┌ Prepared answers ─────────────────┐        │
│    └───────────────────────────────┘  └───────────────────────────────────┘        │
└────────────────────────────────────────────────────────────────────────────────────┘
```

A concept page (the stories' layout is the same, with `Stories · n of 4` and the badge):

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ [FR] Flight Recorder              [ Search             ⌘K ]        GitHub   ◐ Auto │
├──────────────────────┬───────────────────────────────────────────┬─────────────────┤
│ How the factory works│  HOW THE FACTORY WORKS · 5 OF 8  (orange) │ On this page    │
│   Stages and gates   │                                           │   Overview      │
│   Builders and …     │  Escalations                       ← h1   │   In the record │
│   Acceptance tests … │  When a run stops and hands the decision  │                 │
│   Reviews that …     │  to the owner.            ← lede, muted   │                 │
│ ▌ Escalations        │                                           │                 │
│   The pull request … │  Some things an agent may not decide      │                 │
│   The event log      │  alone. When a run reaches one, it stops, │                 │
│   The evals          │  records an escalation, and waits …       │                 │
│ Stories              │   • the build has used all its attempts … │                 │
│   …                  │                                           │                 │
│ The record           │  In the record                     ← h2   │                 │
│   Timeline           │   • in flight-ask (pull request #2), the  │                 │
│   Prepared answers   │     review still blocked after            │                 │
│                      │     ◉ 3 review rounds, … the owner        │                 │
│                      │     ◉ allowed it past review …            │                 │
│                      │                                           │                 │
│                      │  [← Reviews that break …] [The pull … →]  │                 │
└──────────────────────┴───────────────────────────────────────────┴─────────────────┘
```

A story, the part that differs:

```
│  STORIES · 1 OF 4   [Fixed] (green)                          │
│  The proposal that was built                          ← h1   │
│  A friction note became a proposal to the factory, and the   │
│  factory built the fix.                      ← lede, muted   │
│                                                              │
│  The note                                             ← h2   │
│  During flight-ask, Flight Recorder's first delivery …       │
│  ┃ After the test agent hit a usage limit, orc said to run   │  ← the quoted note:
│  ┃ the same command again, but the rerun stopped on the …    │    monospace, tinted,
│                                                              │    orange rule
│  …                                                           │
│  ┌ ✓ Status ────────────────────────────────────────────┐    │
│  │ Fixed in the factory's change "an agent that stops   │    │
│  │ early keeps its work", its pull request #71.         │    │
│  └──────────────────────────────────────────────────────┘    │
```

The timeline:

```
├──────────────────────┬───────────────────────────────────────────┬─────────────────┤
│ …                    │  THE RECORD · 1 OF 2                      │ On this page    │
│ The record           │  Timeline                          ← h1   │   Overview      │
│ ▌ Timeline           │  Every published event of Flight          │ ▌ flight-ask    │
│   Prepared answers   │  Recorder's deliveries, grouped by …      │   flight-retro  │
│                      │  ┌ What cost_usd is ───────────────────┐  │   flight-propose│
│                      │  │ cost_usd is the harness's estimate …│  │   front-door    │
│                      │  └─────────────────────────────────────┘  │   curated-export│
│                      │  flight-ask                        ← h2   │                 │
│                      │  Pull request: https://github.com/…/2     │                 │
│                      │  Time            Type             Data    │                 │
│                      │  2026-11-22T21:  ● Agent run      agent   │                 │
│                      │  27:31+00:00     orc.agent.fini…  design  │                 │
│                      │                                   cost_usd│                 │
│                      │                                   1.199…  │                 │
│                      │ ┃2026-11-22T…    ● Friction note  note    │ ← friction row: │
│                      │ ┃                orc.friction.…   After … │   orange rule,  │
│                      │                                           │   tinted        │
│                      │  flight-retro                      ← h2   │                 │
└──────────────────────┴───────────────────────────────────────────┴─────────────────┘
```

The prepared answers, wide:

```
├──────────────────────┬───────────────────────────────────────────┬─────────────────┤
│ …                    │  THE RECORD · 2 OF 2                      │ On this page    │
│ The record           │  Prepared answers                  ← h1   │   Overview      │
│   Timeline           │  Five answers and a retro that a model    │ ▌ Answers       │
│ ▌ Prepared answers   │  wrote from the published data, …         │     Which change│
│                      │  ┌ Written by a model ─────────────────┐  │     took the …  │
│                      │  │ A model wrote these answers …       │  │     Which change│
│                      │  └─────────────────────────────────────┘  │     waited …    │
│                      │  Answers                           ← h2   │     How often … │
│                      │  ┌──────────────────────────────────────┐ │     What did …  │
│                      │  │ Which change took the most build     │ │     Which       │
│                      │  │ attempts, and what stopped it?  ← h3 │ │     friction …  │
│                      │  │ <the model's text, as today>         │ │   Retro         │
│                      │  │ Cites: ◉ 73c57c9e…  ◉ 2d8870ce…      │ │     What went   │
│                      │  └──────────────────────────────────────┘ │     well        │
│                      │  … four more answer cards                 │     Causes      │
│                      │  Retro                             ← h2   │     Each change │
│                      │  What went well / Causes: one card each,  │                 │
│                      │  causes with [n changes] [n events]       │                 │
│                      │  Each change: one card per change, counts │                 │
│                      │  as small tiles, then its table           │                 │
└──────────────────────┴───────────────────────────────────────────┴─────────────────┘
```

The prepared answers on a phone, where the `On this page` list is Starlight's drop-down under the header:

```
┌──────────────────────────────┐
│ ☰  Flight Recorder    🔍  ◐  │
├──────────────────────────────┤
│ On this page: Answers      ▾ │  ← stays at the top; opens the list of
├──────────────────────────────┤    subheadings
│ THE RECORD · 2 OF 2          │
│ Prepared answers             │
│ ┌──────────────────────────┐ │
│ │ Which change waited      │ │
│ │ longest on the owner …   │ │
│ │ <text>                   │ │
│ │ Cites: ◉ … ◉ …           │ │
│ └──────────────────────────┘ │
│ ┌ flight-ask ──────────────┐ │
│ │ [3 build attempts] …     │ │
│ │ Stop │ Minutes │ Ans… →  │ │  ← the table scrolls sideways
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

**Earlier criteria replaced: none.**
I checked each earlier acceptance test against this design; none needs to change, so no earlier test is corrected and every file in `acceptance/` other than the new one stays as it is.
What keeps them passing, which the build must hold to:

- AC2 and AC21: the sidebar keeps every link and label in the same order; the new `The record` group only wraps the last two; the front page keeps `Flight Recorder` as its `<h1>` and its links.
- AC3, AC8, AC15: each `<h1>` keeps its exact text; the place, badge and lede sit outside it.
- AC4 and AC5: `/timeline/` has no `<h2>` in `<main>` other than the five deliveries; each event keeps its `id`, time, type and data as text, with each key before its value, and the section still links to its pull request.
- AC12: the evals page's headings and lists are untouched.
- AC16 to AC20: on `/answers/`, a card wraps a whole answer (its `<h3>`, text and `Cites:` paragraph), never only its text, so between an `<h3>` and its `Cites:` paragraph there is still nothing but the text's `<p>`s and `<ul>`s; the `Cites:` paragraph stays a `<p>` starting `Cites:`; no heading is added under `Answers`, `Retro` or `Each change`; no link to `/timeline/` is added; each change keeps its table, its counts as label and number, and its notes as links.
- AC7, AC9, AC11, AC23: the new links to `/timeline/#<delivery>` land on the deliveries' `<h2>`s; nothing new links to GitHub; the not-found page keeps Starlight's hero.

**Files this change touches beyond the site's own.**
No package, lock file, CI, deploy, lint or type setting changes: `package.json`, `package-lock.json`, `tsconfig.json`, `Makefile`, `wrangler.json` and `.github/` stay as they are.
No earlier acceptance file changes; the tests go in a new `acceptance/design.test.mjs`, which imports the existing helpers (`site.mjs`, `visitor.mjs`, `html.mjs`, `events.mjs`, `expected.mjs`) unchanged.
The change edits `astro.config.mjs` (`customCss`, the `PageTitle` override, the `The record` group, and its header comment, which cites ADR 0001), `src/content.config.ts` (the stories' `status`), the four stories' frontmatter, `src/content/docs/index.mdx`, `src/pages/timeline.astro`, `src/pages/answers.astro`, `src/timeline.ts` and `tests/timeline.test.ts`; it adds `src/styles/site.css`, `src/components/PageTitle.astro`, `src/components/AtAGlance.astro`, `src/components/StoryCard.astro` and `tests/design_rules_test.py`, which `make test` already picks up and which fails when `src/` holds another CSS file or an `.astro` file holds `<style`, `<script` or a `style=` attribute (ADR 0004).
`AGENTS.md` replaces its rule "Starlight's own components and settings only: no CSS file, …" with ADR 0004's rule, and lists the new files in "Where things are".

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched and parsed as HTML text: `/`, the eight `/concepts/<slug>/`, the four `/stories/<slug>/`, `/timeline/`, `/answers/` and `/no-such-page` (AC24 to AC29, AC32).
- Starlight's markup as the seams for its features: the `On this page` `<nav>` outside `<main>` (AC24), and the `site-search`, `starlight-theme-select` and `starlight-menu-button` elements and the `Skip to content` link (AC32).
- `data/events.jsonl` read with `readEvents()` from `acceptance/events.mjs`, for the expected counts, kinds and orders (AC25 to AC27); the table of kinds above as the expected labels and keys.
- Every HTML file and CSS file in `dist/` after `make build`, read from disk (`builtPages()` for the pages) (AC30, and AC31's second half).
- `src/styles/site.css` read as text: the value of `--sl-color-accent-high` in its `:root` block and its `:root[data-theme='light']` block (AC31).

## Out of scope

- Any change to the content: the pages' wording, the data files, the answers, the timeline's values.
- A logo image, a custom domain, font files, or a non-system font.
- Splitting `/answers/` or `/timeline/` into several pages, filtering or searching the timeline, or charts beyond the front page's trace.
- Any JavaScript of the site's own, a UI framework, a CSS framework, or a new package.
- The static-site baseline items left out by the first spec's Q3 (a PWA, HTML and CSS validation, an automated accessibility audit, Lighthouse, a content security policy).
- Browser-driven tests of the phone layout, keyboard use or rendered colours: you check those on the preview.
- Editing ADR 0001, as you asked.

## Assumptions

- "This page" is `/answers/`, and its missing "subheadings in the menu" is the `On this page` list, as you confirmed (Q2); `/timeline/` has the same gap, so it gets the same fix.
- The mocks are text wireframes inside this spec, since the spec is the only file of this change I may write besides the architecture document and ADRs; the real look is on this change's preview before you accept it.
- ADR 0004 restates all of ADR 0001's decisions with the one that changes, so 0001 is superseded whole; 0001's status line is left as it is, as you asked not to edit it, and 0004's `Supersedes: 0001` is the link between them.
- The site's own components hold no `<style>` and no `<script>`, so "one stylesheet" means all of the site's CSS is in `src/styles/site.css`, and the site ships no JavaScript of its own.
- The accent and kind colours are the ones you approved (Q1); the contrast figures in the Approach are my own reckoning, since I run no programs, and AC31 checks the accent text colour in both themes; the kind colours are only used for marks and dots beside a text label, so they carry no text contrast requirement.
- The front page's five numbers are the ones a visitor can check against the timeline: deliveries, events, review rounds (spec and code reviews recorded), escalations and friction notes; I left out cost, since the data's `cost_usd` is an estimate the site has to explain wherever it shows it.
- The sidebar's last two links are grouped as `The record`, the name of the front page's section for them.
- The place line above a title is worked out from Starlight's sidebar for the page, so it follows `astro.config.mjs` rather than a second list.
- A story's status is a frontmatter field, so the story page and its front-page card read the same value.
- The lede is each page's existing `description`, which is today only in its metadata; it is shown, not rewritten.
- Starlight's element names (`site-search`, `starlight-theme-select`, `starlight-menu-button`), the `headings` prop of `StarlightPage`, `docsSchema({ extend })`, the `PageTitle` override and `Astro.locals.starlightRoute` are as I know Starlight; I could not check them against the pinned 0.43.2, and if one differs the test agent reads the built pages for the real name and the seam stays the same feature.
- Tests read served HTML with `fetch`, as the earlier specs decided, rather than driving a browser (a browser driver would be a new package); this departs from the UI standard's Playwright rule for the same reason as before.

## Later

- A logo or wordmark in the header, if you want one.
- An `On this page` depth of four on `/answers/`, listing the five retro changes, if the list proves too short.
- A per-delivery summary on the timeline (its number of events, reviews and escalations), reusing `recordCounts`.
- The static-site baseline items, each as its own change with its package named for your agreement.
