## Summary

<!-- What changed and why (1–3 bullets). -->

-

## Checklist

- [ ] Target branch is **`develop`** (not `main`, unless this is a promote PR)
- [ ] `make ci-local` passes locally (preferred one-shot: check-all including sitemap dirty-tree + Playwright; digests when Docker is up)
- [ ] With Docker: `make smoke` and `make smoke-concept` (CI labs job always runs these, plus Trivy)
- [ ] Handbook/lab README edits are the English source (`make sync` generates `web/content/en/`; do not commit those copies)
- [ ] Khmer structure + parity still green (`make check-km` / `make check-km-parity`) when KM files changed
- [ ] Lab callouts present if you edited a lab (`make check-lab-callouts`)
- [ ] **Required after content/route edits:** `make sitemap` and commit `web/learn/`, `web/lab/`, `web/sitemap.xml`, `web/robots.txt`, `web/assets/search-index-*.json`, `web/assets/offline-precache.json` (CI fails on drift)
- [ ] Shared Node dep bumps use `make bump-node-deps` (not six separate lab PRs)
- [ ] No secrets committed (`.env` stays ignored; `.env.example` only)

## Test plan

<!-- How you verified: commands, pages clicked, labs smoked. -->

-
