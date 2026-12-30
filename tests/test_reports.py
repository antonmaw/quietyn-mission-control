from core.data import assemble, load_demo
from core.reports import registrar
from pathlib import Path

DEMO = Path(__file__).resolve().parents[1] / "demo-data"


def test_heartbeat_changes_status(tmp_path):
    registrar(tmp_path, "heartbeat", {"agent": "Bakery · Orders", "status": "sleep", "task": "review"})
    data = assemble(load_demo(DEMO), data_dir=tmp_path)
    bot = next(b for b in data["live"]["bots"] if b["name"] == "Bakery · Orders")
    assert bot["status"] == "sleep"
    assert bot["active"] is False


def test_dream_and_idea_enter_the_panel(tmp_path):
    registrar(tmp_path, "dream", {"agent": "Coordination", "summary": "Close the demo item"})
    registrar(tmp_path, "idea", {"agent": "Ideas", "title": "Shift board"})
    data = assemble(load_demo(DEMO), data_dir=tmp_path)
    assert any("Shift board" in str(item) for item in data["sections"]["ideas"]["data"])
    assert data["reports"]["dreams"] == 1
