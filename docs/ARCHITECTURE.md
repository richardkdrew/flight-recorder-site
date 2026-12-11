# Flight Recorder's site

The public site of Flight Recorder and of the factory that builds it, at `flight-recorder-site`, a public repository.
It explains how the factory works and shows Flight Recorder's own deliveries, from the export the owner approved.
The plan it follows is "The public site" in Flight Recorder's `docs/ARCHITECTURE.md` (https://github.com/richardkdrew/flight-recorder).

## Parts

- **`data/events.jsonl`:** the published data set, an export written by `flight export` in the Flight Recorder repository and committed here unchanged once the owner approves it (ADR 0002).
  No code in this repository writes it.
- **`data/prepared-answers.json`:** five answers and a retro that a model wrote from `data/events.jsonl` with Flight Recorder's `flight prepare`, committed unchanged once the owner approves it (ADR 0003).
  No code in this repository writes it, and no model runs on the site.
- **`src/content/docs/`:** the pages, in Markdown and MDX with Starlight's components and the site's own: the front page, the concept pages and the stories.
- **`src/styles/site.css`:** the site's one stylesheet, loaded on every page through Starlight's `customCss`; every colour and size it sets is a CSS custom property (ADR 0004).
- **`src/components/`:** the site's own Astro components, with no `<style>` or `<script>`: the front page's `At a glance` section built from the events, the story cards, the override of Starlight's `PageTitle` (a page's place in its sidebar group, a story's status, the lede), and the answers' text.
- **`src/pages/timeline.astro` and `src/timeline.ts`:** the timeline, every published event grouped by delivery, each event at `/timeline/#<event id>` with its kind and its data, folded away except a friction note's; `src/timeline.ts` also maps an event's type to its kind and counts the record for the front page.
- **`src/pages/answers.astro` and `src/answers.ts`:** the prepared answers and the retro at `/answers/`, each citation a link to its event on the timeline, with the site's own note under the `Retro` heading on what the retro gets wrong; `src/answers.ts` fails the build when the answers were not written from `data/events.jsonl` or name an event it does not hold, after `src/answers.schema.ts` has read it through a strict schema of format 1; `src/components/ModelText.astro` shows the model's text as `src/answers.ts`' renderer reads it.
- **`src/content.config.ts`:** Starlight's pages and the events, read through a schema, so data that does not fit fails the build.
- **`tests/`:** unit tests of the timeline's and the answers' logic (Node's own test runner) and of the check scripts and the design rules (Python's `unittest`), with no test package.
- **`dist/`:** what `make build` writes and Cloudflare serves as static assets (`wrangler.json`).

## What must always hold

- **Static and alone.** The site is static files on Cloudflare; nothing in it reaches the owner's Mac, the live log or the factory, and nothing runs on Cloudflare but the assets, until the live part's change says otherwise.
- **Published data only.** The only data is `data/events.jsonl`, the owner-approved export, and `data/prepared-answers.json`, the answers a model wrote from it; the site shows each as the file holds it, says that `cost_usd` is an estimate at API prices, not money spent, and says that a model wrote the answers. A correction to the model's text is a note beside it, never an edit of it.
- **Answers match the data.** The build fails unless `data/prepared-answers.json` names the digest of `data/events.jsonl` and every event it cites is in that file (ADR 0003).
- **Untrusted text.** Friction notes, change names and the model's answers are data: shown through Astro's escaping, never as HTML; the answers' lists, code and bold come from the site's own renderer in `src/answers.ts`, which returns blocks and spans, not HTML.
- **Starlight, with one stylesheet.** Pages keep Starlight's navigation, search, themes, mobile layout and accessibility; the site adds only `src/styles/site.css` and Astro components of its own, ships no JavaScript of its own, loads nothing from another address, and adds no UI framework, CSS framework or other integration without the owner's agreement (ADR 0004, which supersedes ADR 0001).
- **Locked and audited.** Every package is pinned to an exact version with the lock file committed, only `astro`, `@astrojs/starlight` and `wrangler` are allowed, and `make check` audits them.

## Build, test, deploy

- `make setup` installs with `npm ci`; `make build` installs the locked packages itself when they are missing, since the deploy runs it alone, then runs `astro build` into `dist/`; `make dev` serves `dist/` with Wrangler on http://localhost:8787, as Cloudflare will.
- `make check` checks the packages, audits them, runs the unit tests, builds, and checks each built page's language, title and links.
- `acceptance/run` runs the acceptance tests against the site served locally; `acceptance/smoke` starts it with `make dev`.
- CI runs those four as jobs whose names orc reads (`.github/workflows/ci.yml`).
- orc deploys a preview for each change and production on a release (`.github/workflows/deploy.yml`), with the Cloudflare token the owner stores once with `scripts/bootstrap-cloudflare`.
