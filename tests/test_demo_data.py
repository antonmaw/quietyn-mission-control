import json
from pathlib import Path

from core.data import assemble, load_demo


ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo-data"


def test_demo_has_four_organizations():
    orgs = json.loads((DEMO / "orgs.json").read_text(encoding="utf-8"))
    ids = [o["id"] for o in orgs["organizations"]]
    assert ids == ["bakery", "workshop", "route", "house"]
    types = {o["type"] for o in orgs["organizations"]}
    assert types == {"bakery", "agency", "logistics", "ngo"}


def test_each_org_has_bots_routines_and_dreams():
    package = load_demo(DEMO)
    for org in package["orgs"]["organizations"]:
        assert org["bots"], org["id"]
        assert org["routines"], org["id"]
        assert org["dreams"], org["id"]
        assert org["usage"]["bar"] >= 0


def test_assemble_exposes_live_bots_and_city():
    data = assemble(load_demo(DEMO), org_id=None)
    assert data["sections"]["city"]["data"]["buildings"]
    names = [b["name"] for b in data["live"]["bots"]]
    assert "Bakery · Orders" in names
    assert "Workshop · Code" in names
    assert any(b["active"] for b in data["live"]["bots"])
    assert data["live"]["active"] >= 1
    assert data["demo"] is True
    assert any(b["status"] == "sleep" for b in data["live"]["bots"])


def test_routines_carry_time_name_and_bot():
    routines = json.loads((DEMO / "routines.json").read_text(encoding="utf-8"))
    assert routines
    for item in routines:
        assert item["time"]
        assert item["name"]
        assert item["bot"]
        assert item["cadence"] == "hourly"
    agents = json.loads((DEMO / "agents.json").read_text(encoding="utf-8"))
    assert agents["cadence"] == "hourly"
    dreams = json.loads((DEMO / "dreams.json").read_text(encoding="utf-8"))
    assert any("Nightly dream" in (entry.get("summary") or "") for bot in dreams["bots"].values() for entry in bot.get("history") or [])


def test_launch_skills_use_english_names():
    skills = Path(__file__).resolve().parents[1] / "skills"
    for name in ("nightly-dream", "find-skills", "goal"):
        assert (skills / name / "SKILL.md").is_file(), name


def test_filter_by_organization():
    data = assemble(load_demo(DEMO), org_id="house")
    assert all(b.get("org") in (None, "house", "shared") for b in data["live"]["bots"])
    assert any(b["name"].startswith("House") for b in data["live"]["bots"])


def test_payload_can_mark_real_data():
    data = assemble(load_demo(DEMO), demo=False)
    assert data["demo"] is False
