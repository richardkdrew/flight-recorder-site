---
title: The Orc Factory first
status: approved
size: full
criteria:
  - id: AC98
    kind: new
    text: "On `/`, the text from the end of the `<h1>` `Flight Recorder` to the start of the first `<h2>`, whitespace collapsed and curly quotes made straight, is exactly the Approach's front-page text (from `The Orc Factory is an agent orchestration factory` to `Ask about a real build How the factory works`), and its links are exactly, in order: `The Orc Factory` to `/terms/#factory`, `AI agents` to `/terms/#agent`, `orc` to `/terms/#orc`, `change` to `/terms/#change`, `spec` to `/terms/#spec`, `owner` to `/terms/#owner`, `gates` to `/terms/#gate`, `concierge` to `/terms/#concierge`, `Flight Recorder` to `/terms/#flight-recorder`, `record` to `/terms/#event-log`, `Ask about a real build` to `/live/` and `How the factory works` to `/architecture/`."
  - id: AC99
    kind: new
    text: "The front page's overview `<svg>` (AC80) names and links its six parts and draws its six arrows as AC80 says, except that the part AC80's tables call `The factory` is now `The Orc Factory`: its `<a>` holds `The Orc Factory` and links to `/terms/#factory`, and the three arrows that named it have `The Orc Factory` as their `data-from` or `data-to`; no element of the `<svg>` with a `data-from` or `data-to` has the value `The factory`."
  - id: AC100
    kind: new
    text: "In the front page's `At a glance` section, the list of the record's five numbers has items that, whitespace collapsed, read in order `<d> deliveries changes taken from request to release`, `<e> events steps recorded in the event log`, `<r> review rounds reviews of a spec or of code by a model from another vendor`, `<x> escalations times the factory stopped to ask the owner` and `<f> friction notes problems the owner noted for Flight Recorder to find`, with `<d>`, `<e>`, `<r>`, `<x>` and `<f>` counted as AC26 defines them; each item still holds a link to `/timeline/` and a link holding its label to its term, as AC78 says, and the caption is in neither link."
  - id: AC101
    kind: existing
    text: "The front page's `At a glance` section still holds AC27's trace `<figure>`: one row per delivery in the timeline's order, each with a link reading its change's title to `/timeline/#<change name>` (AC82), the text `<n> events`, and an `<svg>` of exactly n `<rect>`s each with its event's `data-kind`; and the figure still names the legend's labels `Agent run`, `Command`, `Checks`, `Review`, `Owner`, `Escalation` and `Friction note`."
  - id: AC102
    kind: new
    text: "Each of these 18 pages answers 200 and has a sidebar (a `<nav>` outside `<main>`) in which, read in document order, the group labels and the links to these pages come in exactly this order: `The Orc Factory`, `/architecture/`, `How it works`, `/concepts/stages-and-gates/`, `/concepts/different-vendors/`, `/concepts/frozen-tests/`, `/concepts/breaking-reviews/`, `/concepts/escalations/`, `/concepts/pull-request-record/`, `/concepts/event-log/`, `/concepts/evals/`, `/terms/`, `Flight Recorder`, `/live/`, `/answers/`, `/timeline/`, `What it found`, `/stories/the-proposal-that-was-built/`, `/stories/the-file-the-harness-would-not-write/`, `/stories/guessed-event-values/`, `/stories/adrs-that-piled-up/`, `/live/paid-for/`; and in that sidebar the links to `/live/`, `/concepts/frozen-tests/` and `/live/paid-for/` read exactly `Ask a question`, `Tests frozen before the build` and `What live questions cost`."
  - id: AC103
    kind: new
    text: "Each of AC102's 18 pages shows, inside `<main>` before its `<h1>`, its top group's label and its place among that group's pages in AC102's order as `<n> of <count>`: `The Orc Factory` with `1 of 10` on `/architecture/`, `2 of 10` to `9 of 10` on the eight concept pages in order and `10 of 10` on `/terms/`; `Flight Recorder` with `1 of 8` on `/live/`, `2 of 8` on `/answers/`, `3 of 8` on `/timeline/`, `4 of 8` to `7 of 8` on the four stories in order and `8 of 8` on `/live/paid-for/`; and the first element after its `<h1>` is still a `<p>` whose text is the `content` of the page's `<meta name=\"description\">`."
  - id: AC104
    kind: new
    text: "Under the front page's `<h2>` `Explore` are exactly two `<h3>`s, `The Orc Factory` then `Flight Recorder`, each in a card of its own (an element holding no other `<h3>`) that holds its line, exactly `How a change moves through the factory, what checks each step, and what it runs on.` and `Ask the record a question, read what it found, or browse every event.` respectively; each card links to exactly its group's pages in AC102's order, each link's text holding that page's label in the sidebar, and holds the text `How it works` (in the first) or `What it found` (in the second) before its first link to a concept page or a story; and every link under `Explore` is in one of the two cards."
  - id: AC105
    kind: new
    text: "On `/architecture/`, the `<meta name=\"description\">` is `The Orc Factory has two kinds of part: programs and agents.`, and the text of the page's Markdown content (`.sl-markdown-content`) before its diagram `<figure>`, whitespace collapsed, is exactly `Programs do the same thing every time and decide what happens next. Agents reason, and each works on one step only.`; and in the diagram's `<svg>`, each of the 13 parts is one element with the class `fr-arch-part` whose text, whitespace collapsed and curly quotes made straight, is exactly its row of the Approach's table of marks: its name, then its mark, then what it runs on if the table gives it."
  - id: AC106
    kind: new
    text: "On `/architecture/`, the `<h2>`s inside `<main>` are exactly, in order, `How a change moves`, `Decisions behind it`, `Flight Recorder and this site`, `Controls` and `Where the code is`; the text of the page's Markdown content (`.sl-markdown-content`) after its diagram `<figure>`, whitespace collapsed, curly quotes made straight and Starlight's heading anchor links left out, is exactly the Approach's architecture text read the same way; and under `How a change moves`, one `<table>` has the header cells `Step`, `Done by`, `Kind` and `Runs on` and exactly the eleven body rows of the Approach's table of steps, in order, cell for cell."
  - id: AC107
    kind: new
    text: "`AGENTS.md` has exactly one line `## Who the site is for, and how it reads`, and the lines after it, up to the next line that starts with `## `, are exactly the Approach's guide text, line for line, blank lines left out."
  - id: AC108
    kind: existing
    text: "`/` still has `Flight Recorder` as its `<h1>` and, in order, the `<h2>`s `How it fits together`, `At a glance` and `Explore` (AC79); links to every concept page, story, `/timeline/` and `/answers/`, each link to a story holding that story's status label and no other (AC2, AC21, AC28, AC44, AC85); holds no digit in `<main>` outside `At a glance` and no `<svg>` holding `Design agent` (AC71, AC79); and every link on `/` to `/terms/#<id>` lands on a `<dt>` of `/terms/` whose `id` is `<id>` (AC78); and no page links to `https://github.com/richardkdrew` but `/`, and none to another GitHub address outside `https://github.com/richardkdrew/flight-recorder` (AC84)."
  - id: AC109
    kind: existing
    text: "`/architecture/` still has `Architecture` as its `<h1>`, Starlight's search, theme selector, `Skip to content` link and menu button (AC72), and the full diagram as AC81 describes it, but for AC81's digit check: one `<figure>` whose one `<svg>` has a `<title>`, names the 13 parts and `approve · judge · release`, has one `<a>` per part with an address, exactly the 14 arrows with their `data-from`, `data-to` and labels, no colour attribute and no outside link, and the open `<ol>` text version naming and linking every part."
questions:
  - id: Q1
    question: "Your table says what runs each step of a change, so it marks nine of the diagram's 13 parts (the owner, the concierge, orc, the five agents, and GitHub pull request and CI). Four parts are not steps: Event log, Flight Recorder export, This site and AI Gateway. How should they be marked?"
    recommendation: "Mark them from your own words in part D, so every box says what it is and what it runs on: Event log with no mark and `SQLite`; Flight Recorder export `Program` and `TypeScript`; This site `Program` and `Cloudflare Worker`; AI Gateway `Program` and `Cloudflare`. The other choice is to leave those four with only their names."
    answer: "As recommended, except the event log is marked `Data`, running on `SQLite`."
---

# The Orc Factory first

## What

The site now leads with the Orc Factory: what it is, why it is built the way it is, and how Flight Recorder helps it improve.
Your fixed text goes in word for word: a new front-page text and buttons, a caption under each `At a glance` number, a menu of two groups (`The Orc Factory` and `Flight Recorder`) that the Explore cards follow, and an Architecture page with your text, a table of the steps, and a diagram whose parts are marked program, agent or gate (the event log, data), with what each runs on.
Your guide (part E) goes into the site's `AGENTS.md`, so every later change is written to it.

## Approach

**What stays.**
Starlight, the one stylesheet, the site's components with no `<style>`, no `style` attribute and no new `<script>`, the tokens, orange for actions only, the trace with its colours and legend, the figures' numbers and links, every page and its title, the Terms page, and every link (ADR 0005).
No package, no font, nothing from another address.
This is the lightest way to meet the request: it changes text in two MDX pages, data in `src/menu.mjs`, labels in the two diagram components, and three small components that read the menu or the numbers; nothing new is added but a caption element and one ADR (0007) that records the site's new order and its guide, as `DECISIONS.md` asks of a settled content decision.
It follows `UI.md`: the weight rule (no new part), tokens for every new size and colour, and WCAG AA for the captions' colour; the one departure is from the site's own look, below.

**Your text is fixed.**
Every sentence, heading, label and cell of the request's text appears as the request gives it.
Only placement is added: the links on words of the front-page text, Markdown headings, list items, bold and the table.
Markdown turns straight quotes curly; the criteria compare text with curly quotes made straight.
The text includes your two corrections to part D: the `Code review` row's `Done by` reads `Code review agent, up to 3 rounds, or 2 for a small change, then the owner decides`, and the `Cost` control reads `each visitor at 10 questions or retros an hour`.

**The front page** (AC98, AC99, AC100, AC108).
`src/content/docs/index.mdx` keeps the splash template, its `Flight Recorder` `<h1>` and its sections.
Its `description` becomes `The Orc Factory is an agent orchestration factory: it builds software with AI agents.` (part A's first sentence), since the old one named the owner.
The text before the first `<h2>` becomes five paragraphs, then the two buttons as Starlight's `LinkButton` in the existing `<div class="fr-actions">`: `Ask about a real build` (`/live/`, primary, with the right arrow) and `How the factory works` (`/architecture/`, secondary).
The `StoryLink` in the text goes, with the sentence it was in; the stories stay linked, with their status, from the Explore card.
As Markdown, each word that has a term linked to it at its first use, as the site's look asks:

```markdown
[The Orc Factory](/terms/#factory) is an agent orchestration factory: it builds software with [AI agents](/terms/#agent).
Agents are fast, but they can get things wrong, or build something nobody needed.
So the factory is designed around two questions: is this the right thing to build, and is it built right?

A program called [orc](/terms/#orc) takes each [change](/terms/#change) through the same steps in order: [spec](/terms/#spec), tests, build, review, preview and release.
An AI agent does the thinking at each step, and its work is checked before the next step starts.

To build the right thing, each change starts from a written spec that the [owner](/terms/#owner) approves.
It ends with the owner trying the result and deciding when it ships.
To build it right, the tests are written before the code, and the build cannot change them.
A model from a different vendor then reviews the work by trying to break it.

Between those [gates](/terms/#gate) the factory runs on its own.
Today, the owner holds the gates and answers every question the factory stops to ask.
A small change already needs only the owner's acceptance.
Next, the [concierge](/terms/#concierge), an agent that works for the owner, will make many of those decisions itself, with each one recorded and measured.

[Flight Recorder](/terms/#flight-recorder) is how the factory improves.
It reads the [record](/terms/#event-log) of every run, finds where the factory struggled, and proposes fixes that go back through the factory.
The Orc Factory built Flight Recorder, and this site is the record of that work: ask it about a real build.
```

Whitespace collapsed, from the end of the `<h1>` to the first `<h2>`, it reads exactly (AC98):
`The Orc Factory is an agent orchestration factory: it builds software with AI agents. Agents are fast, but they can get things wrong, or build something nobody needed. So the factory is designed around two questions: is this the right thing to build, and is it built right? A program called orc takes each change through the same steps in order: spec, tests, build, review, preview and release. An AI agent does the thinking at each step, and its work is checked before the next step starts. To build the right thing, each change starts from a written spec that the owner approves. It ends with the owner trying the result and deciding when it ships. To build it right, the tests are written before the code, and the build cannot change them. A model from a different vendor then reviews the work by trying to break it. Between those gates the factory runs on its own. Today, the owner holds the gates and answers every question the factory stops to ask. A small change already needs only the owner's acceptance. Next, the concierge, an agent that works for the owner, will make many of those decisions itself, with each one recorded and measured. Flight Recorder is how the factory improves. It reads the record of every run, finds where the factory struggled, and proposes fixes that go back through the factory. The Orc Factory built Flight Recorder, and this site is the record of that work: ask it about a real build. Ask about a real build How the factory works`

**The overview** (AC99).
In `src/components/OverviewDiagram.astro`, the part `The factory` becomes `The Orc Factory`, in its card and in the three arrows that name it; its card widens, and the parts and arrows beside it move, as far as the longer name needs.
Nothing else in the overview changes, its `<title>` and caption included.

**At a glance** (AC100, AC101).
In `src/components/AtAGlance.astro`, each figure gains a caption after its label, the request's part B, in its own element (`<span class="fr-tile-caption">`), with a space before it (`{" "}`, AGENTS.md's rule on Astro's whitespace) so the item reads `353 events steps recorded in the event log`:

| Label | Caption |
|---|---|
| `deliveries` | changes taken from request to release |
| `events` | steps recorded in the event log |
| `review rounds` | reviews of a spec or of code by a model from another vendor |
| `escalations` | times the factory stopped to ask the owner |
| `friction notes` | problems the owner noted for Flight Recorder to find |

The stylesheet shows the caption on its own line under the label, at `--fr-text-sm` in the muted text colour that holds 4.5:1 (`--sl-color-gray-2`), in normal case, not a link, with `overflow-wrap: normal`.
`--fr-figure-min` grows if it must, so a figure is wide enough for its caption to wrap in a few lines; the figures wrap to fewer per row, the rule between them stays as AGENTS.md describes, and the engineer screenshots the front page wide and at phone width in both themes.
The trace, its colours and its legend do not change.

**The menu** (AC102, AC103).
`src/menu.mjs` holds two groups, by subject, each with its card's line; a group's item is a page or a subgroup of pages, in Starlight's own sidebar form, which nests groups:

| Group | Items, in order | Card's line |
|---|---|---|
| The Orc Factory | Architecture (`/architecture/`); `How it works`: the eight concept pages in today's order; Terms (`/terms/`) | How a change moves through the factory, what checks each step, and what it runs on. |
| Flight Recorder | Ask a question (`/live/`); Prepared answers (`/answers/`); Timeline (`/timeline/`); `What it found`: the four stories in today's order; What live questions cost (`/live/paid-for/`) | Ask the record a question, read what it found, or browse every event. |

Three pages get a sidebar label of their own, from the request, while their titles stay: `/live/` reads `Ask a question` (its `<h1>` stays `Live questions`), `/live/paid-for/` reads `What live questions cost` (its `<h1>` stays `How live questions are paid for`), and `/concepts/frozen-tests/` reads `Tests frozen before the build` (its `<h1>` stays `Acceptance tests frozen before the build`); a docs page with its own label is `{ slug, label }` in Starlight's form.
`sidebar` strips the cards' lines at every level; `astro.config.mjs` keeps building Starlight's `sidebar` from it.
`src/components/PageTitle.astro` finds the top group that holds the current page at any depth, and shows that group's label and the page's place among all its pages, read in sidebar order (`The Orc Factory · 3 of 10`); the subgroup is not shown, since the sidebar beside it shows it.

**The Explore cards** (AC104).
`src/components/MenuCards.astro` shows one card per group, as now: the group's label as its `<h3>`, its line, then its items in the menu's order, a page as a link reading its sidebar label (a story as its `StoryLink`, with its status), and a subgroup as a list item holding its label, in the place line's style (small capitals, muted, not a link), above a nested list of its pages.
"Lined up": the two cards sit side by side on a wide screen, their tops level, in a grid of two columns (`grid-template-columns: repeat(auto-fit, minmax(var(--fr-menu-card-min), 1fr))`), and one above the other on a phone; this replaces the CSS columns, which were for five cards of uneven length.

**The Architecture page** (AC105, AC106, AC109).
`src/content/docs/architecture.mdx` takes part D.
Its `description` is the intro's first sentence, which the page shows as its lede, as every page in the menu does (AC103); the intro's other two sentences follow as one paragraph, then the diagram, then the five sections as `<h2>`s.
It loses `tableOfContents: false`, so Starlight's `On this page` lists the five sections.

Its frontmatter and Markdown, after the diagram's import:

```markdown
---
title: Architecture
description: "The Orc Factory has two kinds of part: programs and agents."
---

Programs do the same thing every time and decide what happens next.
Agents reason, and each works on one step only.

<ArchitectureDiagram />

## How a change moves

| Step | Done by | Kind | Runs on |
|---|---|---|---|
| Request | The concierge, helping the owner | Agent | Claude Code, Claude Opus |
| Spec | Design agent | Agent | Claude Code, Claude Opus |
| Spec review | Spec review agent | Agent | Codex, GPT-6 Luna |
| Approve | The owner | Gate | |
| Tests | Test agent, then orc freezes them | Agent, then program | Claude Code, Claude Opus |
| Build | Engineering agent, up to 3 attempts, then the owner decides | Agent | Claude Code, Claude Opus |
| Checks | CI | Program | GitHub Actions |
| Code review | Code review agent, up to 3 rounds, or 2 for a small change, then the owner decides | Agent | Codex, GPT-6 Luna |
| Preview | orc | Program | The owner's Mac, or Cloudflare |
| Accept | The owner; orc merges | Gate | GitHub |
| Release | The owner; orc tags it, CI deploys | Gate | GitHub |

orc is a Python program that runs on the owner's Mac.
It gives each agent only the access its step needs, and records every step in one event log, a SQLite database.
The concierge helps the owner decide but cannot start other agents.
Today it recommends and the owner decides.
In the next phase it makes many of those decisions itself, and each one is recorded and measured.

## Decisions behind it

- **Tests come first, and are frozen.** The build is judged against tests it cannot edit. The cost: a wrong test stops the build until the owner fixes it.
- **A reviewer from another vendor.** A model rarely catches its own vendor's blind spots. The cost: two vendors' usage limits; when the reviewers' vendor runs out, the review falls back to the builders' vendor.
- **Reviews that break the code on purpose.** The reviewer plants faults and the tests must catch them, so weak tests show up before the merge.
- **The pull request is the record.** The spec, tests, reviews and the owner's decisions all live on one pull request.
- **One event log for every run.** Every step of every change is an event, and this log is what Flight Recorder reads.
- **Evals choose each step's harness and model.** A step changes model only when an eval shows the new one does better.

## Flight Recorder and this site

Flight Recorder is TypeScript: a core that runs anywhere, shared by a command line tool and this site's Worker.
The command line tool reads the event log without changing it.
Its answers, including the prepared answers on this site, come from Claude Sonnet 5.5 through the Anthropic API.
Code counts the facts; the model only explains what they mean.

The site is Astro Starlight, served by a Cloudflare Worker.
Live questions run in the Worker on Claude Haiku 5.5, a smaller model, through Cloudflare AI Gateway, which caches repeated questions.
Events live in a Durable Object's SQLite database; spending is tracked in D1.

## Controls

- **Cost:** live questions are capped at $0.50 a day, the site's Anthropic workspace at $16 a month, and each visitor at 10 questions or retros an hour.
- **Abuse:** Cloudflare Turnstile checks that each question comes from a person.
- **Secrets:** the site's API key lives only in Cloudflare's secret store, never in a repository.
- **Private data:** the published record holds only Flight Recorder's own events, with paths and personal details filtered out of the notes, and the owner approves it before it goes out.

## Where the code is

Flight Recorder and this site are public on GitHub.
The Orc Factory is a personal setup for now, in a private repository.
```

"The Approach's architecture text" (AC106) is everything in that block from `## How a change moves` to its end, as the page shows it; "the Approach's table of steps" is its table, the `Approve` row's last cell empty.
The `$` signs are plain text in MDX; nothing here is a figure, and no word in it links anywhere (see Assumptions).

**The diagram's marks** (AC105, Q1).
`src/components/ArchitectureDiagram.astro` keeps its 13 parts, their names, colours, links, frames and 14 arrows, and its open text version.
Each part's muted note lines (`runs orc`, `runs the stages`, the site's two lines) are replaced by its mark, then what it runs on, each on a line of its own:

| Part | Mark | Runs on |
|---|---|---|
| The owner | Gate | |
| The concierge | Agent | Claude Code, Claude Opus |
| orc | Program | The owner's Mac |
| Design agent | Agent | Claude Code, Claude Opus |
| Test agent | Agent | Claude Code, Claude Opus |
| Engineering agent | Agent | Claude Code, Claude Opus |
| Spec review agent | Agent | Codex, GPT-6 Luna |
| Code review agent | Agent | Codex, GPT-6 Luna |
| GitHub pull request and CI | Program | GitHub Actions |
| Event log | Data | SQLite |
| Flight Recorder export | Program | TypeScript |
| This site | Program | Cloudflare Worker |
| AI Gateway | Program | Cloudflare |

The first nine rows are the table of steps; the last four are your answer to Q1, the event log marked `Data`, since it is neither a program, an agent nor a gate.
So, for example, the design agent's element reads `Design agent Agent Claude Code, Claude Opus`, and the owner's `The owner Gate`.
Each part, linked or not, is one element with the class `fr-arch-part` (as now: an `<a>` or a `<g>`) holding its name, its mark and what it runs on, and nothing else.
The mark is in small capitals, in the muted text colour, like the frames' labels; what it runs on is a muted line under it; no mark is coloured, since the bar already carries the kind's colour.
The cards grow to hold three or four lines, and the `viewBox` may grow taller (from 720 by 470) as the layout needs, the parts and arrows moving with it; the engineer screenshots `/architecture/` in both themes, wide and at the narrowest Chrome allows, and checks nothing overflows or collides.
The `<svg>`'s `<title>` and the frame `The factory` stay as they are ("as now").

**Numbers on `/architecture/`, a departure from the site's look.**
"The look" in `docs/ARCHITECTURE.md` keeps numbers out of sentences, and AC71 and AC81 kept every digit off `/architecture/` after its `<h1>`.
Your text puts `GPT-6`, `up to 3 attempts`, `Claude Sonnet 5.5`, `up to 3 rounds, or 2 for a small change`, `$0.50 a day`, `$16 a month` and `10 questions or retros an hour` on that page, and it is fixed, so `/architecture/` leaves that rule: it shows your text as you wrote it.
The front page keeps the rule (AC108).
`docs/ARCHITECTURE.md` and `AGENTS.md` say so.

**The guide in `AGENTS.md`** (AC107).
The build adds, after `AGENTS.md`'s opening paragraph and before `## Commands`, the line `## Who the site is for, and how it reads` and then part E, with item 2 as you amended it:

```markdown
This site shows the Orc Factory, an agent orchestration factory, through the record of Flight Recorder, the tool that helps it improve.

Every visitor should leave knowing two things:
1. The Orc Factory delivers software through a deterministic pipeline, with an agent reasoning at each step and a focus on quality and validation; it runs on its own between the owner's gates. In phase 1, today, the owner holds the gates and answers the questions; in phase 2, the concierge makes many of those decisions itself, measurably.
2. Flight Recorder is how the factory improves: it tracks every run, finds problems and proposes fixes; in time, it will use the factory's evals to show whether a fix worked.

Each audience should find what it needs:
- Anyone can use the site unaided, and knows they are asking about real builds.
- Engineers see how quality is kept, both in what the factory produces and in how it produces it: each agent has its own job, each job's output is checked, and an overall view stops anything unneeded being built.
- Architects find the technical architecture: the parts, what they run on, how they connect, and the decisions behind them.

How the site reads:
- Plain words, short sentences, one idea per paragraph.
- Concrete over general: name the gate, the agent, the number.
- No sentence that only repeats its heading.
- Use change names only on the timeline; elsewhere, use their titles.
- Say "the owner", never a name.
- Fewer words over more: a page grows only when what it adds is worth the reader's time.
```

That block is "the Approach's guide text".
The build also brings the rest of `AGENTS.md` up to date: its opening paragraph (the site of the Orc Factory, shown through Flight Recorder's record), "Where things are" for the menu's two groups, and the rules this change alters: the menu's two groups by subject with their subgroups (in place of the five groups), the cards as a two-column grid (in place of CSS columns), the figures' captions and `--fr-figure-min`, the front page's buttons, `/architecture/`'s headings and `On this page` box, its numbers (the departure above), and the full diagram's marks and `viewBox`.

**Mocks** (wide screen, dark theme; `nn` a number from the data, `_x_` a link in the text colour).

The front page:

```
 Flight Recorder
 _The Orc Factory_ is an agent orchestration factory: it builds software with _AI agents_. …
 A program called _orc_ takes each _change_ through the same steps in order: _spec_, tests, …
 …  (five paragraphs)
 [ Ask about a real build → ] (orange)   [ How the factory works ] (outlined)

 How it fits together
   (the overview, its middle card now "The Orc Factory")

 At a glance
   nn             │ nn            │ nn                 │ nn             │ nn
   _DELIVERIES_   │ _EVENTS_      │ _REVIEW ROUNDS_    │ _ESCALATIONS_  │ _FRICTION NOTES_
   changes taken  │ steps         │ reviews of a spec  │ times the      │ problems the
   from request   │ recorded in   │ or of code by a    │ factory        │ owner noted for
   to release     │ the event log │ model from another │ stopped to ask │ Flight Recorder
                  │               │ vendor             │ the owner      │ to find
   (the trace and legend, as now)

 Explore
   ┌ The Orc Factory ─────────────────────┐  ┌ Flight Recorder ─────────────────────┐
   │ How a change moves through the       │  │ Ask the record a question, read what │
   │ factory, what checks each step, …    │  │ it found, or browse every event.     │
   │ · Architecture                       │  │ · Ask a question                     │
   │ HOW IT WORKS                         │  │ · Prepared answers                   │
   │   · Stages and gates                 │  │ · Timeline                           │
   │   · … seven more                     │  │ WHAT IT FOUND                        │
   │ · Terms                              │  │   · [Fixed] … four stories           │
   └──────────────────────────────────────┘  │ · What live questions cost           │
                                             └──────────────────────────────────────┘
```

A part of the full diagram:

```
 ┌──────────────────────────┐
 ▌Design agent              │
 ▌AGENT                     │
 ▌Claude Code, Claude Opus  │
 └──────────────────────────┘
```

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC77 | the front page's text and links before its first `<h2>` | AC98 |
| AC80 | the part `The factory` and the three arrows naming it | AC99 |
| AC26 | each item's text (`<n> <label>` gains its caption); its counts and links to `/timeline/` hold | AC100 |
| AC78, AC79, AC85, AC95 | the way their tests find the list of numbers, by its items' text `<n> <label>`; what they check of it holds | AC100's item text |
| AC74 | the sidebar's groups, order and labels | AC102 |
| AC21 | its sidebar half: `Prepared answers` now comes before `Timeline`, as the request orders them; the front page's link to `/answers/` holds | AC102 |
| AC75 | each page's group label and place; the lede holds | AC103 |
| AC83 | the five Explore cards | AC104 |
| AC71, AC81 | their `/architecture/` half: no digit after the `<h1>`; the front-page half of AC71 holds (AC108) | none: the page now shows the owner's text with its numbers (AC105, AC106) |

AC2's front-page `<h1>`, AC59's titles of `/live/` and `/live/paid-for/`, AC76's Terms page and AC84's GitHub rule stand.
The earlier acceptance files this changes:

- `acceptance/expected.mjs`: `menu` becomes the two groups of AC102, each with its pages in order and its subgroup's label; `sidebar`, `concepts`, `stories` and the rest stay as they are, since `acceptance/pages.test.mjs` reads `sidebar`.
- `acceptance/start-here.test.mjs`: AC74's, AC75's, AC77's and AC83's tests removed (now AC102, AC103, AC98, AC104); AC80's tables take `The Orc Factory`; `fiveNumbers` reads each item with its caption, for AC78's, AC79's and AC85's tests; AC81's digit test removed.
- `acceptance/design.test.mjs`: AC26's wanted item text gains the captions.
- `acceptance/data-and-core.test.mjs`: AC95's wanted item text gains the captions.
- `acceptance/front-door.test.mjs`: AC71's test keeps its front-page half and drops its `/architecture/` half.
- `acceptance/answers.test.mjs`: AC21's sidebar test removed; its front-page test stays.

The new tests go in a new `acceptance/orc-factory-first.test.mjs`.

**Files this change touches beyond the tests.**
`src/content/docs/index.mdx`, `src/content/docs/architecture.mdx`, `src/menu.mjs`, `src/components/AtAGlance.astro`, `src/components/MenuCards.astro`, `src/components/PageTitle.astro`, `src/components/OverviewDiagram.astro`, `src/components/ArchitectureDiagram.astro`, `src/styles/site.css` (the caption, the cards' grid, the parts' marks), `tests/design_rules_test.py` if a new class needs its no-orange check (`fr-tile-caption` and the marks sit under the classes it already checks, or are added to them), and `AGENTS.md`.
`astro.config.mjs` changes only if `sidebar`'s shape needs it.
No package, lock file, CI, deploy, lint or type setting changes: `package.json`, `package-lock.json`, `tsconfig.json`, `Makefile`, `wrangler.json` and `.github/` stay as they are.
This spec adds ADR 0007 and updates `docs/ARCHITECTURE.md`.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched and parsed with `visitor()` from `acceptance/visitor.mjs`: `/`, `/architecture/`, `/terms/` and AC102's other pages (AC98 to AC106, AC108, AC109).
- The front page's text and links between its `<h1>` and its first `<h2>`; the overview `<figure>` in `How it fits together`, its `<svg>`'s `<a>`s and its elements with `data-from` and `data-to`; the list of numbers and the trace `<figure>` in `At a glance`; the `<h3>`s and cards under `Explore` (AC98 to AC101, AC104, AC108).
- Starlight's sidebar `<nav>` outside `<main>`, in document order, with its group labels (nested groups' labels too) and its links' text; the text inside `<main>` before and after the `<h1>` (AC102, AC103).
- On `/architecture/`: the `<meta name="description">`; `.sl-markdown-content` before and after the diagram `<figure>`, leaving out Starlight's heading anchor links; its `<h2>`s; the `<table>` under `How a change moves`; and the elements with the class `fr-arch-part` in the diagram's `<svg>` (AC105, AC106, AC109).
- `AGENTS.md`, read as a file from the repository's root (AC107).
- Every HTML file in `dist/` after `make build`, through `builtPages()` (AC108's GitHub rule).

## Out of scope

- The Terms page: its definitions still say `The factory` and name the owner; rewriting them to the guide is its own change.
- The concept pages and the stories: their text and titles (such as `Acceptance tests frozen before the build`), and the change names in their prose.
- The full diagram's frame `The factory`, its `<title>` and its text version, and the overview's caption: the request keeps them as they are.
- Any change to the data, the prepared answers, the timeline, the live pages' text, the live routes or the Worker.
- A link from `Where the code is` to the repositories.

## Assumptions

- Each word of the front-page text that has a term on `/terms/` links to it at its first use (ten links), as the site's look asks; the words do not change. If you want the text unlinked, AC98's links become just the two buttons.
- The front page's `description` (the line search engines show) is part A's first sentence, since the old one named the owner, which the guide forbids.
- `/architecture/`'s lede is the intro's first sentence, held as the page's `description`, so the page reads the intro word for word while keeping the lede every menu page has (AC103).
- Part D's `###` headings are `<h2>`s on the page, since the page's own title is its `<h1>`; with five sections, the page gets Starlight's `On this page` box.
- The numbers in your architecture text stay in its sentences and table, as you wrote them, so `/architecture/` departs from the site's "numbers are figures or tables" rule and AC71's and AC81's no-digit check; the front page keeps the rule.
- The sidebar shows three pages by the request's menu labels (`Ask a question`, `What live questions cost`, `Tests frozen before the build`) while their titles and `<h1>`s stay, so AC59's and the concept pages' tests stand; retitling the pages is a later change.
- `Prepared answers` comes before `Timeline`, as the request lists them; this ends AC21's rule that it comes after.
- The place line shows the top group and the page's place among all its pages (`The Orc Factory · 9 of 10` on `/concepts/evals/`), not the subgroup, which the sidebar beside it already shows.
- "The Explore cards follow it, lined up" means the cards mirror the menu, subgroups and order included, and sit side by side with their tops level on a wide screen; the layout is judged at the preview, since the tests read HTML.
- The owner's mark is `Gate` with nothing under it: the table gives the `Approve` row no platform, and the owner is a person, not something that runs.
- The Test agent is marked `Agent`, as its box is the agent; orc, which freezes the tests, is the program.
- orc's line is `The owner's Mac`, from part D's sentence on orc; the `Preview` row's `or Cloudflare` is orc's preview target, not where orc runs.
- The overview's figcaption (`The factory in brief.`), its `<title>` and the full diagram's frame `The factory` stay, since the request changes the overview's one label and keeps the full diagram "as now".
- `Where the code is` holds no links: a link to the site's own repository, `https://github.com/richardkdrew/flight-recorder-site`, would begin with Flight Recorder's address but is not inside it, so AC84's rule would need a change for it.
- One ADR, 0007, records the site's order and its guide, as `DECISIONS.md` asks for a settled content decision; it supersedes no earlier ADR.

## Later

- The Terms page rewritten to the guide: `The Orc Factory` for `The factory`, and `the owner` with no name.
- The concept pages and stories rewritten to the guide, with titles that match the menu's labels (`Tests frozen before the build`), and `/live/` and `/live/paid-for/` retitled `Ask a question` and `What live questions cost`.
- The full diagram's frame and `<title>` renamed for the Orc Factory, and its text version saying each part's mark.
- A page on the evals and how Flight Recorder will use them to show whether a fix worked, once it does.
- Links from `Where the code is` to both repositories, with AC84's rule widened to allow the site's own.
