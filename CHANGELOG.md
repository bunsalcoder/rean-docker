# Changelog

Notable learner-facing and contributor-facing changes to rean-docker.

GitHub Pages publishes from `main` after CI succeeds. Day-to-day work lands on `develop` first.

## [Unreleased]

On `develop`, not yet on `main`:

### Added

- Check-yourself questions after handbook chapters 1–18, in English and Khmer.
- Lab 09 walkthrough that maps Chapter 13 habits to `compose.yaml` keys.
- Fuller success checklists for Labs 06 and 07.
- Glossary terms used later in the path: Image, Container, Dockerfile, Volume, Bind mount, Compose, Healthcheck, Port publishing, USER, 12-factor, BuildKit, SBOM.
- Course JSON-LD on the home page, covering the 20 numbered chapters in English and Khmer.
- This changelog.
- A service worker that caches chapter and lab pages for offline reading.

### Changed

- Deepened thin handbook chapters 3, 6, 9, 10, and 15 so the chapter carries the *why* before the matching lab.
- How to use this guide now includes answering Check yourself before opening the matching lab.
- `make check-all` regenerates crawlable HTML, sitemap, search indexes, and the offline precache, then fails if those files drifted from git.
- English site copies under `web/content/en/` are generated from the handbook and lab READMEs and are not committed.
- Scripts live under `scripts/check`, `scripts/sync`, `scripts/generate`, and related job folders.

## 2026-12-08

### Added

- Playwright reader checks in `make ci-local`.

### Changed

- CI fails when Lab 13 Compose image digests drift from Docker Hub.

## 2026-11-26 — 2026-12-02

### Changed

- Khmer handbook chapters and lab pages rewritten as Khmer sentences, keeping technical English where it names Docker commands and files.

## 2026-11-05 — 2026-11-20

### Added

- Copy buttons on static chapter and lab commands.
- Handbook cache paint before revalidation.
- Chapter 16 paired with its own lab.
- Keyboard previous/next on Learn and Lab pages.
- First checklist-tick progress tip with a Home export action.

### Changed

- Sidebar and reader use handbook chapter numbers.
- Search keeps fenced commands.
- Lab path labels Labs 12–14 without renaming the folders.

## 2026-10

### Added

- Crawlable static chapter and lab pages for search and no-JavaScript reading.
- Chapter ↔ lab practice and theory links.
- Lab callouts, gated in CI.
- Home first-30-minutes onboarding and search aliases.

## 2026-09

### Added

- Shared `routes.json`, URL locale, handbook progress, and hreflang.
- Lab duration estimates, Capstone ownership notes, and Lab 12 proxy stretch.
- Site smoke, link checks, and vendor SRI gates.
- Pages deploy gated on CI.

### Changed

- Production-minded lab Dockerfiles share digest pins and hardening checks.
- Trivy CRITICAL gate covers Labs 05, 08 slim, 09, 12, and 13.

## 2026-08

### Added

- Khmer parity checks and lab `run.sh` helpers.
- Compose files for concept labs.
- Lab 13 Node digest pin and CI image scan.

## 2026-07

### Added

- Handbook, 14 labs, and the bilingual learning site.
- First GitHub Pages publish from `main`.
