"""Mission Control HTTP server. Standard library only."""
from __future__ import annotations

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from connectors.csv_feed.prospects import load as load_prospects
from connectors.csv_feed.visits import VisitError
from core.auth import authorized, bind_host, ensure_report_token, load_env
from core.config import ALIAS_TEMA, cargar_config, raiz_proyecto, ruta_datos, ruta_demo
from core.data import assemble, data_source, has_dashboard_data, load_demo
from core.dreams import read_folder
from core.location import geocode, is_default
from core.panels import listar as listar_paneles
from core.prospects_map import MAX_BODY, map_data, record_visit, same_origin
from core.reports import TIPOS, cargar as cargar_reportes, registrar
from core.skills import listar as listar_skills
from core.weather import current as current_weather
from core.wizard import aplicar_setup
from tools.prepare_demo import preparar

RAIZ = raiz_proyecto()

ALIAS = {
    "/img/": RAIZ / "maps" / "city-build" / "img",
    "/models/": RAIZ / "maps" / "world-3d" / "models",
    "/textures/": RAIZ / "maps" / "world-3d" / "textures",
    "/modelos/": RAIZ / "maps" / "world-3d" / "models",
    "/texturas/": RAIZ / "maps" / "world-3d" / "textures",
    "/vendor/": RAIZ / "maps" / "world-3d" / "vendor",
}

ESTATICOS = {
    "/maps/": RAIZ / "maps",
    "/panels/": RAIZ / "panels",
    "/themes/": RAIZ / "themes",
    "/i18n/": RAIZ / "i18n",
    "/docs/": RAIZ / "docs",
    "/skills/": RAIZ / "skills",
}


def _cfg():
    return cargar_config(raiz=RAIZ)


def _dream_files(configured: str, data: Path) -> list[dict]:
    if configured:
        return read_folder(RAIZ / Path(configured).expanduser())
    return read_folder(RAIZ / "dreams") + read_folder(data / "dreams")


def payload(org_id=None) -> dict:
    cfg = _cfg()
    data = ruta_datos(cfg, RAIZ)
    demo = ruta_demo(cfg, RAIZ)
    token_env = (cfg.get("connectors") or {}).get("github_token_env") or "GITHUB_TOKEN"
    fuente = data_source(data, demo)
    es_demo = fuente.resolve() == demo.resolve() or (data / ".demo").is_file()
    conectores = cfg.get("connectors") or {}
    return assemble(
        load_demo(fuente),
        org_id=org_id,
        connectors=conectores,
        token=os.environ.get(token_env, ""),
        data_dir=data,
        demo=es_demo,
        dream_files=_dream_files(conectores.get("dreams_dir") or "", data),
        prospects=load_prospects(conectores.get("prospects_csv") or "", RAIZ, data, demo),
        skills=listar_skills(RAIZ),
    )


def _dentro(base: Path, destino: Path) -> bool:
    try:
        destino.resolve().relative_to(base.resolve())
        return True
    except ValueError:
        return False


def resolver_estatico(ruta: str) -> Path | None:
    cfg = _cfg()
    web = (RAIZ / cfg.get("web_dir", "web")).resolve()
    if ruta == "/":
        ruta = "/index.html"
    if ruta in {"/prospects", "/prospects/"}:
        ruta = "/prospects.html"
    for prefijo, base in ALIAS.items():
        if ruta.startswith(prefijo) or ruta.rstrip("/") + "/" == prefijo:
            destino = (base / ruta[len(prefijo):]).resolve()
            if _dentro(base, destino) and destino.is_file():
                return destino
            return None
    for prefijo, base in ESTATICOS.items():
        if ruta.startswith(prefijo):
            relativo = ruta[len(prefijo):]
            if prefijo == "/themes/" and relativo.endswith(".css"):
                nombre = relativo[:-4]
                relativo = ALIAS_TEMA.get(nombre, nombre) + ".css"
            destino = (base / relativo).resolve()
            if _dentro(base, destino) and destino.is_file():
                return destino
            return None
    destino = (web / ruta.lstrip("/")).resolve()
    if _dentro(web, destino) and destino.is_file():
        return destino
    return None


class Handler(BaseHTTPRequestHandler):
    server_version = "MissionControlOSS/0.1"

    def log_message(self, fmt, *args):
        return

    def _send(self, code, body, content_type):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, data):
        self._send(code, json.dumps(data, ensure_ascii=False), "application/json; charset=utf-8")

    def _cuerpo(self) -> dict:
        largo = int(self.headers.get("Content-Length") or 0)
        if largo <= 0 or largo > 200_000:
            return {}
        crudo = self.rfile.read(largo)
        if not crudo:
            return {}
        data = json.loads(crudo.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("JSON object required")
        return data

    def _autorizado(self) -> bool:
        return authorized(self.headers)

    def _setup_permitido(self) -> bool:
        if not (RAIZ / "config.json").is_file():
            return True
        return self._autorizado()

    def do_GET(self):
        parsed = urlparse(self.path)
        ruta = parsed.path
        if ruta in {"/api/data", "/api/datos"}:
            org = (parse_qs(parsed.query).get("org") or [None])[0]
            if org in {"", "todas"}:
                org = None
            self._json(200, payload(org))
            return
        if ruta in {"/api/health", "/api/salud"}:
            cfg = _cfg()
            self._json(200, {"ok": True, "demo": True, "version": "0.1.0", "setup": bool(cfg.get("setup_complete"))})
            return
        if ruta == "/api/config":
            cfg = _cfg()
            publico = {
                "locale": cfg.get("locale"),
                "theme": cfg.get("theme"),
                "map": cfg.get("map"),
                "org_name": cfg.get("org_name"),
                "org_type": cfg.get("org_type"),
                "owner_color": cfg.get("owner_color"),
                "panels": cfg.get("panels"),
                "location": cfg.get("location"),
                "location_set": not is_default(cfg.get("location")),
                "timezone": cfg.get("timezone"),
                "weather": bool(cfg["weather"]["enabled"]),
                "setup_complete": bool(cfg.get("setup_complete")),
                "setup_locked": (RAIZ / "config.json").is_file(),
                "connectors": {
                    "github": bool((cfg.get("connectors") or {}).get("github_repos")),
                    "json": bool((cfg.get("connectors") or {}).get("routines_json")),
                    "csv": bool((cfg.get("connectors") or {}).get("csv")),
                    "agents": bool((cfg.get("connectors") or {}).get("agents_json")),
                    "prospects": bool((cfg.get("connectors") or {}).get("prospects_csv")),
                },
            }
            self._json(200, publico)
            return
        if ruta == "/api/presets":
            ruta_presets = ruta_demo(_cfg(), RAIZ) / "presets.json"
            if ruta_presets.is_file():
                self._json(200, json.loads(ruta_presets.read_text(encoding="utf-8")))
            else:
                self._json(200, {"presets": []})
            return
        if ruta in {"/api/panels", "/api/paneles"}:
            cfg = _cfg()
            self._json(200, {"panels": listar_paneles(RAIZ, cfg.get("panels"))})
            return
        if ruta in {"/api/reports", "/api/reportes"}:
            if not self._autorizado():
                self._json(401, {"ok": False, "error": "token required"})
                return
            self._json(200, cargar_reportes(ruta_datos(_cfg(), RAIZ)))
            return
        if ruta in {"/api/weather", "/api/clima"}:
            self._json(200, current_weather(_cfg()))
            return
        if ruta == "/prospects/data":
            self._json(200, map_data(_cfg(), RAIZ))
            return
        destino = resolver_estatico(ruta)
        if destino is None:
            self._send(404, "not found", "text/plain; charset=utf-8")
            return
        tipo = mimetypes.guess_type(str(destino))[0] or "application/octet-stream"
        if destino.suffix in {".js", ".mjs"}:
            tipo = "application/javascript; charset=utf-8"
        elif destino.suffix == ".css":
            tipo = "text/css; charset=utf-8"
        elif destino.suffix == ".json":
            tipo = "application/json; charset=utf-8"
        elif destino.suffix == ".svg":
            tipo = "image/svg+xml"
        self._send(200, destino.read_bytes(), tipo)

    def _visit(self):
        largo = self.headers.get("Content-Length") or ""
        largo = int(largo) if largo.isdecimal() else 0
        # The body is read before any answer, because closing with unread data can lose the answer.
        crudo = self.rfile.read(min(largo, 65_536))
        if not same_origin(self.headers):
            self._json(403, {"ok": False, "error": "origin not allowed"})
            return
        if (self.headers.get("Content-Type") or "").split(";")[0].strip().lower() != "application/json":
            self._json(415, {"ok": False, "error": "JSON required"})
            return
        if largo > MAX_BODY:
            self._json(413, {"ok": False, "error": "the request is too long"})
            return
        try:
            self._json(200, record_visit(_cfg(), RAIZ, json.loads(crudo.decode("utf-8"))))
        except VisitError as exc:
            self._json(exc.code, exc.body)
        except ValueError:
            self._json(400, {"ok": False, "error": "invalid JSON"})
        except OSError:
            self._json(500, {"ok": False, "error": "the visit could not be saved"})

    def do_POST(self):
        parsed = urlparse(self.path)
        ruta = parsed.path
        if ruta == "/prospects/visit":
            self._visit()
            return
        try:
            cuerpo = self._cuerpo()
        except (ValueError, json.JSONDecodeError):
            self._json(400, {"ok": False, "error": "invalid JSON"})
            return
        if ruta == "/api/setup":
            if not self._setup_permitido():
                self._json(401, {"ok": False, "error": "token required"})
                return
            cfg = aplicar_setup(cuerpo, RAIZ)
            self._json(200, {"ok": True, "config": {"org_name": cfg.get("org_name"), "map": cfg.get("map"), "locale": cfg.get("locale")}})
            return
        if ruta == "/api/geocode":
            if not self._setup_permitido():
                self._json(401, {"ok": False, "error": "token required"})
                return
            self._json(200, geocode(cuerpo.get("query")))
            return
        if ruta.startswith("/api/report/"):
            if not self._autorizado():
                self._json(401, {"ok": False, "error": "token required"})
                return
            tipo = ruta.rsplit("/", 1)[-1]
            if tipo == "sueno":
                tipo = "dream"
            if tipo not in TIPOS:
                self._json(404, {"ok": False, "error": "unknown report type"})
                return
            try:
                evento = registrar(ruta_datos(_cfg(), RAIZ), tipo, cuerpo)
            except ValueError as exc:
                self._json(400, {"ok": False, "error": str(exc)})
                return
            self._json(200, {"ok": True, "evento": evento})
            return
        if ruta in {"/api/refresh", "/api/actualizar"}:
            self._json(200, {"ok": True})
            return
        self._send(404, "not found", "text/plain; charset=utf-8")


def main():
    load_env(RAIZ / ".env")
    ensure_report_token(RAIZ)
    cfg = _cfg()
    data = ruta_datos(cfg, RAIZ)
    if os.environ.get("MC_DEMO", "1") != "0" and not has_dashboard_data(data):
        preparar(data)
    host = bind_host()
    port = int(cfg.get("port") or 8787)
    httpd = ThreadingHTTPServer((host, port), Handler)
    print(f"Mission Control at http://127.0.0.1:{port}/", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
