import json

import pytest

from core.config import cargar_config
from core.wizard import aplicar_setup


@pytest.fixture(autouse=True)
def clean_environment(monkeypatch):
    """The setup loads .env into os.environ. Setting each key first makes monkeypatch restore it afterwards."""
    for name in ("MC_REPORT_TOKEN", "GITHUB_TOKEN", "MC_HOST", "MC_PORT", "MC_LOCALE", "MC_CONFIG", "MC_DATA_DIR",
                 "MC_DEMO", "MC_GITHUB_REPOS", "MC_ROUTINES_JSON", "MC_CSV", "MC_PROSPECTS_CSV", "MC_DREAMS_DIR",
                 "MC_AGENTS_JSON", "MC_CRM_JSON", "MY_OWN_KEY"):
        monkeypatch.setenv(name, "")
        monkeypatch.delenv(name)


def test_wizard_escribe_config_y_env(tmp_path):
    (tmp_path / "config.example.json").write_text(
        '{"port": 8787, "demo_dir": "demo-data", "panels": ["bots"], "connectors": {}}',
        encoding="utf-8",
    )
    cfg = aplicar_setup({
        "org_name": "Taller Norte",
        "org_type": "agencia",
        "locale": "en",
        "theme": "dia",
        "map": "city-build",
        "panels": ["bots", "suenos"],
        "connectors": {"agents": True},
    }, raiz=tmp_path)
    assert cfg["org_name"] == "Taller Norte"
    assert cfg["org_type"] == "agency"
    assert cfg["theme"] == "day"
    assert cfg["panels"] == ["bots", "dreams"]
    assert cfg["locale"] == "en"
    assert cfg["map"] == "city-build"
    assert (tmp_path / "config.json").is_file()
    texto = (tmp_path / ".env").read_text(encoding="utf-8")
    assert "MC_LOCALE" not in texto and "MC_PORT" not in texto
    assert "MC_REPORT_TOKEN=" in texto
    assert "MC_HOST=127.0.0.1" in texto
    token = [line.split("=", 1)[1] for line in texto.splitlines() if line.startswith("MC_REPORT_TOKEN=")][0]
    assert len(token) >= 16


def test_wizard_acepta_ids_en_ingles(tmp_path):
    (tmp_path / "config.example.json").write_text(
        '{"port": 8787, "demo_dir": "demo-data", "panels": ["bots"], "connectors": {}}',
        encoding="utf-8",
    )
    cfg = aplicar_setup({
        "org_name": "Founder Desk",
        "org_type": "founder",
        "locale": "en",
        "theme": "harbor",
        "map": "pixel-office",
        "panels": ["bots", "dreams", "usage"],
    }, raiz=tmp_path)
    assert cfg["org_type"] == "founder"
    assert cfg["theme"] == "harbor"
    assert cfg["panels"] == ["bots", "dreams", "usage"]


def _env(folder) -> dict:
    lines = (folder / ".env").read_text(encoding="utf-8").splitlines()
    return dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))


def test_running_the_setup_again_keeps_the_users_env(tmp_path):
    (tmp_path / ".env").write_text(
        "# mine\nMY_OWN_KEY=a=b\nMC_CRM_JSON=/x/crm.json\nMC_PROSPECTS_CSV=/x/p.csv\nMC_REPORT_TOKEN=keep-this-token\n"
        "MC_HOST=0.0.0.0\nMC_PORT=8787\nMC_LOCALE=en\n", encoding="utf-8")
    for _ in range(2):
        aplicar_setup({"locale": "es", "connectors": {"github": True}, "github_repos": "a/b"}, raiz=tmp_path)
    text = (tmp_path / ".env").read_text(encoding="utf-8")
    env = _env(tmp_path)
    assert text.startswith("# mine\n") and text.count("MC_REPORT_TOKEN=") == 1
    assert env["MY_OWN_KEY"] == "a=b" and env["MC_CRM_JSON"] == "/x/crm.json"
    assert env["MC_PROSPECTS_CSV"] == "/x/p.csv" and env["MC_HOST"] == "0.0.0.0"
    assert env["MC_REPORT_TOKEN"] == "keep-this-token" and env["MC_GITHUB_REPOS"] == "a/b"
    assert "MC_PORT" not in env and "MC_LOCALE" not in env


def test_a_port_chosen_in_env_is_kept(tmp_path):
    (tmp_path / ".env").write_text("MC_PORT=9000\n", encoding="utf-8")
    aplicar_setup({}, raiz=tmp_path)
    assert _env(tmp_path)["MC_PORT"] == "9000"


def test_editing_config_after_the_setup_works(tmp_path):
    aplicar_setup({"locale": "en"}, raiz=tmp_path)
    config = tmp_path / "config.json"
    config.write_text(json.dumps({**json.loads(config.read_text(encoding="utf-8")), "port": 9001, "locale": "es"}), encoding="utf-8")
    cfg = cargar_config(raiz=tmp_path, entorno=_env(tmp_path))
    assert (cfg["port"], cfg["locale"]) == (9001, "es")
