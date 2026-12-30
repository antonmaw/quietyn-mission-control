"""Read a local JSON file written by a webhook receiver or another tool."""
from __future__ import annotations

from connectors.base import Connector, leer_json


class JsonFeed(Connector):
    id = "json_feed"
    nombre = "JSON feed"

    def leer(self, config: dict, respaldo):
        ruta = (config or {}).get("path") or ""
        data = leer_json(ruta)
        if data is None:
            return respaldo
        return data


CONNECTOR = JsonFeed()


def leer_rutinas(ruta: str, respaldo):
    data = leer_json(ruta)
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("routines") or data.get("rutinas"), list):
        return data.get("routines") or data.get("rutinas")
    return respaldo


def leer_contactos(ruta: str, respaldo):
    data = leer_json(ruta)
    if isinstance(data, dict) and ("clients" in data or "clientes" in data):
        clients = data.get("clients") or data.get("clientes") or []
        return {"clients": clients, "note": data.get("note") or data.get("nota") or ""}
    if isinstance(data, list):
        return {"clients": data}
    return respaldo
