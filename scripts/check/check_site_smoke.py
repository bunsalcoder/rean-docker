#!/usr/bin/env python3
"""Lightweight static-site smoke: routes, pages, locale/content paths, search indexes."""

from __future__ import annotations

import html
import json
import re
import sys
import threading
import urllib.error
import urllib.request
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "web"
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "site"))

from ensure_en_content import ensure_en_content  # noqa: E402
from rean_routes import chapter_ids, lab_ids, load_manifest  # noqa: E402
from serve_web import PagesLikeHandler  # noqa: E402


class QuietHandler(PagesLikeHandler):
    def log_message(self, fmt, *args):  # noqa: ARG002
        return


HTML_PAGES = ("index.html", "learn.html", "labs.html", "lab.html", "404.html")
REQUIRED_SCRIPTS = (
    "assets/js/boot.js",
    "assets/js/routes.js",
    "assets/js/i18n.js",
)
# SPA + search pages need the shared guide helper for chapter split / search fallback.
GUIDE_SCRIPT_PAGES = ("index.html", "learn.html", "labs.html", "lab.html", "404.html")
# Skip link is in page HTML; search/lang controls are injected by boot.js <rean-header>.
PAGE_A11Y_MARKERS = (
    ('class="skip-link"', "skip link"),
    ('href="#main"', "skip link target #main"),
)
BOOT_A11Y_MARKERS = (
    ("data-search-open", "search open control"),
    ("data-set-lang", "language switcher"),
)
CSP_RE = re.compile(
    r'<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]+"\s*/?>',
    re.I,
)
LD_JSON_RE = re.compile(
    r'<script\s+type="application/ld\+json">\s*(.*?)\s*</script>',
    re.I | re.S,
)


def fetch(url: str) -> tuple[int, str]:
    try:
        with urllib.request.urlopen(url, timeout=5) as res:
            return res.status, res.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8", errors="replace")
        return err.code, body


def main() -> int:
    ensure_en_content()
    data = load_manifest()
    chapters = chapter_ids(data)
    labs = lab_ids(data)
    fail = 0

    for page in HTML_PAGES:
        path = WEB / page
        text = path.read_text(encoding="utf-8")
        if not CSP_RE.search(text):
            print(f"FAIL: {page} missing CSP meta")
            fail = 1
        else:
            print(f"OK:    {page} has CSP")
        for script in REQUIRED_SCRIPTS:
            if script not in text:
                print(f"FAIL: {page} missing {script}")
                fail = 1
        if page in GUIDE_SCRIPT_PAGES:
            if "assets/js/guide.js" not in text:
                print(f"FAIL: {page} missing assets/js/guide.js")
                fail = 1
            else:
                print(f"OK:    {page} loads guide.js")
        a11y_ok = True
        for needle, label in PAGE_A11Y_MARKERS:
            if needle not in text:
                print(f"FAIL: {page} missing {label} ({needle})")
                fail = 1
                a11y_ok = False
        if 'href="#main"' in text and 'id="main"' not in text:
            print(f"FAIL: {page} has skip link but no id=main")
            fail = 1
            a11y_ok = False
        if a11y_ok:
            print(f"OK:    {page} skip-link → #main")

    index_html = (WEB / "index.html").read_text(encoding="utf-8")
    ld_match = LD_JSON_RE.search(index_html)
    if not ld_match:
        print("FAIL: index.html missing Course JSON-LD")
        fail = 1
    else:
        try:
            course = json.loads(ld_match.group(1))
        except json.JSONDecodeError as err:
            print(f"FAIL: index.html JSON-LD is not valid JSON ({err})")
            fail = 1
            course = {}
        parts = course.get("hasPart") or []
        numbered = [str(i) for i in range(1, 21)]
        chapter_ids_in_course = [
            str(part.get("position"))
            for part in parts
            if isinstance(part, dict)
        ]
        i18n = (WEB / "assets" / "js" / "i18n.js").read_text(encoding="utf-8")
        expected_names = []
        for n in range(1, 21):
            title_match = re.search(
                rf'"chapter\.{n}":\s*"((?:\\.|[^"\\])*)"',
                i18n,
            )
            expected_names.append(
                title_match.group(1).replace('\\"', '"') if title_match else ""
            )
        actual_names = [
            part.get("name") for part in parts if isinstance(part, dict)
        ]
        expected_urls = [
            f"https://bunsalcoder.github.io/rean-docker/learn/{n}.html"
            for n in range(1, 21)
        ]
        actual_urls = [
            part.get("url") for part in parts if isinstance(part, dict)
        ]
        if course.get("@type") != "Course":
            print(f"FAIL: index.html JSON-LD @type is {course.get('@type')!r}")
            fail = 1
        elif course.get("inLanguage") != ["en", "km"]:
            print("FAIL: index.html JSON-LD must list inLanguage en and km")
            fail = 1
        elif chapter_ids_in_course != numbered:
            print("FAIL: index.html JSON-LD hasPart must list chapters 1–20")
            fail = 1
        elif actual_names != expected_names:
            print("FAIL: index.html JSON-LD chapter names drifted from i18n chapter.* titles")
            fail = 1
        elif actual_urls != expected_urls:
            print("FAIL: index.html JSON-LD chapter URLs must point at learn/1.html–learn/20.html")
            fail = 1
        else:
            print("OK:    index.html Course JSON-LD covers chapters 1–20")

    boot_js = (WEB / "assets" / "js" / "boot.js").read_text(encoding="utf-8")
    for needle, label in BOOT_A11Y_MARKERS:
        if needle not in boot_js:
            print(f"FAIL: boot.js missing {label} ({needle})")
            fail = 1
        else:
            print(f"OK:    boot.js has {label}")

    for locale in ("en", "km"):
        index_path = WEB / "assets" / f"search-index-{locale}.json"
        payload = json.loads(index_path.read_text(encoding="utf-8"))
        docs = payload.get("docs") or []
        expected = len(chapters) + len(labs)
        if len(docs) < expected:
            print(f"FAIL: {index_path.name} has {len(docs)} docs; expected ≥ {expected}")
            fail = 1
        else:
            print(f"OK:    {index_path.name} ({len(docs)} docs)")
        cheat = next((d.get("text") or "" for d in docs if d.get("type") == "chapter" and d.get("id") == "19"), "")
        if "docker system prune" not in cheat or "docker compose watch" not in cheat:
            print(f"FAIL: {index_path.name} chapter 19 drops fenced commands")
            fail = 1
        elif "```" in cheat:
            print(f"FAIL: {index_path.name} chapter 19 still contains fence markers")
            fail = 1
        else:
            print(f"OK:    {index_path.name} chapter 19 keeps cheat-sheet commands")

    precache_path = WEB / "assets" / "offline-precache.json"
    try:
        precache = json.loads(precache_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as err:
        print(f"FAIL: offline-precache.json unreadable ({err})")
        fail = 1
        precache = {}
    urls = precache.get("urls") or []
    needed = (
        "./learn/1.html",
        "./learn/1.km.html",
        "./lab/01-isolation-basics.html",
        "./lab/01-isolation-basics.km.html",
        "./content/en/guide.md",
        "./sw.js",
        "./assets/offline-precache.json",
    )
    missing = [url for url in needed if url not in urls]
    if not precache.get("version") or missing:
        print(f"FAIL: offline-precache.json missing version or URLs {missing}")
        fail = 1
    else:
        print(f"OK:    offline-precache.json lists {len(urls)} URLs")

    def meta_description(page: Path) -> str:
        match = re.search(
            r'<meta name="description" content="([^"]*)"',
            page.read_text(encoding="utf-8"),
        )
        return html.unescape(match.group(1)) if match else ""

    description_checks = [
        (WEB / "learn/16.html", "multi-arch", "Lab:"),
        (WEB / "learn/16.km.html", "multi-arch", "Lab៖"),
        (WEB / "learn/5.html", "stops", "|"),
        (WEB / "learn/glossary.html", "Containerization:", "|"),
        (WEB / "learn/weekly-plan.html", "Isolation basics", "|"),
        (WEB / "learn/19.html", "Images", "```"),
        (WEB / "learn/next-steps.html", "capstone).", ".."),
        (WEB / "lab/14-advanced.html", "Cache mounts, Compose Watch", "Lab:"),
    ]
    for page, need, banned in description_checks:
        desc = meta_description(page)
        if need not in desc or banned in desc:
            print(f"FAIL: {page.relative_to(ROOT)} description {desc!r}")
            fail = 1
        else:
            print(f"OK:    {page.relative_to(ROOT)} description")

    for lab_id in labs:
        for locale in ("en", "km"):
            lab_md = WEB / "content" / locale / "labs" / f"{lab_id}.md"
            if not lab_md.is_file():
                print(f"FAIL: missing {lab_md.relative_to(ROOT)}")
                fail = 1

    handler = partial(QuietHandler, directory=str(WEB))
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{port}"

    try:
        checks = [
            "/index.html",
            "/learn.html",
            "/learn.html?lang=km",
            "/labs.html?lang=km",
            f"/lab.html?id={labs[0]}",
            f"/lab.html?id={labs[0]}&lang=km",
            "/assets/routes.json",
            "/assets/js/routes.js",
            "/assets/search-index-en.json",
            "/assets/search-index-km.json",
            "/assets/offline-precache.json",
            "/sw.js",
            "/content/en/guide.md",
            "/content/km/guide.md",
            "/learn/1.html",
            "/learn/1.km.html",
            f"/lab/{labs[0]}.html",
            f"/lab/{labs[0]}.km.html",
        ]
        for path in checks:
            code, body = fetch(f"{base}{path}")
            if code != 200 or not body.strip():
                print(f"FAIL: GET {path} → {code}")
                fail = 1
            else:
                print(f"OK:    GET {path} → {code}")

        # Crawlable pages must ship real content (not the SPA "Loading…" shell).
        static_checks = [
            ("/learn/1.html", "What problem does Docker solve?"),
            ("/learn/1.km.html", "Docker"),
            (f"/lab/{labs[0]}.html", "Isolation"),
        ]
        for path, needle in static_checks:
            code, body = fetch(f"{base}{path}")
            if code != 200 or "Loading…" in body or needle not in body:
                print(f"FAIL: static page {path} missing expected content ({needle!r})")
                fail = 1
            else:
                print(f"OK:    static page {path} has content")

        # Skip-link text is baked per locale (no English flash on KM static pages).
        code, km_body = fetch(f"{base}/learn/1.km.html")
        if code != 200 or "រំលងទៅមាតិកា" not in km_body:
            print("FAIL: /learn/1.km.html missing Khmer skip-link text")
            fail = 1
        else:
            print("OK:    /learn/1.km.html has locale-baked skip link")
        code, en_body = fetch(f"{base}/learn/1.html")
        if code != 200 or "Skip to content" not in en_body:
            print("FAIL: /learn/1.html missing English skip-link text")
            fail = 1
        else:
            print("OK:    /learn/1.html has locale-baked skip link")

        # Lab teaching callouts + print control must survive static generation.
        code, lab03 = fetch(f"{base}/lab/03-dockerfile.html")
        if code != 200 or "md-callout" not in lab03:
            print("FAIL: /lab/03-dockerfile.html missing enhanced md-callout markup")
            fail = 1
        else:
            print("OK:    /lab/03-dockerfile.html has md-callout")
        code, lab01 = fetch(f"{base}/lab/01-isolation-basics.html")
        if code != 200 or "md-callout" not in lab01:
            print("FAIL: /lab/01-isolation-basics.html missing md-callout (every lab needs ≥1)")
            fail = 1
        else:
            print("OK:    /lab/01-isolation-basics.html has md-callout")
        for spa in ("/learn.html", "/lab.html"):
            code, spa_body = fetch(f"{base}{spa}")
            if code != 200 or 'data-print' not in spa_body or 'id="main"' not in spa_body:
                print(f"FAIL: {spa} missing data-print and/or #main")
                fail = 1
            else:
                print(f"OK:    {spa} has data-print + #main")
            if 'data-lab-note' not in spa_body:
                print(f"FAIL: {spa} missing data-lab-note slot")
                fail = 1

        code, lab11 = fetch(f"{base}/lab/11-security.html")
        if code != 200 or lab11.count("learn.html?c=15") < 1 or "learn.html?c=16" in lab11:
            print("FAIL: /lab/11-security.html should link theory to chapter 15 only")
            fail = 1
        else:
            print("OK:    /lab/11-security.html links Ch.15 only")
        code, lab14 = fetch(f"{base}/lab/14-advanced.html")
        if code != 200 or "learn.html?c=16" not in lab14 or "compose.watch.yaml" not in lab14:
            print("FAIL: /lab/14-advanced.html should link Chapter 16 and teach Compose Watch")
            fail = 1
        else:
            print("OK:    /lab/14-advanced.html links Ch.16 and Compose Watch")
        code, learn16 = fetch(f"{base}/learn/16.html")
        if code != 200 or "pair-cta-hint" not in learn16:
            print("FAIL: /learn/16.html missing Chapter 16 stretch practice hint")
            fail = 1
        else:
            print("OK:    /learn/16.html has stretch practice hint")
        for soft_path, needle in (
            ("/learn/3.html", "01-isolation-basics"),
            ("/learn/4.html", "01-isolation-basics"),
            ("/learn/6.html", "03-dockerfile"),
        ):
            code, soft_body = fetch(f"{base}{soft_path}")
            if code != 200 or needle not in soft_body or "pair-cta" not in soft_body:
                print(f"FAIL: {soft_path} missing soft Practice CTA → {needle}")
                fail = 1
            else:
                print(f"OK:    {soft_path} has soft Practice CTA")
        if lab01.count("learn.html?c=3") or lab01.count("learn.html?c=4"):
            print("FAIL: Lab 01 Theory should not include soft Ch.3/4 practiceOnly pairs")
            fail = 1
        else:
            print("OK:    Lab 01 Theory omits soft practiceOnly chapters")
        code, capstone = fetch(f"{base}/lab/13-capstone.html")
        if code != 200 or "lab-note" not in capstone or "CAPSTONE_OWN" not in capstone:
            print("FAIL: /lab/13-capstone.html missing ownership lab-note banner")
            fail = 1
        else:
            print("OK:    /lab/13-capstone.html has ownership banner")

        # Expected file counts: chapters + labs, each in EN + KM.
        learn_html = list((WEB / "learn").glob("*.html")) if (WEB / "learn").is_dir() else []
        lab_html = list((WEB / "lab").glob("*.html")) if (WEB / "lab").is_dir() else []
        expected = (len(chapters) + len(labs)) * 2
        actual = len(learn_html) + len(lab_html)
        if actual != expected:
            print(f"FAIL: static HTML count {actual} ≠ {expected} (chapters+labs × 2 locales)")
            fail = 1
        else:
            print(f"OK:    static HTML count {actual}")

        code, body = fetch(f"{base}/definitely-missing-page")
        if code != 404 or "404" not in body:
            print(f"FAIL: missing page should 404 with 404.html body (got {code})")
            fail = 1
        else:
            print("OK:    missing page → 404 + 404.html")
    finally:
        httpd.shutdown()

    if fail:
        print("Site smoke failed.")
        return 1
    print("Site smoke passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
