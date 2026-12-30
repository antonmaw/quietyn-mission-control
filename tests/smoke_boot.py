#!/usr/bin/env python3
"""Boot the server with demo data and check the dashboard payload."""
from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def puerto_libre() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main() -> int:
    puerto = puerto_libre()
    datos = RAIZ / "data" / "smoke-boot"
    if datos.exists():
        for old in datos.glob("*"):
            if old.is_file():
                old.unlink()
    datos.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env["MC_PORT"] = str(puerto)
    env["MC_HOST"] = "127.0.0.1"
    env["MC_DEMO"] = "1"
    env["MC_DATA_DIR"] = str(datos)
    env["MC_REPORT_TOKEN"] = "smoke-token"
    proc = subprocess.Popen([sys.executable, str(RAIZ / "server.py")], cwd=RAIZ, env=env)
    try:
        url = f"http://127.0.0.1:{puerto}"
        ultimo = None
        for _ in range(40):
            try:
                with urllib.request.urlopen(url + "/api/health", timeout=1) as resp:
                    salud = json.loads(resp.read().decode("utf-8"))
                if salud.get("ok"):
                    break
            except Exception as exc:  # noqa: BLE001
                ultimo = exc
                time.sleep(0.15)
        else:
            raise SystemExit(f"the server did not start: {ultimo}")
        with urllib.request.urlopen(url + "/api/data", timeout=2) as resp:
            datos = json.loads(resp.read().decode("utf-8"))
        nombres = [o["name"] for o in datos["organizations"]]
        for esperado in ("Harbor Bakery", "North Workshop", "Clear Route", "Open House"):
            if esperado not in nombres:
                raise SystemExit("missing organization " + esperado)
        with urllib.request.urlopen(url + "/", timeout=2) as resp:
            html = resp.read().decode("utf-8")
        if "Mission Control" not in html:
            raise SystemExit("the home page did not respond")
        try:
            urllib.request.urlopen(url + "/api/reports", timeout=2)
            raise SystemExit("reports stayed open")
        except urllib.error.HTTPError as exc:
            if exc.code != 401:
                raise
        pedido = urllib.request.Request(
            url + "/api/report/heartbeat",
            data=json.dumps({"agent": "Coordination", "status": "work", "task": "smoke"}).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": "Bearer smoke-token"},
            method="POST",
        )
        with urllib.request.urlopen(pedido, timeout=2) as resp:
            reporte = json.loads(resp.read().decode("utf-8"))
        if not reporte.get("ok"):
            raise SystemExit("the report was not accepted")
        print("smoke ok", puerto, "bots", len(datos["live"]["bots"]))
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    raise SystemExit(main())
