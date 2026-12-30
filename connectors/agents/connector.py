"""Read a JSON roster of agents and routines from any platform."""
from __future__ import annotations

from connectors.base import Connector, leer_json


class AgentsFeed(Connector):
    id = "agents"
    nombre = "Agents feed"

    def leer(self, config: dict, respaldo):
        data = leer_json((config or {}).get("path") or "")
        if isinstance(data, dict):
            return data
        if isinstance(data, list):
            return {"lista": data}
        return respaldo


CONNECTOR = AgentsFeed()
