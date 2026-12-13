# 0004: The site is Astro Starlight with one stylesheet and components of its own, in its own repository

Status: superseded by 0005
Date: 2026-12-08
Supersedes: 0001
Revisit when: the live part's spec needs interaction that Starlight and plain Astro components cannot give, or decides how the site shares Flight Recorder's core

## Context

ADR 0001 made the site Astro Starlight, in its own repository, using only Starlight's own components and theme settings, with no CSS file and no layout.
Its consequence was that "a look Starlight cannot give is left out rather than built by hand".
After v0.2.0 the owner found that the site was never designed as a showcase, and that `/answers/` is one long scroll with no subheadings in its menu.
The owner chose option B for the redesign: keep Astro with Starlight, for its navigation, search, dark mode, mobile layout and accessibility, and allow one stylesheet of the site's own through Starlight's `customCss` setting and Astro components of the site's own, including new sections and overrides of Starlight's components.
The owner ruled out new packages and any UI framework, and asked for a new record that supersedes 0001 rather than an edit to it.
The owner's UI standard asks for the lightest option, styling through CSS custom properties, no CSS framework, and no framework unless it is needed.

## Decision

- The site lives in `flight-recorder-site`, apart from Flight Recorder's code (unchanged from 0001).
- It is built with Astro and `@astrojs/starlight` into `dist/`, and served by Cloudflare as static assets (unchanged from 0001).
- Pages use Starlight's components, MDX, search and theme, plus:
  - one stylesheet of the site's own, `src/styles/site.css`, loaded on every page through Starlight's `customCss` setting, in which every colour, size and spacing value the site sets is a CSS custom property (a token);
  - Astro components of the site's own in `src/components/`, for new sections of a page and for overrides of Starlight's own components through its `components` setting.
- The site's own components hold no `<style>`, no `style` attribute and no `<script>`: all styling is in the one stylesheet, and the site's own code ships no JavaScript to the browser; Starlight's own scripts (search, theme, table of contents, mobile menu) stay.
- Fonts are the system's; nothing is loaded from another address.
- No UI framework, no CSS framework, and no package beyond `astro`, `@astrojs/starlight` and `wrangler` without the owner's agreement.
- How the live part shares Flight Recorder's core is decided in the live part's spec (unchanged from 0001).

## Alternatives

- **Keep 0001 (Starlight's settings only):** cannot give the table of contents on the site's own pages a designed look, a front page built from the data, or any visual language of the site's own; the owner asked for a showcase.
- **A hand-built theme or layout replacing Starlight:** loses Starlight's navigation, search, dark mode, mobile layout and accessibility, which the owner chose to keep.
- **A UI framework or CSS framework:** a new package and more weight for pages that need no client-side interaction; the owner ruled both out.
- **Scoped `<style>` blocks in each component:** Astro allows them, but the owner allowed one stylesheet, and one file keeps every token in one place.

## Consequences

- The site's look is the site's own and has to be designed and reviewed; a Starlight upgrade can change the markup that the stylesheet and the overrides rely on, so an upgrade is checked against the acceptance tests and the preview.
- Overrides of Starlight's components wrap Starlight's own component where they can, rather than replacing it, so its accessibility and behaviour stay.
- Colours become the site's responsibility: contrast is checked against WCAG AA for the accent text colour in both themes.
- ADR 0001's status line is left as it was, as the owner asked; this record is where its replacement is found.

## What enforces it

`scripts/check_packages.py`, run by `make check`, allows only `astro`, `@astrojs/starlight` and `wrangler`; orc stops a build that changes `package.json` or `package-lock.json` when its spec does not name them; `tests/design_rules_test.py`, run by `make test`, fails when `src/` holds a CSS file other than `src/styles/site.css` or an `.astro` file in `src/` holds `<style`, `<script` or a `style=` attribute; the acceptance tests of AC30 (nothing loaded from another address), AC31 (the stylesheet on every page, and its contrast) and AC32 (Starlight's search, theme selector, skip link and menu still present) in `docs/specs/site-design.md`; the owner, at review, for the look.
