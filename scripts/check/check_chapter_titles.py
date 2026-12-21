#!/usr/bin/env python3
"""Fail if UI chapter titles drift from the handbook headings."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))

from ensure_en_content import ensure_en_content  # noqa: E402
from rean_routes import chapter_match_pattern, load_manifest  # noqa: E402

GUIDES = {
    "en": ROOT / "web/content/en/guide.md",
    "km": ROOT / "web/content/km/guide.md",
}
I18N = {
    "en": ROOT / "web/assets/js/i18n.js",
    "km": ROOT / "web/assets/js/i18n-km.js",
}

PAIR_RE = re.compile(r'"((?:\\.|[^"\\])+)"\s*:\s*"((?:\\.|[^"\\])*)"', re.M)


def parse_string_map(text: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for match in PAIR_RE.finditer(text):
        key = match.group(1)
        if "." not in key:
            continue
        out[key] = (
            match.group(2)
            .replace("\\n", "\n")
            .replace('\\"', '"')
            .replace("\\\\", "\\")
        )
    return out


def extract_en_block(text: str) -> str:
    start = text.find("const EN = {")
    if start < 0:
        raise SystemExit("Could not find const EN = { in i18n.js")
    end = text.find("const STRINGS", start)
    return text[start : end if end >= 0 else len(text)]


def heading_title(line: str, chapter_id: str) -> str:
    heading = line[3:].strip() if line.startswith("## ") else line.strip()
    if chapter_id.isdigit():
        heading = re.sub(rf"^{re.escape(chapter_id)}\.\s+", "", heading)
    return heading


def parse_titles(markdown: str, chapters: list[dict]) -> dict[str, str]:
    lines = markdown.splitlines()
    titles: dict[str, str] = {}
    for chapter in chapters:
        chapter_id = str(chapter["id"])
        pattern = re.compile(chapter_match_pattern(chapter))
        for line in lines:
            if pattern.match(line):
                titles[chapter_id] = heading_title(line, chapter_id)
                break
    return titles


def load_i18n(locale: str) -> dict[str, str]:
    text = I18N[locale].read_text(encoding="utf-8")
    if locale == "en":
        text = extract_en_block(text)
    return parse_string_map(text)


def check_locale(locale: str, chapters: list[dict]) -> int:
    guide_path = GUIDES[locale]
    if not guide_path.is_file():
        print(f"FAIL: missing {guide_path.relative_to(ROOT)}")
        return 1
    titles = parse_titles(guide_path.read_text(encoding="utf-8"), chapters)
    strings = load_i18n(locale)
    fail = 0
    for chapter in chapters:
        chapter_id = str(chapter["id"])
        expected = titles.get(chapter_id)
        key = f"chapter.{chapter_id}"
        actual = strings.get(key)
        if not expected:
            fail = 1
            print(f"FAIL: {locale} handbook is missing the heading for {chapter_id}")
            continue
        if actual != expected:
            fail = 1
            print(f"DRIFT: {locale} {key}")
            print(f"       handbook: {expected}")
            print(f"       i18n:     {actual}")
        else:
            print(f"OK:    {locale} {key} matches handbook")
    return fail


def main() -> int:
    ensure_en_content()
    chapters = load_manifest()["chapters"]
    fail = 0
    for locale in ("en", "km"):
        print(f"== {locale.upper()} chapter titles ==")
        fail |= check_locale(locale, chapters)
        print()
    if fail:
        print("Chapter title check failed.")
        print("Update i18n.js / i18n-km.js (or run make sync-km-i18n for Khmer).")
        return 1
    print("Chapter title check passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
