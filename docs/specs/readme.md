---
title: README
status: approved
size: small
criteria:
  - id: AC46
    kind: new
    text: "`README.md` at the repository's root has a first line starting `# `, holds `https://flight-recorder-site.richardkdrew.workers.dev` within its first 10 lines, and holds `Flight Recorder`, `factory`, `event log`, `stories` and `answers` (matched without regard to case)."
  - id: AC47
    kind: new
    text: "In `README.md`, split into paragraphs at blank lines and matched without regard to case: one paragraph holds both `flight export` and `data/events.jsonl`; one holds both `flight prepare` and `data/prepared-answers.json`; one holds `approve`; and one holds `pull request`, `spec`, `test` and `review`. The file holds no `/Users/`, `/home/`, `/private/` or email address, and every `github.com` address in it starts with `https://github.com/richardkdrew/flight-recorder`."
  - id: AC48
    kind: new
    text: "The last `## ` heading in `README.md` is followed, with no heading after it, by text that holds `make setup`, `make check` and `make dev` in that order, and `Makefile` defines each of the targets `setup`, `check` and `dev`."
questions: []
---

# README

## What

A `README.md` for people who arrive at the repository from GitHub: what the site is, its live address near the top, where its two data files come from and that you approve each before it is published, that the factory built the site too, and how to run it.
No page, data file or test of the site changes.

## Approach

One new file, `README.md`, written in plain Markdown with the house style of the site's own pages (short sentences, no marketing).
The build agent writes it from this draft, and may adjust wording as long as AC46 to AC48 hold:

````markdown
# Flight Recorder's site

The public showcase of the AI software factory that built [Flight Recorder](https://github.com/richardkdrew/flight-recorder): how the factory works, its event log, the stories of it finding its own problems, and the answers a model wrote from that log.

Live at https://flight-recorder-site.richardkdrew.workers.dev

## Where the data comes from

The site is built from two files, each committed unchanged:

- `data/events.jsonl`: the event log of Flight Recorder's deliveries, written by Flight Recorder's `flight export`.
- `data/prepared-answers.json`: five answers and a retro that a model wrote from that log, with Flight Recorder's `flight prepare`.

The owner approves each file before it is published. No code here writes either file, and no model runs on the site.

## Built by the factory

The factory built this site too, one change at a time. Each merged [pull request](https://github.com/richardkdrew/flight-recorder-site/pulls?q=is%3Apr+is%3Amerged) holds its change's spec, its acceptance tests and its code review.

## Run it

You need Node (the version `package.json` names), Python 3 and make.

```sh
make setup   # install the locked packages
make check   # run every check CI runs
make dev     # serve the site on http://localhost:8787
```
````

No other file changes: `README.md` sits outside `src/`, so Astro does not build it into a page, and nothing in the Makefile, CI or `scripts/check_site.py` reads it.
No earlier criterion is replaced, and no earlier acceptance file changes; the tests go in a new `acceptance/readme.test.mjs`, which `acceptance/run` already picks up.
This is not covered by the owner's standards beyond the scaffold's one-line README, so it follows `AGENTS.md`'s rules for what the site may hold: no private path or email address, links only to Flight Recorder's repository and this one, and never the factory's repository.

**Test seams.**

- `README.md` and `Makefile` read from disk as text, from the repository's root (`root` in `acceptance/events.mjs`).

## Out of scope

- Any change to a page, `data/`, a test, the Makefile, CI or `AGENTS.md`.
- Badges, screenshots, a licence section or a contributing guide.
- A link to the factory's repository.

## Assumptions

- "Near the top" means within the first 10 lines, before any `##` section.
- The README says the owner approves the files in the third person, as the site's own pages do, rather than naming you.
- The link to "each merged pull request" is this repository's list of merged pull requests, which is public.
- The Node version is left to `package.json` (`engines` asks for 22.23.4 or later; CI runs 24), so the README cannot drift from it.
- `make check` and `make dev` are named as they are; `acceptance/run` is left out, since you listed only the three.
- The data's digests (AC35, AC36) and every earlier acceptance test still run unchanged, so "change no page, data or test" needs no criterion of its own.
- No decision here is hard to reverse, so there is no ADR, and `docs/ARCHITECTURE.md` does not change.

## Later

- A line in `AGENTS.md`'s "Where things are" for `README.md`, if agents start to edit it.
