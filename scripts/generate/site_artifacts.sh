#!/usr/bin/env bash
# Shared site artifact helpers used by Make and GitHub Actions.
#   generate — rebuild static pages, sitemap, robots.txt, search indexes, offline precache
#   check    — fail if those paths drifted from git (run generate first in CI)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

usage() {
  echo "Usage: $0 generate|check" >&2
  exit 2
}

[[ "${1:-}" ]] || usage

ARTIFACT_PATHS=(
  web/sitemap.xml
  web/robots.txt
  web/assets/search-index-en.json
  web/assets/search-index-km.json
  web/assets/offline-precache.json
  web/learn
  web/lab
)

generate() {
  # English Markdown under web/content/en/ is a build output.
  ./scripts/sync/sync_en_content.sh --quiet
  # Subshell so cwd stays repo root for the Python generators.
  (cd web && npm ci --ignore-scripts)
  (cd web && node ../scripts/generate/generate_static_pages.mjs)
  python3 ./scripts/generate/generate_sitemap.py
  python3 ./scripts/generate/generate_search_index.py
  python3 ./scripts/generate/generate_offline_precache.py
}

check() {
  if [[ -n "$(git status --porcelain -- "${ARTIFACT_PATHS[@]}")" ]]; then
    git status --porcelain -- "${ARTIFACT_PATHS[@]}" >&2
    if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
      echo "::error::Generated site artifacts drifted from git. Run: make sitemap && commit the results."
    fi
    echo "Generated site artifacts drifted. Commit make sitemap output." >&2
    exit 1
  fi
  echo "OK:    generated site artifacts match git"
}

case "$1" in
  generate) generate ;;
  check) check ;;
  *) usage ;;
esac
