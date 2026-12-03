.PHONY: help setup check build dev acceptance clean

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-12s %s\n", $$1, $$2}'

setup: node_modules ## Install Wrangler, which serves the site locally and deploys it

node_modules: package-lock.json
	npm ci --no-audit --no-fund
	@touch node_modules

check: ## Check every page: its language, its title, and that its links resolve
	python3 scripts/check_site.py

build: ## Put what is deployed in dist/
	rm -rf dist
	cp -R site dist

dev: build node_modules ## Serve the site on http://localhost:8787, as Cloudflare will
	npx wrangler dev --port 8787

acceptance: ## Run the acceptance tests against the site served locally
	acceptance/run

clean: ## Nothing to remove: Wrangler keeps its local state in .wrangler/, inside this folder
	@true
