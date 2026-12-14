.PHONY: help setup node_modules worker-types check check-packages check-audit check-types test build check-pages dev acceptance clean

# Astro reports nothing about the build or the checks, and neither does Wrangler.
export ASTRO_TELEMETRY_DISABLED := 1
export WRANGLER_SEND_METRICS := false

# The installed packages, exactly as package-lock.json locks them. npm ci installs only what the lock file holds, and
# --ignore-scripts stops any package running its own code at install time. A package that turns out to need its install
# script is rebuilt here by name (npm rebuild --ignore-scripts=false <name>), with a comment saying why; none does yet.
PACKAGES := node_modules/.package-lock.json

# The Worker's types, which Wrangler generates from wrangler.json (the bindings, and the runtime's types for its
# compatibility date); the file is committed, and make check-types fails when it is not current.
WORKER_TYPES := src/worker/worker-configuration.d.ts

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-15s %s\n", $$1, $$2}'

setup: $(PACKAGES) worker-types ## Install the locked packages and generate the Worker's types

$(PACKAGES): package-lock.json
	npm ci --ignore-scripts --no-audit --no-fund
	@touch $(PACKAGES)

# acceptance/run asks for this target by name.
node_modules: $(PACKAGES)

# When the built bundle exists, Wrangler types the events' namespace from it (an import of dist/_worker/index), so the
# file would differ with whether a build has run; the bundle is removed first, so the file is the same in a fresh clone,
# in CI and after a build, and src/worker/config.ts names the class. make build writes the bundle again.
worker-types: $(PACKAGES) ## Generate the Worker's types from wrangler.json (removes the built Worker; make build remakes it)
	rm -rf dist/_worker
	npx --no-install wrangler types $(WORKER_TYPES)

check: check-packages check-audit check-types test build check-pages ## Run every check CI runs, in order; fails if any fails

check-packages: ## Allow only the agreed packages, each at an exact version (@flight/core at its release URL)
	python3 scripts/check_packages.py package.json

check-audit: $(PACKAGES) ## Audit the packages that build what ships (not Wrangler or TypeScript, which only serve, deploy and check)
	npm audit --omit=dev --audit-level=high

check-types: worker-types ## Check the Worker's generated types are current, then type-check the Worker
	git diff --exit-code -- $(WORKER_TYPES)
	npx --no-install tsc --noEmit -p src/worker

test: ## Run the unit tests: the timeline, the answers, the ledger and the messages, the check scripts and the design rules
	node --test "tests/*.test.ts"
	python3 -m unittest discover --start-directory tests --pattern "*_test.py"

# The pages with Astro, then the Worker, bundled by Wrangler into dist/_worker/ with the core, its prompts, the SDK, zod
# and data/events.jsonl inside; dist/.assetsignore keeps the bundle from being served as a file.
# The core works out its prompts' file addresses from import.meta.url when it loads, which the Workers runtime leaves
# undefined, so loading it would throw; the Worker reads the prompts as bundled text and never uses those addresses,
# so the bundle names a fixed one.
build: $(PACKAGES) ## Build the site and the Worker into dist/, installing the locked packages first if they are missing
	rm -rf dist
	npx --no-install astro build
	printf '_worker\n' > dist/.assetsignore
	npx --no-install wrangler deploy src/worker/index.ts --dry-run --outdir dist/_worker \
		--define 'import.meta.url:"file:///worker/index.js"'

check-pages: ## Check every built page in dist/: its language, its title, and that its links resolve
	python3 scripts/check_site.py

dev: build ## Serve the site and the Worker on http://localhost:8787, as Cloudflare will; live questions are off, since no secret is set
	npx --no-install wrangler dev --port 8787

acceptance: ## Run the acceptance tests against the site served locally
	acceptance/run

clean: ## Remove the build and Astro's cache; Wrangler keeps its local state in .wrangler/, inside this folder
	rm -rf dist .astro
