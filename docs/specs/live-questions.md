---
title: Live questions
status: approved
size: full
criteria:
  - id: AC52
    kind: new
    text: "On the site started by `startLiveSite()`, `POST /api/live/ask` and `POST /api/live/retro` refuse with an `application/problem+json` body whose `type` and `status` are, in turn: `bad-request` 400 for an ask whose `question` is missing, blank, or longer than 500 characters; `turnstile-failed` 403 with no `token`, or with a token the fake `siteverify` answers `success: false`; `visitor-limit` 429 with a `retryAt` later than now and at most an hour from now, once 10 asks or retros by the same visitor were accepted in the past hour; and `budget-spent` 503 with `resetsAt` the next UTC midnight, once the UTC day's spending is 0.50 US dollars. In each case the fake gateway gets no request, and after a 400 or 403 `GET /api/live/status` still gives the same `left`."
  - id: AC53
    kind: new
    text: "With the fake `siteverify` accepting and the fake gateway answering with recorded replies that call a tool and then answer, citing an event id the tool returned, `POST /api/live/ask` answers 200 JSON `{kind: \"answer\", text, cites}` equal to the recorded answer's text and cited ids; every request the fake gateway got was a `POST` to `<AI_GATEWAY_URL>/v1/messages` whose JSON `model` is `claude-haiku-5-5`, with the `x-api-key` header set to the configured key and `cf-aig-authorization` to `Bearer ` plus the configured gateway token; and `left` from `GET /api/live/status` is one lower than before. When the first reply's usage is 2,000,000 input tokens (1 US dollar by `costUsd`), the same request instead answers 503 problem `budget-stopped`, and its body holds neither the recorded answer's text nor a `cites` field. When every recorded reply calls a tool, the same request makes exactly 10 requests to the fake gateway and answers 502 problem `answer-failed`, whose body holds neither a `text` nor a `cites` field, and `spentTodayUsd` from `GET /api/live/spending` rises by the sum of `costUsd(\"claude-haiku-5-5\", usage)` over all 10 replies, within 0.000001."
  - id: AC54
    kind: new
    text: "With `openLedger` from `src/live/ledger.ts` over an empty in-memory `node:sqlite` database, on one UTC day D: `begin(a, \"ask\", t)` for one address `a` succeeds at 10:00, 10:05, ... 10:45 UTC (ten times), and at 10:50 returns `{ok: false, reason: \"visitor_limit\", retryAt: \"<D>T11:00:00.000Z\"}` while `begin` for another address at 10:50 succeeds; at 11:00 `begin(a)` succeeds again; `status(a, t).left` is always 10 minus a's successful begins in the hour before `t`. While that day's `spend` calls total less than 0.50 US dollars, `allow(t)` is true; once they total 0.50 or more, `allow(t)` is false and `begin` for any address returns `{ok: false, reason: \"budget_spent\", resetsAt: \"<D+1>T00:00:00.000Z\"}`; at 00:00 UTC on D+1, `allow` is true again."
  - id: AC55
    kind: new
    text: "With `openLedger` over an in-memory `node:sqlite` database and a fixed `random` that returns 32 bytes of `0x01` on its first call and 32 bytes of `0x02` on its second, so day D's salt is the first and D+1's the second: after `status` and ten successful `begin`s for the address `203.0.113.7` between 23:30 and 23:55 UTC on day D, `visits` holds those ten rows under `key` equal to the lowercase hex HMAC-SHA-256 of `203.0.113.7` keyed with day D's salt; `begin` for it at 00:10 UTC on D+1 succeeds, since the key its count is kept under changes with the day; after that, `salts` has no row for D, `visits` has no row whose `at` is on D, and no value in any table is day D's salt, as bytes or as lowercase hex, nor day D's key; and at every point, no value in any table holds `203.0.113.7`, nor the lowercase hex SHA-256 of that text."
  - id: AC56
    kind: new
    text: "After two `POST /api/live/ask` with the same question, whose replies the fake gateway sends first with `cf-aig-cache-status: MISS` and then, identical, with `cf-aig-cache-status: HIT`, `GET /api/live/spending` answers 200 JSON with `capUsd` 0.5, `questionsToday` 2, `questions` 2, `cachedReplies` equal to the number of HIT replies, `spentTodayUsd` equal to the sum of `costUsd(\"claude-haiku-5-5\", usage)` over the MISS replies only, and `averageQuestionUsd` equal to `spentTodayUsd` divided by 2, each amount within 0.000001."
  - id: AC57
    kind: new
    text: "With the fake `siteverify` accepting, `POST /api/live/retro` answers 200 with `content-type` `application/x-ndjson`, one JSON object per line, in this order: `{kind: \"facts\"}` with a `facts` object, `{kind: \"request\", purpose: \"retro\"}`, `{kind: \"retro\"}` whose `result.ok` is true, `{kind: \"request\", purpose: \"proposal\"}`, and last `{kind: \"done\"}` with a `proposal` field; and the `facts` line reaches the test while the fake gateway is still holding back its reply to the retro's request."
  - id: AC58
    kind: new
    text: "`liveMessage(state, {locale: \"en-GB\", timeZone})` from `src/live/messages.ts` returns, for each of the six states in the Approach's table of messages, that table's text, with `<n>` the state's `left` and `<time>` its `retryAt` or `resetsAt` as `HH:MM` on a 24-hour clock in `timeZone`: `resetsAt` `2026-12-15T00:00:00.000Z` gives `13:00` with `Pacific/Auckland` and `19:00` with `America/New_York`."
  - id: AC59
    kind: new
    text: "`/live/` answers 200 with `<h1>` `Live questions`, holds the Approach's three sentences for it, a `<textarea>` named `question` with `maxlength=\"500\"`, and links to `/answers/` and `/live/paid-for/`; `/live/paid-for/` answers 200 with `<h1>` `How live questions are paid for` and holds the Approach's seven sentences for it; both show `Live questions` and their place, `1 of 2` and `2 of 2`, before their `<h1>`; and `/answers/` holds the Approach's new notice and does not hold `No model runs on this site`. Text is compared after decoding HTML entities, collapsing whitespace and turning curly quotes into straight ones."
  - id: AC60
    kind: new
    text: "Every HTML page in `dist/` except `live/index.html` loads nothing from another address, as AC30 checks; on `live/index.html` the one address on another origin is the `src` of one `<script>`, which starts with `https://challenges.cloudflare.com/turnstile/v0/api.js`; and no CSS in `dist/` loads anything from another address."
  - id: AC61
    kind: new
    text: "`wrangler.json` binds `LEDGER` in `d1_databases` and in `previews.d1_databases` to the same `database_id`, `3fa0cb01-6c61-4dba-b7d2-63fbcc9d3f99`, so production and every preview spend from one day's 0.50 US dollars."
  - id: AC62
    kind: new
    text: "Given the address of a server whose front page holds an `<h1>`, whose `GET /api/live/status` answers 200 JSON with a boolean `live`, and whose `POST /api/live/ask` and `POST /api/live/retro` with no `token` answer 403 `application/problem+json` with `type` `turnstile-failed`, `acceptance/smoke <address>` exits 0 and prints a line starting `PASS`; when either `POST` answers anything else, such as 200, or the status is not that JSON, it exits 1 and prints a line starting `FAIL` that names the route; no request it sends has a `token`."
  - id: AC63
    kind: existing
    text: "After `make build`, in a folder holding only a copy of `dist/` and `wrangler.json`, `wrangler deploy --dry-run` exits 0; and the site served locally still answers `/no-such-page` with 404 and a page holding `Page not found` (AC11), answers `/_worker/index.js` with 404, and answers `/api/no-such-route` with 404 `application/problem+json` of `type` `not-found`."
questions:
  - id: Q1
    question: "Cloudflare's Worker Previews give each preview its own Durable Objects, so a ledger kept in a Durable Object, as the outline has it, cannot be shared: each preview would get a fresh day's 0.50 US dollars. Shall the ledger (spending and the hourly counts) go in one D1 database that production and every preview bind to, while the events stay in a Durable Object as the outline has them? If yes, create it (Owner setup, step 2) and give its id in your answer."
    recommendation: "Yes: D1 is shared by binding the same database id in production and in `previews`, which Cloudflare documents, costs nothing extra on Workers Paid, and the Worker creates its own tables, so the deploy still needs no database step; the alternative, a separate ledger Worker, needs a second deploy that the deploy workflow, run from `main`, cannot do before this change's first preview."
    answer: "Yes, the ledger goes in D1; the database id is 3fa0cb01-6c61-4dba-b7d2-63fbcc9d3f99. Also: add type checking for the Worker, with typescript and wrangler types accepted as new dev packages and a type check in make check; in Owner setup, say the concierge holds orc run until the owner says the setup is done, since orc has no stop before the first preview; and confirm that wrangler preview base-config sets the secrets once for all future previews, never per preview."
---

# Live questions

## What

Visitors can ask their own question about the published data, or run a retro and watch it arrive, answered live by `claude-haiku-5-5` on a new page, `/live/`.
Spending is capped: Turnstile checks each request comes from a person's browser, each visitor gets 10 questions or retros an hour, AI Gateway answers a repeated question from its cache for free, and the site spends at most 0.50 US dollars a day, previews included.
A short page, `/live/paid-for/`, explains how it is paid for, with today's spending and the average cost of a question read from the ledger.
The prepared answers on `/answers/` stay as they are and cost nothing; no test or smoke check calls the real model.

## Approach

This follows the outline in Flight Recorder's `docs/specs/live-questions.md` (Later), with one departure, settled by Q1: the ledger is in D1, not in a Durable Object, because a preview gets Durable Objects of its own.
It follows `AGENT-APPS.md` (checked citations from the core, a spending cap in the app's own code before each call, a per-visitor limit, recorded replies in tests, a plain message on every failure), `TYPESCRIPT.md` sections 1, 4, 5 and 6 for the Worker (with no linter or Vitest, below), and `DEPLOY.md` section 8 (the owner's one-time setup is listed below).
ADR 0005 supersedes ADR 0004 (the page scripts and Turnstile's); ADR 0006 records the live part's runtime, provider, storage and cap.

**Packages** (`package.json`, `package-lock.json`).
`dependencies` gain `@flight/core` at `https://github.com/richardkdrew/flight-recorder/releases/download/v0.7.0/flight-core-0.7.0.tgz`, with `package-lock.json` holding its `resolved` URL and `integrity`, which `npm ci` checks; `@anthropic-ai/sdk` `1.12.0`, the version Flight Recorder's CLI pins, for its tool runner; and `zod` `4.6.7`, the core's own exact dependency, for parsing at the Worker's edges.
`devDependencies` gain `typescript`, at the exact version of its newest stable release when built, for the Worker's type check (Q1's answer).
`scripts/check_packages.py` allows exactly these with `astro` and `@astrojs/starlight` in `dependencies`, and `wrangler` and `typescript` in `devDependencies`, each at an exact version, and `@flight/core` only at a URL of the form above whose two versions match.
No linter or test package is added (see Assumptions).

**Type checking** (Q1's answer; follows `TYPESCRIPT.md` sections 4, 6 and 11).
The Worker's types come from `wrangler types`, Wrangler's own command, not a separate types package: it writes `src/worker/worker-configuration.d.ts` from `wrangler.json` (the bindings and the runtime's types for its compatibility date), which is committed.
A new `src/worker/tsconfig.json` sets `TYPESCRIPT.md` section 4's settings for code a bundler builds (`module` `preserve`, `moduleResolution` `bundler`, the strictness and module-syntax settings in full, `skipLibCheck`, `resolveJsonModule`, `noEmit`, `types: []`), and includes `src/worker/` and the generated file, so `src/live/ledger.ts` is checked through the Worker's import of it.
The root `tsconfig.json`, Astro's, gains `src/worker` in `exclude`, so the Workers runtime's globals do not mix with the pages' DOM.
`make setup` also runs `npx --no-install wrangler types src/worker/worker-configuration.d.ts`; a new `make check-types` runs the same command and fails if `git diff --exit-code -- src/worker/worker-configuration.d.ts` shows a difference, then runs `npx --no-install tsc --noEmit -p src/worker`.
`make check` runs it after `check-audit` and before `test`, so CI's `make check` job runs it with no change to `.github/`.

**The Worker** (`src/worker/`, TypeScript, bundled by Wrangler).
`wrangler.json` gains:

- `main` `./dist/_worker/index.js`; `assets.run_worker_first` `["/api/*"]`, so only `/api/` reaches the Worker and every page is served as today, with `not_found_handling` `404-page` unchanged;
- `durable_objects.bindings` `EVENTS` to class `EventLog`, with a `migrations` entry `{tag: "v1", new_sqlite_classes: ["EventLog"]}`;
- `d1_databases` `LEDGER`, database name `flight-recorder-site-ledger`, `database_id` `3fa0cb01-6c61-4dba-b7d2-63fbcc9d3f99` (Q1's answer);
- `previews` with the same `durable_objects.bindings` and the same `d1_databases` entry (AC61): each preview gets its own `EventLog` objects, as Cloudflare does for every preview, and shares the one ledger, as you asked.

`make build` (`Makefile`) runs `astro build`, then bundles `src/worker/index.ts` with Wrangler into `dist/_worker/` (`wrangler deploy src/worker/index.ts --dry-run --outdir dist/_worker`, through `npx --no-install`), with the core, its prompts, the SDK, zod and `data/events.jsonl` inside the bundle, and writes `dist/.assetsignore` listing `_worker`, so the bundle is never served.
The deploy workflow, which runs from `main` and uploads only `dist/` and `wrangler.json`, then deploys it unchanged; `.github/` does not change (AC63).

**Configuration.** The Worker reads five secrets once per request into one typed object: `ANTHROPIC_API_KEY`, `AI_GATEWAY_URL` (`https://gateway.ai.cloudflare.com/v1/<account id>/flight-recorder-site/anthropic`), `AI_GATEWAY_TOKEN`, `TURNSTILE_SECRET_KEY` and `TURNSTILE_SITE_KEY`, plus an optional `TURNSTILE_VERIFY_URL` that defaults to `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
When any of the five is missing, live questions are off (`not_configured`): this is how `make dev`, CI and the smoke check run, with no key anywhere, so nothing local can reach the model.

**Routes.** Each parses its input with zod and answers JSON; a refusal is RFC 9457 problem details (`application/problem+json`, with `type`, `title`, `status`, and `retryAt` or `resetsAt` where given), never a stack.

- `GET /api/live/status`: `{live: true, left, limit: 10, retryAt, siteKey}` (`retryAt` null while `left` > 0); `{live: false, reason: "budget_spent", resetsAt}`; or `{live: false, reason: "not_configured"}`.
- `POST /api/live/ask`, body `{question, token}`: 200 `{kind: "answer", text, cites}` or `{kind: "not_enough_data", needs}`.
- `POST /api/live/retro`, body `{token}`: 200 `application/x-ndjson`, one line per `onProgress` step of `propose()` (`facts`, `request`, `retro`) as it happens, then `{kind: "done", proposal}` or `{kind: "stopped", problem}`; a refusal before the run starts is a problem response like the ask's.
- `GET /api/live/spending`: `{day, capUsd: 0.5, spentTodayUsd, questionsToday, retrosToday, since, questions, averageQuestionUsd, retros, averageRetroUsd, cachedReplies}`, all read from the ledger; averages are null before the first run.
- Any other `/api/` path or method: 404 `not-found`.

A `POST` is checked in this order, and each step that refuses stops it: the body (`bad-request` 400; a question is 1 to 500 characters after trimming); a `token` present (`turnstile-failed` 403); configured (`not-configured` 503); `siteverify` with the secret and token, whose `success` must be true (`turnstile-failed` 403, also when it cannot be reached); then the ledger's `begin`, which refuses `budget-spent` 503 before `visitor-limit` 429 and reserves the visitor's slot in the same statement, so two requests at once cannot both take the tenth.
A started run counts toward the 10 whatever its outcome.
The run calls `ask(question, deps)` or `propose(deps)` from `@flight/core` with `modelId` `claude-haiku-5-5`, the core's prompts, the Worker's clock, the request's `signal`, `log` (the events, below), `spending` (the ledger, below) and `model`, a runner like the CLI's `anthropicRunner`: `client.beta.messages.toolRunner` with `baseURL` `AI_GATEWAY_URL`, `defaultHeaders` `cf-aig-authorization: Bearer <AI_GATEWAY_TOKEN>` and `cf-aig-cache-ttl: 86400`, 2 retries, and a `fetch` that notes the `cf-aig-cache-status` of each response for that run only.
A core failure `budget_spent` answers `budget-stopped` 503 with `resetsAt`, and shows no part of the answer; any other failure answers `answer-failed` 502.
Every live run keeps the core's default limits, `DEFAULT_LIMITS` from `@flight/core`: at most 10 model calls, 120 seconds, and 4,096 output tokens for a question (the retro keeps its own output cap); the Worker passes no limits of its own.
A run that ends at the call cap, the timeout or the output cap answers `answer-failed` 502 with no part of the answer (AC53); for a retro, whose 200 has already begun, its last line is `{kind: "stopped", problem}` with that problem and no proposal.
Every reply such a run received is still spent in the ledger.
Each run writes one JSON log line (model, prompt hash, calls, tokens, cost, cached replies, seconds, outcome), never the question, the reply or the address.

**The events** (`src/worker/event-log.ts`). A SQLite-backed Durable Object, `EventLog`, reached by `idFromName(<SHA-256 of the bundled data/events.jsonl>)`, which on first use creates the same `events` table and indexes as Flight Recorder's `apps/cli/src/seed.ts` and inserts each line in the file's order.
It offers one RPC method, `all(sql, params)`, the core's `LogReader`, which refuses any statement that is not a single `SELECT` or `WITH`; only the core's own fixed queries reach it, and no route exposes it.

**The ledger** (`src/live/ledger.ts`, pure, importing nothing, so `node --test` runs its tests as it does `src/timeline.ts`).
`openLedger(sql, random)` takes `sql`, an object with `run(statement, params)` resolving the rows (the Worker wraps D1; tests wrap `node:sqlite`), and `random(bytes)`; it creates its tables if they do not exist, and gives:

- `status(address, now)` → `{left, retryAt, spentUsd, budgetLeft, resetsAt}`;
- `begin(address, kind, now)` → `{ok: true, run}`, or `{ok: false, reason: "budget_spent", resetsAt}`, or `{ok: false, reason: "visitor_limit", retryAt}`;
- `allow(now)`, true while the UTC day's spending is below 0.50 US dollars; `spend(run, usd, cached, now)`, which records 0 for a cached reply; `spending(now)`, the figures of `GET /api/live/spending`.

`now` is milliseconds since the epoch; times are ISO strings in UTC.
`retryAt` is the oldest of the visitor's begins in the past hour plus one hour; `resetsAt` is the next UTC midnight.
Amounts are kept as whole millionths of a dollar.
The Worker adapts it to the core's `Spending` for each run: `allow()` asks `allow(now)`, and `spend(usd)` calls `spend(run, usd, cached, now)` with `cached` true when the response that reply came in had `cf-aig-cache-status: HIT`, so the ledger and the concept page match what Anthropic bills.
The core checks before each call, so a run can pass the 0.50 US dollars by the calls already in flight, a few cents at most, as part 1 says; Anthropic's 16-dollar workspace limit is the backstop.

**A visitor's address** (AC55). The address (`CF-Connecting-IP`) is never stored: the hourly count is kept under the HMAC-SHA-256 of the address keyed with a random 32-byte salt made by the ledger for each UTC day, kept only in the ledger, and deleted, with every earlier day's visits, when the next day's salt is made.
The ledger's tables are `salts (day, salt)`, with `day` as `YYYY-MM-DD` and `salt` as lowercase hex; `visits (key, at)`, with `key` the lowercase hex HMAC-SHA-256 whose key is the salt's 32 bytes and whose message is the address's UTF-8 bytes, and `at` milliseconds since the epoch; and `runs`, which the spending figures come from and which has no visitor column.
A day's salt is made by one call to `random(32)` on that day's first `begin` or `status`; the ledger calls `random` for nothing else, so a test with a fixed `random` knows each day's salt.
The HMAC is computed with the Web Crypto `crypto.subtle` global, which Workers and Node both provide, so the module still imports nothing.
So the count starts again at 00:00 UTC, since the key changes then.

**The pages** (`src/pages/live.astro`, `src/content/docs/live/paid-for.mdx`).
A new sidebar group, `Live questions`, after `The record`, holds `/live/` (`Live questions`, 1 of 2) and `/live/paid-for/` (`How live questions are paid for`, 2 of 2), so AC29's groups and places do not change; the front page's `The record` section gains a card linking to `/live/`.
`/live/` is a `StarlightPage` with the headings `Ask a question` and `Run a retro`, and holds these three sentences (AC59):

- `A model, claude-haiku-5-5, answers live questions from the published data as you ask them. Its answers may be wrong, so check each one against the events it cites.`
- `Your question is sent to the model through Cloudflare's AI Gateway, which keeps it in the site's logs, so do not type anything private.`
- `Live questions need JavaScript. The prepared answers work without it.`, the last three words linking `/answers/`; this is the status line's text with no script, which the script replaces.

The form (a labelled `<textarea name="question" maxlength="500">`, Turnstile's container and an `Ask` button) and the `Run a retro` button are `hidden` until the script shows them.
An answer is shown through `textBlocks` from `src/answers.ts`, built into DOM nodes with `textContent`, each cited id a link to `/timeline/#<id>`; the retro's facts appear as their line arrives, then its went-well items and causes, then the proposal with `Approve` and `Reject` buttons, whose choice is kept in `sessionStorage` only and sent nowhere.
A failed or stopped run shows only its message.

`/live/paid-for/` holds these seven sentences (AC59), then a `Measured from the ledger` list that the script fills from `GET /api/live/spending` (today's spending against the day's 0.50 US dollars, today's questions and retros, and since live questions began, the questions and their average cost, the retros and theirs, and the replies served from the cache), whose text with no script is `These figures are read from the spending ledger when the page opens, and need JavaScript.`:

- `Live questions are answered by claude-haiku-5-5, through Cloudflare's AI Gateway.`
- `Cloudflare's Turnstile checks that each live question comes from a person's browser.`
- `Each visitor can ask 10 live questions or retros an hour.`
- `A question asked again word for word within a day is answered from AI Gateway's cache, which costs nothing.`
- `The site spends at most 0.50 US dollars a day on live answers, counted by UTC day, and its previews spend from the same 0.50 US dollars.`
- `Anthropic stops the site's key at 16 US dollars a month, whatever the site's own code does.`
- `The prepared answers cost nothing to show: a model wrote them once, ahead of time, and they are served as files.`

On `/answers/`, the notice's first paragraph becomes `A model wrote these answers and the retro from the published data, once, ahead of time. They are shown as the model wrote them, and may be wrong, so check each one against the events it cites.`; its second paragraph, the model and the digest stay.

**The page scripts** (ADR 0005). `src/live/page.ts` and `src/live/paid-for-page.ts`, each loaded by an Astro `<script>` in one component, `src/components/LiveQuestions.astro` and `src/components/LiveSpending.astro`; Astro bundles them into `/_astro/`, on the site's own origin.
`LiveQuestions.astro` also holds Turnstile's `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer>`, rendered explicitly with the `siteKey` from the status route and reset after each request, since a token is used once.
`tests/design_rules_test.py` allows `<script>` in those two components only; every other rule of ADR 0004 stays.
The scripts call only `/api/live/*`, and show model text, ids and messages through `textContent`, never `innerHTML`.

**Messages** (`src/live/messages.ts`, pure, importing nothing): `liveMessage(state, {locale, timeZone})`, with times formatted by `Intl.DateTimeFormat(locale, {hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone})`; the page passes the browser's language and time zone (AC58).

| `state` | Text |
|---|---|
| `{kind: "left", left}` | `You have <n> of your 10 live questions left this hour.` |
| `{kind: "visitor_limit", retryAt}` | `You have used your 10 live questions for this hour. You can ask again at <time>, your time.` |
| `{kind: "budget_spent", resetsAt}` | `Live questions are off for today: the site spends at most 0.50 US dollars a day on live answers, and today's is spent. They are back at <time>, your time. The prepared answers still work.` |
| `{kind: "budget_stopped", resetsAt}` | `The answer stopped because the day's 0.50 US dollars for live answers ran out, so none of it is shown. Live questions are back at <time>, your time. The prepared answers still work.` |
| `{kind: "turnstile_failed"}` | `The check that you are a person did not pass. Reload the page and try again.` |
| `{kind: "not_configured"}` | `Live questions are off. The prepared answers still work.` |

**The smoke check** (`acceptance/smoke`, AC62). Its address mode and its `make dev` mode both check, after the front page, that `GET /api/live/status` answers 200 JSON with a boolean `live`, and that `POST /api/live/ask` with `{"question": "smoke check"}` and `POST /api/live/retro` with `{}`, both without a token, answer 403 `turnstile-failed`; it never sends a token, so it never reaches Turnstile's check, the ledger or the model, in production or anywhere else.

**Earlier criteria replaced**, only as far as this table says; the rest of each still holds.

| Earlier criterion | What changes | Now |
|---|---|---|
| AC10 | the allowed packages: `dependencies` also allow `@anthropic-ai/sdk` and `zod` at exact versions and `@flight/core` at its release URL, and `devDependencies` also allow `typescript` at an exact version; its test's example of a refused development package changes from `typescript` to `eslint`, and the rest of its tests hold unchanged | this Approach |
| AC15 | the notice's first paragraph, which said no model runs on the site | AC59 |
| AC30 | `/live/` may load Turnstile's script | AC60 |
| AC33 | its test server also answers the live routes as production does | AC62 |

The earlier acceptance files this changes are `acceptance/packages.test.mjs` (AC10's refused example, `typescript`, becomes `eslint`), `acceptance/answers.test.mjs` (AC15's notice), `acceptance/design.test.mjs` (AC30's test, which becomes AC60's), `acceptance/smoke.test.mjs` (AC33's and AC34's servers gain the live routes) and `acceptance/smoke`.
The new tests go in new files, with a new helper `acceptance/live.mjs`.

**Other files the build changes that orc watches:** `package.json`, `package-lock.json`, `wrangler.json`, `Makefile`, `tsconfig.json`, `src/worker/tsconfig.json`, `src/worker/worker-configuration.d.ts`, `scripts/check_packages.py`, `tests/design_rules_test.py`, and `scripts/bootstrap-cloudflare`, whose comment gains the D1 permission (Owner setup, step 3).
`AGENTS.md` is updated by the build: the packages, the Worker's type check and its generated types, the script rule, the Worker's files, the rule that no test calls the model, and that the Worker's secrets are the owner's.
It also gains a line saying that `wrangler.json` names the Worker `site` and the deploy workflow renames it `flight-recorder-site`, so any Wrangler command run by hand against the deployed Worker names it: `--name flight-recorder-site` for `wrangler secret put`, and `--worker-name flight-recorder-site` for `wrangler preview base-config secret put`.

**Test seams.**

- `startLiveSite()` in a new `acceptance/live.mjs`: `npx wrangler dev --port <free port> --persist-to <new temporary folder>`, with `--var` for the five secrets and `TURNSTILE_VERIFY_URL`, pointing at a `node:http` fake in the test, on `127.0.0.1`: `POST /siteverify` answers `{success}` as the test sets it, and `POST /gateway/v1/messages` answers from a queue of recorded replies (Anthropic message JSON written by hand, with chosen `usage` and an optional `cf-aig-cache-status` header), records every request with its headers and body, and can hold a reply until the test releases it (AC52, AC53, AC56, AC57).
- The routes above, fetched as a browser would (AC52, AC53, AC56, AC57, AC63).
- `openLedger` from `src/live/ledger.ts`, over `node:sqlite`'s `DatabaseSync(":memory:")` wrapped as `run`, with a fixed `random` (AC54, AC55); AC55 also reads the `salts` and `visits` tables and every table's values directly, and computes the expected key with `node:crypto`'s `createHmac`.
- `liveMessage` from `src/live/messages.ts` (AC58).
- `costUsd` from `@flight/core` for expected amounts (AC53, AC56).
- The site served by `startSite()` from `acceptance/site.mjs`, and the HTML and CSS in `dist/` after `make build` (AC59, AC60, AC63).
- `wrangler.json` read as JSON (AC61).
- `acceptance/smoke <address>`, against a `node:http` server in the test (AC62).
- `wrangler deploy --dry-run`, run with the repository's `node_modules/.bin/wrangler` in a temporary folder holding only copies of `dist/` and `wrangler.json` (AC63).

## Owner setup

**Done:** the owner has completed all ten steps, including the spending limits in step 6, and checked that the five secrets are set on `flight-recorder-site` for production and as the previews' base config.

Do these once, before this change's first preview; none is repeated for later previews.
orc has no stop of its own before a preview, so the concierge holds `orc run` for this change until you say the setup is done.
Step 2's id is in your answer to Q1.

**Cloudflare** (https://dash.cloudflare.com, the account the site deploys to)

1. Workers & Pages > Plans > Workers Paid, if the account is not on it yet (5 US dollars a month, accepted in part 1).
2. Storage & databases > D1 > Create database. Name: `flight-recorder-site-ledger`; location: automatic. (Done: `3fa0cb01-6c61-4dba-b7d2-63fbcc9d3f99`.)
3. My Profile > API Tokens > the token the deploy uses (made from the "Edit Cloudflare Workers" template) > Edit > add Account · D1 · Edit > Continue > Update token. The token's value does not change, so `scripts/bootstrap-cloudflare` need not be run again.
4. AI > AI Gateway > Create gateway. Name: `flight-recorder-site`. In its settings: Cache responses on, with a TTL of 1 day; Logs on; Authenticated Gateway on, then Create authentication token, and copy it (shown once).
5. Turnstile > Add widget. Name: `flight-recorder-site`. Hostname: `richardkdrew.workers.dev`, which covers production's address and every preview's. Widget mode: Managed. Pre-clearance: No. Copy the Site Key and the Secret Key.
6. Billing > Spend Management: set a monthly limit of 1 US dollar on Workers and 1 US dollar on Durable Objects, in the dashboard. Set no email alert, since a limit set in the dashboard has no email recipient.

**Anthropic** (https://platform.claude.com)

7. Settings > Workspaces > Create workspace `flight-recorder-site`; open it > Limits > monthly spend limit 16 US dollars.
8. API keys > Create key in the workspace `flight-recorder-site`, named `site-worker`; copy it (shown once).

**The Worker's secrets** (in your `flight-recorder-site` checkout, after `make setup`)

9. `npx --no-install wrangler login`, then, for production, each of these, pasting the value when asked:
   - `npx --no-install wrangler secret put ANTHROPIC_API_KEY --name flight-recorder-site` (step 8)
   - `npx --no-install wrangler secret put AI_GATEWAY_TOKEN --name flight-recorder-site` (step 4)
   - `npx --no-install wrangler secret put AI_GATEWAY_URL --name flight-recorder-site`: `https://gateway.ai.cloudflare.com/v1/<your account ID>/flight-recorder-site/anthropic`
   - `npx --no-install wrangler secret put TURNSTILE_SECRET_KEY --name flight-recorder-site` (step 5)
   - `npx --no-install wrangler secret put TURNSTILE_SITE_KEY --name flight-recorder-site` (step 5)
10. Previews do not inherit production's secrets; instead each new preview receives the Worker's base secrets when it is created. Set them once, with `npx --no-install wrangler preview base-config secret put <NAME> --worker-name flight-recorder-site` for each of the five names in step 9, with the same value.
   This is done once, never per preview: every preview made afterwards receives them.
   A preview made before this step lacks them, which is why the first preview waits; a later change to a base secret reaches only previews made after it, and previews already running keep their values.
   Overriding one preview's secret (`wrangler preview secret put <NAME> --name <preview>`) is not needed.

## Out of scope

- Progress for a question's tool calls, and streaming the model's text; cost on the CLI's record lines (both later items of part 1's outline).
- Any change to `data/events.jsonl`, `data/prepared-answers.json`, the prepared answers' page beyond its notice, or `.github/`.
- Evals or `make record` against the live model, and any test that calls it or spends money.
- Keeping a proposal's approval anywhere but the visitor's browser session.
- A content security policy, a custom domain, and browser-driven tests of the page scripts.

## Assumptions

- The ledger is in D1 rather than a Durable Object, as Q1's answer settles: Cloudflare's Worker Previews documentation (read 2026-12-14) says each preview gets its own Durable Object namespace and storage, which would give each preview its own 0.50 US dollars a day; the events stay in a Durable Object, where that isolation is what the outline wanted.
- Previews' secrets (step 10), as the concierge checked against Cloudflare's Worker Previews configuration page: `wrangler preview base-config secret put <NAME>` sets a base secret once, each new preview receives the base secrets when it is created, and a change reaches only previews made after it. Because `wrangler.json` names the Worker `site` and the deploy workflow renames it, the command names the Worker with `--worker-name flight-recorder-site`, as the owner ran it. Part 1 assumed previews use production's secrets, which this corrects.
- Only the Worker is type-checked, as Q1's answer asks: the pages' scripts are bundled by Astro unchecked, and `astro check` would need `@astrojs/check`, a package not agreed. No ESLint or Vitest is added, departing from `TYPESCRIPT.md` section 11: neither was agreed, the pure modules are tested with Node's own runner as `src/timeline.ts` is, and the Worker's routes by the acceptance tests against `wrangler dev`.
- `typescript`'s version is the newest stable on npm when built, pinned exactly; I could not check which that is, nor that `tsc` and Wrangler 4.162.0's generated types agree with it.
- `wrangler types` with `main` at the built `./dist/_worker/index.js` may type `EVENTS` from a file that does not exist when `make check-types` runs; if so, the Worker's configuration module narrows that one binding to `DurableObjectNamespace<EventLog>` itself, without a cast, and the generated file stays as Wrangler writes it. Not checked against Wrangler 4.162.0, nor whether it types secrets, which the configuration module parses with zod either way.
- I could not check against the pinned Wrangler 4.162.0: `assets.run_worker_first` as a list of patterns, `dist/.assetsignore`, `wrangler dev --var` and `--persist-to`, and `wrangler deploy <script> --dry-run --outdir`; if one differs, the builder uses the equivalent, and AC63 checks the deploy still works from `dist/` and `wrangler.json` alone.
- The deploy token needs D1 permission to deploy a Worker bound to a D1 database, as part 1's Owner setup said; not checked.
- `cf-aig-cache-status` is `HIT` or `MISS`, as AI Gateway's caching documentation says for every provider; I found no page that confirms it for the Anthropic route.
- `@anthropic-ai/sdk` 1.12.0 runs in a Worker without `nodejs_compat`, as the SDK documents Workers support; if it needs the flag, the builder adds it to `wrangler.json` and says why.
- The v0.7.0 release carries `flight-core-0.7.0.tgz` and v0.7.0's core exports what part 1's spec describes (`ask`, `propose`, `costUsd`, `onProgress`, `spending`, `modelId`, the prompts under `@flight/core/prompts/`).
- Recorded replies are written by hand in the tests, shaped as Anthropic's messages, since nothing in this change may call the model; recording them from the live model (`make record`) is left out, as it spends money.
- Progressive enhancement departs from `UI.md` section 5 on `/live/`: Turnstile needs JavaScript, so without it the page says so and points to the prepared answers.
- A started run counts toward the 10 whatever its outcome, and a budget refusal takes no slot.
- The hourly count starts again at 00:00 UTC because the salt changes, so a visitor could run up to 20 around midnight; the 0.50 US dollars still cap the day.
- AI Gateway's logs, which part 1's setup turns on, keep visitors' questions; `/live/` says so. No address is in a prompt or a log line.
- A question is at most 500 characters.
- `DEFAULT_LIMITS`'s values (10 calls, 120 seconds, 4,096 output tokens for a question) are as the owner gave them; I could not check them against v0.7.0's core. The timeout is covered by the core's own tests, so no test here waits 120 seconds; the output cap is likewise left to the core's tests.
- Anthropic's commercial API terms (no training on API inputs by default) cover the questions and the published events sent; ADR 0006 records it, not checked against the current terms.
- The new pages are `/live/` and `/live/paid-for/` in a new `Live questions` group, so no earlier page's place changes.
- ADR 0004's status line is changed to `superseded by 0005`, the one edit an earlier record may get.
- ADR 0006 states D1's Time Travel window on the paid plan as 30 days, from Cloudflare's documentation as I know it; not checked.
- The events' Durable Object uses the same `events` table as Flight Recorder's `apps/cli/src/seed.ts`, copied, since the core does not export it; the core's queries are written for that table.
- Dashboard labels in Owner setup follow part 1's, which were not checked against the live dashboards.

## Later

- A `make record` that refreshes the recorded replies from the live model, and evals of `claude-haiku-5-5` on the site's questions, each run by you since they spend.
- Linting (ESLint) of the Worker, and type checking of the pages' scripts (`astro check`), if you agree to the packages.
- Browser-driven tests of the page scripts; until then, the owner tries the preview before anything merges.
- A content security policy for `/live/`.
- An hourly count that carries across midnight, by keeping the previous day's salt for an hour.
