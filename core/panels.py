"""Discover panel folders and return the enabled manifests."""
from __future__ import annotations

import json
from pathlib import Path

from core.config import normalizar_panel


def listar(raiz: Path, habilitados=None) -> list[dict]:
    base = Path(raiz) / "panels"
    salida = []
    if not base.is_dir():
        return salida
    encontrados = {}
    for carpeta in sorted(base.iterdir()):
        manifiesto = carpeta / "manifest.json"
        if not manifiesto.is_file():
            continue
        data = json.loads(manifiesto.read_text(encoding="utf-8"))
        data["id"] = data.get("id") or carpeta.name
        data["js"] = f"/panels/{carpeta.name}/panel.js"
        data["css"] = f"/panels/{carpeta.name}/panel.css"
        encontrados[data["id"]] = data
    if habilitados is None:
        return list(encontrados.values())
    for pid in habilitados:
        clave = normalizar_panel(pid)
        if clave in encontrados:
            salida.append(encontrados[clave])
    return salida
