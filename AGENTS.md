# Flight Recorder's site

The public site of Flight Recorder and of the factory that builds it: a front page, eight concept pages on how the factory works, stories of the factory finding its own problems, a timeline of every published event, grouped by delivery, and the answers and retro a model wrote from that data.
It is built with Astro Starlight from `data/events.jsonl`, the export the owner approved, and served by Cloudflare as static files.
`docs/ARCHITECTURE.md` says what it is made of and what must always hold; `docs/specs/site.md` is the spec it was built from, and `docs/specs/prepared-answers.md` the spec of the answers page.

## Commands

- `make setup`: installs the locked packages (Astro, Starlight and Wrangler) with `npm ci --ignore-scripts`.
- `make check`: checks the packages (`scripts/check_packages.py`), audits them, runs the unit tests, builds, and checks every built page's language, title and links (`scripts/check_site.py`).
- `make test`: the unit tests in `tests/`: the timeline's grouping and the answers' check, renderer and schema with Node's own test runner, and the check scripts with Python's `unittest`.
- `acceptance/run`: the acceptance tests, against the site served locally as Cloudflare will serve it.
- `make build`: installs the locked packages if they are missing, then `astro build` into `dist/`; the deploy runs it alone, without `make setup`.
- `make dev`: builds and serves `dist/` on http://localhost:8787 with Wrangler.
- `acceptance/smoke`: starts the site with `make dev` and checks the front page opens; given an address, it checks that address.
- `make clean`: removes `dist/` and Astro's cache, `.astro/`.

## Where things are

- `data/events.jsonl`: the published data, the owner-approved export, byte for byte (ADR 0002).
- `src/content/docs/`: the front page (`index.mdx`), the concept pages (`concepts/`) and the stories (`stories/`), in MDX.
- `src/pages/timeline.astro`: the timeline page, inside Starlight's `StarlightPage`; `src/timeline.ts`: its logic, pure and with no imports.
- `data/prepared-answers.json`: the answers and retro a model wrote from `data/events.jsonl` with Flight Recorder's `flight prepare`, byte for byte (ADR 0003).
- `src/pages/answers.astro`: the answers page at `/answers/`; `src/answers.ts`: `checkPrepared`, which fails the build unless the file was written from `data/events.jsonl` and cites only its events, and `textBlocks`, the renderer of the model's text, pure and with no imports; `src/answers.schema.ts`: the file's strict schema of format 1; `src/components/ModelText.astro`: shows `textBlocks`' blocks as `<p>`, `<ul>`, `<code>` and `<strong>`.
- `src/content.config.ts`: the `docs` and `events` collections; the events' schema fails the build on a line that does not fit.
- `astro.config.mjs`: Starlight's settings: the title, the GitHub link and the sidebar's order.
- `public/favicon.svg`: the browser tab icon Starlight links from every page.
- `tests/`: the unit tests; `acceptance/`: the acceptance tests (`*.test.mjs`, run by Node's own test runner) and the smoke check.
- `wrangler.json`: what Cloudflare serves and how; it has no comments, since the deploy workflow rewrites its name.
- `.github/workflows/ci.yml`: one job for each check; `deploy.yml` and `remove-preview.yml`: only orc starts them.
- `scripts/bootstrap-cloudflare`: run once by the owner, to store the Cloudflare token as a secret.
- `orc-project.toml`: where the checks run and where the project deploys.

## Rules

- `data/events.jsonl` is never edited or written by code; a new export is a change of its own that the owner approves. The acceptance test of AC1 checks its digest.
- `data/prepared-answers.json` is never edited or written by code; a new one is a change of its own that the owner approves, and a new export of `data/events.jsonl` fails the build until one written from it is committed with it (ADR 0003). The acceptance test of AC14 checks its digest against `acceptance/prepared-answers.json`.
- Starlight's own components and settings only: no CSS file, no layout, no UI framework and no other integration without the owner's agreement (ADR 0001).
- Only `astro` and `@astrojs/starlight` in `dependencies` and `wrangler` in `devDependencies`, each at an exact version, with `package-lock.json` committed; `scripts/check_packages.py` enforces it. A new package is the owner's decision.
- There is no `.npmrc`: the factory's harness refuses to write it. The Makefile's `npm ci --ignore-scripts` and `check_packages.py` give the same guarantees, so install with `make setup`, not a bare `npm install`, and save new versions exactly (`npm install --save-exact --ignore-scripts`).
- Every tool from a package runs through `npx --no-install`, from a Make target that depends on `$(PACKAGES)`, so a fresh clone installs the locked packages first.
- The model's answers are untrusted text too: `textBlocks` returns blocks and spans, never HTML, and `ModelText.astro` shows every string through `{expressions}`. Its rules are the owner's four (lists, code, bold, paragraphs); anything more is a spec change, since AC16 checks the exact elements.
- Friction notes and change names are untrusted text: show them through Astro's `{expressions}`, never `set:html`.
- Link to an event as `/timeline/#<event id>`, and only to addresses on `https://github.com/richardkdrew/flight-recorder`; never link the factory's repository. AC7 and AC9 check both.
- Astro's content store does not keep a file's order: the timeline sorts events back into the file's order with `inFileOrder`, which also fails the build if the collection does not hold one event per line (Astro's file loader only logs a file it cannot parse).
- The cost sentences on the timeline are in the `.astro` file, not Markdown, so their apostrophes stay straight; Markdown turns quotes curly.
- `src/timeline.ts` and `src/answers.ts` import nothing, so `node --test` runs its tests directly with Node's type stripping (Node 22.18 or later); keep it that way.
- A git worktree inside the main checkout (such as `.worktrees/<change>/`) fails `astro build` with "Tsconfig not found astro/tsconfigs/strict" when the main checkout has no `node_modules/`: Vite also reads the main checkout's `tsconfig.json`. Run the checks in a copy outside the checkout (`rsync -a --exclude /.git --exclude /dist --exclude /.astro`); AC13's test needs `.git`, so run that one from the worktree. CI and orc's clean copies are not affected.
- An acceptance test's name starts with its criterion's id, such as `AC1 ...`.
- The CI workflow's job names are how orc finds each check; do not rename them.
- Never change `.github/`, `wrangler.json` or `scripts/bootstrap-cloudflare` unless the spec says so: orc stops the run for the owner when a build does.
- Code that runs on Cloudflare (an API, storage, a scheduled job) is a new decision: the spec asks the owner, and names what it adds to `wrangler.json`.
- The Cloudflare token is the owner's; never ask for it, print it or store it anywhere.
