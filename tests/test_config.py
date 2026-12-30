import json
from pathlib import Path

from core.config import cargar_config


def test_carga_ejemplo_y_valores_por_defecto():
    ejemplo = Path(__file__).resolve().parents[1] / "config.example.json"
    cfg = cargar_config(ejemplo, entorno={})
    assert cfg["port"] == 8787
    assert cfg["host"] == "127.0.0.1"
    assert cfg["location"]["name"] == "Example Harbor"
    assert cfg["connectors"]["github_token_env"] == "GITHUB_TOKEN"
    assert cfg["demo_dir"] == "demo-data"
    assert "pixel-office" == cfg["map"]
    assert cfg["theme"] == "night"
    assert cfg["org_type"] == "custom"
    assert "dreams" in cfg["panels"]
    assert "suenos" not in cfg["panels"]
    assert "quiet" not in json.dumps(cfg).lower()


def test_alias_espanoles_se_leen_como_ingles(tmp_path):
    ruta = tmp_path / "config.json"
    ruta.write_text(
        '{"theme": "noche", "org_type": "panaderia", "panels": ["bots", "suenos", "uso"]}',
        encoding="utf-8",
    )
    cfg = cargar_config(ruta, entorno={}, raiz=tmp_path)
    assert cfg["theme"] == "night"
    assert cfg["org_type"] == "bakery"
    assert cfg["panels"] == ["bots", "dreams", "usage"]


def test_entorno_pisa_puerto_y_datos(tmp_path):
    ejemplo = Path(__file__).resolve().parents[1] / "config.example.json"
    cfg = cargar_config(ejemplo, entorno={"MC_PORT": "8799", "MC_DATA_DIR": str(tmp_path / "datos")})
    assert cfg["port"] == 8799
    assert cfg["data_dir"] == str(tmp_path / "datos")


def test_host_publico_solo_con_mc_host(tmp_path):
    ruta = tmp_path / "config.json"
    ruta.write_text('{"host": "0.0.0.0", "port": 8787}', encoding="utf-8")
    cerrado = cargar_config(ruta, entorno={}, raiz=tmp_path)
    assert cerrado["host"] == "127.0.0.1"
    abierto = cargar_config(ruta, entorno={"MC_HOST": "0.0.0.0"}, raiz=tmp_path)
    assert abierto["host"] == "0.0.0.0"


def test_config_ausente_usa_ejemplo(tmp_path):
    raiz = Path(__file__).resolve().parents[1]
    cfg = cargar_config(tmp_path / "no-existe.json", entorno={}, raiz=raiz)
    assert cfg["demo_dir"] == "demo-data"
