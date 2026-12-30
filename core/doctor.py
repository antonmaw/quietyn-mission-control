"""Diagnose a broken Mission Control install."""
from __future__ import annotations

import json
import socket
import sys
from pathlib import Path

from connectors.csv_feed.prospects import load as load_prospects
from core.config import cargar_config, raiz_proyecto, ruta_datos, ruta_demo
from core.data import has_dashboard_data


def _puerto_libre(host: str, port: int) -> bool:
    with socket.socket() as sock:
        sock.settimeout(0.4)
        return sock.connect_ex((host if host != "0.0.0.0" else "127.0.0.1", port)) != 0


def diagnosticar(raiz=None) -> dict:
    raiz = Path(raiz) if raiz else raiz_proyecto()
    fallos = []
    avisos = []
    if sys.version_info < (3, 10):
        fallos.append("Python 3.10 or newer is required")
    cfg = cargar_config(raiz=raiz)
    demo = ruta_demo(cfg, raiz)
    data = ruta_datos(cfg, raiz)
    if not (demo / "orgs.json").is_file():
        fallos.append("demo-data/orgs.json is missing")
    if not (raiz / "web" / "index.html").is_file():
        fallos.append("web/index.html is missing")
    if not (raiz / "maps" / "pixel-office" / "office_pixel.js").is_file():
        fallos.append("pixel office map script is missing")
    if not (raiz / "config.example.json").is_file():
        fallos.append("config.example.json is missing")
    if not (raiz / "config.json").is_file():
        avisos.append("config.json is missing; the server will use config.example.json until the wizard runs")
    if not has_dashboard_data(data):
        avisos.append("data/ has no JSON yet; the server will copy the fictional demo on boot")
    configurado = (cfg.get("connectors") or {}).get("prospects_csv") or ""
    prospectos = load_prospects(configurado, raiz, data, demo)
    if prospectos["configured_missing"]:
        avisos.append("the configured prospects CSV is missing; the conquest map shows the fallback")
    if prospectos["error_count"]:
        primero = prospectos["errors"][0]
        avisos.append(f"prospects CSV: {prospectos['error_count']} problem(s), first on line {primero['line']}: {primero['message']}")
    port = int(cfg.get("port") or 8787)
    if not _puerto_libre(str(cfg.get("host") or "127.0.0.1"), port):
        avisos.append(f"port {port} is already in use")
    paneles = raiz / "panels"
    if not paneles.is_dir() or not any(paneles.glob("*/manifest.json")):
        fallos.append("no panel manifests found under panels/")
    return {
        "ok": not fallos,
        "python": sys.version.split()[0],
        "port": port,
        "fallos": fallos,
        "avisos": avisos,
    }


def main() -> int:
    informe = diagnosticar()
    print(json.dumps(informe, ensure_ascii=False, indent=2))
    return 0 if informe["ok"] else 1
