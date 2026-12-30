"""Load config.example.json, an optional config.json, and environment overrides."""
from __future__ import annotations

import json
import os
import re
from pathlib import Path

from core.location import DEFAULT, DEFAULT_TIMEZONE, clean_location, clean_timezone

PANELES_POR_DEFECTO = [
    "links",
    "projects",
    "usage",
    "routines",
    "bots",
    "alerts",
    "agents",
    "waiting",
    "done",
    "parked",
    "repos",
    "pipeline",
    "social",
    "journal",
    "automations",
    "chats",
    "watcher",
    "contacts",
    "dreams",
    "skills",
    "todo",
    "ideas",
]

MAPAS = ("pixel-office", "world-3d", "city-build", "conquest", "legacy")
ALIAS_MAPA = {"city-obra": "city-build"}
TEMAS = ("night", "day", "harbor")
IDIOMAS = ("en", "es")
COLOR = re.compile(r"#[0-9a-fA-F]{6}")
TIPOS = ("bakery", "agency", "logistics", "ngo", "founder", "custom")

# Older Spanish ids still load. Public config writes the English names.
ALIAS_TEMA = {"noche": "night", "dia": "day", "puerto": "harbor"}
ALIAS_PANEL = {
    "uso": "usage",
    "rutinas": "routines",
    "esperan": "waiting",
    "hecho": "done",
    "aparcada": "parked",
    "contactos": "contacts",
    "suenos": "dreams",
    "avisos": "alerts",
}
ALIAS_TIPO = {
    "panaderia": "bakery",
    "agencia": "agency",
    "logistica": "logistics",
    "ong": "ngo",
    "demo": "custom",
    "fundador": "founder",
}


def raiz_proyecto() -> Path:
    override = os.environ.get("MC_ROOT")
    if override:
        return Path(override).resolve()
    return Path(__file__).resolve().parents[1]


def _leer(ruta: Path) -> dict:
    with ruta.open(encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict):
        raise ValueError("config must be a JSON object")
    return data


def normalizar_tema(valor) -> str:
    clave = str(valor or "night").strip()
    clave = ALIAS_TEMA.get(clave, clave)
    return clave if clave in TEMAS else "night"


def normalizar_tipo(valor) -> str:
    clave = str(valor or "custom").strip()
    clave = ALIAS_TIPO.get(clave, clave)
    return clave if clave in TIPOS else "custom"


def normalizar_panel(valor) -> str:
    clave = str(valor or "").strip()
    return ALIAS_PANEL.get(clave, clave)


def normalizar_paneles(valores) -> list[str]:
    if not valores:
        return list(PANELES_POR_DEFECTO)
    salida = []
    for item in valores:
        pid = normalizar_panel(item)
        if pid and pid not in salida:
            salida.append(pid)
    return salida or list(PANELES_POR_DEFECTO)


def normalizar_config(cfg: dict) -> dict:
    cfg["theme"] = normalizar_tema(cfg.get("theme"))
    cfg["org_type"] = normalizar_tipo(cfg.get("org_type"))
    cfg["panels"] = normalizar_paneles(cfg.get("panels"))
    color = str(cfg.get("owner_color") or "")
    cfg["owner_color"] = color if COLOR.fullmatch(color) else ""
    locale = str(cfg.get("locale") or "en")
    cfg["locale"] = locale if locale in IDIOMAS else "en"
    mapa = str(cfg.get("map") or "pixel-office")
    mapa = ALIAS_MAPA.get(mapa, mapa)
    cfg["map"] = mapa if mapa in MAPAS else "pixel-office"
    cfg["location"] = clean_location(cfg.get("location")) or dict(DEFAULT)
    cfg["timezone"] = clean_timezone(cfg.get("timezone")) or DEFAULT_TIMEZONE
    clima = cfg.get("weather") if isinstance(cfg.get("weather"), dict) else {}
    cfg["weather"] = {**clima, "enabled": clima.get("enabled", True) is not False, "provider": "open-meteo"}
    return cfg


def cargar_config(ruta=None, entorno=None, raiz=None) -> dict:
    entorno = os.environ if entorno is None else entorno
    raiz = Path(raiz) if raiz else raiz_proyecto()
    ejemplo = raiz / "config.example.json"
    elegido = Path(ruta) if ruta else Path(entorno.get("MC_CONFIG") or (raiz / "config.json"))
    if not elegido.is_absolute():
        elegido = (raiz / elegido).resolve()
    if elegido.is_file():
        cfg = _leer(elegido)
    elif ejemplo.is_file():
        cfg = _leer(ejemplo)
    else:
        cfg = {}
    cfg.setdefault("host", "127.0.0.1")
    cfg.setdefault("port", 8787)
    cfg.setdefault("locale", "en")
    cfg.setdefault("theme", "night")
    cfg.setdefault("map", "pixel-office")
    cfg.setdefault("org_name", "Example Harbor")
    cfg.setdefault("org_type", "custom")
    cfg.setdefault("data_dir", "data")
    cfg.setdefault("demo_dir", "demo-data")
    cfg.setdefault("web_dir", "web")
    cfg.setdefault("panels", list(PANELES_POR_DEFECTO))
    cfg.setdefault("connectors", {})
    cfg.setdefault("setup_complete", False)
    if entorno.get("MC_PORT"):
        cfg["port"] = int(entorno["MC_PORT"])
    # 0.0.0.0 is allowed only when MC_HOST is set explicitly.
    if entorno.get("MC_HOST"):
        cfg["host"] = entorno["MC_HOST"]
    else:
        cfg["host"] = "127.0.0.1"
    if entorno.get("MC_DATA_DIR"):
        cfg["data_dir"] = entorno["MC_DATA_DIR"]
    if entorno.get("MC_LOCALE"):
        cfg["locale"] = entorno["MC_LOCALE"]
    conectores = cfg["connectors"]
    if entorno.get("MC_ROUTINES_JSON"):
        conectores["routines_json"] = entorno["MC_ROUTINES_JSON"]
    if entorno.get("MC_CRM_JSON"):
        conectores["crm_json"] = entorno["MC_CRM_JSON"]
    if entorno.get("MC_GITHUB_REPOS"):
        conectores["github_repos"] = entorno["MC_GITHUB_REPOS"]
    if entorno.get("MC_CSV"):
        conectores["csv"] = entorno["MC_CSV"]
    if entorno.get("MC_PROSPECTS_CSV"):
        conectores["prospects_csv"] = entorno["MC_PROSPECTS_CSV"]
    if entorno.get("MC_DREAMS_DIR"):
        conectores["dreams_dir"] = entorno["MC_DREAMS_DIR"]
    if entorno.get("MC_AGENTS_JSON"):
        conectores["agents_json"] = entorno["MC_AGENTS_JSON"]
    return normalizar_config(cfg)


def guardar_config(cfg: dict, raiz=None) -> Path:
    raiz = Path(raiz) if raiz else raiz_proyecto()
    destino = raiz / "config.json"
    destino.write_text(json.dumps(normalizar_config(dict(cfg)), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return destino


def ruta_datos(cfg: dict, raiz=None) -> Path:
    raiz = Path(raiz) if raiz else raiz_proyecto()
    data = Path(cfg.get("data_dir") or "data")
    if not data.is_absolute():
        data = (raiz / data).resolve()
    return data


def ruta_demo(cfg: dict, raiz=None) -> Path:
    raiz = Path(raiz) if raiz else raiz_proyecto()
    demo = Path(cfg.get("demo_dir") or "demo-data")
    if not demo.is_absolute():
        demo = (raiz / demo).resolve()
    return demo
