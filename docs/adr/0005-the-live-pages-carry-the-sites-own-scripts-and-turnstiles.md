# 0005: The live pages carry the site's own scripts and Turnstile's; every other page stays as ADR 0004 has it

Status: superseded by 0008
Date: 2026-12-14
Supersedes: 0004

## Context

ADR 0004 made the site Astro Starlight with one stylesheet and components of its own, which hold no `<script>`, ship no JavaScript of the site's own, and load nothing from another address.
Its `Revisit when` named the live part's spec needing interaction that Starlight and plain Astro components cannot give.
Live questions need it: a visitor types a question and sees the answer, watches a retro arrive as it runs, and sees how many questions are left; Cloudflare's Turnstile, which checks each request comes from a person's browser, runs only as Cloudflare's own script, loaded from `challenges.cloudflare.com`.
The owner asked for this change to supersede ADR 0004 for that reason.

## Decision

Everything in ADR 0004 holds, except:

- Two components of the site's own, `src/components/LiveQuestions.astro` and `src/components/LiveSpending.astro`, each hold one `<script>` that loads one TypeScript module of the site's own (`src/live/page.ts`, `src/live/paid-for-page.ts`), which Astro bundles into `/_astro/` on the site's own origin.
  They are used only on `/live/` and `/live/paid-for/`.
- `/live/` also loads Turnstile's script, `https://challenges.cloudflare.com/turnstile/v0/api.js`, the one address on another origin any page loads.
- The scripts call only the site's own `/api/live/*` routes, and show text from the model or the routes only through `textContent`.
- Without JavaScript, both pages say what needs it and point to the prepared answers, which need none.

No other page gains a script of the site's own, and no package is added for the pages: the scripts use the browser's own APIs.

## Alternatives

- **Keep ADR 0004 and render answers on the Worker as HTML pages:** no streaming retro, a full page load per question, and Turnstile still needs its script.
- **A UI framework for the live page:** a new package and more weight for two small scripts; ADR 0004's reasons against it stand.
- **Scripts on every page through a Starlight override:** every page would ship JavaScript for a feature two pages use.

## Consequences

- The site now ships JavaScript of its own on two pages, and one page depends on Cloudflare's script; if Turnstile's script fails to load, live questions cannot be asked, and the prepared answers still work.
- The live pages' behaviour in a browser is checked by the owner on the preview: the acceptance tests check the routes, the messages' text and the pages' markup, not the scripts running.
- `UI.md`'s progressive enhancement is met only in part on `/live/`, since Turnstile needs JavaScript.

## What enforces it

`tests/design_rules_test.py`, run by `make test`, fails when an `.astro` file in `src/` other than the two components holds `<script`, or any holds `<style` or a `style=` attribute; the acceptance test of AC60 in `docs/specs/live-questions.md` fails when a page other than `/live/` loads anything from another address, or `/live/` loads anything but Turnstile's script; `scripts/check_packages.py` keeps the allowed packages; the owner, at review, for what the scripts do.
