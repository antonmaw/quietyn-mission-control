#!/usr/bin/env python3
"""Copy the fictional demo dataset into the runtime data directory, unless the user keeps their own data there."""
from __future__ import annotations

import filecmp
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def preparar(destino: Path | None = None) -> Path:
    destino = destino or (RAIZ / "data")
    origen = RAIZ / "demo-data"
    destino.mkdir(parents=True, exist_ok=True)
    if (any(destino.glob("*.json")) or (destino / "prospects.csv").is_file()) and not (destino / ".demo").is_file():
        print(f"{destino} holds your own data (no .demo marker), so the demo was not copied.", file=sys.stderr)
        return destino
    for fichero in (*origen.glob("*.json"), origen / "prospects.csv"):
        copia = destino / fichero.name
        if not copia.is_file() or not filecmp.cmp(fichero, copia, shallow=False):
            shutil.copy2(fichero, copia)
    marca = destino / ".demo"
    if not marca.is_file():
        marca.write_text("fictional demo data\n", encoding="utf-8")
    return destino


if __name__ == "__main__":
    try:
        print(preparar(Path(sys.argv[1]) if len(sys.argv) > 1 else None))
    except PermissionError as exc:
        print(f"The demo was not refreshed: {exc.filename} belongs to another user, usually the Docker container.", file=sys.stderr)
