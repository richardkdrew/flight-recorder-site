---
title: Front door and map
status: approved
size: full
criteria:
  - id: AC64
    kind: new
    text: "Each of these 17 pages answers 200 and has a sidebar (a `<nav>` outside `<main>`) in which, read in document order, the group labels and the links to these pages come in exactly this order: `See it run`, `/live/`, `/timeline/`, `How it works`, `/architecture/`, `/concepts/stages-and-gates/`, `/concepts/different-vendors/`, `/concepts/frozen-tests/`, `/concepts/breaking-reviews/`, `/concepts/escalations/`, `/concepts/pull-request-record/`, `/concepts/event-log/`, `/concepts/evals/`, `What happened`, `/stories/the-proposal-that-was-built/`, `/stories/the-file-the-harness-would-not-write/`, `/stories/guessed-event-values/`, `/stories/adrs-that-piled-up/`, `/answers/`, `What it costs`, `/live/paid-for/`."
  - id: AC65
    kind: new
    text: "Each of AC64's 17 pages shows, inside `<main>` before its `<h1>`, its group's label and its place in that group as `<n> of <count>`, numbered in AC64's order (so `/live/` shows `See it run` and `1 of 2`, `/timeline/` `See it run` and `2 of 2`, `/architecture/` `How it works` and `1 of 9`, `/concepts/evals/` `How it works` and `9 of 9`, `/answers/` `What happened` and `5 of 5`, and `/live/paid-for/` `What it costs` and `1 of 1`); and the first element after its `<h1>` is a `<p>` whose text is the `content` of the page's `<meta name=\"description\">`."
  - id: AC66
    kind: new
    text: "`/architecture/` answers 200 with `Architecture` as its `<h1>`, and inside its `<main>` a `<figure>` holds exactly one `<svg>` written into the page, whose text, whitespace collapsed, holds each of the 13 names in the Approach's table of parts and the arrow label `approve · judge · release`, and whose `<a>` elements are exactly one for each part the table gives an address, each holding that part's name and linking to that address; the front page's `Architecture` section holds a `<figure>` with the same `<svg>` names and links."
  - id: AC67
    kind: new
    text: "In the architecture `<figure>` on `/architecture/` and on `/`, outside the `<svg>`, an `<ol>` names each of the 13 parts and links each part the table gives an address to that address, and one of its items holds the words `approve`, `judge` and `release`, and one holds `AI Gateway` and `Cloudflare`; and the `<svg>` has a `<title>`, holds no `<image>`, `<foreignObject>`, `<script>` or `<style>` element, no `href` or `xlink:href` that is not a path on the site or a `#` fragment, and no `fill`, `stroke`, `color` or `style` attribute."
  - id: AC73
    kind: new
    text: "In the `<svg>` of the architecture `<figure>` on `/architecture/` and on `/`, the elements with a `data-from` attribute are exactly the 14 arrows of the Approach's table of arrows, each once and in any order: each has a `data-from` and a `data-to` that are its two parts' names exactly as the table of parts writes them, and its text, whitespace collapsed, is exactly its label; so among them are `orc` to `The owner` labelled `approve · judge · release` and `This site` to `AI Gateway` labelled `live questions`."
  - id: AC68
    kind: new
    text: "On `/`, the text from the end of the `<h1>` `Flight Recorder` to the start of the first `<h2>`, whitespace collapsed, is exactly `A software factory of AI agents that turns approved specs into merged pull requests, records every step, and built Flight Recorder to read that record back. Ask a live question See how it works`, and the only links there are, in order, `Ask a live question` to `/live/` and `See how it works` to `/architecture/`."
  - id: AC69
    kind: new
    text: "The `<h2>`s of `/` are exactly, in order, `At a glance`, `Architecture` and `Explore`; the page holds exactly one list of the record's numbers (AC26's) and one trace `<figure>` (AC27's), both in `At a glance`, and exactly one architecture `<figure>` (AC66's), in `Architecture`."
  - id: AC70
    kind: new
    text: "Under the front page's `<h2>` `Explore` are four cards, each an element holding one `<h3>`, whose `<h3>`s read, in order, `See it run`, `How it works`, `What happened` and `What it costs`; each card links to exactly the pages of its group in AC64, in AC64's order, each link's text holding that page's label in the sidebar; and every link under `Explore` is one of these."
  - id: AC71
    kind: new
    text: "On `/`, the text inside `<main>` outside the `At a glance` section holds no digit; and on `/architecture/`, the text inside `<main>` after the `<h1>` holds no digit."
  - id: AC72
    kind: existing
    text: "`/architecture/` and `/` still have Starlight's search (a `site-search` element), its theme selector (a `starlight-theme-select` whose `<select>` offers `Dark`, `Light` and `Auto`) and a `Skip to content` link to `#_top` where an `<h1>` has the `id` `_top`, and `/architecture/` has Starlight's menu button, as AC32 checks for the other pages; and the front page still holds AC26's five numbers and AC27's trace and legend, and each story's front-page link its status label (AC28, AC44)."
questions:
  - id: Q1
    question: "The type scale below keeps the system's fonts, as ADR 0004 has them, with every number in tabular figures. A self-hosted typeface for headings and figures (a grotesque such as Inter, served from the site) would give the site a face of its own, at the cost of a font file on every page and a new ADR superseding ADR 0004's \"fonts are the system's\". Keep the system's fonts?"
    recommendation: "Yes: the scale, weights and tabular figures give the look most of its character, the pages stay light, nothing changes in ADR 0004, and a typeface can be its own change later if the preview reads too plain."
    answer: "Take the recommendation: keep the system's fonts."
  - id: Q2
    question: "On the front page, should each of the four group cards list its pages as links (stories with their status badge), or be one link to its group's first page with a one-line summary?"
    recommendation: "List the pages: every page stays one click from the front door, the stories keep their status on the front page, and no earlier test changes for it; the one-link card is shorter, but it would replace parts of AC2, AC21, AC28 and AC44 and hide the stories behind a click."
    answer: "Take the recommendation: each group card lists its pages as links, stories with their status badge."
  - id: Q3
    question: "In the architecture diagram, should each part carry the colour of the kind of event it writes (the owner yellow, the builders blue, the reviewers violet, GitHub and CI green), with the path a change takes drawn in orange, or should the diagram be grey with only the orange path?"
    recommendation: "The kind colours: the diagram then reads with the trace and the timeline above and below it, a visitor learns the legend once, and each colour sits beside its part's name, so colour is never the only signal."
    answer: "Take the kind colours for the parts, with one change: the path a change takes and the path of the record are heavier lines in the text colour, not orange, and orc, the event log, the export and this site are not drawn in the accent either. On the site, orange is for actions only, so nothing in the diagram can be read as a friction note. One addition: an arrow from orc back to the owner, labelled \"approve · judge · release\", so the owner's decisions at the gates are visible in the picture; and the same step in \"The diagram in words\"."
---

# Front door and map

## What

The first change of the design overhaul, which sets the look the later changes follow.
The menu is grouped by what a visitor wants to do (See it run, How it works, What happened, What it costs), and every page that exists today stays in it.
The front page becomes short: one sentence, two actions, the record's numbers as figures, the trace of every event, the architecture diagram, and one card per menu group.
A new Architecture page, first in How it works, holds one diagram of the whole system, each part linking to its concept page.
The shared look (a type scale, a spacing scale, and numbers shown as figures or tables) is recorded in `docs/ARCHITECTURE.md` for the later changes.

## Approach

**What stays** (ADR 0004 as ADR 0005 leaves it).
Starlight, one stylesheet, `src/styles/site.css`, and Astro components of the site's own with no `<style>`, no `style` attribute and no `<script>`; no new package, no font file, nothing loaded from another address.
The event kind colours, the trace, the event chips, the citations' links to events, the timeline, the stories, the light and dark themes and the 4.5:1 contrast rule stay as they are.
The diagram is inline SVG drawn by an Astro component, coloured by the stylesheet, so it needs nothing ADR 0004 does not already allow; no ADR is needed (see Assumptions).
This is the lightest way to meet the request: a module for the menu, two components, one page, and new tokens in the stylesheet.

**The menu** (AC64, AC65).
A new `src/menu.mjs` exports the four groups, each with its label, a one-line description for the front page's card, and its items in Starlight's sidebar form; `astro.config.mjs` builds Starlight's `sidebar` from it, and the front page's cards read it, so the menu is written once.

| Group | Pages, in order | Card's line |
|---|---|---|
| See it run | Live questions (`/live/`), Timeline (`/timeline/`) | Ask the record a question, or read every event as it happened. |
| How it works | Architecture (`/architecture/`), then the eight concept pages in AC2's order | The whole system in one picture, then each idea it rests on. |
| What happened | The four stories in AC2's order, then Prepared answers (`/answers/`) | Problems the factory found in itself, and answers a model wrote from the record. |
| What it costs | How live questions are paid for (`/live/paid-for/`) | How live questions are paid for, and what they have cost so far. |

`src/components/PageTitle.astro` keeps working out each page's group and place from Starlight's sidebar, so the place line follows the new groups with no change of its own (AC65); its check that a story has a status now picks out a story by its id starting `stories/`, not by its group's label, which is now `What happened`.
Starlight's previous and next links follow the new order.

**The Architecture page** (AC66, AC67, AC73).
`src/content/docs/architecture.mdx`, at `/architecture/`, titled `Architecture`, with the description `Every part of the factory and of this site, and how a change moves between them.`, which the place line and lede show as on every other page.
It holds the diagram, `src/components/ArchitectureDiagram.astro`, and nothing more: the diagram's text version is the page's text.
The front page uses the same component.

The table of parts, each with the text the diagram shows and the page it links to:

| Part | Colour bar (Q3) | Links to |
|---|---|---|
| `The owner` | `owner` | `/concepts/stages-and-gates/` |
| `The concierge` | `command` | none |
| `orc` | the text colour | `/concepts/escalations/` |
| `Design agent` | `agent` | `/concepts/different-vendors/` |
| `Test agent` | `agent` | `/concepts/frozen-tests/` |
| `Engineering agent` | `agent` | `/concepts/different-vendors/` |
| `Spec review agent` | `review` | `/concepts/different-vendors/` |
| `Code review agent` | `review` | `/concepts/breaking-reviews/` |
| `GitHub pull request and CI` | `checks` | `/concepts/pull-request-record/` |
| `Event log` | the text colour | `/concepts/event-log/` |
| `Flight Recorder export` | the text colour | `/concepts/event-log/` |
| `This site` | the text colour | none |
| `AI Gateway` | `other` | none |

A part with a kind carries that kind's colour (`data-kind`), the same colour the trace, the timeline and the legend give it; orc, the event log, the export and this site write or carry every kind, so they take the text colour, as the two paths through them do.
Nothing in the diagram is orange, the accent or the friction note's kind colour (Q3).

How it is drawn:

- One `<svg>` with a `viewBox` about the content column's width (about 720 by 440 units), so its labels render near the type scale's sizes on a wide screen; the parts' positions are constants in the component, written as SVG attributes.
- Six frames, labelled in small capitals: `You` (the owner above the concierge), `The factory` (orc, then two lanes of agents: `Builders` with the design, test and engineering agents, and `Reviewers · a different vendor` with the spec review and code review agents), `GitHub` (the pull request and CI), `The record` (the event log, then Flight Recorder's export), `This site` (this site, with `timeline · stories · answers · live questions` beneath its name) and `Cloudflare` (AI Gateway, Cloudflare's own service, outside this site's frame, with the `live questions` arrow crossing from one frame to the other).
- Each part is a card like the site's other cards: the page's panel colour, a thin grey border, rounded corners, and a bar down its left edge in the colour the table gives it; its name in the text colour at `--fr-text-sm`, bold; a muted line beneath it where it helps (`runs orc`, `runs the stages`, `writes the spec`, ...).
- Arrows: thin grey lines with small heads; the path a change takes (owner, concierge, orc, the builders, the pull request) and the path of the record (orc, event log, export, this site) are heavier lines, about twice as thick, in the text colour, so they stand out from the grey arrows by weight and contrast, not by hue (Q3).
- An arrow from orc back to the owner, a thin grey line like the others, labelled `approve · judge · release`: the owner's decisions at the gates, drawn in the picture as well as in its text version.
- Arrow labels are short, in `--fr-text-xs`, muted, as the table of arrows gives them.
- Each arrow is one element, a `<g class="fr-arch-arrow">` with `aria-hidden="true"`, whose `data-from` and `data-to` attributes name the two parts it joins, exactly as the table of parts writes them, and which holds its line, its head and a `<text>` with its label; no other element in the `<svg>` has a `data-from` (AC73).

  The table of arrows, every arrow the diagram draws:

  | From | To | Label | Line |
  |---|---|---|---|
  | `The owner` | `The concierge` | `asks` | heavier: the path of a change |
  | `The concierge` | `orc` | `runs` | heavier: the path of a change |
  | `orc` | `Design agent` | `starts` | heavier: the path of a change |
  | `Design agent` | `Test agent` | `spec` | heavier: the path of a change |
  | `Test agent` | `Engineering agent` | `tests` | heavier: the path of a change |
  | `Engineering agent` | `GitHub pull request and CI` | `opens` | heavier: the path of a change |
  | `Spec review agent` | `Design agent` | `reviews` | thin: a review |
  | `Code review agent` | `Engineering agent` | `reviews` | thin: a review |
  | `GitHub pull request and CI` | `orc` | `checks` | thin: the checks orc reads |
  | `orc` | `Event log` | `every step` | heavier: the path of the record |
  | `Event log` | `Flight Recorder export` | `exports` | heavier: the path of the record |
  | `Flight Recorder export` | `This site` | `built from` | heavier: the path of the record |
  | `This site` | `AI Gateway` | `live questions` | thin: crosses from `This site` to `Cloudflare` |
  | `orc` | `The owner` | `approve · judge · release` | thin: the owner's decisions at the gates |

- Each linked part is an SVG `<a>` around its card, with the site's visible focus ring and a hover that lifts its border to the text colour; decorative frames and arrows are `aria-hidden="true"`.
- No colour is an attribute: every fill and stroke comes from the stylesheet through the diagram's `fr-arch` classes and `data-kind`, so the diagram follows the theme.
- On a screen narrower than 40rem, the figure keeps a minimum width and scrolls sideways, as the tables do; the text version below it reflows.
- The `<figure>` holds, after the `<svg>`, its text version: a `<details>` `The diagram in words` (open on `/architecture/`, closed on the front page) holding an `<ol>`, one item per step of the flow, naming each part with its links: the owner asks the concierge, which runs orc; orc runs each change through its stages; orc stops at each gate for the owner to approve the spec, judge the preview and release the change (`approve · judge · release`), and when a run needs the owner's decision; the builders write the spec, the tests and the code; the reviewers, from a different vendor, review the spec and the code; each change is one GitHub pull request whose CI checks orc reads; orc writes every step to the event log; Flight Recorder exports its own events once the owner approves them; this site is built from that export; and the site's live questions reach the model through AI Gateway, a Cloudflare service outside the site.

**The front page** (AC68 to AC71).
`src/content/docs/index.mdx` keeps Starlight's splash template and its `Flight Recorder` `<h1>`.
Its tagline becomes one sentence, `A software factory of AI agents that turns approved specs into merged pull requests, records every step, and built Flight Recorder to read that record back.`, and its actions become `Ask a live question` (`/live/`, primary, orange) then `See how it works` (`/architecture/`, secondary, outlined).
The three paragraphs of prose under the hero, and the `How the factory works`, `Stories` and `The record` sections, are removed; their links live on in the cards.
Then, in order:

1. `## At a glance`: `src/components/AtAGlance.astro` as it is, the record's five numbers, now shown as figures (below), then the trace and its legend, unchanged.
2. `## Architecture`: the diagram, as on `/architecture/`.
3. `## Explore`: a new `src/components/MenuCards.astro`, one card per group of `src/menu.mjs`, each with the group's label as an `<h3>`, its line, and its pages as a list of links, each a story's link holding its status badge, as `StoryCard.astro` does today (Q2); `StoryCard.astro` is removed if nothing else uses it.

**The look** (recorded in `docs/ARCHITECTURE.md`, "The look"; follows the UI standard: tokens as CSS custom properties, the lightest option, WCAG AA).

- **Type scale**, about 1.25 apart, as new tokens in `:root`; Starlight's heading sizes (`--sl-text-h1` to `--sl-text-h4`) are set from it, so every page's headings follow it:

  | Token | Size | Used for |
  |---|---|---|
  | `--fr-text-xs` | 0.8125rem | labels: the place line, a figure's label, the legend, badges, chips, the diagram's arrow labels |
  | `--fr-text-sm` | 0.875rem | captions, tables, card lines, the diagram's part names |
  | `--fr-text-base` | 1rem | body text |
  | `--fr-text-lg` | 1.25rem | ledes, the hero's sentence, card titles, `<h3>` |
  | `--fr-text-xl` | 1.5625rem | `<h2>` |
  | `--fr-text-2xl` | 2rem | `<h1>` on every page but the front page |
  | `--fr-text-figure` | 2.5rem | figures |
  | `--fr-text-display` | `clamp(2.5rem, 6vw, 4rem)` | the front page's `<h1>` |

  Headings and figures at weight 700, labels at 600 in small capitals with wide tracking (the place line's style today); the system's fonts (Q1).
- **Spacing scale**: today's `--fr-space-3xs` to `--fr-space-xl` (0.125, 0.25, 0.5, 0.75, 1, 1.5 and 2.5rem) plus `--fr-space-2xl` (4rem), the gap between the front page's sections; a heading sits `--fr-space-sm` above its content, cards are padded `--fr-space-md` by `--fr-space-lg`, and items in a row are `--fr-space-xs` or `--fr-space-sm` apart.
- **Numbers are figures or tables**: a number a visitor should take in is a figure (the number large, in tabular numerals, at `--fr-text-figure`, its label beneath in `--fr-text-xs` small capitals, muted) or a cell of a table, never inside a sentence; ids, times, versions, names, quoted data, the model's text and a page's place (`1 of 9`) are not figures.
  The front page and `/architecture/` follow it now (AC71); the other pages as the later changes restyle them.
- **The front page's figures**: the five tiles become a row of figures with no card around each, divided by thin vertical rules, like a panel of read-outs; on a phone they wrap two or three to a row.
  Their markup does not change (AC26 still reads `353 events`), only the stylesheet.
- **Orange is for actions only** (Q3): the buttons, and links' focus and hover where the site already colours them; the friction note's kind keeps its own orange in the trace, the timeline and the legend, so nothing else new is drawn in orange, no frame, path, rule, bar or decoration, and nothing can be read as a friction note.
  The front page and `/architecture/` follow it now; the other pages' non-action orange (such as the notices' border) is left to the changes that restyle them, and the event chips stay as they are.
- **Cards** keep today's style, with no orange; the group cards have no top rule, their `<h3>` carries them.
- `tests/design_rules_test.py` gains three checks, run by `make test`: every `font-size` in `src/styles/site.css` outside its `:root` blocks is a `var(--fr-text-…)` token or `inherit`; every `margin`, `padding` and `gap` value (and their `-block`, `-inline` and side forms) is made of `var(--fr-space-…)` tokens, `0` or `auto`; and no rule whose selector names a class starting `fr-arch` (the diagram) or `fr-menu-card` (the group cards) uses `--fr-accent`, `--sl-color-accent`, `--sl-color-text-accent` or `--fr-kind-friction`.
  Existing rules move to the nearest token; apart from the headings, no page other than the front page is meant to look different.

**Mocks.**
Rough wireframes, wide screen, dark theme; `nn` is a number the build works out from the data, `▮` a mark in the trace, `▌` a part's colour bar.

The front page:

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ [FR] Flight Recorder              [ Search             ⌘K ]        GitHub   ◐ Auto │
├────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                    │
│   Flight Recorder                                        ← display size, 700        │
│   A software factory of AI agents that turns approved specs into merged pull       │
│   requests, records every step, and built Flight Recorder to read that record      │
│   back.                                                  ← --fr-text-lg, muted      │
│   [ Ask a live question → ] (orange)   [ See how it works ] (outlined)             │
│                                                                                    │
│   At a glance                                                                      │
│     nn      │  353     │  nn       │  nn         │  nn                              │
│   DELIVERIES│  EVENTS  │  REVIEW   │  ESCALATIONS│  FRICTION        ← figures,      │
│             │          │  ROUNDS   │             │  NOTES             each a link   │
│                                                                                    │
│   Every published event, one mark each, by delivery                                │
│   flight-ask        ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮      nn events     │
│   …  one row per delivery, as today                                                │
│   ● Agent run ● Command ● Checks ● Review ● Owner ● Escalation ● Friction note     │
│                                                                                    │
│   Architecture                                                                     │
│   ┌ the diagram, the full column wide (below) ───────────────────────────────┐     │
│   └──────────────────────────────────────────────────────────────────────────┘     │
│   ▸ The diagram in words                                  ← folded <details>        │
│                                                                                    │
│   Explore                                                                          │
│   ┌──────────────────────────────────┐  ┌──────────────────────────────────┐       │
│   │ See it run          ← <h3>, lg   │  │ How it works                     │       │
│   │ Ask the record a question, or    │  │ The whole system in one          │       │
│   │ read every event as it happened. │  │ picture, then each idea …        │       │
│   │ · Live questions                 │  │ · Architecture                   │       │
│   │ · Timeline                       │  │ · Stages and gates               │       │
│   └──────────────────────────────────┘  │ · … the other seven              │       │
│   ┌──────────────────────────────────┐  └──────────────────────────────────┘       │
│   │ What happened                    │  ┌──────────────────────────────────┐       │
│   │ Problems the factory found …     │  │ What it costs                    │       │
│   │ · [Fixed] The proposal that …    │  │ How live questions are paid …    │       │
│   │ · [Fixed] … three more stories   │  │ · How live questions are paid    │       │
│   │ · Prepared answers               │  │   for                            │       │
│   └──────────────────────────────────┘  └──────────────────────────────────┘       │
│                                  ← today's cards: panel colour, thin grey border,  │
│                                    no orange                                       │
└────────────────────────────────────────────────────────────────────────────────────┘
```

The diagram (heavier lines in the text colour `━━▶` for the path of a change and the path of the record, thin grey lines `──▶` for the rest; nothing orange; each arrow is a row of the table of arrows):

```
┌ YOU ─────────────┐  ┌ THE FACTORY ─────────────────────────────────────────────────────────────┐       ┌ GITHUB ────────────┐
│ ▌The owner ◀─────┼──┼───────────┐ approve · judge · release                                    │       │                    │
│     ┃            │  │           │       ┌ BUILDERS ────────────────────────────────────────┐   │       │                    │
│     ┃ asks       │  │           │ starts│                                                  │   │ opens │                    │
│ ▌The concierge ━━┿━━┿━ runs ━━▶▌orc ━━━━┿▶▌Design ━ spec ━▶ ▌Test ━ tests ━▶ ▌Engineering ━┿━━━┿━━━━━━━┿▶▌GitHub pull       │
│  runs orc        │  │ runs the  ┃ ▲     │  agent             agent            agent        │   │       │ request and CI     │
│                  │  │   stages  ┃ │     └───▲───────────────────────────────────▲──────────┘   │       │       │            │
└──────────────────┘  │           ┃ │         │ reviews                           │ reviews      │       │       │            │
                      │           ┃ │     ┌───┼─ REVIEWERS · A DIFFERENT VENDOR ──┼──────────┐   │       │       │            │
                      │           ┃ │     │ ▌Spec review agent            ▌Code review agent │   │       │       │            │
                      │           ┃ │     └──────────────────────────────────────────────────┘   │       │       │            │
                      │           ┃ └────────────────────── checks ──────────────────────────────┼───────┼───────┘            │
                      └───────────┃──────────────────────────────────────────────────────────────┘       └────────────────────┘
                                  ┃ every step
              ┌ THE RECORD ───────▼────────────┐
              │               ▌Event log       │
              │                   ┃ exports    │                ┌ THIS SITE ───────────────────┐  ┌ CLOUDFLARE ─┐
              │                   ▼            │                │                              │  │             │
              │               ▌Flight Recorder━┿━━ built from ━━┿▶▌This site ─ live questions ─┼──┼▶▌AI Gateway │
              │                export          │                │  timeline · stories          │  └─────────────┘
              └────────────────────────────────┘                │  answers · live questions    │
                                                                └──────────────────────────────┘
```

The owner's bar is yellow, the concierge's grey, the builders' blue, the reviewers' violet, GitHub's green and AI Gateway's dark grey, their kinds' colours; orc's, the event log's, the export's and this site's bars are the text colour.
The arrow from orc to the owner, `approve · judge · release`, is a thin grey line like the others, its label in the same small muted type.
AI Gateway sits in a frame of its own, `Cloudflare`, outside `This site`, and the thin `live questions` arrow crosses from one frame to the other: the site does not own AI Gateway, it sends its live questions through it.

The Architecture page: the place line `HOW IT WORKS · 1 OF 9`, the `<h1>` `Architecture`, the lede, the diagram, and `The diagram in words` open beneath it; Starlight's sidebar on the left with the four groups, and its previous and next links (`Timeline`, `Stages and gates`) at the foot.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC2 | the sidebar's order (its test "every concept page, story and the timeline has a sidebar linking to all of them in the Approach's order"); the front page's `<h1>` and its links to every concept page, story and `/timeline/` still hold | AC64 |
| AC29 | each page's group label and place (`How the factory works`, `Stories`, `The record`); the lede still holds, and is part of AC65 | AC65 |
| AC59 | the places of `/live/` and `/live/paid-for/` (`Live questions`, `1 of 2` and `2 of 2`); their titles, sentences, form and links, and the answers page's notice, still hold | AC65 |

AC21 still holds: `Prepared answers` stays after `/timeline/` in the sidebar, and the front page still links to `/answers/`.
AC26, AC27, AC28 and AC44 still hold on the new front page (AC72).
The earlier acceptance files this changes are `acceptance/pages.test.mjs` (AC2's sidebar-order test removed), `acceptance/design.test.mjs` (AC29's tests removed, since AC65 covers every page they checked), `acceptance/live-pages.test.mjs` (AC59's place test removed) and `acceptance/expected.mjs`, which may gain the new menu as a new export; its existing exports stay as they are, since AC21's test reads `sidebar`.
The new tests go in a new `acceptance/front-door.test.mjs`.

**Files this change touches beyond the pages and components.**
`astro.config.mjs` (the sidebar from `src/menu.mjs`, and its header comment), `src/styles/site.css`, and `tests/design_rules_test.py` (the three checks above).
No package, lock file, CI, deploy, lint or type setting changes: `package.json`, `package-lock.json`, `tsconfig.json`, `Makefile`, `wrangler.json` and `.github/` stay as they are.
`AGENTS.md` is updated by the build: the new files in "Where things are", and rules for the menu module, the type and spacing tokens, numbers as figures, and orange for actions only.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched and parsed with `visitor()` from `acceptance/visitor.mjs`: `/`, `/architecture/`, and AC64's other pages (AC64 to AC73).
- Starlight's sidebar `<nav>` outside `<main>`, read in document order for its group labels and links (AC64); the text inside `<main>` before and after the `<h1>` (AC65, AC68, AC71).
- The `<figure>` holding an `<svg>` with a `<title>` under `/architecture/`'s `<main>` and the front page's `Architecture` section, with its `<svg>`'s text, `<a>` elements and attributes, and its `<ol>` (AC66, AC67); the elements in that `<svg>` with a `data-from` attribute, each with its `data-from`, `data-to` and text (AC73).
- The front page's `<h2>`s and the elements between them (AC69, AC70); AC26's list and AC27's figure as `acceptance/design.test.mjs` finds them (AC69, AC72).
- `dist/architecture/index.html` after `make build`, which AC60's test already covers with every other page.

## Out of scope

- How answers read, live and prepared: their citations, and progress while a question runs.
- The paid-for page's numbers as figures.
- Restyling the concept pages and the stories, and applying the numbers rule to them, beyond the headings' sizes from the type scale.
- Any change to the data, the answers, the timeline's content, the live routes or the Worker.
- A font file, a logo, a new package, or any script on the front page or `/architecture/`.
- Browser-driven tests of the look, the diagram's layout or the phone width: you judge those on the preview.

## Assumptions

- No new ADR, as you confirmed: the type and spacing scales are tokens in the one stylesheet and the diagram is an Astro component with no style or script, all of which ADR 0004 already allows, and the system's fonts stay (Q1), so nothing in it is superseded; the look is recorded in `docs/ARCHITECTURE.md` and `AGENTS.md`.
- I read your rule that orange is for actions only as holding for everything this change draws: the diagram, its arrows, the group cards (whose orange top rule I removed) and the front page's figures; the buttons and the site's link focus and hover stay orange, and the friction note's kind keeps its orange in the trace and the legend. The other pages' non-action orange is under Later, since restyling them is out of scope.
- The orc-to-owner arrow is a thin grey line, not a heavy one, since it is neither the path of a change nor of the record; its label makes it visible. The owner's card loses its muted line (`approves, accepts, releases`), which the arrow now says.
- The diagram's no-orange rule is checked in `tests/design_rules_test.py` by the classes `fr-arch…` and `fr-menu-card…`, the names the build gives the diagram's and the group cards' elements; the criteria cannot check a colour, since the tests read HTML.
- The front page keeps `Flight Recorder` as its `<h1>` (AC2), with the factory in the one sentence beneath it; the sentence is my wording, a one-line correction.
- The group cards' lines, the Architecture page's description, the diagram's sub-labels and arrow labels, and the text version's wording are mine; the part names, their links and the arrows (from, to and label) are checked.
- The table of arrows follows your list: the path of a change runs through the builders in the order they work (`starts`, `spec`, `tests`, `opens`), so each arrow joins two named parts rather than a lane; each reviewer's arrow points at the builder whose work it reviews; and the `checks` arrow runs from the pull request back to orc, which reads them. The labels `starts`, `spec`, `tests` and `reviews` are new, since every arrow now has one.
- The arrows' attributes are `data-from` and `data-to`, which name parts and carry no colour, so they sit within AC67's rule on attributes.
- The front page's section headings are `At a glance` (kept, so AC26 and AC27 hold unchanged), `Architecture` and `Explore`.
- The parts' links are my mapping of each part to the nearest concept page: the owner to Stages and gates (where the owner decides), orc to Escalations (orc stops a run for the owner), the design, engineering and spec review agents to Builders and reviewers from different vendors, the test agent to Acceptance tests frozen before the build, the code review agent to Reviews that break the code on purpose, GitHub to The pull request as the record, and the event log and the export to The event log. The concierge, this site and AI Gateway have no concept page, so no link. The evals have no part.
- Both reviewers, not only code review, are shown as from a different vendor, as `/concepts/different-vendors/` says of the published data; the lanes name no vendor, since the vendors can change.
- The diagram's links stay focusable and its frames and arrows are hidden from screen readers, so a keyboard user can use the picture and a screen reader hears the part names; the text version in the figure carries how the parts connect.
- The Architecture page holds only the diagram and its text version; anything longer would repeat the concept pages.
- `src/menu.mjs` is plain JavaScript, since `astro.config.mjs` imports it; it holds data only.
- The headings on every page take the new scale through Starlight's heading tokens, the one visible change to the concept pages and stories; I judged that part of a shared type scale rather than a restyle.
- Starlight puts the splash hero inside `<main>`, and the sidebar's group labels in its `<nav>` as text, as in Starlight 0.43.2 as I know it; if either differs, the test agent reads the built pages, and the criteria's "before the first `<h2>`" and "in document order" still hold.
- Tests read served HTML with `fetch`, as the earlier specs decided, rather than driving a browser.

## Later

- How answers read, live and prepared: citations, and progress while a question runs.
- The paid-for page as figures.
- Restyling the concept pages and the stories in the shared look, with their numbers as figures or tables.
- A check that no page's prose holds a number outside a figure or table, once every page follows the rule.
- Orange for actions only on the other pages, such as the notices' border, as those pages are restyled; the event chips, which you asked to keep, would need your say.
- A typeface of the site's own, if the preview reads too plain with the system's fonts.
