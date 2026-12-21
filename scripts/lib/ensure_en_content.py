#!/usr/bin/env python3
"""Generate web/content/en/ from docs/ and labs/*/README.md."""

from __future__ import annotations

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SYNC = ROOT / "scripts" / "sync" / "sync_en_content.sh"


def ensure_en_content() -> None:
    subprocess.run(
        ["bash", str(SYNC), "--quiet"],
        cwd=ROOT,
        check=True,
    )


if __name__ == "__main__":
    ensure_en_content()
