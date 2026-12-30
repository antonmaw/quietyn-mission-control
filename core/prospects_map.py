"""Data and visits for the street map at /prospects. Every path is fixed by the configuration, never by the request."""
from __future__ import annotations

import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from connectors.csv_feed import pitch, visits
from connectors.csv_feed.prospects import FILE, locate, load
from core.config import ruta_datos, ruta_demo

ID = re.compile(r"[A-Za-z0-9_-]{1,40}")
MAX_BODY = 512


def _now(cfg: dict) -> datetime:
    try:
        return datetime.now(ZoneInfo(cfg["timezone"]))
    except (ZoneInfoNotFoundError, ValueError):  # Some systems ship no zone data.
        return datetime.now().astimezone()


def _source(cfg: dict, root: Path) -> tuple[str, Path, Path, Path | None]:
    configured = (cfg.get("connectors") or {}).get("prospects_csv") or ""
    data_dir, demo_dir = ruta_datos(cfg, root), ruta_demo(cfg, root)
    return configured, data_dir, demo_dir, locate(configured, root, data_dir, demo_dir)[0]


def _writable(path: Path | None, data_dir: Path) -> bool:
    """Visits are saved only in data/prospects.csv, also when that name is a link to somewhere else."""
    return path is not None and path.resolve() == data_dir.resolve() / FILE


def map_data(cfg: dict, root: Path) -> dict:
    configured, data_dir, demo_dir, path = _source(cfg, root)
    result = load(configured, root, data_dir, demo_dir)
    # The notes and the visits live beside the runtime data. The committed demo brings its own.
    beside = demo_dir if path == demo_dir / FILE else data_dir
    pitches, seen = pitch.read(beside / pitch.FILE), visits.read(beside / visits.FILE)
    rows = [{**row, "pitch": pitches.get(row["id"], {}), "visit": visits.info(row["id"], row["status"], seen)} for row in result["rows"]]
    return {
        **result,
        "ok": path is not None,
        "rows": rows,
        "can_mark_visits": _writable(path, data_dir),
        "updated_at": datetime.fromtimestamp(path.stat().st_mtime).astimezone().isoformat(timespec="seconds") if path else "",
    }


def same_origin(headers) -> bool:
    """Only the page served by this same server may write."""
    origin, host = headers.get("Origin"), headers.get("Host")
    if not origin or not host or origin not in (f"http://{host}", f"https://{host}"):
        return False
    return headers.get("Sec-Fetch-Site") in (None, "same-origin")


def record_visit(cfg: dict, root: Path, body) -> dict:
    """`body` is {"id", "action"} and nothing else. Raises visits.VisitError."""
    if not isinstance(body, dict) or set(body) != {"id", "action"}:
        raise visits.VisitError(400, "the request must have an id and an action, and nothing else")
    prospect_id, action = body["id"], body["action"]
    if not isinstance(prospect_id, str) or not ID.fullmatch(prospect_id):
        raise visits.VisitError(400, "that id is not valid")
    if action not in visits.ACTIONS:
        raise visits.VisitError(400, "unknown action")
    _, data_dir, _, path = _source(cfg, root)
    if not _writable(path, data_dir):
        raise visits.VisitError(409, f"visits are saved only in {data_dir.name}/{FILE}, and the map is reading another file")
    return visits.apply(data_dir / FILE, data_dir / visits.FILE, prospect_id, action, _now(cfg))
