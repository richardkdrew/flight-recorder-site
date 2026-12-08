# 0003: Prepared answers are committed unchanged and tied to the data they were written from

Status: proposed
Date: 2026-12-07

## Context

The site shows only published data, committed unchanged once the owner approves it (ADR 0002).
The owner now wants the site to show five answers and a retro that a model wrote from that data, before any model runs on the site.
Flight Recorder's `flight prepare` (flight-recorder v0.5.0) writes them as one JSON file, which names the SHA-256 digest of the events file it read (`dataSet.sha256`) and links each citation to an event as `/timeline/#<event id>`.
The text in it is a model's writing: it may be wrong, and it is untrusted text, like the friction notes.
A new export of `data/events.jsonl` would leave answers about the old data showing beside it, with citations that may no longer land on an event.

## Decision

- The file the owner approves is committed byte for byte as `data/prepared-answers.json`; no code in this repository writes or rewrites it, and a new one is a change of its own.
- The build fails unless the file's `dataSet.sha256` is the digest of `data/events.jsonl` and every event it names or links to is an event in that file, so the answers always describe the data the site shows.
- The build reads the file through a strict schema of format 1, so a different format fails the build instead of showing partly.
- The page says that a model wrote the answers from the published data, names the model, and shows every text through Astro's escaping, never as HTML.

## Alternatives

- **Generating the answers at build time:** a model call in every build, with a cost and an answer the owner has not read.
- **Copying the answers into MDX pages:** a second copy to keep in step, and the owner approved this file, not a rewrite of it.
- **Not tying the file to the events' digest:** a new export could ship with answers about other data and citations that land nowhere.

## Consequences

- A new export of `data/events.jsonl` fails the build until a new `data/prepared-answers.json` written from it is committed in the same change, or the answers are removed.
- A new format from `flight prepare` needs a change here before its file can be committed.
- What a visitor reads is exactly what the owner approved, mistakes included; the page says so.

## What enforces it

`checkPrepared` in `src/answers.ts`, which the answers page calls at build time, and its unit tests; the schema of format 1, which fails the build; the acceptance test of AC14 in `docs/specs/prepared-answers.md` (the file's size and digest); the owner, at review of each new file.
