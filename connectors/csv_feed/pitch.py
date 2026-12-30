"""Read the optional pitch notes that the street map shows on each card. This module never writes."""
from __future__ import annotations

import json
from pathlib import Path

FILE = "pitch.json"
VERSION = 1
MAX_TEXT = 1200
MAX_ICE_BREAKERS = 3
MAX_ICE_BREAKER_TEXT = 200
MAX_LABEL = 120


def _text(value, limit: int) -> str | None:
    if not isinstance(value, str):
        return None
    return value.strip()[:limit] or None


def read(path) -> dict:
    """Return {prospect id: pitch}. A missing or invalid file means no pitches, never an error."""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        return {}
    if not isinstance(data, dict) or data.get("version") is True or data.get("version") != VERSION:
        return {}
    prospects = data.get("prospects")
    if not isinstance(prospects, dict):
        return {}
    pitches = {}
    for prospect_id, entry in prospects.items():
        if not isinstance(entry, dict):
            continue
        pitch = {}
        for key, limit in (("script", MAX_TEXT), ("pains", MAX_TEXT), ("study", MAX_TEXT), ("author", MAX_LABEL), ("updated_at", MAX_LABEL)):
            text = _text(entry.get(key), limit)
            if text:
                pitch[key] = text
        lines = entry.get("ice_breakers")
        if isinstance(lines, list):
            lines = [text for text in (_text(line, MAX_ICE_BREAKER_TEXT) for line in lines) if text]
            if lines:
                pitch["ice_breakers"] = lines[:MAX_ICE_BREAKERS]
        pitches[prospect_id] = pitch
    return pitches
