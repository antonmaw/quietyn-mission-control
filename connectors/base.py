"""Common connector interface. A missing source falls back to demo data."""
from __future__ import annotations

import json
import logging
from pathlib import Path

LOG = logging.getLogger(__name__)


class Connector:
    id = "base"
    nombre = "Base"

    def leer(self, config: dict, respaldo):
        return respaldo


def leer_json(ruta: str):
    if not ruta:
        return None
    path = Path(ruta)
    try:
        return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else None
    except (OSError, ValueError) as exc:
        LOG.warning("%s cannot be read, so it is ignored: %s", path.name, exc)
        return None
