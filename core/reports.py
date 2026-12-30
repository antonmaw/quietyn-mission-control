"""Store agent reports: heartbeat, task, dream, usage, and idea."""
from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path

TIPOS = ("heartbeat", "task", "dream", "usage", "idea")
LOG = logging.getLogger(__name__)
SLUG = re.compile(r"[^a-z0-9]+")


def ahora() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def slug(nombre: str) -> str:
    texto = (nombre or "").strip().lower()
    texto = (
        texto.replace("\u00e1", "a").replace("\u00e9", "e").replace("\u00ed", "i")
        .replace("\u00f3", "o").replace("\u00fa", "u").replace("\u00f1", "n")
    )
    return SLUG.sub("-", texto).strip("-") or "agente"


def _ruta(data_dir: Path) -> Path:
    current = Path(data_dir) / "reports.json"
    legacy = Path(data_dir) / "reportes.json"
    if not current.is_file() and legacy.is_file():
        return legacy
    return current


def _leer(ruta: Path) -> dict | None:
    """The stored reports, or None when the file is damaged."""
    try:
        data = json.loads(ruta.read_text(encoding="utf-8")) if ruta.is_file() else {}
    except (OSError, ValueError) as exc:
        LOG.warning("%s cannot be read, so it is ignored: %s", ruta.name, exc)
        return None
    return data if isinstance(data, dict) else None


def cargar(data_dir: Path) -> dict:
    data = _leer(_ruta(data_dir)) or {}
    data.setdefault("heartbeats", {})
    data.setdefault("tasks", [])
    data.setdefault("dreams", [])
    data.setdefault("usage", [])
    data.setdefault("ideas", [])
    return data


def guardar(data_dir: Path, data: dict) -> None:
    Path(data_dir).mkdir(parents=True, exist_ok=True)
    _ruta(data_dir).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def registrar(data_dir: Path, tipo: str, cuerpo: dict) -> dict:
    if tipo not in TIPOS:
        raise ValueError("unknown report type")
    if not isinstance(cuerpo, dict):
        raise ValueError("body must be a JSON object")
    agente = str(cuerpo.get("agent") or cuerpo.get("bot") or "").strip()
    if not agente:
        raise ValueError("agent is required")
    ruta = _ruta(data_dir)
    if _leer(ruta) is None:
        # Saving would erase whatever can still be recovered by hand.
        ruta.replace(ruta.with_name(ruta.name + ".damaged"))
    data = cargar(data_dir)
    evento = dict(cuerpo)
    evento["agent"] = agente
    evento["tipo"] = tipo
    evento["recibido"] = ahora()
    if tipo == "heartbeat":
        data["heartbeats"][slug(agente)] = evento
    elif tipo == "task":
        data["tasks"].append(evento)
        data["tasks"] = data["tasks"][-200:]
    elif tipo == "dream":
        data["dreams"].append(evento)
        data["dreams"] = data["dreams"][-200:]
    elif tipo == "usage":
        data["usage"].append(evento)
        data["usage"] = data["usage"][-200:]
    elif tipo == "idea":
        data["ideas"].append(evento)
        data["ideas"] = data["ideas"][-200:]
    else:
        raise ValueError("unknown report type")
    guardar(data_dir, data)
    return evento


def aplicar_a_bots(bots: list, reportes: dict) -> list:
    vivos = {slug(nombre): item for nombre, item in (reportes.get("heartbeats") or {}).items()}
    salida = []
    for bot in bots:
        copia = dict(bot)
        latido = vivos.get(slug(copia.get("nombre") or ""))
        if latido:
            estado = str(latido.get("status") or latido.get("estado") or "").lower()
            if estado in {"sleep", "durmiendo", "sueno", "sue\u00f1o"}:
                copia["estado"] = "sleep"
                copia["activo"] = False
            elif estado in {"work", "working", "activo", "busy"}:
                copia["estado"] = "work"
                copia["activo"] = True
            elif estado in {"wait", "waiting", "espera"}:
                copia["estado"] = "wait"
            elif estado in {"charge", "idle", "recarga"}:
                copia["estado"] = "charge"
                copia["activo"] = False
            if latido.get("task") or latido.get("que"):
                copia["que"] = latido.get("task") or latido.get("que")
        salida.append(copia)
    return salida
