"""The prospects CSV: exact columns, clear errors, and a fictional demo."""
from __future__ import annotations

import re
from collections import Counter
from pathlib import Path

from connectors.csv_feed import pitch, visits
from connectors.csv_feed.prospects import COLUMNS, STATUSES, load, parse

RAIZ = Path(__file__).resolve().parents[1]
DEMO = RAIZ / "demo-data"
HEADER = "id,added_at,name,sector,address,phone,website,lat,lon,maps_url,status,service,price_eur,reason,notes,updated_at"


def line(**values):
    row = {"id": "P1", "name": "Pier Cafe", "status": "pending", **values}
    return ",".join(row.get(name, "") for name in COLUMNS)


def test_columns_are_the_agreed_ones():
    assert ",".join(COLUMNS) == HEADER
    assert STATUSES == ("pending", "visited", "interested", "not_interested", "client")
    skill = (RAIZ / "skills" / "prospect-map-csv" / "SKILL.md").read_text(encoding="utf-8")
    assert HEADER in skill and all(f"`{status}`" in skill for status in STATUSES)


def test_demo_is_valid_and_covers_every_stage():
    result = load("", RAIZ, DEMO / "missing", DEMO)
    assert result["demo"] and result["errors"] == [] and len(result["rows"]) == 36
    counts = Counter(row["status"] for row in result["rows"])
    assert set(counts) == set(STATUSES) and counts["client"] == 8  # The README caption says so.


def test_demo_contacts_are_fictional():
    for row in load("", RAIZ, DEMO / "missing", DEMO)["rows"]:
        host = re.sub(r"^https?://(www\.)?", "", row["website"]).split("/")[0]
        assert not host or host.endswith((".example", ".example.com", ".test", ".invalid")), host
        assert re.fullmatch(r"\d{3}-555-01\d\d", row["phone"]), row["phone"]  # Numbers reserved for fiction.
        assert "@" not in " ".join(str(value) for value in row.values())


def test_demo_is_in_new_york_and_its_notes_match_the_rows():
    rows = {row["id"]: row for row in load("", RAIZ, DEMO / "missing", DEMO)["rows"]}
    assert all(40.55 < row["lat"] < 40.9 and -74.05 < row["lon"] < -73.8 for row in rows.values())
    assert all(row["address"].endswith(("Manhattan, NY", "Brooklyn, NY")) for row in rows.values())
    pitches, seen = pitch.read(DEMO / pitch.FILE), visits.read(DEMO / visits.FILE)
    assert pitches and seen and set(pitches) | set(seen) <= set(rows)
    assert any(visits.info(key, rows[key]["status"], seen)["active"] for key in seen)


def test_wrong_header_is_reported():
    result = parse([HEADER.replace("price_eur", "price"), line()])
    assert result["rows"] == [] and "header must be exactly" in result["errors"][0]["message"]


def test_bad_rows_are_reported_and_the_rest_stay():
    result = parse([HEADER, line(), line(id="P2", name="Dock Gym", status="maybe"), line(id="P1", name="Twin"),
                    line(id="P3", name="Mill", lat="95", lon="1"), "P4,short", line(id="P5", name="Kiln", lat="1.5", lon="2.5")])
    assert [row["id"] for row in result["rows"]] == ["P1", "P3", "P5"]
    assert [error["line"] for error in result["errors"]] == [3, 4, 5, 6]
    assert result["rows"][1]["lat"] is None and result["rows"][2]["lon"] == 2.5


def test_own_file_wins_and_is_never_replaced_by_the_demo(tmp_path):
    (tmp_path / "prospects.csv").write_text("broken\n", encoding="utf-8")
    result = load("", RAIZ, tmp_path, DEMO)
    assert result["rows"] == [] and result["errors"] and not result["demo"]
    own = tmp_path / "mine.csv"
    own.write_text(HEADER + "\n" + line() + "\n", encoding="utf-8")
    assert [row["id"] for row in load(str(own), RAIZ, tmp_path, DEMO)["rows"]] == ["P1"]
    assert load(str(tmp_path / "gone.csv"), RAIZ, tmp_path, DEMO)["configured_missing"]
