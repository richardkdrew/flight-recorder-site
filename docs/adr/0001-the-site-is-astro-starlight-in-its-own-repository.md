# 0001: The site is Astro Starlight, built to static files, in its own repository

Status: proposed
Date: 2026-12-04
Revisit when: the live part's spec decides how the site shares Flight Recorder's core

## Context

Flight Recorder's `docs/ARCHITECTURE.md` plans a public site built with Astro Starlight, whose look comes from that framework rather than from agents designing pages, and places it in Flight Recorder's workspace as `apps/web`.
The owner asked for the site in its own repository, `flight-recorder-site`, started from the `cloudflare-static` profile, using only Starlight's own components and no other integration without their agreement.
The owner chose a separate repository for now because the site is static pages and data, and so is cheap to move.
The profile had no build step and served `site/` as it is; its `AGENTS.md` made adding one the owner's decision, which this request makes.
The owner's UI standard prefers no framework; Flight Recorder's ARCHITECTURE.md records the departure: a framework is chosen so no one designs pages by hand.

## Decision

- The site lives in `flight-recorder-site`, apart from Flight Recorder's code.
- It is built with Astro and `@astrojs/starlight` into `dist/`, and served by Cloudflare as static assets, as the profile's `wrangler.json` already says.
- Pages use only Starlight's own components, its built-in MDX and search, and its theme settings; no CSS beyond those settings, no layout, and no other integration or package without the owner's agreement.
- How the live part shares Flight Recorder's core is decided in the live part's spec.

## Alternatives

- **`apps/web` in Flight Recorder's workspace, as its ARCHITECTURE.md plans:** shares the core directly, but the owner chose a separate repository while the site is only static pages and data.
- **Plain HTML in `site/`, as the profile started:** lightest, but someone would design every page by hand, which the plan rules out.
- **Another static site framework or a hand-built theme:** no finished design, navigation, search and accessibility to match Starlight's.

## Consequences

- The site needs Node and a build in CI and in the deploy; the workflows gain a `setup-node` step.
- A look Starlight cannot give is left out rather than built by hand.
- The live part may move the site into Flight Recorder's workspace, or bring the core here; the static pages move as files either way.
- Flight Recorder's ARCHITECTURE.md still names `apps/web` until it is updated in that repository.

## What enforces it

`scripts/check_packages.py`, run by `make check`, allows only `astro`, `@astrojs/starlight` and `wrangler`; orc stops a build that changes `package.json` or `package-lock.json` when its spec does not name them; the owner, at review, for CSS and layout.
