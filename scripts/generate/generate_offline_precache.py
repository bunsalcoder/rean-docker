#!/usr/bin/env python3
"""Write web/assets/offline-precache.json for the learning-site service worker."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "web"
OUT = WEB / "assets" / "offline-precache.json"
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))

from ensure_en_content import ensure_en_content  # noqa: E402
from rean_routes import chapter_ids, lab_ids, load_manifest  # noqa: E402

SHELL = (
    "index.html",
    "learn.html",
    "labs.html",
    "lab.html",
    "404.html",
    "site.webmanifest",
    "sw.js",
    "assets/css/site.css",
    "assets/routes.json",
    "assets/search-index-en.json",
    "assets/search-index-km.json",
    "assets/js/boot.js",
    "assets/js/guide.js",
    "assets/js/i18n.js",
    "assets/js/i18n-km.js",
    "assets/js/learn.js",
    "assets/js/progress.js",
    "assets/js/routes.js",
    "assets/js/search.js",
    "assets/js/site.js",
    "assets/js/static-page.js",
    "assets/js/vendor/marked.min.js",
    "assets/js/vendor/purify.min.js",
    "assets/img/favicon.svg",
    "assets/img/favicon.ico",
    "assets/img/favicon-16.png",
    "assets/img/favicon-32.png",
    "assets/img/apple-touch-icon.png",
    "content/en/guide.md",
    "content/km/guide.md",
)


def rel_url(path: str) -> str:
    return f"./{path.lstrip('./')}"


def existing(rel: str) -> Path:
    path = WEB / rel
    if not path.is_file():
        raise SystemExit(f"offline precache missing {path.relative_to(ROOT)}")
    return path


def collect_urls() -> list[str]:
    data = load_manifest()
    urls = [rel_url(path) for path in SHELL]
    for font in sorted((WEB / "assets" / "fonts").rglob("*.woff2")):
        urls.append(rel_url(str(font.relative_to(WEB)).replace("\\", "/")))
    for chapter_id in chapter_ids(data):
        urls.append(rel_url(f"learn/{chapter_id}.html"))
        urls.append(rel_url(f"learn/{chapter_id}.km.html"))
    for lab_id in lab_ids(data):
        urls.append(rel_url(f"lab/{lab_id}.html"))
        urls.append(rel_url(f"lab/{lab_id}.km.html"))
        urls.append(rel_url(f"content/en/labs/{lab_id}.md"))
        urls.append(rel_url(f"content/km/labs/{lab_id}.md"))
    # Keep a stable unique order for hashing and cache.addAll.
    seen: set[str] = set()
    ordered: list[str] = []
    for url in urls:
        if url in seen:
            continue
        seen.add(url)
        ordered.append(url)
    return ordered


def version_for(urls: list[str]) -> str:
    digest = hashlib.sha256()
    for url in urls:
        path = existing(url[2:] if url.startswith("./") else url)
        digest.update(url.encode("utf-8"))
        digest.update(b"\0")
        digest.update(path.read_bytes())
        digest.update(b"\0")
    return digest.hexdigest()[:16]


def main() -> int:
    ensure_en_content()
    urls = collect_urls()
    for url in urls:
        existing(url[2:] if url.startswith("./") else url)
    precache_url = rel_url("assets/offline-precache.json")
    payload = {
        "version": version_for(urls),
        "urls": urls + ([precache_url] if precache_url not in urls else []),
    }
    OUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {OUT.relative_to(ROOT)} ({len(payload['urls'])} URLs, version {payload['version']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
