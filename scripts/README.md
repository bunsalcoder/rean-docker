# Scripts

Tooling for content sync, site generation, checks, and lab smoke tests. Prefer `make help` for the usual entry points.

| Folder | Job |
|--------|-----|
| `check/` | CI and `make check-*` gates |
| `sync/` | Copy or refresh generated files (English Markdown, routes.js, vendor libs, Compose digests, prod Dockerfiles) |
| `generate/` | Crawlable HTML, sitemap, search indexes, offline precache, shared handbook splitting |
| `labs/` | Lab smoke tests and shared Node dependency bumps |
| `site/` | Local static server |
| `lib/` | Shared loaders (`rean_routes`, `guide_runtime`, English copy generation) |
| `once/` | One-shot Khmer heading helper; edit `web/content/km/guide.md` afterward |
| `browser/` | Playwright reader checks (`make check-browser`) |
