---
title: The site
status: approved
size: full
criteria:
  - id: AC1
    kind: new
    text: "`data/events.jsonl` is the approved export byte for byte: 237 lines, 114,700 bytes, each line ending in a newline, the first line's `id` `ef7a12f9d729459a9ac3319ac25779b0` and the last line's `id` `5261dc96d90a484d86caeca1959c7a97`, and its SHA-256 digest `8393462aedd42d9de7a7d1b10742476df58c58725a92278940b9294eca6f650b`, the digest of the approved export."
  - id: AC2
    kind: new
    text: "The front page `/` answers 200 with `Flight Recorder` as its `<h1>` and links to every concept page, every story and `/timeline/`; every concept page, every story and the timeline has a sidebar that links to all of them: the eight concept pages first, then the four stories, each in the order the spec's Approach lists them, then the timeline."
  - id: AC3
    kind: new
    text: "Each of the eight concept pages answers 200 at its address in the Approach, with its title from the Approach as its `<h1>`; each one except `/concepts/evals/` links to at least one `/timeline/#<id>` whose `<id>` is an event id in `data/events.jsonl`, and to at least one pull request address that appears in `data/events.jsonl`."
  - id: AC4
    kind: new
    text: "`/timeline/` answers 200; holds the sentences `cost_usd is the harness's estimate of each run at API prices, not money spent: the factory runs on subscriptions. Codex runs record no estimate, so their cost_usd is null.`; and has five sections, one per delivery, in this order and headed by these names: `flight-ask`, `flight-retro`, `flight-propose`, `front-door`, `curated-export`; each section links to its delivery's pull request, `https://github.com/richardkdrew/flight-recorder/pull/` followed by 2, 8, 14, 17 and 20 respectively."
  - id: AC5
    kind: new
    text: "Each of the 237 events in `data/events.jsonl` appears exactly once on `/timeline/`, in an element whose `id` is the event's `id`, inside the section whose pull request equals the event's `pull_request`, in the file's order; the element shows the event's `time` and `type` as the file holds them, and each key of its `data` with its value (a string as it is, any other value as its JSON text, so a missing estimate shows `null`), so every friction note's text, once HTML entities are decoded, appears on the page as written."
  - id: AC7
    kind: new
    text: "Every link to `/timeline/#<id>` on any page of the site lands on an element of `/timeline/` whose `id` is `<id>`."
  - id: AC8
    kind: new
    text: "Each of the four stories in the Approach's table answers 200 at `/stories/<slug>/` with the table's title as its `<h1>`, links to `/timeline/#<id>` for every note id the table gives it and to every address in its `Links to` column, and holds its status sentence from the table; text is compared after decoding HTML entities and turning curly quotes into straight ones."
  - id: AC9
    kind: new
    text: "No page the site serves holds `/Users/`, `/home/` or `/private/`, or any text matching `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}` (an email address); every link on any page to an address on `github.com` is `https://github.com/richardkdrew/flight-recorder` or starts with `https://github.com/richardkdrew/flight-recorder/`."
  - id: AC10
    kind: new
    text: "`python3 scripts/check_packages.py <package.json>` exits 1 and names the package when any version in `dependencies` or `devDependencies` is not an exact version (such as `^6.0.0`, `~6.0.0`, `>=6`, `*` or `latest`), or when either names a package other than `astro`, `@astrojs/starlight` (dependencies) and `wrangler` (devDependencies), and exits 0 on the repository's own `package.json`; `make check` runs it and `npm audit --omit=dev --audit-level=high`, and fails when either fails."
  - id: AC11
    kind: existing
    text: "An unknown address, such as `/no-such-page`, answers 404 with a page that holds `Page not found`."
  - id: AC12
    kind: new
    text: "`/concepts/evals/` holds the sentence `The published data holds no eval runs yet.`; a section headed `What the evals cannot measure` that holds, ignoring case, each of `small samples`, `favour their own vendor`, `tuned to their cases`, `under the same name` and `one run proves little`; and a section headed `What the factory does instead` that holds `step evals` and `replay merged changes` and an ordered list whose four items start, in order, with `Test`, `Spec review`, `Design` and `Engineering`."
  - id: AC13
    kind: new
    text: "In a copy of the repository's tracked files with no `node_modules/` folder, `make build` run on its own, with no `make setup` before it, exits 0, leaves `node_modules/.package-lock.json` in place (the packages `package-lock.json` locks, installed), and writes `dist/index.html`, `dist/404.html` and `dist/timeline/index.html`."
questions:
  - id: Q1
    question: "Which stories should the first version tell, and for each, which fix (and ADR, if any) does it end in? The published data shows the friction notes and Flight Recorder's pull requests, but not the factory changes that answered them, and I could not tell those from the factory's ADR dates."
    recommendation: "Three, each from notes in the data to where the public record shows the answer: `the-file-the-harness-would-not-write` (the `.npmrc` notes on flight-ask and front-door, ending at flight-recorder pull request 19), `guessed-event-values` (the flight-retro note that the spec took orc's values from a synthetic log, ending at the table of orc's real values in Flight Recorder's ARCHITECTURE.md), and `adrs-that-piled-up` (the two flight-propose notes about ADRs 0005 to 0007); tell me the factory change behind any of them and the story names it, without linking the factory's repository."
    answer: "Four stories. First, the-proposal-that-was-built: the flight-ask note that a rerun stopped on half-written files an agent left, which flight propose turned into a proposal the owner opened on the factory, and the factory fixed in its change \"an agent that stops early keeps its work\" (its PR #71). Then the recommendation's three: .npmrc ends at flight-recorder PR #19, with the factory's list of files agents may not write still open; guessed-event-values ends at ARCHITECTURE.md's table, with the factory side still open; adrs-that-piled-up ends with it found but not yet fixed. Name factory changes without linking the factory repository."
  - id: Q2
    question: "Which licence should the public repository carry?"
    recommendation: "MIT for the code and the pages, the same as Flight Recorder, so a visitor may reuse either; without a licence file the repository is public but all rights reserved."
    answer: "MIT."
  - id: Q3
    question: "May this first version leave out the parts of a static-site baseline that each need a package or integration you have not agreed: installable as a PWA (manifest, service worker, offline), HTML and CSS validation, an automated accessibility audit, a Lighthouse score of 95 and a content security policy?"
    recommendation: "Yes: Starlight already gives accessible, valid, light pages and you asked for no other integrations, so add each as its own later change with the package it needs named for your agreement, rather than hand-building a service worker or audits now."
    answer: "Yes, leave them out for now."
---

# The site

## What

Flight Recorder's public site: a front page, eight short concept pages that explain how the factory works, four stories of the factory finding its own problems, and a timeline of every published event, grouped by delivery and linked to its pull request.
It is built with Astro Starlight in this repository, `flight-recorder-site`, from the export you approved, which is committed unchanged as `data/events.jsonl`, and it deploys to Cloudflare as static files through the existing workflows.
Nothing in it runs code on Cloudflare, calls a model or reaches your Mac; the live part (ask and the retro) is the next change.

## Approach

**Where it lives.**
A separate repository for now, as you decided, because the site is static pages and data and is cheap to move.
Flight Recorder's `docs/ARCHITECTURE.md` plans the site as `apps/web` in its own workspace; how the live part shares Flight Recorder's core (as a package, a copy, or by moving the site back into that workspace) is decided in the live part's spec, not here.
ADR 0001 records this, with a `Revisit when:` for the live part.

**Stack** (follows Flight Recorder's ARCHITECTURE.md and your request).
Astro with `@astrojs/starlight`, and nothing else in `dependencies`; `wrangler` stays the one dev dependency, serving `dist/` locally and deploying it, as the profile set up.
Starlight's own components only (`Card`, `CardGrid`, `LinkCard`, `Aside`, `Badge`, `Steps`, `Tabs`, and `StarlightPage` for the timeline), its built-in MDX and Pagefind search, and no other integration.
No CSS file and no layout: the theme stays Starlight's default accent, system fonts and a text title, `Flight Recorder`, with no logo image (see Assumptions); its one setting beyond the title is a GitHub social link to `https://github.com/richardkdrew/flight-recorder`.
No React or other UI framework, no TypeScript checker, linter or unit-test runner: the only logic is grouping events for the timeline, which the schema and the acceptance tests cover.
A framework is heavier than plain HTML pages, which a static site would otherwise be; the reason for the weight is that no one designs pages by hand, as Flight Recorder's ARCHITECTURE.md decides, and Starlight brings a finished design, navigation, search, dark mode and accessibility.

**The data** (AC1; ADR 0002).
The approved export is copied in unchanged as `data/events.jsonl`; no code ever writes it, and a new export is a change of its own that you approve.
Its SHA-256 digest, `8393462aedd42d9de7a7d1b10742476df58c58725a92278940b9294eca6f650b`, is the approved export's, as you gave it; AC1 checks it, so any change to a single byte fails.
`src/content.config.ts` defines Starlight's `docs` collection and an `events` collection, read with Astro's `file()` loader and a parser that splits lines, checked against a schema from `astro/zod` (the zod Astro ships, so no new package): every key of the published format (`change`, `data`, `delivery`, `id`, `project`, `pull_request`, `source`, `time`, `type`), `project` exactly `flight-recorder`, and `pull_request` either null or an address on `https://github.com/richardkdrew/flight-recorder/pull/`.
A line that fails the schema fails the build, so a bad export never deploys.

**Concept pages.**
Each concept page is `src/content/docs/concepts/<slug>.mdx`, and the sidebar lists them in this order, with these titles:

1. `/concepts/stages-and-gates/`: Stages and gates
2. `/concepts/different-vendors/`: Builders and reviewers from different vendors
3. `/concepts/frozen-tests/`: Acceptance tests frozen before the build
4. `/concepts/breaking-reviews/`: Reviews that break the code on purpose
5. `/concepts/escalations/`: Escalations
6. `/concepts/pull-request-record/`: The pull request as the record
7. `/concepts/event-log/`: The event log
8. `/concepts/evals/`: The evals

Each page is short, describes the factory as Flight Recorder's ARCHITECTURE.md does ("The factory's flow"), and links to the events on the timeline and the pull requests that show it happening (AC3): for example, `orc.review.recorded.v1` events for reviews, `orc.run.escalated.v1` for escalations, agent events whose `harness` differs for different vendors.

**The evals page** (AC12).
The published data holds no `orc.eval.finished.v1` event, so the page explains the evals and says so in the sentence AC12 gives.
It then says, in its own words, what the factory cannot measure, under the heading `What the evals cannot measure`:

- samples are small, so a difference between two runs may be chance;
- a model used as a judge tends to favour its own vendor's output;
- evals get tuned to their cases, so passing them says less about work they do not cover;
- a model or a harness changes under the same name, so a score from last month may not describe today's;
- one run proves little, since the same brief can pass once and fail the next time.

Under `What the factory does instead`, it says the factory runs step evals that replay merged changes: each step is given what it had when the change was made and its output is checked against what was merged, in this order, as an ordered list: Test, Spec review, Design, Engineering.
The phrases AC12 checks are the ones in this list; the rest of the wording is the page's own.

**Stories.**
Each story is `src/content/docs/stories/<slug>.mdx`, listed in the sidebar in this order.
Each starts from its friction notes on the timeline, follows them to where they were answered, and ends with its status sentence in a Starlight `Aside`.
A story names the factory and Flight Recorder and no other project; it may name a factory change and its pull request number, but never links to the factory's repository (AC8, AC9).

| Slug | Title | Note ids (`/timeline/#<id>`) | Links to | Status sentence |
|---|---|---|---|---|
| `the-proposal-that-was-built` | The proposal that was built | `788ff2b71b1e434381f668a79f02c6e4` | `https://github.com/richardkdrew/flight-recorder/pull/2`, `https://github.com/richardkdrew/flight-recorder/pull/14` | `Fixed in the factory's change "an agent that stops early keeps its work", its pull request #71.` |
| `the-file-the-harness-would-not-write` | The file the harness would not write | `363e4286772a4247b703e03fa98b0f84`, `8c461ce65c9347feadd08f25c40da53a` | `https://github.com/richardkdrew/flight-recorder/pull/19` | `Fixed in Flight Recorder by pull request #19; still open in the factory: its list of files agents may not write.` |
| `guessed-event-values` | Guessed event values | `1f37e9893fa64548ade71e7af37f1b5e` | `https://github.com/richardkdrew/flight-recorder/blob/main/docs/ARCHITECTURE.md` | `Fixed in Flight Recorder by the table of orc's real event values in its ARCHITECTURE.md; still open in the factory.` |
| `adrs-that-piled-up` | ADRs that piled up | `ec0bc2dcdc5d4b8cb879952029d0745c`, `cecd157a8dd54ae3b5b94e7ba2d4d4e1` | `https://github.com/richardkdrew/flight-recorder/pull/14` | `Found, not yet fixed.` |

What each story tells:

- **The proposal that was built:** after the test agent on flight-ask hit a usage limit, the rerun stopped on the half-written files it left; `flight propose`, built in flight-propose, turned that note into a proposal, which you opened on the factory, and the factory fixed it in its change "an agent that stops early keeps its work" (its pull request #71).
- **The file the harness would not write:** flight-ask's spec required `.npmrc`, the engineering agent's harness refused to write it, and the review blocked for three rounds; the file was merged by hand in Flight Recorder's pull request #19, which the front-door note shows then blocked releases; the factory's list of files agents may not write is still open.
- **Guessed event values:** flight-retro's draft spec took orc's event values from a synthetic log; Flight Recorder's ARCHITECTURE.md now holds a table of orc's real values; the factory side is still open.
- **ADRs that piled up:** during flight-propose, revisions within one unmerged change left ADRs 0005, 0006 and 0007 for one decision, because the design agent must write a new ADR for each changed decision and cannot delete files; found, not yet fixed.

**Front page.**
`src/content/docs/index.mdx` uses Starlight's `splash` template: a hero with the title and the pitch ("the factory built the thing that critiques the factory"), actions to the first concept page and the timeline, and a `CardGrid` of `LinkCard`s to every concept page and story (AC2).

**The timeline** (AC4, AC5, AC7).
`src/pages/timeline.astro` renders inside Starlight's own `StarlightPage`, so it has Starlight's header, sidebar, search and styles, with no CSS of its own.
It reads the `events` collection at build time; the grouping is one small pure function in `src/timeline.ts`:

- one section per distinct `delivery`, in the order of each delivery's first line, headed (as an `<h2>` with the change's name as its `id`) by its change's name and linking to its pull request, or saying `No pull request found` when the delivery's events have none;
- an event with no delivery goes in the section of the delivery that has the same `pull_request`, and one that matches none goes in a last section, `Not linked to a delivery` (the approved export has none of either);
- within a section, a plain HTML table in the file's order, one row per event with the event's `id` as the row's `id`: its time, its type, and its `data` as key and value pairs, every value rendered through Astro's escaping expressions, never `set:html`, since friction notes are untrusted text.

The cost sentences of AC4 sit at the top of the page in a Starlight `Aside`, because ADR 0008 in Flight Recorder requires anything that shows `cost_usd` to say what it is; Codex runs in the data hold `cost_usd: null`, which the second sentence explains.
The Aside is written in the `.astro` file, not Markdown, so its apostrophes stay straight.
The timeline needs no JavaScript; links to an event are plain anchors, `/timeline/#<event id>`, which is also what the live part's answers will link to.

**Packages and the Makefile** (AC10, AC13).
`package.json` names exact versions, the newest stable `astro` and `@astrojs/starlight` when the build starts, and `"license": "MIT"`; `package-lock.json` is committed.
The installed packages are a Make target, as in Flight Recorder's Makefile: `PACKAGES := node_modules/.package-lock.json`, built from `package-lock.json` by `npm ci --ignore-scripts --no-audit --no-fund`.
`npm ci` installs exactly what the lock file holds, and skipping install scripts stops any package running its own code on the machine at install time; a package that turns out to need its install script is rebuilt by name in that recipe with a comment saying why.
`make setup` runs the same install; every target that runs a package's tool depends on `$(PACKAGES)` and calls the tool with `npx --no-install`, so a fresh clone installs the locked packages first and never fetches a lone copy of a tool.
This matters because `main`'s `deploy.yml` builds each preview with `make build` alone, never `make setup`: `make build` depends on `$(PACKAGES)`, then runs `astro build`, which writes `dist/` (Starlight's `404.html` included), so `wrangler.json` does not change (AC13).
`make dev` still builds and serves `dist/` with Wrangler on port 8787.
I do not add an `.npmrc` for `save-exact` and `ignore-scripts`: the factory's harness has refused to write that file before (the second story), and the flags in the Makefile plus `scripts/check_packages.py` give the same guarantees.
`make check` runs, in order: `check-packages` (`scripts/check_packages.py package.json`, which needs no packages), `check-audit` (`npm audit --omit=dev --audit-level=high`, depending on `$(PACKAGES)`), `make build`, and `check-pages` (`scripts/check_site.py`, now over `dist/`: each page's language, title and links to the site's own files, and that `index.html` and `404.html` exist).
The audit leaves out dev dependencies because what ships is the pages that `astro`, Starlight and their dependencies produce; `wrangler` only serves and deploys them and runs on no visitor's machine.
The build and every check set `ASTRO_TELEMETRY_DISABLED=1`, so Astro reports nothing.

**Deploy.**
As the profile set up and Flight Recorder's ARCHITECTURE.md says: orc deploys a preview for each change and production on a release, through `.github/workflows/deploy.yml`, with the Cloudflare secrets you store with `scripts/bootstrap-cloudflare` once the repository exists.
There is no separate staging deploy on every merge; each change's preview takes its place, as the profile sets up.
Nothing runs on Cloudflare but static assets, so `wrangler.json` gains nothing.
This change does not edit `.github/workflows/deploy.yml`: you are adding its `actions/setup-node` step to `main` by hand in pull request #2 on this repository, since orc always runs `main`'s copy.

**Files this change touches beyond the site's own** (each named, as AGENTS.md and orc require):

- `package.json` and `package-lock.json`: `astro` and `@astrojs/starlight` added at exact versions, and `"license": "MIT"`; `wrangler` unchanged.
- New `LICENSE`: the MIT licence, with the same copyright holder as Flight Recorder's and the year 2026 (Q2).
- `.github/workflows/ci.yml`: `actions/setup-node`, at the same pinned commit and Node 24 as the other jobs, added to the `make check` and `make build` jobs, which now need Node; no job is renamed.
- `Makefile`, `scripts/check_site.py`, new `scripts/check_packages.py`, `.gitignore` (adds `.astro/`), new `astro.config.mjs`, `tsconfig.json` (extends `astro/tsconfigs/strict`), and `AGENTS.md`, which says what the site is for and replaces the "no build step" rule with the Starlight rules.
- `site/` is removed: Starlight's sources in `src/` replace it.

**Earlier tests replaced.**
No earlier criterion exists in this repository, but the profile's starter tests and smoke check look for a bare `<h1>`, and Starlight writes `<h1 id="_top" ...>`.
The test agent may replace `acceptance/starter.test.mjs` with the tests for AC2 and AC11, and change the front page check in `acceptance/smoke` to match an `<h1` with attributes; nothing else in `acceptance/` changes.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched as a visitor would: `/`, the eight `/concepts/<slug>/`, the four `/stories/<slug>/`, `/timeline/` and `/no-such-page`, parsed as HTML text (AC2 to AC9, AC11, AC12).
- `data/events.jsonl` read from disk, and its SHA-256 digest computed with Node's built-in `node:crypto` (AC1, and as the expected values for AC3 to AC8).
- `python3 scripts/check_packages.py <file>` on fixture `package.json` files the test writes to a temporary folder, and the Makefile's `check` recipe read as text, or `make -n check`, for the commands it runs (AC10).
- AC9 covers every HTML file in `dist/` after `make build`, not only the pages above.
- `make build` run in a temporary folder holding a copy of the files `git ls-files` lists, with no `node_modules/`, then that folder's `node_modules/.package-lock.json` and `dist/` read from disk (AC13); it needs the npm registry, as CI has.

## Out of scope

- The live part: asking questions, the retro, model calls, a Worker, D1, Turnstile, AI Gateway and the spending caps.
- How the site shares Flight Recorder's core, and moving it into Flight Recorder's workspace.
- Interactive filtering or charts on the timeline, and pages per delivery or per event.
- A custom domain, a logo, a non-default accent colour or fonts.
- Installable as a PWA (manifest, service worker, offline), HTML and CSS validation, an automated accessibility audit, a Lighthouse score of 95 and a content security policy: left out for now (Q3).
- Changing the export or `data/events.jsonl` in any way, or any other project's data.
- Any link to the factory's repository.
- Editing `.github/workflows/deploy.yml`: you add its `setup-node` step by hand in pull request #2.
- Editing Flight Recorder's own `docs/ARCHITECTURE.md`, which still says `apps/web`: that fix goes in Flight Recorder's next change, not this repository.

## Assumptions

- Criteria start at AC1, since this repository has no earlier spec.
- AC1's SHA-256 digest is the figure you gave for the approved export; I did not compute it myself, since I run no programs.
- To stay within 12 criteria with AC13 added, the cost sentences that were AC6 are now part of AC4, unchanged; AC6 is retired rather than reused, so no id changes meaning.
- The theme keeps Starlight's default accent colour and fonts and has no logo image: you judge by content, and each is a one-line setting to change later.
- `cost_usd` and every other value is shown as the file holds it, unrounded, and a Codex run's missing estimate as `null`, so the timeline is exactly the approved export; the cost sentences of AC4 explain both.
- The timeline is one page with all 237 events, so every event has one stable address, `/timeline/#<id>`, for concept pages, stories and the live part's answers.
- The story slugs, titles, status sentences and the evals page's checked phrases are my wording of your answers; each is a one-line correction.
- The second story keeps the slug `the-file-the-harness-would-not-write` from my recommendation, which you called `.npmrc`.
- The third story links to Flight Recorder's `docs/ARCHITECTURE.md` on `main`, where you say the table of orc's real values is, without an anchor, since a heading's anchor could change.
- "The factory side is still open" for guessed event values is stated as that, without naming what the factory's fix would be.
- Astro turns straight quotes in Markdown into curly ones, so AC8 compares text with curly quotes made straight, rather than turning that setting off.
- The acceptance tests read served HTML with `fetch`, as the profile's tests do, rather than driving a browser: this change has no client-side behaviour to drive, a browser driver would be a new dependency, and Starlight's own search, theme toggle and mobile menu are its own and not retested.
- No TypeScript checker, linter, formatter or unit-test runner is added (each would be a package you have not agreed); the content schema fails the build on bad data, and the timeline's grouping is checked through AC4 and AC5.
- Node stays at 24 in CI, as the profile pins it, rather than a newer Node, since the newest Astro's supported range is what decides and I could not check it here.
- This change's own preview is built by `main`'s `deploy.yml`, so it gets Node 24 only once your pull request #2 is merged; before that it uses the runner's preinstalled Node, and if that is older than the pinned Astro supports, the preview build fails; I could not check the runner's Node version, so merging #2 before this change's preview is the safe order.
- The Makefile keeps Flight Recorder's install target and `npx --no-install`, but not its `fnm` and `.node-version` wrapper: CI pins Node 24 itself, and you did not ask for it here.
- Astro's `site` setting is left unset until there is a known address, so Starlight writes no sitemap.
- I could not check the current versions of Astro and Starlight, or that they install with `--ignore-scripts`; the engineer pins the newest stable ones and rebuilds any package that needs its install script, as the Approach says.
- That Starlight's not-found page holds `Page not found` is from Starlight's English strings as I know them; if it reads differently, AC11 needs your correction rather than a custom 404 page.

## Later

- The live part, as its own change, with how it shares Flight Recorder's core.
- Each item Q3 leaves out (a PWA, validation, an accessibility audit, Lighthouse, a content security policy), each as its own change with its package named for your agreement.
- A custom domain, then Astro's `site` setting and Starlight's sitemap.
- A logo, an accent colour and fonts, if you want them.
- More stories, and updates to these four as the factory closes what is still open.
- Updating Flight Recorder's `docs/ARCHITECTURE.md` to point at this repository instead of `apps/web`, in Flight Recorder's next change.
- A check in this repository that a new `data/events.jsonl` holds no path or email address before it is committed.
