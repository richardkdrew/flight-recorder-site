# 0006: Live answers run in the site's Worker on claude-haiku-5-5 through AI Gateway, capped at 0.50 US dollars a day by a ledger that production and previews share

Status: proposed
Date: 2026-12-14

## Context

Flight Recorder's part 1 (its `docs/specs/live-questions.md` and ADR 0012) packed its core as one tarball per release, gave it a `modelId`, a `Spending` ledger it asks before every model call, and a retro's `onProgress`, and outlined this part: the core installed from the release's URL, routes behind Turnstile, 10 questions or retros an hour per visitor, a daily spending cap shared by production and previews, the events in a Durable Object named by their digest, and the ledger in a second Durable Object.
The owner accepted Cloudflare's Workers Paid plan (5 US dollars a month) and an Anthropic workspace for the site with a 16-dollar monthly limit.
Cloudflare's Worker Previews give each preview its own Durable Object namespace and storage, and do not inherit production's secrets; so a ledger in a Durable Object of the site's Worker cannot be shared with previews.
The deploy workflow runs from `main` and uploads only `dist/` and `wrangler.json`.
The site's visitors are the public, and the data the model reads is the published export only.

## Decision

- The site's Worker serves `/api/live/*`; every other address is served from `dist/` as before.
- `@flight/core` is installed from `https://github.com/richardkdrew/flight-recorder/releases/download/v<version>/flight-core-<version>.tgz`, checked by `package-lock.json`'s `integrity`; the Worker passes it the Anthropic SDK's tool runner, pointed at Cloudflare's AI Gateway, with `modelId` `claude-haiku-5-5`.
- The model provider is Anthropic, through AI Gateway, with the site's own key in the `flight-recorder-site` workspace; what reaches it is the visitor's question, the core's prompts and the published events the core's tools return, under Anthropic's commercial API terms. AI Gateway's logs keep the questions, and the page says so.
- The published events are in a SQLite-backed Durable Object, `EventLog`, named by the SHA-256 of the bundled `data/events.jsonl` and built from it on first use; each preview gets its own, so no preview's data reaches production's.
- The ledger (each run's cost, the day's spending, and the hourly counts) is in one D1 database, `flight-recorder-site-ledger`, bound by the same id in production and in `previews`, so every version spends from one UTC day's 0.50 US dollars. The Worker creates its tables, so the deploy has no database step.
- Before each model call the core asks the ledger, which refuses once the UTC day's spending is 0.50 US dollars; a reply AI Gateway served from its cache (`cf-aig-cache-status: HIT`) is recorded as costing nothing.
- Every run keeps the core's `DEFAULT_LIMITS` (at most 10 model calls, 120 seconds, and 4,096 output tokens for a question); the Worker passes no limits of its own, and a run stopped by one shows no part of its answer.
- A visitor's address is never stored: the hourly count is kept under an HMAC of it with a random salt made for each UTC day and deleted the next.
- The Worker's keys are Worker secrets the owner sets once, for production and as the base secrets every new preview receives; with any missing, live questions are off.
- The Worker is TypeScript, type-checked with `tsc` against the types `wrangler types` generates from `wrangler.json`, in `make check`.
- The Worker is bundled into `dist/_worker/` by `make build` and never served as a file.

## Alternatives

- **The ledger in a second Durable Object** (the outline): each preview would get its own, so previews would not share the day's 0.50 US dollars.
- **The ledger in a separate Worker holding a Durable Object:** a second deploy, which the deploy workflow on `main` cannot make before this change's first preview, and a second Worker to keep.
- **The events in D1:** a preview's data set would overwrite production's, and the deploy would need a database step.
- **Workers KV for the counts:** no atomic increment, so two requests at once could both take the tenth question.
- **Workers' Rate Limiting binding for the hourly limit:** it counts only over 10 or 60 seconds.
- **Calling Anthropic directly:** no response cache and no gateway logs.
- **Committing the core's tarball:** a binary in the repository that the lockfile already checks by URL.

## Consequences

- The site is no longer only static files: it has a Worker, a Durable Object, a D1 database, five secrets and outside calls to Turnstile and AI Gateway, and costs the Workers Paid plan plus at most about 0.50 US dollars a day.
- Trying a preview spends from production's 0.50 US dollars, as the owner asked.
- Each model call holds 0.02 US dollars of the day's budget before it is sent, so the calls in flight cannot together pass the 0.50 US dollars; only a call that costs more than its hold, one with over 100,000 input tokens, could pass it, by that call's excess. Anthropic's 16-dollar monthly limit is the backstop.
- D1 keeps 30 days of Time Travel on the paid plan, so the ledger can be restored to any point in that window; the events need no backup, since they are rebuilt from the bundle.
- A new core is a new release URL and lock entry, a change of its own.
- The hourly count starts again at 00:00 UTC, when the salt changes.

## What enforces it

`scripts/check_packages.py` (the allowed packages, and `@flight/core` only at a release URL); `make check-types`, run by `make check` (the generated types are current, and the Worker type-checks); the acceptance tests of `docs/specs/live-questions.md`: AC52 to AC57 (refusals, the model, the ledger's limits, the address, the cache, the retro's stream), AC61 (the shared ledger) and AC63 (the deploy from `dist/` and `wrangler.json`); `AGENTS.md`'s rules that no test calls the model and that the Worker's secrets are the owner's; the owner, at review.
