"""Mark a prospect as visited, or undo it. The only code that writes to the prospects CSV.

The caller passes fixed paths. Only the prospect id and the action come from the browser.
"""
from __future__ import annotations

import json
import os
import shutil
import threading
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

from connectors.csv_feed.prospects import COLUMNS, STATUSES

try:
    import fcntl
except ImportError:  # Windows has no flock. The lock inside this process still applies.
    fcntl = None

FILE = "visits.json"
VERSION = 1
VISITED = "visited"
ACTIONS = ("mark", "undo")
BOM = b"\xef\xbb\xbf"
ID, STATUS, UPDATED = (COLUMNS.index(name) for name in ("id", "status", "updated_at"))

_lock = threading.Lock()
_backed_up: set[Path] = set()


class VisitError(Exception):
    def __init__(self, code: int, message: str, **extra):
        super().__init__(message)
        self.code = code
        self.body = {"ok": False, "error": message, **extra}


# ---- The CSV, as bytes, so that nothing but the two cells changes ----

def _records(data: bytes) -> list[list[tuple[int, int, bool]]]:
    """Return the records of the file. Each field is (start, end, quoted), as positions in `data`."""
    records, fields = [], []
    i, size = (len(BOM) if data.startswith(BOM) else 0), len(data)
    while i < size or fields:
        start = i
        quoted = data[i:i + 1] == b'"'
        if quoted:
            i += 1
            while True:
                i = data.find(b'"', i)
                if i < 0:
                    raise VisitError(500, "the CSV has a quote that is never closed")
                if data[i + 1:i + 2] != b'"':
                    break
                i += 2
            i += 1
        else:
            while i < size and data[i] not in b",\r\n":
                i += 1
        fields.append((start, i, quoted))
        if data[i:i + 1] == b",":
            i += 1
            continue
        if i < size and data[i] not in b"\r\n":
            raise VisitError(500, "the CSV has text after a closing quote")
        i += 2 if data[i:i + 2] == b"\r\n" else 1
        records.append(fields)
        fields = []
    return records


def _value(data: bytes, field: tuple[int, int, bool]) -> str:
    start, end, quoted = field
    raw = data[start + 1:end - 1].replace(b'""', b'"') if quoted else data[start:end]
    return raw.decode("utf-8").strip()


def _values(data: bytes) -> list[list[str]]:
    return [[_value(data, field) for field in record] for record in _records(data)]


def _find(data: bytes, prospect_id: str) -> list[tuple[int, int, bool]]:
    records = _records(data)
    if not records or tuple(_value(data, field) for field in records[0]) != COLUMNS:
        raise VisitError(500, "the CSV header is not the expected one")
    found = [record for record in records[1:] if _value(data, record[ID]) == prospect_id]
    if not found:
        raise VisitError(404, "that prospect does not exist")
    if len(found) > 1:
        raise VisitError(409, "that id is more than once in the CSV, so nothing was changed")
    if len(found[0]) != len(COLUMNS):
        raise VisitError(500, "the CSV row does not have the expected fields")
    return found[0]


def _replace_cells(data: bytes, record: list[tuple[int, int, bool]], cells: dict[int, str]) -> bytes:
    """Put new text in some cells of one record, and check that no other cell of the file changed."""
    changed = data
    for column in sorted(cells, reverse=True):
        start, end, quoted = record[column]
        text = cells[column].encode("utf-8")
        changed = changed[:start] + (b'"' + text + b'"' if quoted else text) + changed[end:]
    before, after = _values(data), _values(changed)
    row = next(i for i, values in enumerate(before) if values[ID] == _value(data, record[ID]))
    before[row] = [cells.get(column, value) for column, value in enumerate(before[row])]
    if before != after:
        raise VisitError(500, "the change would touch other cells, so nothing was written")
    return changed


# ---- visits.json ----

def _entry(value) -> dict | None:
    if not isinstance(value, dict):
        return None
    previous, visited, undone = (value.get(key) for key in ("previous_status", "visited_at", "undone_at"))
    if previous not in STATUSES or not isinstance(visited, str) or not visited:
        return None
    if undone is not None and not isinstance(undone, str):
        return None
    return {"previous_status": previous, "visited_at": visited[:40], "undone_at": undone[:40] if undone else None}


def _load(path: Path) -> dict | None:
    """Return the raw entries, or None when the file is not a valid visits file."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict) or data.get("version") is True or data.get("version") != VERSION:
        return None
    return data["visits"] if isinstance(data.get("visits"), dict) else None


def read(path) -> dict:
    """Return {prospect id: visit}. A missing or invalid file means no visits, never an error."""
    entries = {key: _entry(value) for key, value in (_load(Path(path)) or {}).items()}
    return {key: value for key, value in entries.items() if value}


def info(prospect_id: str, status: str, visits: dict) -> dict:
    """The visit of one card. It can be undone only while the CSV still says visited."""
    visit = visits.get(prospect_id)
    if not visit:
        return {}
    return {
        "visited_at": visit["visited_at"],
        "previous_status": visit["previous_status"],
        "undone": bool(visit["undone_at"]),
        "active": status == VISITED and not visit["undone_at"],
    }


# ---- Writing ----

def _write(path: Path, data: bytes) -> None:
    temporary = path.with_name(path.name + ".tmp-visit")
    with temporary.open("wb") as handle:
        handle.write(data)
        handle.flush()
        os.fsync(handle.fileno())
    if path.exists():
        shutil.copymode(path, temporary)
    os.replace(temporary, path)


def _back_up_once(path: Path, now: datetime) -> None:
    """Keep a copy before the first write of each server start."""
    if path in _backed_up or not path.exists():
        return
    shutil.copy2(path, path.with_name(f"{path.name}.bak-{now:%Y%m%d-%H%M%S}-visit"))
    _backed_up.add(path)


@contextmanager
def _exclusive(csv_path: Path):
    with _lock, csv_path.with_name(csv_path.name + ".visit.lock").open("a") as handle:
        if fcntl:
            fcntl.flock(handle.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            if fcntl:
                fcntl.flock(handle.fileno(), fcntl.LOCK_UN)


def apply(csv_path: Path, visits_path: Path, prospect_id: str, action: str, now: datetime) -> dict:
    """Mark or undo one visit and return the answer for the browser. Raises VisitError."""
    if action not in ACTIONS:
        raise VisitError(400, "unknown action")
    if not csv_path.is_file():
        raise VisitError(404, "there is no prospects CSV yet")
    with _exclusive(csv_path):
        return _apply(csv_path, visits_path, prospect_id, action, now)


def _apply(csv_path: Path, visits_path: Path, prospect_id: str, action: str, now: datetime) -> dict:
    data = csv_path.read_bytes()
    record = _find(data, prospect_id)
    status = _value(data, record[STATUS])
    entries = _load(visits_path) if visits_path.exists() else {}
    if entries is None:
        raise VisitError(500, f"{visits_path.name} exists but cannot be read, so nothing was changed")
    stamp = now.isoformat(timespec="seconds")

    if action == "mark":
        if status == VISITED:
            return {"ok": True, "id": prospect_id, "status": status, "already": True, "visit": info(prospect_id, status, read(visits_path))}
        if status not in STATUSES:
            raise VisitError(409, "the current status is not a known one, so nothing was changed", status=status)
        target = VISITED
        visit = {"previous_status": status, "visited_at": stamp, "undone_at": None}
    else:
        if status != VISITED:
            raise VisitError(409, f"the status is now {status}, not visited, so that change was kept", conflict=True, status=status)
        saved = _entry(entries.get(prospect_id))
        if not saved or saved["undone_at"] or saved["previous_status"] == VISITED:
            raise VisitError(409, "the status before this visit is not recorded, so it cannot be undone here", conflict=True, status=status)
        target = saved["previous_status"]
        visit = {**saved, "undone_at": stamp}

    changed = _replace_cells(data, record, {STATUS: target, UPDATED: stamp})
    visits = json.dumps({"version": VERSION, "visits": {**entries, prospect_id: visit}}, ensure_ascii=False, indent=1).encode("utf-8") + b"\n"
    visits_before = visits_path.read_bytes() if visits_path.exists() else None
    _back_up_once(csv_path, now)
    _back_up_once(visits_path, now)
    _write(visits_path, visits)
    try:
        if csv_path.read_bytes() != data:
            raise VisitError(409, "the CSV changed while saving. Try again", conflict=True)
        _write(csv_path, changed)
    except Exception:
        if visits_before is None:
            visits_path.unlink(missing_ok=True)
        else:
            _write(visits_path, visits_before)
        raise
    return {"ok": True, "id": prospect_id, "status": target, "updated_at": stamp, "visit": info(prospect_id, target, {prospect_id: visit})}
