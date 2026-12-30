#!/usr/bin/env python3
"""Write a static demo that can be hosted later. This script does not deploy."""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))

from connectors.csv_feed.prospects import read as read_prospects  # noqa: E402
from core.data import assemble, load_demo  # noqa: E402
from core.skills import listar as listar_skills  # noqa: E402


def construir(destino: Path | None = None) -> Path:
    destino = destino or (RAIZ / "static-demo")
    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)
    for carpeta in ("web", "maps", "panels", "themes", "i18n"):
        shutil.copytree(RAIZ / carpeta, destino / carpeta)
    datos = assemble(
        load_demo(RAIZ / "demo-data"),
        prospects={**(read_prospects(RAIZ / "demo-data" / "prospects.csv") or {}), "demo": True},
        skills=listar_skills(RAIZ),
    )
    (destino / "datos.json").write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
    (destino / "index.html").write_text(
        "<!doctype html><meta charset=utf-8><title>Quietyn Mission Control</title>"
        "<p>Static demo payload: <a href='datos.json'>datos.json</a>. "
        "The interactive shell is in <a href='web/index.html'>web/index.html</a> and expects the live API.</p>",
        encoding="utf-8",
    )
    return destino


if __name__ == "__main__":
    print(construir())
