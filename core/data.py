"""Load the fictional demo dataset and assemble the dashboard payload."""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from connectors.agents.connector import CONNECTOR as AGENTES
from connectors.csv_feed.connector import leer_csv
from connectors.github.connector import leer_github
from connectors.csv_feed.pitch import FILE as PITCH_FILE
from connectors.csv_feed.visits import FILE as VISITS_FILE
from connectors.json_feed.connector import leer_contactos, leer_rutinas
from core.dreams import from_reports, merge as merge_dreams
from core.reports import aplicar_a_bots, cargar as cargar_reportes, slug

LOG = logging.getLogger(__name__)

SECTIONS = (
    "orgs", "city", "bots", "usage", "active_routines", "routines", "waiting",
    "done", "parked", "crm", "repos", "dreams", "alerts", "todo", "ideas",
    "links", "projects", "agents", "pipeline", "social", "journal",
    "automations", "chats", "watcher", "office",
)

OBJECTS = {
    "orgs", "city", "bots", "usage", "crm", "repos", "dreams", "active_routines",
    "links", "projects", "agents", "pipeline", "social", "journal",
    "automations", "chats", "watcher", "office",
}

# Older runtime copies still load.
LEGACY_FILES = {
    "city": "ciudad",
    "usage": "uso",
    "active_routines": "rutinas_activas",
    "routines": "rutinas",
    "waiting": "esperan",
    "done": "hecho",
    "parked": "aparcada",
    "dreams": "suenos",
    "alerts": "avisos",
}


def _read(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else default
    except (OSError, ValueError) as exc:
        LOG.warning("%s cannot be read, so it is ignored: %s", path.name, exc)
        return default


def _section_path(base: Path, name: str) -> Path:
    current = base / f"{name}.json"
    if current.is_file():
        return current
    legacy = LEGACY_FILES.get(name)
    if legacy:
        return base / f"{legacy}.json"
    return current


def load_demo(demo_dir) -> dict:
    base = Path(demo_dir)
    package = {}
    for name in SECTIONS:
        default = {} if name in OBJECTS else []
        package[name] = _read(_section_path(base, name), default)
    return package


def _orgs(package) -> list:
    data = package.get("orgs") or {}
    if isinstance(data, dict):
        return list(data.get("organizations") or data.get("organizaciones") or [])
    return list(data or [])


def has_dashboard_data(data_dir: Path) -> bool:
    """Pitch and visits belong to the prospects CSV. On their own they do not replace the demo of the other panels."""
    return any(path.name not in {PITCH_FILE, VISITS_FILE} for path in Path(data_dir).glob("*.json"))


def data_source(data_dir: Path, demo_dir: Path) -> Path:
    if has_dashboard_data(data_dir):
        return Path(data_dir)
    return Path(demo_dir)


def _bot_name(bot: dict) -> str:
    return bot.get("name") or bot.get("nombre") or ""


def assemble(
    package: dict, org_id=None, connectors=None, token="", data_dir=None, demo=True,
    dream_files=None, prospects=None, skills=None,
) -> dict:
    connectors = connectors or {}
    orgs = _orgs(package)
    bots_sec = package.get("bots") or {}
    raw_list = list(bots_sec.get("list") or bots_sec.get("lista") or [])
    agents = AGENTES.leer({"path": connectors.get("agents_json") or ""}, {"lista": raw_list})
    if isinstance(agents, dict) and isinstance(agents.get("lista"), list) and connectors.get("agents_json"):
        raw_list = list(agents["lista"])
    if org_id:
        raw_list = [b for b in raw_list if b.get("org") in {org_id, "shared", "comun"}]
    reports = cargar_reportes(Path(data_dir)) if data_dir else {"heartbeats": {}, "tasks": [], "dreams": [], "usage": [], "ideas": []}
    # Report merge still keys bots by the display name field used internally.
    merged_in = []
    for bot in raw_list:
        copy = dict(bot)
        copy["nombre"] = _bot_name(bot)
        copy["estado"] = bot.get("status") or bot.get("estado")
        copy["activo"] = bot.get("active") if "active" in bot else bot.get("activo")
        copy["que"] = bot.get("task") or bot.get("que") or ""
        merged_in.append(copy)
    merged = aplicar_a_bots(merged_in, reports)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    live = []
    for i, bot in enumerate(merged):
        live.append({
            "id": bot.get("id") or f"bot-{i}",
            "name": _bot_name(bot),
            "slug": slug(_bot_name(bot)),
            "org": bot.get("org") or "shared",
            "color": bot.get("color") or "#4a86ff",
            "active": bool(bot.get("activo") if "activo" in bot else bot.get("active")),
            "task": bot.get("que") or bot.get("task") or "",
            "group": False,
            "status": bot.get("estado") or bot.get("status") or ("work" if bot.get("activo") else "charge"),
        })
    routines = leer_rutinas(connectors.get("routines_json") or "", package.get("routines") or package.get("rutinas") or [])
    csv_rows = leer_csv(connectors.get("csv") or "")
    if csv_rows:
        routines = [{
            "name": row.get("name") or row.get("n") or "",
            "time": row.get("time") or row.get("t") or "",
            "org": row.get("org") or row.get("d") or "",
            "bot": row.get("bot") or "",
            "cadence": row.get("cadence") or "",
        } for row in csv_rows]
    crm = leer_contactos(connectors.get("crm_json") or "", package.get("crm") or {"clients": []})
    repos = leer_github(connectors.get("github_repos") or "", token, package.get("repos") or {"repos": []})
    usage = package.get("usage") or package.get("uso") or {}
    if org_id:
        for org in orgs:
            if org.get("id") == org_id:
                usage = org.get("usage") or org.get("uso") or usage
                break
    if reports.get("usage"):
        last = reports["usage"][-1]
        usage = {
            "l": last.get("label") or usage.get("l") or "Usage",
            "v": str(last.get("value") or usage.get("v") or ""),
            "s": last.get("agent") or usage.get("s") or "",
            "bar": last.get("bar", usage.get("bar") or 0),
            "c": usage.get("c") or "o",
            "ic": "gauge",
            "spark": usage.get("spark") or [],
            "reset": usage.get("reset") or "",
            "updated": usage.get("updated") or "",
        }
    dreams = dict(package.get("dreams") or package.get("suenos") or {})
    real_dreams = list(dream_files or []) + from_reports(reports.get("dreams"))
    dreams["bots"] = merge_dreams(dreams.get("bots") or {}, real_dreams, replace_stored=bool(demo))
    ideas = list(package.get("ideas") or [])
    for idea in reports.get("ideas") or []:
        ideas.append({"title": idea.get("title") or idea.get("texto") or "", "org": idea.get("agent") or ""})
    sections = {
        "orgs": {"data": {"organizations": orgs}},
        "city": {"data": package.get("city") or package.get("ciudad") or {}},
        "bots": {"data": {"list": live, "floors": bots_sec.get("floors") or bots_sec.get("plantas") or {}}},
        "usage": {"data": usage},
        "active_routines": {"data": package.get("active_routines") or package.get("rutinas_activas") or {"v": str(len(routines)), "l": "Active routines", "s": "Demo"}},
        "routines": {"data": routines},
        "waiting": {"data": package.get("waiting") or package.get("esperan") or []},
        "done": {"data": package.get("done") or package.get("hecho") or []},
        "parked": {"data": package.get("parked") or package.get("aparcada") or []},
        "crm": {"data": crm},
        "repos": {"data": repos},
        "dreams": {"data": dreams},
        "alerts": {"data": package.get("alerts") or package.get("avisos") or []},
        "todo": {"data": package.get("todo") or []},
        "ideas": {"data": ideas},
        "prospects": {"data": prospects or {"rows": [], "errors": [], "error_count": 0, "demo": False}},
        "skills": {"data": {"items": skills or []}},
    }
    for extra in ("links", "projects", "agents", "pipeline", "social", "journal", "automations", "chats", "watcher", "office"):
        sections[extra] = {"data": package.get(extra) or {}}
    return {
        "now": now,
        "org": org_id or "all",
        "organizations": orgs,
        "sections": sections,
        "live": {
            "bots": live,
            "active": sum(1 for b in live if b["active"]),
            "routines": routines,
        },
        "reports": {
            "heartbeats": len(reports.get("heartbeats") or {}),
            "tasks": len(reports.get("tasks") or []),
            "dreams": len(reports.get("dreams") or []),
        },
        "monitor": {"started": True, "version": "demo"},
        "demo": bool(demo),
    }


# Compatibility names used by the server and older tests during the rename.
cargar_demo = load_demo
ensamblar = assemble
fuente_datos = data_source
