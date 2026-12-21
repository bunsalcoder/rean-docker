#!/usr/bin/env bash
# Generate web/content/en/ from the canonical English handbook + lab READMEs.
# Those copies are a build output: Pages, local serve, and site generators
# recreate them. Do not commit web/content/en/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

quiet=0
if [[ "${1:-}" == "--quiet" ]]; then
  quiet=1
elif [[ -n "${1:-}" ]]; then
  echo "Usage: $0 [--quiet]" >&2
  exit 2
fi

log() {
  if [[ "$quiet" -eq 0 ]]; then
    echo "$@"
  fi
}

mkdir -p web/content/en/labs

cp -f docs/DOCKER_FROM_ZERO_TO_HERO.md web/content/en/guide.md
log "Synced handbook → web/content/en/guide.md"

for lab_dir in labs/*/; do
  name="$(basename "$lab_dir")"
  src="labs/${name}/README.md"
  dst="web/content/en/labs/${name}.md"
  if [[ ! -f "$src" ]]; then
    log "Skip (no README): $name"
    continue
  fi
  cp -f "$src" "$dst"
  log "Synced $src → $dst"
done

if [[ "$quiet" -eq 1 ]]; then
  if ! out="$(./scripts/check/check_content_sync.sh)"; then
    echo "$out"
    exit 1
  fi
  exit 0
fi

echo
./scripts/check/check_content_sync.sh
