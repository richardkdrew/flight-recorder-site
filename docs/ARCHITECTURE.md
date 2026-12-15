# Flight Recorder's site

The public site of Flight Recorder and of the factory that builds it, at `flight-recorder-site`, a public repository.
It explains how the factory works, shows Flight Recorder's own deliveries from the export the owner approved, and lets a visitor ask their own question about that export, answered live by a model under a spending cap.
The plan it follows is "The public site" in Flight Recorder's `docs/ARCHITECTURE.md` (https://github.com/richardkdrew/flight-recorder).

## Parts

- **`data/events.jsonl`:** the published data set, an export written by `flight export` in the Flight Recorder repository and committed here unchanged once the owner approves it (ADR 0002).
  No code in this repository writes it.
- **`data/prepared-answers.json`:** five answers and a retro that a model wrote from `data/events.jsonl` with Flight Recorder's `flight prepare`, committed unchanged once the owner approves it (ADR 0003).
  No code in this repository writes it; showing it calls no model.
- **`src/content/docs/`:** the pages, in Markdown and MDX with Starlight's components and the site's own: the front page (what the site is, who made it and why, then a six-part overview), `terms.mdx` (the words the site uses, each with its own anchor, which the front page links to), `architecture.mdx` (the whole system in one diagram), the concept pages, the stories, and `live/paid-for.mdx`, how live questions are paid for.
- **`src/menu.mjs`:** the menu, written once: five groups, each named for what it is about (the factory or Flight Recorder) and each holding one kind of page (The factory: start here, how it works, stories; Flight Recorder: the record, answers), each with its pages and a line for its card; `astro.config.mjs` builds Starlight's sidebar from it and the front page's cards read it.
- **`src/styles/site.css`:** the site's one stylesheet, loaded on every page through Starlight's `customCss`; every colour and size it sets is a CSS custom property (ADR 0004, superseded by ADR 0005 only for scripts).
- **`src/components/`:** the site's own Astro components, with no `<style>`: the front page's `At a glance` section built from the events, the architecture diagram on `/architecture/` (inline SVG coloured by the stylesheet, with its text version), the front page's six-part overview drawn the same way, a story's link with its status, the front page's cards for the menu's groups, the override of Starlight's `PageTitle` (a page's place in its sidebar group, a story's status, the lede), the answers' text, and the two live components, `LiveQuestions.astro` and `LiveSpending.astro`, the only ones with a `<script>` (ADR 0005).
- **`src/pages/timeline.astro` and `src/timeline.ts`:** the timeline, every published event grouped by delivery, each event at `/timeline/#<event id>` with its kind and its data, folded away except a friction note's; `src/timeline.ts` also maps an event's type to its kind, counts the record for the front page, and holds the site's own table of readable titles for the changes, which every page shows instead of a change's name (the name stays only in the section's anchor); the build fails for a change with no title.
- **`src/pages/answers.astro` and `src/answers.ts`:** the prepared answers and the retro at `/answers/`, each citation a link to its event on the timeline, with a note of the site's own under the `Retro` heading only when the retro, checked against the log, gets something wrong (the current file's gets nothing wrong, so it has none; a change that replaces the answers file adds one only then); `src/answers.ts` fails the build when the answers were not written from `data/events.jsonl` or name an event it does not hold, after `src/answers.schema.ts` has read it through a strict schema of format 1; `src/components/ModelText.astro` shows the model's text as `src/answers.ts`' renderer reads it, and the live page's script uses the same renderer.
- **`src/pages/live.astro` and `src/live/`:** the live page at `/live/`, where a visitor asks a question or runs a retro; `src/live/page.ts` and `src/live/paid-for-page.ts` are the pages' scripts, `src/live/messages.ts` the messages they show, and `src/live/ledger.ts` the ledger's rules (the 10-an-hour count, the day's 0.50 US dollars, the figures), pure and importing nothing.
- **`src/worker/`:** the Worker, which serves `/api/live/*` only: it checks Turnstile, asks the ledger, and runs `ask()` or `propose()` from `@flight/core` (installed from a Flight Recorder release) with `claude-haiku-5-5` through Cloudflare's AI Gateway; `EventLog`, a SQLite-backed Durable Object named by the digest of `data/events.jsonl`, holds the events the core queries (ADR 0006).
  It is type-checked on its own (`src/worker/tsconfig.json`), against the runtime's types that `wrangler types` generates from `wrangler.json` into `src/worker/worker-configuration.d.ts`.
- **The ledger:** one D1 database, `flight-recorder-site-ledger`, bound by production and by every preview, holding each run's cost, the hourly counts under a daily salted hash, and the day's salt (ADR 0006).
- **`src/content.config.ts`:** Starlight's pages and the events, read through a schema, so data that does not fit fails the build.
- **`tests/`:** unit tests of the timeline's, the answers', the ledger's and the messages' logic (Node's own test runner) and of the check scripts and the design rules (Python's `unittest`), with no test package.
- **`dist/`:** what `make build` writes: the pages, which Cloudflare serves as static assets, and the bundled Worker in `dist/_worker/`, which is never served as a file (`wrangler.json`).

## What must always hold

- **Static pages, one small Worker.** Every page is a static file; the Worker answers only `/api/live/*`, and reaches only Turnstile's `siteverify` and AI Gateway. Nothing reaches the owner's Mac, the live log or the factory (ADR 0006).
- **Published data only.** The only data is `data/events.jsonl`, the owner-approved export, and `data/prepared-answers.json`, the answers a model wrote from it; the live model reads only the bundled `data/events.jsonl`. The site shows each as the file holds it, says that `cost_usd` is an estimate at API prices, not money spent, and says that a model wrote the answers. A correction to the model's text is a note beside it, never an edit of it.
- **Answers match the data.** The build fails unless `data/prepared-answers.json` names the digest of `data/events.jsonl` and every event it cites is in that file (ADR 0003); a live answer is shown only when the core has checked its citations.
- **Spending is capped in code.** Every live run is behind Turnstile and at most 10 an hour per visitor; the core asks the ledger before every model call, and each call first holds 0.02 US dollars of the UTC day's 0.50, in the one statement that checks it fits beside what is spent and held by the calls in flight, so calls at once cannot together pass the cap; the reply's cost then replaces the hold. The 0.50 US dollars are shared by production and every preview; a reply served from AI Gateway's cache costs nothing in the ledger, as with Anthropic. Anthropic's 16-dollar monthly workspace limit is the backstop.
- **No model in tests.** No test or smoke check calls the model or spends money: tests use recorded replies against a fake gateway, and the smoke check only checks that the routes answer and refuse.
- **No visitor's address is stored.** The hourly count is kept under an HMAC of the address with a salt made each UTC day and deleted the next; runs and logs hold no address.
- **Untrusted text.** Friction notes, change names, visitors' questions and the model's answers are data: shown through Astro's escaping or `textContent`, never as HTML; the answers' lists, code and bold come from the site's own renderer in `src/answers.ts`, which returns blocks and spans, not HTML.
- **Starlight, with one stylesheet.** Pages keep Starlight's navigation, search, themes, mobile layout and accessibility; the site adds only `src/styles/site.css` and Astro components of its own, loads nothing from another address except Turnstile's script on `/live/`, ships JavaScript of its own only on `/live/` and `/live/paid-for/`, and adds no UI framework, CSS framework or other integration without the owner's agreement (ADR 0005, which supersedes ADR 0004).
- **One look.** Every page follows "The look" below; a page that departs from it says why in its spec.
- **Locked and audited.** Every package is pinned, with the lock file committed: `astro`, `@astrojs/starlight`, `@anthropic-ai/sdk` and `zod` at exact versions, `@flight/core` at its release URL checked by the lock file's integrity, and `wrangler` and `typescript` for development; `make check` audits them.

## The look

Set as tokens in `src/styles/site.css` by `docs/specs/front-door-and-map.md`, for every later change to follow.

- **Type:** the system's fonts (ADR 0004), on one scale about 1.25 apart: `--fr-text-xs` 0.8125rem (labels), `--fr-text-sm` 0.875rem (captions, tables), `--fr-text-base` 1rem (body), `--fr-text-lg` 1.25rem (ledes, card titles, `<h3>`), `--fr-text-xl` 1.5625rem (`<h2>`), `--fr-text-2xl` 2rem (`<h1>`), `--fr-text-figure` 2.5rem (figures) and `--fr-text-display` (the front page's title).
  Starlight's heading sizes are set from it, and every `font-size` in the stylesheet is one of these tokens.
- **Space:** `--fr-space-3xs` to `--fr-space-2xl` (0.125rem to 4rem); every margin, padding and gap is made of these tokens, `0` or `auto`.
  `tests/design_rules_test.py` checks both rules.
- **Numbers are figures or tables:** a number a visitor should take in is a figure (the number large in tabular numerals, its label small beneath) or a cell of a table, never inside a sentence.
  Ids, times, versions, names, quoted data, the model's text and a page's place (`1 of 9`) are not figures.
  The front page and `/architecture/` follow it; the other pages follow it as they are restyled.
- **Colour:** flight-recorder orange as the accent, with text in it at least 4.5:1 against the page in both themes; one colour per kind of event (`kindOf` in `src/timeline.ts`) for the trace, the timeline, the legend and the architecture diagram's parts, always beside a label.
  Orange is for actions only (buttons, links' focus and hover), since the friction note's kind is orange too: no new frame, path, rule, bar or decoration is drawn in it, so nothing can be read as a friction note. Emphasis without an action is weight and the text colour, as in the diagram's two heavier paths.
  The front page, `/architecture/`, the place line above every title and the menu's current page (bold on a subtle neutral background) follow it, checked by `tests/design_rules_test.py`; the other pages follow it as they are restyled.
- **Diagrams:** inline SVG, coloured only by the stylesheet; each small label sits on a plate of the page's colour drawn behind it, never a stroke on its letters. The full diagram fills `/architecture/`'s content column; the front page shows only the six-part overview.
- **The menu** is grouped by subject, each group's label starting with what it is about (`The factory:` or `Flight Recorder:`), and no group mixes kinds of page, in `src/menu.mjs`; a new page joins a group there, and its place above its title, in the muted text colour, follows.
- **Words a newcomer needs** are defined on `/terms/`, and the front page links each term it uses to its definition.

## Build, test, deploy

- `make setup` installs with `npm ci` and generates the Worker's types with `wrangler types`; `make build` installs the locked packages itself when they are missing, since the deploy runs it alone, then runs `astro build` into `dist/` and bundles the Worker into `dist/_worker/`; `make dev` serves `dist/` and the Worker with Wrangler on http://localhost:8787, as Cloudflare will, with live questions off since no secret is set locally.
- `make check` checks the packages, audits them, checks the Worker's generated types are current and type-checks the Worker with `tsc`, runs the unit tests, builds, and checks each built page's language, title and links.
- `acceptance/run` runs the acceptance tests against the site served locally, with fakes for Turnstile and AI Gateway; `acceptance/smoke` starts it with `make dev`, or checks a given address, and never sends a Turnstile token.
- CI runs those four as jobs whose names orc reads (`.github/workflows/ci.yml`).
- orc deploys a preview for each change and production on a release (`.github/workflows/deploy.yml`), with the Cloudflare token the owner stores once with `scripts/bootstrap-cloudflare`; the deploy uploads only `dist/` and `wrangler.json`.
- The owner sets up, once, by hand: the Workers Paid plan, the D1 database, the token's D1 permission, AI Gateway, the Turnstile widget, Cloudflare's spending limits on Workers and Durable Objects, the Anthropic workspace and key, and the Worker's five secrets for production and, as base secrets every new preview receives, for previews (`docs/specs/live-questions.md`, Owner setup).
- The ledger can be restored within D1's Time Travel window; the events are rebuilt from the bundle.
