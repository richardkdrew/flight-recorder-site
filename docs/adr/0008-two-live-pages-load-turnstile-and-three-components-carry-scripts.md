# 0008: Two live pages load Turnstile, and three components carry the site's own scripts

Status: proposed
Date: 2026-12-17
Supersedes: 0005

## Context

ADR 0005 let two components, `LiveQuestions.astro` and `LiveSpending.astro`, hold a `<script>`, on `/live/` and `/live/paid-for/` only, and made `/live/` the one page that loads Turnstile's script from another address.
The owner's change `live-two-pages` (`docs/specs/live-two-pages.md`) splits the live page in two: `/live/` for asking a question and a new `/live/retro/` for running a retro.
A retro is a live run, so its page needs a script and a Turnstile token too.
The change also shows each cited event's kind and change title beside a live answer, which the browser cannot work out from an id alone.

## Decision

Everything in ADR 0005 holds, except:

- Three components of the site's own hold one `<script>` each: `src/components/LiveQuestions.astro` (on `/live/`), `src/components/LiveRetro.astro` (on `/live/retro/`) and `src/components/LiveSpending.astro` (on `/live/paid-for/`). Each loads one TypeScript module of the site's own, which Astro bundles into `/_astro/` on the site's own origin.
- `/live/` and `/live/retro/` load Turnstile's script, `https://challenges.cloudflare.com/turnstile/v0/api.js`, the one address on another origin any page loads.
- The scripts call only the site's own `/api/live/*` routes, and read one static file of the site's own, `/live/events.json`, which the build writes from `data/events.jsonl` (each event's kind and its change's title). They show text from the model, the routes and that file only through `textContent`.
- Without JavaScript, all three pages say what needs it and point to the prepared answers.

No other page gains a script, and no package is added for the pages.

## Alternatives

- **One component for both live pages, switched by a prop:** keeps the list of scripted components at two, but puts two pages' logic and markup in one file that would pass 200 lines.
- **The Worker adds each cited event's kind and title to its replies:** no static file, but it changes the ask's reply and every line of the retro's stream that cites, and does at run time, per request, what the build can do once.
- **The page embeds every event's kind and title in its HTML:** the same data as `/live/events.json`, but downloaded on every visit even when no question is asked, and not cached apart from the page.

## Consequences

- The site ships JavaScript of its own on three pages, and two depend on Cloudflare's script; if it fails to load, questions and retros cannot run, and the prepared answers still work.
- `/live/events.json` (about 40 kB) is rebuilt with every new export, so a live answer's sources always match the data the Worker bundles.
- The scripts' behaviour in a browser is still checked by the owner on the preview: the acceptance tests check the routes, the pure renderer and words, the pages' markup and the JSON file.

## What enforces it

`tests/design_rules_test.py`, run by `make test`, fails when an `.astro` file in `src/` other than the three components holds `<script`; the acceptance test of AC120 in `docs/specs/live-two-pages.md` fails when a page other than `/live/` and `/live/retro/` loads anything from another address, or either of them loads anything from another origin but Turnstile's script; AC117's test checks `/live/events.json`; the owner, at review, for what the scripts call.
