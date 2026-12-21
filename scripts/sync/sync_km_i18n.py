#!/usr/bin/env python3
"""Sync Khmer chapter titles into i18n-km.js and normalize TOC heading."""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))

from rean_routes import chapter_match_pattern, load_manifest  # noqa: E402

GUIDE = ROOT / "web/content/km/guide.md"
I18N_KM = ROOT / "web/assets/js/i18n-km.js"
GUIDE_JS = ROOT / "web/assets/js/guide.js"

PURE_TOC = "## " + "".join(
    map(
        chr,
        [
            0x178F,
            0x17B6,
            0x179A,
            0x17B6,
            0x1784,
            0x1781,
            0x17D2,
            0x179B,
            0x17B9,
            0x1798,
            0x179F,
            0x17B6,
            0x179A,
        ],
    )
)


def main() -> None:
    lines = GUIDE.read_text(encoding="utf-8").splitlines()
    for i, line in enumerate(lines):
        if line.startswith("## ") and (
            "Table of contents" in line or "\u1781\u17d2\u179b\u17b9\u1798" in line
        ):
            lines[i] = PURE_TOC
            break
    GUIDE.write_text("\n".join(lines) + "\n", encoding="utf-8")

    chapters: dict[str, str] = {}
    manifest = load_manifest()["chapters"]
    for chapter in manifest:
        chapter_id = str(chapter["id"])
        pattern = re.compile(chapter_match_pattern(chapter))
        for line in lines:
            if not pattern.match(line):
                continue
            heading = line[3:].strip()
            if chapter_id.isdigit():
                heading = re.sub(rf"^{re.escape(chapter_id)}\.\s+", "", heading)
            chapters[chapter_id] = heading
            break

    missing = [str(ch["id"]) for ch in manifest if str(ch["id"]) not in chapters]
    if missing:
        raise SystemExit(f"Unexpected chapter parse, missing: {missing}")

    raw = subprocess.check_output(
        [
            "node",
            "-e",
            (
                'const fs=require("fs"); const vm=require("vm"); const ctx={window:{}}; '
                "vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'), ctx); "
                "process.stdout.write(JSON.stringify(ctx.window.REAN_I18N_KM));"
            ),
            str(I18N_KM),
        ],
        text=True,
    )
    obj = json.loads(raw)
    for chapter_id, title in chapters.items():
        obj[f"chapter.{chapter_id}"] = title

    I18N_KM.write_text(
        "/* Khmer UI strings for rean-docker. Loaded before i18n.js */\n"
        "window.REAN_I18N_KM = "
        + json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True)
        + ";\n",
        encoding="utf-8",
    )

    # TOC clipping lives in guide.js (EN + KM). Fail if the Khmer heading drifted.
    guide_js = GUIDE_JS.read_text(encoding="utf-8")
    if PURE_TOC[3:] not in guide_js and "តារាងខ្លឹមសារ" not in guide_js:
        raise SystemExit(
            "guide.js TOC_LINE is missing the Khmer table-of-contents heading"
        )

    print("TOC:", PURE_TOC)
    print("how-to-use:", chapters["how-to-use"])
    print("chapter.1:", chapters["1"])
    print("weekly-plan:", chapters["weekly-plan"])
    print("glossary:", chapters["glossary"])
    print("next-steps:", chapters["next-steps"])
    print("i18n keys:", len(obj))


if __name__ == "__main__":
    main()
