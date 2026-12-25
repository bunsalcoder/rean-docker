# Contributing

Handbook English is canonical in `docs/DOCKER_FROM_ZERO_TO_HERO.md`. Lab English is canonical in each `labs/*/README.md`. `web/content/en/` is generated from those sources and is not committed. Tooling lives under `scripts/` by job; see [`scripts/README.md`](scripts/README.md).

## Branch workflow

| Branch | Role |
|--------|------|
| `develop` | Integration branch — open PRs here |
| `main` | Published GitHub Pages site — promote only when ready to ship |

Day-to-day work: branch from **`develop`**, open PRs into **`develop`**. Dependabot is configured the same way (`target-branch: develop`).

**Promote to learners:** open a PR (or merge) **`develop` → `main`**. CI must pass; Pages then deploys from `main`. Before promoting, run `make ci-local` locally. CI’s labs job also runs `make refresh-digests-check`, `make smoke`, `make smoke-concept`, and Trivy — run those locally when Docker is available.

Do not treat a stale local `main` as current — update from `origin/main` only when releasing, or check out `develop` for active work.

### Pages deploy triage (`workflow_run`)

The Pages workflow (`.github/workflows/pages.yml`) does **not** run on every push by itself. It listens for a completed **CI** run:

| Symptom | Likely cause | What to check |
|---------|--------------|---------------|
| Site did not update after merging to `main` | CI failed, or Pages never saw a successful CI `push` | Actions → **CI** on that commit (must be green). Then **Deploy site to GitHub Pages** — look for a `workflow_run` triggered by that CI. |
| Pages job skipped / “no jobs” | CI conclusion ≠ `success`, or event was not a `push` (e.g. only a PR) | Confirm the triggering CI run is a **push** to `main` (or `develop` for dry-run). PRs dry-run via the `pull_request` trigger, they do not publish. |
| Dry-run green on `develop`, still no live update | Expected — only `main` deploys | Promote with a `develop` → `main` merge after CI is green. |
| Manual publish needed | Rare; use after fixing a stuck deploy | Actions → Pages → **Run workflow** from `main` (`workflow_dispatch`). |

Required checks for contributors: keep **CI** green on PRs into `develop`. Pages dry-run on the PR catches sync/sitemap/search drift before merge.

## Edit English, then sync

**Quick path (one lab README):** edit `labs/<id>/README.md` → update matching Khmer callouts/structure in `web/content/km/labs/<id>.md` → `make ci-local`. `make check-all` regenerates crawlable HTML, sitemap, search indexes, and the offline precache, then fails if those files drifted from git. Commit the regenerated `web/learn/`, `web/lab/`, sitemap, search indexes, and `web/assets/offline-precache.json`. Do not commit `web/content/en/`.

```bash
# after changing the handbook or a lab README:
make sync    # generate web/content/en/ (make serve / sitemap / CI also do this)
make check   # generate copies, then fail if a source is missing
```

VS Code / Cursor Live Server does not generate those copies. Run `make sync` before opening `web/` that way, or use `make serve`.

## Khmer

Files under `web/content/km/` are **hand-translated**. Keep the same numbered chapter headings (`## 1.` … `## 20.`), the intro / table-of-contents titles, and the appendix headings (weekly plan, glossary, next steps) so the reader can split the guide. Prefer Khmer (or Khmer + technical English) for `###` / `####` subsection titles too — `make check-km-headings` fails on Latin-only subsection headings in the Khmer handbook. After you change a chapter or appendix heading, update the matching `chapter.*` string in `web/assets/js/i18n.js` (and `i18n-km.js`, or run `make sync-km-i18n`). `make check-chapter-titles` fails if those UI titles drift from the handbook.

When you add a chapter or lab:

1. Translate the matching Khmer file (same `## N.` headings; translate subsection titles as well).
2. If you add a lab folder, add `web/content/km/labs/<folder>.md`.
3. Update lab strings in `web/assets/js/i18n.js` and `web/assets/js/i18n-km.js`.
4. Run:

```bash
make check-km    # structure only (not a byte-for-byte translation check)
make check-km-parity  # checklist/code-fence counts + teaching invariants (IMAGE_REF, run.sh hints, etc.)
make check-km-headings  # fail if Khmer handbook ###/#### titles are Latin-only
make check-links # HTML/CSS/MD local link targets + labs/<id> mentions
make check-chapter-titles  # fail if chapter.* UI strings drift from handbook headings
make check-all   # generate EN copies + KM/titles/callouts/i18n/routes/links/vendor + sitemap dirty-tree + site smoke/frontend logic/shell/secrets
make check-browser  # Playwright EN/KM reader flows (Node ≥20; downloads Chromium on first run)
make check-shell # ShellCheck (skips if not installed; CI always runs it)
make ci-local    # check-all + check-browser (+ digests when Docker is up)
```

Lab callouts (**required**, at least one per lab): use a labeled blockquote so the reader turns it into a styled widget — `> **Expected output:** …`, `> **Common error:** …`, `> **Hint:**` / `> **Tip:**`, `> **Pitfall:**` (Khmer: `លទ្ធផលដែលរំពឹងទុក`, `កំហុសទូទៅ`, `គន្លឹះ`, `អន្ទាក់`). `make check-lab-callouts` (part of `make check-all`) fails if a lab README or its Khmer copy has none.

Optional: `make sync-km-i18n` (or `python3 scripts/sync/sync_km_i18n.py`) refreshes Khmer chapter and appendix titles in `i18n-km.js` from the Khmer handbook.

`make check-i18n-keys` (part of `make check-all`) fails if `i18n-km.js` is missing an English UI key, has orphan KM keys, or JS/HTML references a key absent from the English map.

`make check-chapter-titles` (part of `make check-all`) fails if `chapter.*` strings in `i18n.js` or `i18n-km.js` drift from the matching handbook headings.

## Shared Node lab apps

Labs `03`, `05`, `08`, `09`, `12`, and `13` each have their own `package.json` / lockfile on purpose (isolated teaching folders). Dependabot does **not** watch those six npm trees (it cannot open one multi-directory PR, and partial bumps fail `check-lab-invariants`). When bumping Express or other shared deps, update **all six** locks in one PR:

```bash
make bump-node-deps PKG=express@^4.21.2
make check-lab-invariants
```

Do not assume a change in one lab propagates.

| Lab | App shape | Hardening notes |
|-----|-----------|-----------------|
| 03 | Express hello | Floating `FROM` tag; pre-hardening |
| 05 | API + Postgres + Redis | Digest-pinned Node API; floating Compose tags for db/redis |
| 08 | TypeScript multi-stage | Slim digest-pinned; fat floating contrast |
| 09 | Prod-minded API | Digest-pinned Node; Dependabot docker (canonical twin) |
| 12 | Deploy/CI API | Same Dockerfile as 09/13 — **not** Dependabot-watched; sync from 09 |
| 13 | Capstone baseline | Same Dockerfile as 09/12; Compose db/redis digests |

`make check-lab-invariants` (part of `make check-all`) fails if:

- CRITICAL-gated Node digests diverge across Labs 05 / 08 slim / 09 / 12 / 13
- Labs **09, 12, and 13** Dockerfiles are not byte-identical
- Express versions diverge across the six Node labs (or `pg`/`redis` between 05 and 13)
- The npm/corepack strip is missing from a CRITICAL-gated Dockerfile

**Dockerfile twins:** edit only `labs/09-production/Dockerfile`, then run `make sync-prod-dockerfiles` to copy it into Labs 12 and 13. Do not hand-edit 12/13 Dockerfiles. Dependabot watches Docker only under Lab 09 (plus 05 and 08); after a Lab 09 base-image bump merges on `develop`, `.github/workflows/sync-prod-dockerfiles.yml` opens a PR that copies 09 → 12/13. You can still run `make sync-prod-dockerfiles` locally before pushing.

Keep app `server.js` files different on purpose (each lab teaches a different API shape). Only the shared hardening surface is gated.

## Compose image digests (Lab 13)

Dependabot’s `docker` ecosystem updates Dockerfiles, not Compose `image: …@sha256:` pins. After you intentionally upgrade Postgres/Redis series tags (or Hub moved the tag):

```bash
make refresh-digests          # rewrite Lab 13 compose.yaml + compose.prod.yaml
make refresh-digests-check    # fail if pins ≠ current Hub digests (needs Docker)
```

CI’s **labs** job runs `make refresh-digests-check` on every PR/push (before image builds). A weekly GitHub Actions workflow also runs `make refresh-digests` and opens a PR against **`develop`** when pins drift. `make ci-local` runs the same check when Docker is available. Lab 05 keeps floating Compose tags on purpose — do not “fix” those to digests until Capstone / Chapter 15.

## Site routes (chapters + labs)

Canonical route tables live in `web/assets/routes.json`. Lab entries include `levelKey` and a first-pass `minutes` estimate (shown on the Labs index and lab reader). The browser bundle `web/assets/js/routes.js` is generated from that file (sitemap + search index generators read the JSON too). After editing the manifest:

```bash
make sync-routes   # refresh routes.js
make sitemap       # static chapter/lab HTML + sitemap + search indexes + offline precache
make check-routes
```

`make sitemap` runs `scripts/generate/site_artifacts.sh generate` (English copies, npm ci in `web/`, static HTML, sitemap, robots.txt, search indexes, offline precache) so crawlable pages under `web/learn/` and `web/lab/` stay in sync with Markdown. Commit those files with the sitemap, search indexes, and `web/assets/offline-precache.json`. CI and Pages both call the same script, then `make check-site-artifacts` (dirty-tree gate).

`make check-secrets` runs gitleaks with `.gitleaks.toml`. Intentional teaching secrets (Labs 04 / 07 / 11 and `.env.example`) are allowlisted — real-looking credentials elsewhere still fail CI.

Sitemap `lastmod` is the latest commit that touched site content (or `SOURCE_DATE_EPOCH`), not checkout mtimes — so regenerating on a clean tree without content changes stays dirty-tree clean. CI fetches full git history for that date. If content paths are still dirty when you run `make sitemap`, lastmod also advances to today’s UTC date so one commit (content + sitemap) matches what CI regenerates after the push.

## Site vendor libraries (marked / DOMPurify)

Self-hosted under `web/assets/js/vendor/` (no CDN). Versions are tracked in `web/package.json` for Dependabot. **Before merging** a `/web` Dependabot PR (or any `web/package.json` bump), re-vendor so HTML integrity hashes stay in sync:

```bash
make vendor-site            # copy UMD builds + refresh SRI on learn.html / lab.html
make check-vendor-sri
make check-vendor-versions  # package.json must match vendor README versions
```

Merging `package.json` alone without `make vendor-site` fails CI (`check-vendor-sri` / `check-vendor-versions`).

## `.dockerignore` baseline (Node labs)

Labs that build a Dockerfile should ignore at least:

```
node_modules
npm-debug.log
.git
*.md
.env
.env.*
```

Add lab-specific extras as needed (`dist` for Lab 08, `watch-demo` for Lab 14, `workflows` for Labs 12/13). Keep early labs without a Dockerfile free of ignore files.

## Pull requests

Open PRs against **`develop`** (not `main`). GitHub fills the PR body from [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) — use that checklist (including `make ci-local` and sitemap when content changes). Prefer **`make ci-local`** before opening a PR: it runs `make check-all` (English sync, Khmer structure/parity/headings, lab invariants/callouts, i18n keys, chapter titles, routes, links, vendor SRI/versions, sitemap/static-page/offline-precache dirty-tree, site smoke, frontend logic, local ShellCheck when installed, gitleaks), then Playwright reader checks via `make check-browser` (Node ≥20; same flows as CI’s browser job). CI also ShellChecks every script, builds lab Dockerfiles, smoke-tests labs 04, 05, 09, 12, and 13 via `make smoke`, runs concept helpers including Lab 03 (`make smoke-concept`), and fails on unfixed CRITICAL Trivy findings for Labs **05, 08 (slim), 09, 12, and 13**. Early or intentional anti-pattern images (03, 08-fat, leaky, secret demo) are built but not CRITICAL-gated. The Pages workflow deploys from `main` **only after CI succeeds**; PRs dry-run the site build. Keep secrets out of git (`.env` is ignored; commit `.env.example` only). After content that affects SEO/search, `make check-all` regenerates crawlable HTML, sitemap, search indexes, and the offline precache; commit those files so CI’s dirty-tree check stays green.
