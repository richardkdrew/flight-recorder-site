# Site

A static website on Cloudflare, started from the `cloudflare-static` profile.
Say here what the site is for in its first change.

## Commands

- `make check`: checks every page in `site/`: its language, its title, and that its links resolve.
- `acceptance/run`: the acceptance tests, against the site served locally as Cloudflare will serve it.
- `make build`: puts what is deployed in `dist/`.
- `make dev`: serves the site on http://localhost:8787.
- `acceptance/smoke`: starts the site with `make dev` and checks the front page opens; given an address, it checks that address.
- `make clean`: nothing to remove, since Wrangler keeps its local state inside the folder.

## Where things are

- `site/`: the pages and their files, deployed as they are.
- `acceptance/`: the acceptance tests (`*.test.mjs`, run by Node's own test runner) and the smoke check.
- `wrangler.json`: what Cloudflare serves and how; it has no comments, since the deploy workflow rewrites its name.
- `.github/workflows/ci.yml`: one job for each check.
- `.github/workflows/deploy.yml`: deploys a commit to a preview or to production; only orc starts it.
- `.github/workflows/remove-preview.yml`: removes a change's preview once it is merged; only orc starts it.
- `scripts/bootstrap-cloudflare`: run once by the owner, to store the Cloudflare token as a secret.
- `orc-project.toml`: where the checks run and where the project deploys.

## Rules

- The site has no build step: what is in `site/` is what is served. Adding one is a decision for the owner.
- An acceptance test's name starts with its criterion's id, such as `AC1 ...`.
- The CI workflow's job names are how orc finds each check; do not rename them.
- Never change `.github/`, `wrangler.json` or `scripts/bootstrap-cloudflare` unless the spec says so: orc stops the run for the owner when a build does.
- Code that runs on Cloudflare (an API, storage, a scheduled job) is a new decision: the spec asks the owner, and names what it adds to `wrangler.json`.
- The Cloudflare token is the owner's; never ask for it, print it or store it anywhere.
