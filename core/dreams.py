"""Read nightly dreams in the format the nightly-dream skill writes, and merge every source.

The skill appends one JSON line per night to dreams/<agent>.jsonl with `open_items` and
`loose_ends`. The report API and older demo files use `pending` and `loose`. Both are accepted
and turned into one shape.
"""
from __future__ import annotations

import json
from datetime import date
from pathlib import Path

from core.reports import slug

MAX_NIGHTS = 14
MAX_FILE_BYTES = 2_000_000


def _first(entry: dict, *names):
    for name in names:
        if entry.get(name) is not None:
            return entry[name]
    return None


def _texts(value) -> list[str]:
    items = value if isinstance(value, list) else [value] if value else []
    texts = [item.get("text") if isinstance(item, dict) else item for item in items]
    return [str(text).strip() for text in texts if text is not None and str(text).strip()]


def _clean(value) -> str | None:
    text = str(value).strip() if value is not None else ""
    return None if text.lower() in {"", "null", "none"} else text


def _open_items(value) -> list[dict]:
    salida = []
    for item in value if isinstance(value, list) else [value] if value else []:
        source = item if isinstance(item, dict) else {"text": item}
        text = _clean(_first(source, "text", "texto", "title"))
        if not text:
            continue
        status = str(_first(source, "status", "state", "estado") or "open").lower()
        salida.append({
            "text": text,
            "due": _clean(_first(source, "due", "fecha")),
            "status": "closed" if status in {"closed", "done", "cerrado", "hecho"} else "open",
        })
    return salida


def _loose_ends(value) -> list[dict]:
    salida = []
    for item in value if isinstance(value, list) else [value] if value else []:
        source = item if isinstance(item, dict) else {"text": item}
        text = _clean(_first(source, "text", "texto", "title"))
        if text:
            salida.append({
                "text": text,
                "type": _clean(_first(source, "type", "tipo")) or "loose end",
                "link": _clean(_first(source, "link", "enlace")),
            })
    return salida


def _date(value) -> str:
    text = str(value or "")[:10]
    try:
        return date.fromisoformat(text).isoformat()
    except ValueError:
        return ""


def normalise(entry: dict, fallback_date: str = "") -> dict:
    return {
        "date": _date(_first(entry, "date", "fecha")) or _date(fallback_date),
        "summary": _clean(_first(entry, "summary", "resumen")) or "",
        "pending": _open_items(_first(entry, "open_items", "pending", "pendientes")),
        "lessons": _texts(_first(entry, "lessons", "lecciones")),
        "reflections": _texts(_first(entry, "reflections", "reflexiones")),
        "questions": _texts(_first(entry, "questions", "dudas")),
        "loose": _loose_ends(_first(entry, "loose_ends", "loose", "sueltos")),
    }


def read_folder(folder) -> list[dict]:
    """Return [{"agent", "night"}] from every *.jsonl file. A broken line is skipped, not fatal."""
    salida = []
    base = Path(folder)
    if not base.is_dir():
        return salida
    for path in sorted(base.glob("*.jsonl")):
        try:
            with path.open("rb") as handle:
                size = path.stat().st_size
                if size > MAX_FILE_BYTES:
                    handle.seek(size - MAX_FILE_BYTES)
                    handle.readline()
                lines = handle.read().decode("utf-8", errors="replace").splitlines()
        except OSError:
            continue
        for line in lines:
            try:
                entry = json.loads(line)
            except json.JSONDecodeError:
                continue
            if isinstance(entry, dict):
                agent = _clean(_first(entry, "agent", "bot")) or path.stem
                salida.append({"agent": agent, "night": normalise(entry)})
    return salida


def from_reports(reports: list) -> list[dict]:
    salida = []
    for event in reports or []:
        agent = _clean(_first(event, "agent", "bot"))
        if not agent:
            continue
        received = event.get("recibido") or ""
        history = _first(event, "history", "historial")
        entries = history if isinstance(history, list) and history else [event]
        for entry in entries:
            if isinstance(entry, dict):
                salida.append({"agent": agent, "night": normalise(entry, received)})
    return salida


def merge(stored: dict, real: list[dict], replace_stored: bool) -> dict:
    """Merge dreams by agent, newest night first, one per date. The last source given wins a tie.

    `replace_stored` is set for the fictional demo: an agent with real dreams must not
    show invented nights next to them.
    """
    bots: dict[str, dict] = {}
    for key, value in (stored or {}).items():
        if not isinstance(value, dict):
            continue
        name = value.get("bot") or key
        nights = [normalise(n) for n in (_first(value, "history", "historial") or []) if isinstance(n, dict)]
        bots[slug(str(name))] = {"slug": slug(str(name)), "bot": name, "history": nights}
    replaced = set()
    for item in real:
        key = slug(item["agent"])
        bot = bots.setdefault(key, {"slug": key, "bot": item["agent"], "history": []})
        if replace_stored and key not in replaced:
            bot["history"] = []
            replaced.add(key)
        night = item["night"]
        bot["history"] = [n for n in bot["history"] if not night["date"] or n["date"] != night["date"]] + [night]
    for bot in bots.values():
        bot["history"] = sorted(bot["history"], key=lambda n: n["date"], reverse=True)[:MAX_NIGHTS]
    return bots
