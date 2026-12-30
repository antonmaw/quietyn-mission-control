"""Read and check the prospects CSV behind the conquest map. This module never writes."""
from __future__ import annotations

import csv
import math
import re
import unicodedata
from datetime import date, datetime
from pathlib import Path

COLUMNS = (
    "id", "added_at", "name", "sector", "address", "phone", "website", "lat", "lon",
    "maps_url", "status", "service", "price_eur", "reason", "notes", "updated_at",
)
STATUSES = ("pending", "visited", "interested", "not_interested", "client")
FILE = "prospects.csv"
MAX_ERRORS = 50
LEGAL_SUFFIX = re.compile(r"\b(ltd|llc|inc|gmbh|sl|slu|sa|sas|srl|bv|plc)\b")


def _fold(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("ascii").lower()
    plain = re.sub(r"[.'’]", "", plain)
    plain = re.sub(r"[^a-z0-9]+", " ", plain)
    return " ".join(LEGAL_SUFFIX.sub(" ", plain).split())


def _coordinate(text: str, limit: float):
    """Return (value, ok). An empty cell is valid and has no value."""
    if not text:
        return None, True
    try:
        value = float(text)
    except ValueError:
        return None, False
    if not math.isfinite(value) or abs(value) > limit:
        return None, False
    return value, True


def _is_date(text: str) -> bool:
    try:
        return len(text) == 10 and bool(date.fromisoformat(text))
    except ValueError:
        return False


def _is_datetime_with_offset(text: str) -> bool:
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).tzinfo is not None
    except ValueError:
        return False


def _duplicate_keys(row: dict) -> list[tuple[str, str]]:
    keys = []
    if row["maps_url"]:
        keys.append(("maps_url", row["maps_url"].rstrip("/")))
    phone = re.sub(r"\D+", "", row["phone"])
    if phone:
        keys.append(("phone", phone))
    if row["website"]:
        keys.append(("website", re.sub(r"^https?://(www\.)?", "", row["website"].lower()).rstrip("/")))
    if row["name"] and row["address"]:
        keys.append(("name and address", _fold(row["name"]) + "|" + _fold(row["address"])))
    return keys


def parse(lines) -> dict:
    """Return {"rows", "errors", "error_count"}. Rows that cannot be trusted are left out and reported."""
    reader = csv.reader(lines, strict=True)
    rows: list[dict] = []
    errors: list[dict] = []

    def fail(line: int, message: str) -> None:
        errors.append({"line": line, "message": message})

    try:
        header = next(reader, None)
        if header is None:
            fail(1, "the file is empty; the header row is required")
        elif tuple(header) != COLUMNS:
            fail(1, "the header must be exactly: " + ",".join(COLUMNS))
        else:
            seen_ids: set[str] = set()
            seen_keys: dict[tuple[str, str], str] = {}
            for fields in reader:
                line = reader.line_num
                if not fields:
                    continue
                if len(fields) != len(COLUMNS):
                    fail(line, f"expected {len(COLUMNS)} fields, found {len(fields)}")
                    continue
                row = {name: value.strip() for name, value in zip(COLUMNS, fields)}
                if not row["id"] or not row["name"]:
                    fail(line, "id and name are required")
                    continue
                if row["id"] in seen_ids:
                    fail(line, f"duplicate id {row['id']}")
                    continue
                if row["status"] not in STATUSES:
                    fail(line, f"{row['id']}: unknown status {row['status']!r}")
                    continue
                seen_ids.add(row["id"])
                lat, lat_ok = _coordinate(row["lat"], 90)
                lon, lon_ok = _coordinate(row["lon"], 180)
                if not lat_ok or not lon_ok:
                    fail(line, f"{row['id']}: lat or lon is not a valid coordinate")
                elif (lat is None) != (lon is None):
                    fail(line, f"{row['id']}: lat and lon must both be set or both be empty")
                placed = lat is not None and lon is not None
                row["lat"], row["lon"] = (lat, lon) if placed else (None, None)
                if row["added_at"] and not _is_date(row["added_at"]):
                    fail(line, f"{row['id']}: added_at must be YYYY-MM-DD")
                if row["updated_at"] and not _is_datetime_with_offset(row["updated_at"]):
                    fail(line, f"{row['id']}: updated_at must be ISO 8601 with an offset")
                for key in _duplicate_keys(row):
                    if key in seen_keys:
                        fail(line, f"{row['id']}: same {key[0]} as {seen_keys[key]}")
                        break
                    seen_keys[key] = row["id"]
                rows.append(row)
    except csv.Error as exc:
        fail(reader.line_num, f"broken CSV: {exc}")
    return {"rows": rows, "errors": errors[:MAX_ERRORS], "error_count": len(errors)}


def read(path) -> dict | None:
    """Parse one file, or return None when it does not exist."""
    path = Path(path)
    if not path.is_file():
        return None
    try:
        with path.open(encoding="utf-8-sig", newline="") as handle:
            return parse(handle)
    except (UnicodeDecodeError, OSError) as exc:
        reason = "the file is not UTF-8" if isinstance(exc, UnicodeDecodeError) else "the file could not be read"
        return {"rows": [], "errors": [{"line": 0, "message": reason}], "error_count": 1}


def locate(configured: str, root: Path, data_dir: Path, demo_dir: Path) -> tuple[Path | None, bool, bool]:
    """Configured file, then data/prospects.csv, then the fictional demo. Return (path, demo, configured_missing)."""
    candidates = []
    if configured:
        path = Path(configured).expanduser()
        candidates.append((path if path.is_absolute() else Path(root) / path, False))
    candidates.append((Path(data_dir) / FILE, (Path(data_dir) / ".demo").is_file()))
    candidates.append((Path(demo_dir) / FILE, True))
    for path, demo in candidates:
        if path.is_file():
            return path, demo, bool(configured) and path != candidates[0][0]
    return None, False, bool(configured)


def load(configured: str, root: Path, data_dir: Path, demo_dir: Path) -> dict:
    """The rows of the CSV in use. A file that exists but is invalid is reported. It is never replaced by the demo."""
    path, demo, missing = locate(configured, root, data_dir, demo_dir)
    result = read(path) if path else None
    return {**(result or {"rows": [], "errors": [], "error_count": 0}), "demo": demo, "configured_missing": missing}
