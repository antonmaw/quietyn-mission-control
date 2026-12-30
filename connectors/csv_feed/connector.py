"""Read a CSV file into a list of row objects."""
from __future__ import annotations

import csv
import logging
from pathlib import Path

from connectors.base import Connector

LOG = logging.getLogger(__name__)


class CsvFeed(Connector):
    id = "csv_feed"
    nombre = "CSV feed"

    def leer(self, config: dict, respaldo):
        ruta = (config or {}).get("path") or ""
        filas = leer_csv(ruta)
        return filas if filas is not None else respaldo


CONNECTOR = CsvFeed()


def leer_csv(ruta: str):
    if not ruta:
        return None
    path = Path(ruta)
    try:
        if not path.is_file():
            return None
        with path.open(encoding="utf-8", newline="") as fh:
            return list(csv.DictReader(fh))
    except (OSError, ValueError, csv.Error) as exc:
        LOG.warning("%s cannot be read, so it is ignored: %s", path.name, exc)
        return None
