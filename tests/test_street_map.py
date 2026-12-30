"""The street map: its data, the pitch notes, and visits that change two cells and nothing else."""
from __future__ import annotations

import csv
import io
import json
import re
import threading
import urllib.error
import urllib.request
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer
from itertools import combinations
from pathlib import Path

import pytest

from connectors.csv_feed import pitch, visits
from connectors.csv_feed.prospects import COLUMNS, STATUSES
from core import server
from core.data import data_source, has_dashboard_data
from tools.prepare_demo import preparar

ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo-data"
STREET = ROOT / "maps" / "street"
NOW = datetime(2026, 12, 30, 10, 20, tzinfo=timezone.utc)


def row(prospect_id, status="pending", **values):
    return {"id": prospect_id, "name": "Pier Cafe", "sector": "Cafe", "lat": "40.7", "lon": "-73.9", "status": status,
            "updated_at": "2026-12-01T09:00:00+00:00", **values}


ROWS = [
    row("P0001"),
    row("P0002", "interested", name="Bar, with comma", notes='line with "quotes" and\r\na second line, with pending'),
    row("P0003", "client", lat="", lon=""),
]


def write_csv(path, rows=ROWS):
    text = io.StringIO()
    writer = csv.writer(text, lineterminator="\r\n")
    writer.writerow(COLUMNS)
    writer.writerows([item.get(name, "") for name in COLUMNS] for item in rows)
    path.write_bytes(text.getvalue().encode("utf-8"))


def cells(data: bytes):
    return list(csv.reader(io.StringIO(data.decode("utf-8"), newline="")))


class Site:
    def __init__(self, data: Path, port: int):
        self.data, self.csv, self.visits, self.url = data, data / "prospects.csv", data / "visits.json", f"http://127.0.0.1:{port}"

    def call(self, path, body=None, origin="same", content_type="application/json"):
        request = urllib.request.Request(self.url + path, data=body if body is None or isinstance(body, bytes) else json.dumps(body).encode("utf-8"))
        if body is not None:
            request.add_header("Content-Type", content_type)
            if origin:
                request.add_header("Origin", self.url if origin == "same" else origin)
        try:
            with urllib.request.urlopen(request, timeout=5) as response:
                return response.status, response.headers, response.read()
        except urllib.error.HTTPError as exc:
            return exc.code, exc.headers, exc.read()

    def rows(self, query=""):
        return {item["id"]: item for item in json.loads(self.call("/prospects/data" + query)[2])["rows"]}

    def visit(self, prospect_id, action, **options):
        code, _, body = self.call("/prospects/visit", {"id": prospect_id, "action": action}, **options)
        return code, json.loads(body)


@pytest.fixture
def site(tmp_path, monkeypatch):
    monkeypatch.setenv("MC_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("MC_PROSPECTS_CSV", raising=False)
    monkeypatch.setattr(visits, "_backed_up", set())
    write_csv(tmp_path / "prospects.csv")
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield Site(tmp_path, httpd.server_address[1])
    httpd.shutdown()
    httpd.server_close()


# ---- Page and data ----

def test_page_and_its_files_are_served(site):
    code, headers, body = site.call("/prospects")
    assert code == 200 and headers["Content-Type"].startswith("text/html")
    links = re.findall(r'(?:src|href)="(/maps/[^"]+)"', body.decode("utf-8"))
    assert len(links) == 7
    for link in [*links, "/maps/street/vice-style.json", "/maps/street/maplibre-global.mjs"]:
        assert site.call(link)[0] == 200, link
    assert "javascript" in site.call("/maps/street/maplibre-global.mjs")[1]["Content-Type"]


def test_data_has_every_row_and_marks_the_ones_without_coordinates(site):
    code, headers, body = site.call("/prospects/data")
    data = json.loads(body)
    assert code == 200 and headers["Cache-Control"] == "no-store"
    assert data["ok"] and data["can_mark_visits"] and data["updated_at"] and not data["demo"]
    assert [item["id"] for item in data["rows"]] == ["P0001", "P0002", "P0003"]
    assert (data["rows"][0]["lat"], data["rows"][2]["lat"]) == (40.7, None)
    assert data["rows"][0]["pitch"] == data["rows"][0]["visit"] == {}


def test_the_request_cannot_choose_the_file(site, tmp_path):
    other = tmp_path / "other.csv"
    write_csv(other, [row("SECRET")])
    for name in ("csv", "file", "path", "pitch"):
        assert "SECRET" not in site.rows(f"?{name}={other}")


def test_without_a_csv_the_demo_is_shown_and_cannot_be_changed(site):
    site.csv.unlink()
    data = json.loads(site.call("/prospects/data")[2])
    assert data["demo"] and not data["can_mark_visits"] and len(data["rows"]) == 36
    before = (DEMO / "prospects.csv").read_bytes()
    assert site.visit("P0001", "mark")[0] == 409
    assert (DEMO / "prospects.csv").read_bytes() == before


def test_a_csv_from_the_config_is_never_written(site, tmp_path, monkeypatch):
    own = tmp_path / "mine.csv"
    write_csv(own)
    monkeypatch.setenv("MC_PROSPECTS_CSV", str(own))
    before = own.read_bytes(), site.csv.read_bytes()
    assert json.loads(site.call("/prospects/data")[2])["can_mark_visits"] is False
    assert site.visit("P0001", "mark")[0] == 409
    assert (own.read_bytes(), site.csv.read_bytes()) == before


# ---- Pitch ----

@pytest.mark.parametrize("text", ["", "not json", "[]", '{"version": 1}', '{"version": 1, "prospects": []}',
                                  '{"version": 2, "prospects": {"P0001": {"script": "x"}}}'])
def test_an_invalid_pitch_file_means_no_pitch(site, text):
    (site.data / "pitch.json").write_text(text, encoding="utf-8")
    assert [item["pitch"] for item in site.rows().values()] == [{}, {}, {}]


def test_pitch_is_joined_by_id_and_limited(site):
    (site.data / "pitch.json").write_text(json.dumps({"version": 1, "prospects": {
        "P0001": {"script": "<b>s</b>" + "s" * 1500, "pains": 42, "study": ["no"], "ice_breakers": ["a" * 300, 5, "b", "c", "d"], "author": "Writer"},
        "P0002": "not an object", "GONE": {"script": "ignored"},
    }}), encoding="utf-8")
    rows = site.rows()
    found = rows["P0001"]["pitch"]
    assert found["script"].startswith("<b>s</b>") and len(found["script"]) == pitch.MAX_TEXT
    assert set(found) == {"script", "ice_breakers", "author"}
    assert [len(line) for line in found["ice_breakers"]] == [pitch.MAX_ICE_BREAKER_TEXT, 1, 1]
    assert rows["P0002"]["pitch"] == {} and "GONE" not in rows


# ---- Visits ----

def test_mark_changes_two_cells_and_keeps_a_backup(site):
    before = site.csv.read_bytes()
    code, answer = site.visit("P0002", "mark")
    assert code == 200 and answer["status"] == "visited" and answer["visit"]["active"]
    assert answer["visit"]["previous_status"] == "interested"
    old, new = cells(before), cells(site.csv.read_bytes())
    changed = [(line, COLUMNS[i]) for line, values in enumerate(old) for i, value in enumerate(values) if new[line][i] != value]
    assert changed == [(2, "status"), (2, "updated_at")] and len(old) == len(new)
    assert site.rows()["P0002"]["status"] == "visited" and site.rows()["P0001"]["visit"] == {}
    backups = list(site.data.glob("prospects.csv.bak-*"))
    assert len(backups) == 1 and backups[0].read_bytes() == before
    assert not list(site.data.glob("*.tmp-visit"))


def test_the_rest_of_the_file_is_the_same_byte_by_byte(site):
    before = b"\xef\xbb\xbf" + site.csv.read_bytes().replace(b"P0001,", b'"P0001",').replace(b",pending,", b',"pending",', 1)
    site.csv.write_bytes(before)
    assert site.visit("P0001", "mark")[0] == 200
    stamp = json.loads(site.visits.read_text(encoding="utf-8"))["visits"]["P0001"]["visited_at"].encode()
    assert site.csv.read_bytes() == before.replace(b'"pending"', b'"visited"', 1).replace(b"2026-12-01T09:00:00+00:00", stamp, 1)


def test_undo_returns_to_the_earlier_status_and_can_be_marked_again(site):
    site.visit("P0003", "mark")
    code, answer = site.visit("P0003", "undo")
    assert (code, answer["status"], answer["visit"]["active"], answer["visit"]["undone"]) == (200, "client", False, True)
    assert site.rows()["P0003"]["status"] == "client"
    assert site.visit("P0003", "mark")[1]["visit"]["previous_status"] == "client"


def test_marking_twice_keeps_the_first_visit(site):
    site.visit("P0002", "mark")
    before = site.csv.read_bytes(), site.visits.read_bytes()
    code, answer = site.visit("P0002", "mark")
    assert code == 200 and answer["already"] and answer["visit"]["previous_status"] == "interested"
    assert (site.csv.read_bytes(), site.visits.read_bytes()) == before


def test_undo_keeps_a_status_that_somebody_else_wrote(site):
    site.visit("P0001", "mark")
    changed = site.csv.read_bytes().replace(b",visited,", b",interested,", 1)
    site.csv.write_bytes(changed)
    code, answer = site.visit("P0001", "undo")
    assert (code, answer["conflict"], answer["status"]) == (409, True, "interested")
    assert site.csv.read_bytes() == changed


def test_a_visit_that_was_not_recorded_cannot_be_undone(site):
    write_csv(site.csv, [row("P0001", "visited")])
    before = site.csv.read_bytes()
    assert site.visit("P0001", "undo")[0] == 409
    assert site.csv.read_bytes() == before and not site.visits.exists()


def test_only_an_id_and_an_action_are_accepted(site):
    before = site.csv.read_bytes()
    good = {"id": "P0001", "action": "mark"}
    for expected, body in [
        (404, {**good, "id": "P9999"}), (400, {**good, "id": "../etc/passwd"}), (400, {**good, "id": ["P0001"]}),
        (400, {**good, "action": "delete"}), (400, {**good, "action": ["mark"]}), (400, {**good, "status": "client"}),
        (400, {**good, "path": "/tmp/x"}), (400, {"id": "P0001"}), (400, []), (400, b"not json"), (400, b"\xff\xfe"),
        (413, json.dumps(good).encode() + b" " * 600),
    ]:
        assert site.call("/prospects/visit", body)[0] == expected, body
    assert site.call("/prospects/visit", good, content_type="text/plain")[0] == 415
    assert site.csv.read_bytes() == before and not site.visits.exists()


def test_another_page_cannot_mark_a_visit(site):
    before = site.csv.read_bytes()
    for origin in (None, "http://other.example", "null"):
        assert site.visit("P0001", "mark", origin=origin)[0] == 403
    assert site.csv.read_bytes() == before


def test_a_broken_visits_file_is_never_overwritten(site):
    site.visits.write_text("{broken", encoding="utf-8")
    before = site.csv.read_bytes()
    assert site.visit("P0001", "mark")[0] == 500
    assert site.csv.read_bytes() == before and site.visits.read_text(encoding="utf-8") == "{broken"
    assert site.rows()["P0001"]["visit"] == {}


def test_broken_or_repeated_rows_are_not_touched(site):
    header = ",".join(COLUMNS).encode()
    for expected, data in [(409, None), (500, header.replace(b"price_eur", b"price") + b"\r\nP0001\r\n"), (500, header + b'\r\nP0001,"open\r\n')]:
        write_csv(site.csv, [row("P0001"), row("P0001")])
        if data:
            site.csv.write_bytes(data)
        before = site.csv.read_bytes()
        assert site.visit("P0001", "mark")[0] == expected
        assert site.csv.read_bytes() == before and not site.visits.exists()


def test_a_change_between_reading_and_writing_wins(site, monkeypatch):
    original = visits._replace_cells

    def somebody_writes_first(data, record, values):
        site.csv.write_bytes(data.replace(b",pending,", b",interested,", 1))
        return original(data, record, values)

    monkeypatch.setattr(visits, "_replace_cells", somebody_writes_first)
    assert site.visit("P0001", "mark")[0] == 409
    assert site.rows()["P0001"]["status"] == "interested" and not site.visits.exists()


def test_visits_at_the_same_time_are_all_saved(tmp_path):
    ids = [f"P{i:04}" for i in range(12)]
    write_csv(tmp_path / "prospects.csv", [row(name) for name in ids])
    threads = [threading.Thread(target=visits.apply, args=(tmp_path / "prospects.csv", tmp_path / "visits.json", name, "mark", NOW)) for name in ids]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert [values[COLUMNS.index("status")] for values in cells((tmp_path / "prospects.csv").read_bytes())[1:]] == ["visited"] * 12
    assert set(visits.read(tmp_path / "visits.json")) == set(ids)


# ---- Own data beside the demo ----

def test_a_visit_does_not_empty_the_other_panels(tmp_path):
    (tmp_path / "visits.json").write_text("{}", encoding="utf-8")
    (tmp_path / "pitch.json").write_text("{}", encoding="utf-8")
    assert not has_dashboard_data(tmp_path) and data_source(tmp_path, DEMO) == DEMO
    (tmp_path / "bots.json").write_text("{}", encoding="utf-8")
    assert data_source(tmp_path, DEMO) == tmp_path


def test_the_demo_is_never_copied_over_an_own_csv(tmp_path):
    write_csv(tmp_path / "prospects.csv")
    before = (tmp_path / "prospects.csv").read_bytes()
    preparar(tmp_path)
    assert (tmp_path / "prospects.csv").read_bytes() == before and not (tmp_path / ".demo").exists()


# ---- What the browser draws ----

def _lab(colour):
    rgb = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)
    x, y, z = (v ** (1 / 3) if v > 0.008856 else 7.787 * v + 16 / 116 for v in (
        (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883))
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)


def test_status_colours_can_be_told_apart():
    colours = dict(re.findall(r'(\w+): \{ colour: "(#[0-9a-f]{6})"', (STREET / "card.js").read_text(encoding="utf-8")))
    assert tuple(colours) == STATUSES
    for one, other in combinations(colours.values(), 2):
        assert sum((a - b) ** 2 for a, b in zip(_lab(one), _lab(other))) ** 0.5 >= 25, (one, other)


def test_the_csv_never_becomes_html():
    for name in ("card.js", "street.js"):
        assert not re.search(r"innerHTML|outerHTML|insertAdjacentHTML|document\.write|bindPopup", (STREET / name).read_text(encoding="utf-8")), name


def test_every_text_of_the_street_map_is_translated():
    used = set()
    for path in (STREET / "card.js", STREET / "street.js", ROOT / "web" / "prospects.html"):
        used |= set(re.findall(r'"((?:street|stage|conquest)[A-Z]\w+)"', path.read_text(encoding="utf-8")))
    used.discard("streetType_")
    types = re.findall(r"^    (\w+):$", (STREET / "icons.js").read_text(encoding="utf-8"), flags=re.M)
    assert len(types) == 15
    for locale in ("en", "es"):
        text = json.loads((ROOT / "i18n" / f"{locale}.json").read_text(encoding="utf-8"))
        assert not (used | {"streetType_" + name for name in types}) - set(text), locale


def test_tiles_need_no_key_and_credits_are_shown():
    style = json.loads((STREET / "vice-style.json").read_text(encoding="utf-8"))
    script = (STREET / "street.js").read_text(encoding="utf-8")
    assert not re.search(r"(api_?key|access_?token|[?&]key)=", json.dumps(style) + script, flags=re.I)
    for credit in ("OpenFreeMap", "OpenMapTiles", "OpenStreetMap", "Esri", "Maxar"):
        assert credit in script
