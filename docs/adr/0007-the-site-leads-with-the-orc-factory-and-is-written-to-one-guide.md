# 0007: The site leads with the Orc Factory, and every page is written to one guide in AGENTS.md

Status: proposed
Date: 2026-12-16

## Context

The site began as Flight Recorder's site, and its front page, menu and words grew around the tool.
The owner's aim is that a visitor leaves knowing what the Orc Factory is and how Flight Recorder helps it improve, and that anyone, engineers and architects each find what they need.
For `docs/specs/orc-factory-first.md`, the owner wrote the front page's text, the menu, the Architecture page and a guide to who the site is for and how it reads, as fixed text to be placed word for word.

## Decision

- The site leads with the Orc Factory: the front page says what it is and why it is built as it is, then how Flight Recorder improves it.
- The menu has two groups, one per subject, `The Orc Factory` and `Flight Recorder`, each holding its pages and a subgroup (`How it works`, `What it found`); the front page's Explore cards follow it.
- The owner's guide, `Who the site is for, and how it reads`, lives in `AGENTS.md`, and every later change to the site's words is written to it.
- Where the owner gives fixed text, the site carries it word for word, even where it departs from the site's look; `/architecture/`'s numbers in sentences are the first such departure.

## Alternatives

- **Keep Flight Recorder first, with the factory behind it:** the site would keep reading as a product page for the tool, which is the confusion the owner set out to end.
- **Keep five menu groups by kind of page:** more labels for a newcomer to read, and each subject split across groups.
- **Keep the guide in a spec or in `docs/ARCHITECTURE.md`:** specs are records of one change, and agents read `AGENTS.md` first, so the guide reaches every change only from there.

## Consequences

- Pages not yet rewritten (the Terms page, the concept pages and the stories) still use the older words, such as `The factory` and the owner's name, until their own changes bring them to the guide.
- A change to the site's words is reviewed against the guide as well as its criteria.
- The menu's labels can differ from the pages' titles until those pages are retitled.

## What enforces it

The acceptance tests of AC98 to AC107 in `docs/specs/orc-factory-first.md` (the front page's text, the menu, the cards, the Architecture page and the guide in `AGENTS.md`); the owner, at review, for writing to the guide.
