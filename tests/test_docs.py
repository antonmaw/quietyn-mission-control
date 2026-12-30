"""Links in the docs resolve, and preparing the demo never touches the user's own data."""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
DOCS = [RAIZ / "README.md", RAIZ / "AGENTS.md", RAIZ / "SECTIONS.md", *(RAIZ / "docs").rglob("*.md"),
        *(RAIZ / "maps").glob("*/*.md"), RAIZ / "skills" / "CATALOG.md", *(RAIZ / "skills").glob("*/*.md")]


def _targets(text: str):
    text = re.sub(r"```.*?```", "", text, flags=re.S)
    yield from re.findall(r"\]\(([^)\s]+)", text)
    yield from re.findall(r'(?:src|href)="([^"]+)"', text)


def test_relative_links_resolve():
    broken = []
    for doc in DOCS:
        for target in _targets(doc.read_text(encoding="utf-8")):
            path = target.split("#")[0]
            if not path or re.match(r"[a-z]+:", target) or "{{" in target:
                continue
            if not (doc.parent / path).exists():
                broken.append(f"{doc.relative_to(RAIZ)}: {target}")
    assert broken == []


def test_gallery_lists_every_image():
    folder = RAIZ / "docs" / "gallery"
    text = (folder / "README.md").read_text(encoding="utf-8")
    images = {path.name for path in folder.iterdir() if path.suffix != ".md"}
    assert images and images == set(re.findall(r"\]\(([^)]+\.(?:png|webp))\)", text))


def _prepare(folder: Path):
    return subprocess.run([sys.executable, str(folder / "tools" / "prepare_demo.py")], cwd=folder, capture_output=True, text=True)


def test_prepare_demo_copies_once_and_respects_own_data(tmp_path):
    (tmp_path / "tools").mkdir()
    shutil.copy(RAIZ / "tools" / "prepare_demo.py", tmp_path / "tools")
    shutil.copytree(RAIZ / "demo-data", tmp_path / "demo-data")
    assert _prepare(tmp_path).returncode == 0
    bots = tmp_path / "data" / "bots.json"
    assert bots.is_file() and (tmp_path / "data" / "prospects.csv").is_file()
    (tmp_path / "data" / ".demo").unlink()
    bots.write_text(json.dumps({"mine": True}), encoding="utf-8")
    assert _prepare(tmp_path).returncode == 0
    assert json.loads(bots.read_text(encoding="utf-8")) == {"mine": True}


def test_installer_checksums_are_current():
    for name in ("install.sh", "install.ps1"):
        digest = hashlib.sha256((RAIZ / name).read_bytes()).hexdigest()
        assert (RAIZ / f"{name}.sha256").read_text(encoding="utf-8").split() == [digest, name]
