"""Read public or token-authorized GitHub repository metadata."""
from __future__ import annotations

import json
import urllib.error
import urllib.request

from connectors.base import Connector


class Github(Connector):
    id = "github"
    nombre = "GitHub"

    def leer(self, config: dict, respaldo):
        config = config or {}
        return leer_github(config.get("repos") or "", config.get("token") or "", respaldo)


CONNECTOR = Github()


def leer_github(repos: str, token: str, respaldo: dict) -> dict:
    if not token or not repos:
        out = dict(respaldo or {"repos": []})
        out["fuente"] = "respaldo"
        return out
    nombres = [n.strip() for n in repos.split(",") if n.strip()]
    lista = []
    try:
        for nombre in nombres:
            req = urllib.request.Request(
                "https://api.github.com/repos/" + nombre,
                headers={
                    "Accept": "application/vnd.github+json",
                    "Authorization": "Bearer " + token,
                    "User-Agent": "mission-control-oss",
                },
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                item = json.loads(resp.read().decode("utf-8"))
            lista.append({
                "name": item.get("name") or nombre,
                "private": bool(item.get("private")),
                "description": item.get("description") or "",
                "url": item.get("html_url") or "",
            })
    except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError, OSError):
        out = dict(respaldo or {"repos": []})
        out["fuente"] = "respaldo"
        return out
    return {"repos": lista, "fuente": "github"}
