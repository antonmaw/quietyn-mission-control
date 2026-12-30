"""List the skills folder for the read-only panel. Files are read as text and never executed."""
from __future__ import annotations

import re
from pathlib import Path

MAX_BYTES = 16_000
BLOCK = re.compile(r"^[>|][+-]?\d?$")


def _unquote(value: str) -> str:
    if len(value) >= 2 and value[0] == value[-1] == '"':
        return value[1:-1].replace('\\"', '"').replace("\\\\", "\\")
    if len(value) >= 2 and value[0] == value[-1] == "'":
        return value[1:-1].replace("''", "'")
    return value


def frontmatter(text: str) -> dict:
    """Read top-level `key: value` pairs, including quoted and folded values."""
    lines = text.lstrip("\ufeff").splitlines()
    if not lines or lines[0].strip() != "---":
        return {}
    data: dict[str, str] = {}
    key = None
    for line in lines[1:]:
        if line.strip() == "---":
            return {name: _unquote(value.strip()) for name, value in data.items()}
        match = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", line)
        if match:
            key, value = match.group(1), match.group(2).strip()
            data[key] = "" if BLOCK.match(value) else value
        elif key and line[:1].isspace():
            data[key] = (data[key] + " " + line.strip()).strip()
    return {}


def _plain(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return re.sub(r"[*_`]+", "", text).strip()


def _from_readme(text: str) -> dict:
    """A link-only skill has no frontmatter: use its heading, first paragraph and first link."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    heading = re.search(r"^#\s+(.+)$", text, flags=re.M)
    body = text[heading.end():] if heading else text
    paragraph = next((p for p in re.split(r"\n\s*\n", body) if p.strip() and not p.lstrip().startswith(("#", "-", "|"))), "")
    link = re.search(r"https://[^\s)>\]]+", text)
    return {
        "name": _plain(heading.group(1)) if heading else "",
        "description": " ".join(_plain(paragraph).split()),
        "link": link.group(0) if link else "",
    }


def _read(path: Path) -> str:
    with path.open("rb") as handle:
        return handle.read(MAX_BYTES).decode("utf-8", errors="replace")


def _entry(folder: Path, root: Path, group: str) -> dict | None:
    for name, linked in (("SKILL.md", False), ("README.md", True)):
        path = folder / name
        if not path.is_file():
            continue
        try:
            text = _read(path)
        except OSError:
            return None
        meta = _from_readme(text) if linked else frontmatter(text)
        return {
            "name": meta.get("name") or folder.name,
            "description": meta.get("description") or "",
            "path": path.relative_to(root).as_posix(),
            "group": group,
            "linked": linked,
            "link": meta.get("link", "") if linked else "",
        }
    return None


def listar(root: Path) -> list[dict]:
    root = Path(root)
    salida = []
    for base, group in ((root / "skills", "own"), (root / "skills" / "vendor", "community")):
        if not base.is_dir():
            continue
        for folder in sorted(base.iterdir()):
            entry = _entry(folder, root, group) if folder.is_dir() else None
            if entry:
                salida.append(entry)
    return salida
