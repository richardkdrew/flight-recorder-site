.PHONY: help setup node_modules check check-packages check-audit test build check-pages dev acceptance clean

# Astro reports nothing about the build or the checks.
export ASTRO_TELEMETRY_DISABLED := 1

# The installed packages, exactly as package-lock.json locks them. npm ci installs only what the lock file holds, and
# --ignore-scripts stops any package running its own code at install time. A package that turns out to need its install
# script is rebuilt here by name (npm rebuild --ignore-scripts=false <name>), with a comment saying why; none does yet.
PACKAGES := node_modules/.package-lock.json

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-15s %s\n", $$1, $$2}'

setup: $(PACKAGES) ## Install the locked packages: Astro, Starlight and Wrangler

$(PACKAGES): package-lock.json
	npm ci --ignore-scripts --no-audit --no-fund
	@touch $(PACKAGES)

# acceptance/run asks for this target by name.
node_modules: $(PACKAGES)

check: check-packages check-audit test build check-pages ## Run every check CI runs, in order; fails if any fails

check-packages: ## Allow only exact versions of astro, @astrojs/starlight and wrangler
	python3 scripts/check_packages.py package.json

check-audit: $(PACKAGES) ## Audit the packages that build what ships (not Wrangler, which only serves and deploys)
	npm audit --omit=dev --audit-level=high

test: ## Run the unit tests of the timeline's grouping and the check scripts
	node --test "tests/*.test.ts"
	python3 -m unittest discover --start-directory tests --pattern "*_test.py"

build: $(PACKAGES) ## Build the site into dist/, installing the locked packages first if they are missing
	rm -rf dist
	npx --no-install astro build

check-pages: ## Check every built page in dist/: its language, its title, and that its links resolve
	python3 scripts/check_site.py

dev: build ## Serve the site on http://localhost:8787, as Cloudflare will
	npx --no-install wrangler dev --port 8787

acceptance: ## Run the acceptance tests against the site served locally
	acceptance/run

clean: ## Remove the build and Astro's cache; Wrangler keeps its local state in .wrangler/, inside this folder
	rm -rf dist .astro
