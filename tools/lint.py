#!/usr/bin/env python3
"""Compile first-party Python and fail on syntax errors."""
from __future__ import annotations

import py_compile
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
CARPETAS = ("core", "connectors", "tools", "tests")


def main() -> int:
    fallos = 0
    for carpeta in CARPETAS:
        for ruta in (RAIZ / carpeta).rglob("*.py"):
            try:
                py_compile.compile(str(ruta), doraise=True)
            except py_compile.PyCompileError as exc:
                print(exc)
                fallos += 1
    for ruta in (RAIZ / "server.py", RAIZ / "bin" / "mc"):
        try:
            py_compile.compile(str(ruta), doraise=True)
        except py_compile.PyCompileError as exc:
            print(exc)
            fallos += 1
    if fallos:
        return 1
    print("lint ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
