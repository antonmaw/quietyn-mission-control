"""Load the connector folders that share the common read interface."""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

from connectors.base import Connector

RAIZ = Path(__file__).resolve().parent


def _cargar(nombre: str):
    ruta = RAIZ / nombre / "connector.py"
    spec = importlib.util.spec_from_file_location(f"connectors.{nombre}", ruta)
    if spec is None or spec.loader is None:
        raise ImportError(nombre)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def listar() -> list[dict]:
    salida = []
    for carpeta in sorted(RAIZ.iterdir()):
        manifiesto = carpeta / "manifest.json"
        if manifiesto.is_file():
            salida.append(json.loads(manifiesto.read_text(encoding="utf-8")))
    return salida


def instancia(nombre: str) -> Connector:
    modulo = _cargar(nombre)
    return modulo.CONNECTOR
