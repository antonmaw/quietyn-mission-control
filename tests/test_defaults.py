"""Everything the README says is on by default is on, also in installs with an older config."""
from __future__ import annotations

import json
from pathlib import Path

from core.config import cargar_config
from core.wizard import aplicar_setup

RAIZ = Path(__file__).resolve().parents[1]
EJEMPLO = json.loads((RAIZ / "config.example.json").read_text(encoding="utf-8"))


def _old_install(tmp_path, **config):
    (tmp_path / "config.json").write_text(json.dumps(config), encoding="utf-8")
    return cargar_config(raiz=tmp_path, entorno={})


def test_example_config():
    assert EJEMPLO["map"] == "pixel-office"
    assert EJEMPLO["weather"]["enabled"] is True
    assert {"lat", "lon"} <= set(EJEMPLO["location"]) and EJEMPLO["timezone"]
    assert {"skills", "dreams"} <= set(EJEMPLO["panels"])


def test_config_without_the_new_keys_gets_them(tmp_path):
    cfg = _old_install(tmp_path, port=8787)
    assert cfg["map"] == "pixel-office"
    assert cfg["weather"]["enabled"] is True
    assert cfg["location"]["lat"] and cfg["timezone"]
    assert "skills" in cfg["panels"]


def test_values_that_cannot_be_used_go_back_to_the_defaults(tmp_path):
    cfg = _old_install(tmp_path, map="moon", weather="yes", location={"lat": 200}, timezone="../x", owner_color="red")
    assert (cfg["map"], cfg["weather"]["enabled"], cfg["owner_color"]) == ("pixel-office", True, "")
    assert cfg["location"]["name"] == "Example Harbor"


def test_user_choices_are_respected(tmp_path):
    cfg = _old_install(tmp_path, map="legacy", weather={"enabled": False}, owner_color="#11aa66",
                       location={"name": "Quito", "lat": -0.18, "lon": -78.47}, timezone="America/Guayaquil")
    assert (cfg["map"], cfg["weather"]["enabled"], cfg["owner_color"]) == ("legacy", False, "#11aa66")
    assert cfg["location"]["name"] == "Quito" and cfg["timezone"] == "America/Guayaquil"


def test_every_preset_starts_on_the_pixel_office():
    presets = json.loads((RAIZ / "demo-data" / "presets.json").read_text(encoding="utf-8"))["presets"]
    assert presets and {preset["map"] for preset in presets} == {"pixel-office"}


def test_setup_defaults_and_location(tmp_path):
    (tmp_path / "config.example.json").write_text(json.dumps(EJEMPLO), encoding="utf-8")
    cfg = aplicar_setup({
        "org_name": "My studio", "timezone": "Europe/Oslo",
        "location": {"name": "Oslo", "lat": 59.91, "lon": 10.75, "label": "Street 1, Oslo", "source": "nominatim"},
    }, raiz=tmp_path)
    saved = json.loads((tmp_path / "config.json").read_text(encoding="utf-8"))
    assert cfg["map"] == saved["map"] == "pixel-office"
    assert saved["location"] == {"name": "Oslo", "lat": 59.91, "lon": 10.75}
    assert saved["timezone"] == "Europe/Oslo" and saved["weather"]["enabled"] is True
    assert "Street" not in json.dumps(saved)


def test_both_languages_have_the_same_texts():
    english, spanish = (json.loads((RAIZ / "i18n" / f"{code}.json").read_text(encoding="utf-8")) for code in ("en", "es"))
    assert set(english) == set(spanish)
