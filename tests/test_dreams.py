"""The dashboard reads exactly what skills/nightly-dream/SKILL.md tells an agent to write."""
from __future__ import annotations

import json
import re
from pathlib import Path

from core.dreams import MAX_NIGHTS, from_reports, merge, read_folder

RAIZ = Path(__file__).resolve().parents[1]
SKILL = (RAIZ / "skills" / "nightly-dream" / "SKILL.md").read_text(encoding="utf-8")


def _skill_line() -> dict:
    template = re.search(r'^\s*`(\{"date".*\})`\s*$', SKILL, flags=re.M).group(1)
    return json.loads(template.replace("{{AGENT_NAME}}", "Orders").replace("YYYY-MM-DD", "2026-12-29", 1))


def test_skill_format_is_read_whole(tmp_path):
    assert "dreams/{{AGENT_NAME}}.jsonl" in SKILL
    entry = _skill_line()
    entry["open_items"] = [{"text": "Call the mill", "due": "2027-01-02", "status": "open"},
                           {"text": "Old one", "due": None, "status": "closed"}]
    entry["loose_ends"] = [{"text": "Flour reminder", "type": "reminder", "link": None}]
    entry["lessons"], entry["reflections"], entry["questions"] = ["Ask sooner"], ["Slow day"], ["Which mill?"]
    (tmp_path / "Orders.jsonl").write_text(json.dumps(entry) + "\n", encoding="utf-8")
    night = merge({}, read_folder(tmp_path), False)["orders"]["history"][0]
    assert night["date"] == "2026-12-29" and night["summary"] == entry["summary"]
    assert night["pending"] == entry["open_items"]
    assert night["loose"] == entry["loose_ends"]
    assert (night["lessons"], night["reflections"], night["questions"]) == (["Ask sooner"], ["Slow day"], ["Which mill?"])


def test_broken_lines_and_missing_folder(tmp_path):
    assert read_folder(tmp_path / "none") == []
    (tmp_path / "ada.jsonl").write_text('{"date":"2026-12-01","summary":"ok"}\n{broken\n[]\n', encoding="utf-8")
    assert [item["agent"] for item in read_folder(tmp_path)] == ["ada"]


def test_report_api_uses_the_same_shape_and_wins_the_day():
    report = {"agent": "Orders", "recibido": "2026-12-29T04:00:00+00:00", "summary": "from the API", "pending": ["Call"]}
    file = [{"agent": "Orders", "night": {"date": "2026-12-29", "summary": "from the file"}}]
    nights = merge({}, file + from_reports([report]), False)["orders"]["history"]
    assert [night["summary"] for night in nights] == ["from the API"]
    assert nights[0]["pending"] == [{"text": "Call", "due": None, "status": "open"}]


def test_real_dreams_replace_the_invented_ones():
    stored = {"orders": {"bot": "Orders", "history": [{"date": "2026-12-28", "summary": "demo"}]}}
    real = [{"agent": "Orders", "night": {"date": "2026-12-29", "summary": "real"}}]
    assert [n["summary"] for n in merge(stored, real, True)["orders"]["history"]] == ["real"]
    assert len(merge(stored, real, False)["orders"]["history"]) == 2


def test_history_is_limited_and_newest_first():
    real = [{"agent": "Orders", "night": {"date": f"2026-11-{day:02d}", "summary": ""}} for day in range(1, 29)]
    history = merge({}, real, False)["orders"]["history"]
    assert len(history) == MAX_NIGHTS and history[0]["date"] == "2026-11-28"
