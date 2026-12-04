# 0002: The site's data is the owner-approved export, committed unchanged and read through a schema at build time

Status: proposed
Date: 2026-12-04

## Context

The site may show only a published data set, never the live log.
Flight Recorder's ADR 0008 makes that data set the output of `flight export`: Flight Recorder's own events, with private detail in friction notes replaced by markers and each event linked to its pull request, which the owner reads and approves before it is committed.
The owner approved one export, 237 lines and 114,700 bytes, and asked for it to be committed unchanged as the site's data.
Once the site reads the published format, a change to the format changes the site too.

## Decision

- The approved export is committed byte for byte as `data/events.jsonl`; no code in this repository writes or rewrites it.
- A new export is a change of its own, which the owner approves before it replaces the file.
- The build reads the file through a schema of the published format, and a line that does not fit fails the build.
- Pages link to an event at `/timeline/#<event id>`, and to its pull request by the address the file holds.

## Alternatives

- **Fetching the export from Flight Recorder's repository at build time:** the site would deploy data no one approved for it, and the build would need the network for its content.
- **Converting the export into another format here:** a second copy to keep in step, and the owner approved this file, not a derivative.
- **Reading the file without a schema:** a malformed export would show as broken pages instead of failing the build.

## Consequences

- What the site shows is exactly what the owner read, and `git diff` shows each new export.
- A change to the published format in Flight Recorder needs a change here before the new export can be committed.
- Every value is shown as the export holds it, so `cost_usd` appears unrounded beside the sentence that says it is an estimate at API prices.

## What enforces it

The acceptance test of AC1 in `docs/specs/site.md` (the file's size, line count, first and last ids); the schema in `src/content.config.ts`, which fails the build; the owner, at review of each new export.
