# Common local tasks for rean-docker
PORT ?= 5501

.PHONY: help serve sync check check-km check-km-parity check-km-headings check-lab-invariants check-lab-callouts check-i18n-keys check-chapter-titles check-shell check-all check-links check-vendor-sri check-vendor-versions check-routes sync-routes check-site-smoke check-frontend-logic check-browser check-site-artifacts check-secrets static-pages sitemap sync-km-i18n sync-prod-dockerfiles bump-node-deps vendor-site smoke smoke-concept ci-local refresh-digests refresh-digests-check

help:
	@echo "rean-docker make targets:"
	@echo "  make serve         # generate EN copies, then serve web/ on http://127.0.0.1:$(PORT)"
	@echo "  make sync          # generate web/content/en/ from the handbook + lab READMEs"
	@echo "  make sync-routes   # regenerate web/assets/js/routes.js from routes.json"
	@echo "  make check         # generate EN copies and fail if they do not match sources"
	@echo "  make check-km      # fail if Khmer site content drifted from English structure"
	@echo "  make check-km-parity  # fail if Khmer labs drift in checklists/code/invariants"
	@echo "  make check-km-headings  # fail if Khmer handbook ###/#### titles are Latin-only"
	@echo "  make check-lab-invariants  # fail if shared Node digest/Express/Dockerfile twins drift"
	@echo "  make check-lab-callouts    # fail if a lab README lacks Expected/Hint/Tip/Pitfall callout"
	@echo "  make check-i18n-keys       # fail if EN/KM UI keys drift or JS references a missing key"
	@echo "  make check-chapter-titles  # fail if chapter.* UI strings drift from handbook headings"
	@echo "  make check-shell           # ShellCheck scripts/**/*.sh + labs/*/run.sh (skip if not installed)"
	@echo "  make check-site-artifacts  # fail if sitemap/static HTML/search indexes/offline precache drifted from git"
	@echo "  make check-secrets         # fail on unexpected secrets (gitleaks; teaching labs allowlisted)"
	@echo "  make check-routes  # fail if routes.js drifted from routes.json"
	@echo "  make check-links   # fail if HTML/CSS/MD points at missing local files"
	@echo "  make check-vendor-sri  # fail if marked/DOMPurify SRI hashes drifted"
	@echo "  make check-vendor-versions  # fail if package.json ≠ vendor README versions"
	@echo "  make check-site-smoke  # HTTP smoke for pages, routes, indexes, 404"
	@echo "  make check-frontend-logic  # Node tests for guide split + checklist keys"
	@echo "  make check-browser         # Playwright: EN/KM reader flows (sidebar, search, locale, prefetch, copy)"
	@echo "  make check-all     # content + titles + callouts + i18n + routes + links + vendor + sitemap dirty-tree + site smoke + shell + secrets"
	@echo "  make static-pages  # regenerate crawlable chapter/lab HTML under web/learn|lab"
	@echo "  make sitemap       # static pages + sitemap, robots.txt, search indexes, offline precache"
	@echo "  make sync-km-i18n  # refresh Khmer chapter + appendix titles in i18n-km.js from km guide"
	@echo "  make sync-prod-dockerfiles  # copy Lab 09 Dockerfile → Labs 12 and 13"
	@echo "  make bump-node-deps PKG=express@^4.21.2  # bump a shared dep across Node labs + locks"
	@echo "  make vendor-site   # re-vendor marked/DOMPurify + refresh SRI after package.json bumps"
	@echo "  make refresh-digests       # update Lab 13 Postgres/Redis Compose digests from Hub"
	@echo "  make refresh-digests-check # fail if Lab 13 Compose digests drifted from Hub"
	@echo "  make smoke         # compose smoke via labs 04, 05, 09, 12, 13 run.sh"
	@echo "  make smoke-concept # run.sh helpers for labs 01–03, 06–08, 10, 11, 14"
	@echo "  make ci-local      # check-all + Playwright browser (+ digests if Docker)"
	@echo "                     # CI also runs make smoke, make smoke-concept, and Trivy"
	@echo ""
	@echo "Override port:  make serve PORT=8080"

serve: sync
	python3 ./scripts/site/serve_web.py --port $(PORT)

bump-node-deps:
	@test -n "$(PKG)" || (echo "Usage: make bump-node-deps PKG=express@^4.21.2" && exit 1)
	./scripts/labs/bump_shared_node_deps.sh "$(PKG)"

vendor-site:
	./scripts/sync/vendor_site_libs.sh

sync:
	./scripts/sync/sync_en_content.sh

check: sync
	./scripts/check/check_content_sync.sh

check-km: sync
	./scripts/check/check_km_content.sh

check-all: check check-km check-km-parity check-km-headings check-lab-invariants check-lab-callouts check-i18n-keys check-chapter-titles check-routes check-links check-vendor-sri check-vendor-versions sitemap check-site-artifacts check-site-smoke check-frontend-logic check-shell check-secrets

check-km-parity: sync
	./scripts/check/check_km_parity.sh

check-km-headings:
	python3 ./scripts/check/check_km_headings.py

check-lab-invariants:
	./scripts/check/check_lab_invariants.sh

check-lab-callouts:
	./scripts/check/check_lab_callouts.sh

check-i18n-keys:
	python3 ./scripts/check/check_i18n_keys.py

check-chapter-titles: sync
	python3 ./scripts/check/check_chapter_titles.py

check-shell:
	./scripts/check/check_shell.sh

check-routes:
	./scripts/check/check_routes_sync.sh

check-links: sync
	python3 ./scripts/check/check_site_links.py

check-vendor-sri:
	./scripts/check/check_vendor_sri.sh

check-vendor-versions:
	./scripts/check/check_vendor_versions.sh

check-site-smoke: sync
	python3 ./scripts/check/check_site_smoke.py

check-frontend-logic:
	node ./scripts/check/check_frontend_logic.mjs

check-browser: sync
	cd scripts/browser && npm ci
	cd scripts/browser && npx playwright install chromium
	node ./scripts/browser/check_reader.mjs

static-pages: sync
	cd web && npm ci --ignore-scripts
	cd web && node ../scripts/generate/generate_static_pages.mjs

sitemap:
	./scripts/generate/site_artifacts.sh generate

check-site-artifacts:
	./scripts/generate/site_artifacts.sh check

check-secrets:
	./scripts/check/check_secrets.sh

sync-routes:
	python3 ./scripts/sync/sync_routes_js.py

sync-km-i18n:
	python3 ./scripts/sync/sync_km_i18n.py

sync-prod-dockerfiles:
	./scripts/sync/sync_prod_dockerfiles.sh

refresh-digests:
	./scripts/sync/refresh_compose_digests.sh

refresh-digests-check:
	./scripts/sync/refresh_compose_digests.sh --check

smoke:
	./scripts/labs/smoke_labs.sh

smoke-concept:
	./scripts/labs/smoke_concept_labs.sh

ci-local: check-all check-browser
	@if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then \
		$(MAKE) refresh-digests-check; \
	else \
		echo "SKIP: refresh-digests-check (Docker not available)"; \
	fi
	@echo ""
	@echo "ci-local passed (content + shell + secrets + sitemap + search index + static pages + browser)."
	@echo "CI labs job still requires Docker: make refresh-digests-check && make smoke && make smoke-concept"
	@echo "CI also Trivy-scans Labs 05, 08 slim, 09, 12, and 13 and fails on unfixed CRITICAL."
