---
title: The site
status: draft
size: full
criteria:
  - id: AC1
    kind: new
    text: "`data/events.jsonl` is the approved export byte for byte: 237 lines, 114,700 bytes, each line ending in a newline, the first line's `id` `ef7a12f9d729459a9ac3319ac25779b0` and the last line's `id` `5261dc96d90a484d86caeca1959c7a97`."
  - id: AC2
    kind: new
    text: "The front page `/` answers 200 with `Flight Recorder` as its `<h1>` and links to every concept page, every story and `/timeline/`; every concept page, every story and the timeline has a sidebar that links to all of them, the eight concept pages first in the order listed in the spec's Approach, then the stories, then the timeline."
  - id: AC3
    kind: new
    text: "Each of the eight concept pages answers 200 at its address in the Approach, with its title from the Approach as its `<h1>`; each one except `/concepts/evals/` links to at least one `/timeline/#<id>` whose `<id>` is an event id in `data/events.jsonl`, and to at least one pull request address that appears in `data/events.jsonl`; `/concepts/evals/` holds the sentence `The published data holds no eval runs yet.`"
  - id: AC4
    kind: new
    text: "`/timeline/` answers 200 and has five sections, one per delivery, in this order and headed by these names: `flight-ask`, `flight-retro`, `flight-propose`, `front-door`, `curated-export`; each section links to its delivery's pull request, `https://github.com/richardkdrew/flight-recorder/pull/` followed by 2, 8, 14, 17 and 20 respectively."
  - id: AC5
    kind: new
    text: "Each of the 237 events in `data/events.jsonl` appears exactly once on `/timeline/`, in an element whose `id` is the event's `id`, inside the section whose pull request equals the event's `pull_request`, in the file's order; the element shows the event's `time` and `type` as the file holds them, and each key of its `data` with its value (a string as it is, any other value as its JSON text), so every friction note's text, once HTML entities are decoded, appears on the page as written."
  - id: AC6
    kind: new
    text: "`/timeline/` holds the sentence `cost_usd is the harness's estimate of each run at API prices, not money spent: the factory runs on subscriptions.`"
  - id: AC7
    kind: new
    text: "Every link to `/timeline/#<id>` on any page of the site lands on an element of `/timeline/` whose `id` is `<id>`."
  - id: AC8
    kind: new
    text: "Each story chosen in Q1 answers 200 at `/stories/<slug>/`, and links to at least one `/timeline/#<id>` whose event in `data/events.jsonl` has the type `orc.friction.noted.v1`, and to at least one pull request on `https://github.com/richardkdrew/flight-recorder/pull/`."
  - id: AC9
    kind: new
    text: "No page the site serves holds `/Users/`, `/home/` or `/private/`, or any text matching `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}` (an email address)."
  - id: AC10
    kind: new
    text: "`python3 scripts/check_packages.py <package.json>` exits 1 and names the package when any version in `dependencies` or `devDependencies` is not an exact version (such as `^6.0.0`, `~6.0.0`, `>=6`, `*` or `latest`), or when either names a package other than `astro`, `@astrojs/starlight` (dependencies) and `wrangler` (devDependencies), and exits 0 on the repository's own `package.json`; `make check` runs it and `npm audit --omit=dev --audit-level=high`, and fails when either fails."
  - id: AC11
    kind: existing
    text: "An unknown address, such as `/no-such-page`, answers 404 with a page that holds `Page not found`."
questions:
  - id: Q1
    question: "Which stories should the first version tell, and for each, which fix (and ADR, if any) does it end in? The published data shows the friction notes and Flight Recorder's pull requests, but not the factory changes that answered them, and I could not tell those from the factory's ADR dates."
    recommendation: "Three, each from notes in the data to where the public record shows the answer: `the-file-the-harness-would-not-write` (the `.npmrc` notes on flight-ask and front-door, ending at flight-recorder pull request 19), `guessed-event-values` (the flight-retro note that the spec took orc's values from a synthetic log, ending at the table of orc's real values in Flight Recorder's ARCHITECTURE.md), and `adrs-that-piled-up` (the two flight-propose notes about ADRs 0005 to 0007); tell me the factory change behind any of them and the story names it, without linking the factory's repository."
    answer: null
  - id: Q2
    question: "Which licence should the public repository carry?"
    recommendation: "MIT for the code and the pages, the same as Flight Recorder, so a visitor may reuse either; without a licence file the repository is public but all rights reserved."
    answer: null
  - id: Q3
    question: "May this first version leave out the parts of your UI.md static-site baseline that each need a package or integration you have not agreed: installable as a PWA (manifest, service worker, offline), HTML and CSS validation, an automated accessibility audit, Lighthouse at 95 and a content security policy?"
    recommendation: "Yes: Starlight already gives accessible, valid, light pages and you asked for no other integrations, so add each as its own later change with the package it needs named for your agreement, rather than hand-building a service worker or audits now."
    answer: null
---

# The site

## What

Flight Recorder's public site: a front page, eight short concept pages that explain how the factory works, a few stories of the factory finding its own problems, and a timeline of every published event, grouped by delivery and linked to its pull request.
It is built with Astro Starlight in this repository, `flight-recorder-site`, from the export you approved, which is committed unchanged as `data/events.jsonl`, and it deploys to Cloudflare as static files through the existing workflows.
Nothing in it runs code on Cloudflare, calls a model or reaches your Mac; the live part (ask and the retro) is the next change.

## Approach

**Where it lives.**
A separate repository for now, as you decided, because the site is static pages and data and is cheap to move.
Flight Recorder's `docs/ARCHITECTURE.md` plans the site as `apps/web` in its own workspace; how the live part shares Flight Recorder's core (as a package, a copy, or by moving the site back into that workspace) is decided in the live part's spec, not here.
ADR 0001 records this, with a `Revisit when:` for the live part.

**Stack** (follows Flight Recorder's ARCHITECTURE.md and your request; departs from UI.md's weight rule, with the reason given there).
Astro with `@astrojs/starlight`, and nothing else in `dependencies`; `wrangler` stays the one dev dependency, serving `dist/` locally and deploying it, as the profile set up.
Starlight's own components only (`Card`, `CardGrid`, `LinkCard`, `Aside`, `Badge`, `Steps`, `Tabs`, and `StarlightPage` for the timeline), its built-in MDX and Pagefind search, and no other integration.
No CSS file and no layout: the theme stays Starlight's default accent, system fonts and a text title, `Flight Recorder`, with no logo image (see Assumptions); its one setting beyond the title is a GitHub social link to `https://github.com/richardkdrew/flight-recorder`.
No React or other UI framework, no TypeScript checker, linter or unit-test runner: the only logic is grouping events for the timeline, which the schema and the acceptance tests cover.
This is the heavier option UI.md asks a reason for: a framework is chosen so no one designs pages by hand, as Flight Recorder's ARCHITECTURE.md decides.

**The data** (AC1; ADR 0002).
The approved export is copied in unchanged as `data/events.jsonl`; no code ever writes it, and a new export is a change of its own that you approve.
`src/content.config.ts` defines Starlight's `docs` collection and an `events` collection, read with Astro's `file()` loader and a parser that splits lines, checked against a schema from `astro/zod` (the zod Astro ships, so no new package): every key of the published format (`change`, `data`, `delivery`, `id`, `project`, `pull_request`, `source`, `time`, `type`), `project` exactly `flight-recorder`, and `pull_request` either null or an address on `https://github.com/richardkdrew/flight-recorder/pull/`.
A line that fails the schema fails the build, so a bad export never deploys.

**Pages and addresses.**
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
The published data holds no `orc.eval.finished.v1` event, so the evals page explains the evals and says so in the sentence AC3 gives.
Stories are `src/content/docs/stories/<slug>.mdx`, the ones Q1 settles; each starts from friction notes on the timeline and names no project but `flight-recorder` and the factory (AC8, AC9).
The front page, `src/content/docs/index.mdx`, uses Starlight's `splash` template: a hero with the title and the pitch ("the factory built the thing that critiques the factory"), actions to the first concept page and the timeline, and a `CardGrid` of `LinkCard`s to every concept page and story (AC2).

**The timeline** (AC4 to AC7).
`src/pages/timeline.astro` renders inside Starlight's own `StarlightPage`, so it has Starlight's header, sidebar, search and styles, with no CSS of its own.
It reads the `events` collection at build time; the grouping is one small pure function in `src/timeline.ts`:

- one section per distinct `delivery`, in the order of each delivery's first line, headed (as an `<h2>` with the change's name as its `id`) by its change's name and linking to its pull request, or saying `No pull request found` when the delivery's events have none;
- an event with no delivery goes in the section of the delivery that has the same `pull_request`, and one that matches none goes in a last section, `Not linked to a delivery` (the approved export has none of either);
- within a section, a plain HTML table in the file's order, one row per event with the event's `id` as the row's `id`: its time, its type, and its `data` as key and value pairs, every value rendered through Astro's escaping expressions, never `set:html`, since friction notes are untrusted text.

The sentence of AC6 sits at the top of the page in a Starlight `Aside`, because ADR 0008 in Flight Recorder requires anything that shows `cost_usd` to say what it is.
The timeline needs no JavaScript; links to an event are plain anchors, `/timeline/#<event id>`, which is also what the live part's answers will link to.

**Checks** (AC10).
`package.json` names exact versions, the newest stable `astro` and `@astrojs/starlight` when the build starts, and `package-lock.json` is committed; `make setup` runs `npm ci --ignore-scripts --no-audit --no-fund` (TYPESCRIPT.md section 2), and a package that turns out to need its install script is rebuilt by name in `make setup` with a comment saying why.
I do not add an `.npmrc` for `save-exact` and `ignore-scripts`: the factory's harness has refused to write that file before, and the flags in the Makefile plus `scripts/check_packages.py` give the same guarantees.
`make check` runs, in order: `make setup`, `check-packages` (`scripts/check_packages.py package.json`), `check-audit` (`npm audit --omit=dev --audit-level=high`), `make build`, and `check-pages` (`scripts/check_site.py`, now over `dist/`: each page's language, title and links to the site's own files, and that `index.html` and `404.html` exist).
The audit follows TYPESCRIPT.md section 10: `--omit=dev` audits what produces the pages that ship (`astro`, Starlight and their dependencies) and not `wrangler`, which only serves and deploys them.
The build and every check set `ASTRO_TELEMETRY_DISABLED=1`, so Astro reports nothing.
`make build` runs `astro build`, which writes `dist/` (Starlight's `404.html` included), so `wrangler.json` does not change; `make dev` still builds and serves `dist/` with Wrangler on port 8787.

**Deploy.**
As the profile set up and Flight Recorder's ARCHITECTURE.md says: orc deploys a preview for each change and production on a release, through `.github/workflows/deploy.yml`, with the Cloudflare secrets you store with `scripts/bootstrap-cloudflare` once the repository exists.
This follows the profile; it departs from DEPLOY.md's `staging` on every merge, which the profile replaces with a preview per change.
Nothing runs on Cloudflare but static assets, so `wrangler.json` gains nothing.

**Files this change touches beyond the site's own** (each named, as AGENTS.md and orc require):

- `package.json` and `package-lock.json`: `astro` and `@astrojs/starlight` added at exact versions; `wrangler` unchanged.
- `.github/workflows/ci.yml`: `actions/setup-node`, at the same pinned commit and Node 24 as the other jobs, added to the `make check` and `make build` jobs, which now need Node; no job is renamed.
- `.github/workflows/deploy.yml`: the same `actions/setup-node` step added to the `build` job before `make build`; nothing else changes.
- `Makefile`, `scripts/check_site.py`, new `scripts/check_packages.py`, `.gitignore` (adds `.astro/`), new `astro.config.mjs`, `tsconfig.json` (extends `astro/tsconfigs/strict`), and `AGENTS.md`, which says what the site is for and replaces the "no build step" rule with the Starlight rules.
- `site/` is removed: Starlight's sources in `src/` replace it.

**Earlier tests replaced.**
No earlier criterion exists in this repository, but the profile's starter tests and smoke check look for a bare `<h1>`, and Starlight writes `<h1 id="_top" ...>`.
The test agent may replace `acceptance/starter.test.mjs` with the tests for AC2 and AC11, and change the front page check in `acceptance/smoke` to match an `<h1` with attributes; nothing else in `acceptance/` changes.

**Test seams.**

- The site served by `startSite()` from `acceptance/site.mjs`, fetched as a visitor would: `/`, the eight `/concepts/<slug>/`, `/stories/<slug>/`, `/timeline/` and `/no-such-page`, parsed as HTML text (AC2 to AC9, AC11).
- `data/events.jsonl` read from disk (AC1, and as the expected values for AC3 to AC8).
- `python3 scripts/check_packages.py <file>` on fixture `package.json` files the test writes to a temporary folder, and the Makefile's `check` recipe read as text, or `make -n check`, for the commands it runs (AC10).
- AC9 covers every HTML file in `dist/` after `make build`, not only the pages above.

## Out of scope

- The live part: asking questions, the retro, model calls, a Worker, D1, Turnstile, AI Gateway and the spending caps.
- How the site shares Flight Recorder's core, and moving it into Flight Recorder's workspace.
- Interactive filtering or charts on the timeline, and pages per delivery or per event.
- A custom domain, a logo, a non-default accent colour or fonts.
- The UI.md baseline items Q3 asks about.
- Changing the export or `data/events.jsonl` in any way, or any other project's data.
- Editing Flight Recorder's own `docs/ARCHITECTURE.md`, which still says `apps/web`.

## Assumptions

- Criteria start at AC1, since this repository has no earlier spec.
- The theme keeps Starlight's default accent colour and fonts and has no logo image: you judge by content, and each is a one-line setting to change later.
- `cost_usd` and every other value is shown as the file holds it, unrounded, so the timeline is exactly the approved export; the sentence of AC6 explains `cost_usd`.
- The timeline is one page with all 237 events, so every event has one stable address, `/timeline/#<id>`, for concept pages, stories and the live part's answers.
- Stories link only to Flight Recorder's pull requests and timeline events, never to the factory's repository, whose visibility I do not know; they name the factory but no other project.
- The acceptance tests read served HTML with `fetch`, as the profile's tests do, rather than Playwright, which UI.md makes firm: this change has no client-side behaviour to drive, and a browser would be a new dependency; Starlight's own search, theme toggle and mobile menu are its own and not retested.
- No TypeScript checker, linter, formatter or unit-test runner is added (each would be a package you have not agreed); the content schema fails the build on bad data, and the timeline's grouping is checked through AC4 and AC5.
- Node stays at 24 in CI, as the profile pins it, rather than TYPESCRIPT.md's Node 26, since the newest Astro's supported range is what decides and I could not check it here.
- This change's own preview is built by `main`'s `deploy.yml`, which has no `setup-node` step yet, so it uses the runner's preinstalled Node; if that is older than the pinned Astro supports, the preview build fails, and the fix is to merge the workflow change first or allow it past; I could not check the runner's Node version.
- Astro's `site` setting is left unset until there is a known address, so Starlight writes no sitemap.
- The owner standards folder has no template for `docs/ARCHITECTURE.md`, so I wrote it from the four parts the brief asks for.
- I could not check the current versions of Astro and Starlight, or that they install with `--ignore-scripts`; the engineer pins the newest stable ones and rebuilds any package that needs its install script, as the Approach says.
- That Starlight's not-found page holds `Page not found` is from Starlight's English strings as I know them; if it reads differently, AC11 needs your correction rather than a custom 404 page.

## Later

- The live part, as its own change, with how it shares Flight Recorder's core.
- Each UI.md baseline item Q3 leaves out, with its package named for your agreement.
- A custom domain, then Astro's `site` setting and Starlight's sitemap.
- A logo, an accent colour and fonts, if you want them.
- More stories, as new friction notes lead to fixes.
- Updating Flight Recorder's `docs/ARCHITECTURE.md` to point at this repository instead of `apps/web`.
- A check in this repository that a new `data/events.jsonl` holds no path or email address before it is committed.
