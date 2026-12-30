"""Skills stay generic, and every list of skills matches the folder."""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

import pytest

from core.skills import frontmatter, listar
from tools import forbidden_words

RAIZ = Path(__file__).resolve().parents[1]
SKILLS = RAIZ / "skills"
CATALOGO = SKILLS / "CATALOG.md"
FINANZAS = ("skills/stock-analyst-voice/", "skills/ai-berkshire/")
RETIRADAS = (
    "cold-b2b-email", "match-inventory-to-buyers", "adapt-quote-spreadsheet", "build-prospect-list",
    "used-asset-valuation", "finance", "youtube-transcribe", "crm-engagement-logging", "weekly-linkedin",
    "mission-control-nightly-dream", "daily-task-triage", "pr-flow-map", "scheduled-alerts",
)
PUBLICAS = {
    "ai-berkshire", "bot-designer", "crm-company-enrichment", "crm-log-engagements", "find-skills", "goal",
    "idea-strategist", "linkedin-weekly", "multi-agent-app-build", "nightly-dream", "outbound-prospecting",
    "prospect-map-csv", "stock-analyst-voice", "youtube-transcripts",
    "mission-control-add-connector", "mission-control-add-panel", "mission-control-build-map",
    "mission-control-customize", "mission-control-install", "mission-control-report",
}

# Built from fragments so this file does not contain the banned strings.
MERCADO = (
    "trad" + "ing",
    "port" + "folio",
    "tick" + "er",
    "broker" + "age",
    "bol" + "sa",
    "stock" + " market",
)


def _textos(raiz: Path):
    for ruta in raiz.rglob("*"):
        if ruta.is_file() and ruta.suffix.lower() in {".md", ".txt", ".json"}:
            yield ruta, ruta.read_text(encoding="utf-8")


def _propias() -> set[str]:
    return {p.name for p in SKILLS.iterdir() if p.is_dir() and p.name != "vendor"}


def test_el_conjunto_publico_es_exacto():
    assert _propias() == PUBLICAS


def test_skills_sin_marcas_privadas():
    hallados = []
    for ruta, texto in _textos(SKILLS):
        for nombre in forbidden_words.private_names(texto):
            hallados.append(f"{ruta.relative_to(RAIZ)}: {nombre}")
    assert hallados == []


def test_el_escaner_encuentra_nombres_por_su_hash(monkeypatch):
    huella = hashlib.sha256(b"examplename").hexdigest()
    monkeypatch.setattr(forbidden_words, "PRIVATE_HASHES", frozenset({(11, huella)}))
    monkeypatch.setattr(forbidden_words, "PRIVATE_LENGTHS", [11])
    assert forbidden_words.hallazgos_en_texto("see my-ExampleName2/x", "a.md", ()) == ["a.md: examplename"]
    assert forbidden_words.hallazgos_en_texto("nothing here", "a.md", ()) == []


def test_private_hashes_come_from_the_environment():
    digest = hashlib.sha256(b"examplename").hexdigest()
    assert forbidden_words.load_private_hashes("") == frozenset()
    assert forbidden_words.load_private_hashes(f"11:{digest}, 11:{digest.upper()},") == {(11, digest)}
    for bad in ("examplename", f"x:{digest}", "11:abc"):
        with pytest.raises(SystemExit):
            forbidden_words.load_private_hashes(bad)


def test_terminos_de_mercado_solo_en_finanzas_y_catalogo():
    hallados = []
    patron = re.compile("|".join(re.escape(t) for t in MERCADO), re.I)
    for ruta, texto in _textos(SKILLS):
        rel = ruta.relative_to(RAIZ).as_posix()
        if rel.startswith((*FINANZAS, "skills/vendor/")) or rel == "skills/CATALOG.md":
            continue
        if patron.search(texto):
            hallados.append(rel)
    assert hallados == []


def test_retired_skills_are_gone():
    assert _propias().isdisjoint(RETIRADAS)


def test_catalog_files_match_the_folder():
    own = _propias()
    vendor = {"vendor/" + p.name for p in (SKILLS / "vendor").iterdir() if p.is_dir()}
    listed = json.loads((SKILLS / "catalog.json").read_text(encoding="utf-8"))["skills"]
    names = [item["name"] for item in listed]
    assert len(names) == len(set(names))
    assert {item["name"] for item in listed if item["vendored"]} | {"ai-berkshire"} == own | vendor
    table = CATALOGO.read_text(encoding="utf-8")
    assert re.findall(r"^\| \[([^\]]+)\]", table, flags=re.M) == names


def test_skill_docs_list_every_own_skill():
    text = (RAIZ / "docs" / "SKILLS.md").read_text(encoding="utf-8")
    assert [name for name in sorted(_propias()) if f"`{name}`" not in text] == []


def test_linked_skill_only_credits_the_original():
    folder = SKILLS / "ai-berkshire"
    assert [p.name for p in folder.iterdir()] == ["README.md"]
    assert "https://github.com/xbtlin/ai-berkshire" in (folder / "README.md").read_text(encoding="utf-8")


def test_panel_lists_name_and_description():
    items = {item["path"]: item for item in listar(RAIZ)}
    own = [item for item in items.values() if item["group"] == "own"]
    assert len(own) == len(_propias())
    assert all(item["name"] and item["description"] for item in items.values())
    linked = items["skills/ai-berkshire/README.md"]
    assert linked["linked"] and linked["link"] == "https://github.com/xbtlin/ai-berkshire"
    assert items["skills/nightly-dream/SKILL.md"]["name"] == "nightly-dream"


def test_frontmatter_accepts_quotes_and_folded_text():
    assert frontmatter('---\nname: "a: b"\ndescription: >\n  one\n  two\n---\nbody') == {"name": "a: b", "description": "one two"}
    assert frontmatter("no frontmatter") == {}
    assert frontmatter("---\nname: never closed") == {}


def test_skills_vendidas_tienen_licencia_y_fuente():
    vendor = SKILLS / "vendor"
    carpetas = sorted(p for p in vendor.iterdir() if p.is_dir())
    assert 15 <= len(carpetas) <= 30
    for carpeta in carpetas:
        assert (carpeta / "SKILL.md").is_file(), carpeta.name
        assert (carpeta / "SOURCE.md").is_file(), carpeta.name
        assert (carpeta / "LICENSE").is_file() or (carpeta / "LICENSE.txt").is_file(), carpeta.name
        fuente = (carpeta / "SOURCE.md").read_text(encoding="utf-8")
        assert "https://github.com/" in fuente
        assert "Licence:" in fuente
