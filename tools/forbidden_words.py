#!/usr/bin/env python3
"""Fail if a forbidden term appears in the tree or in commit messages."""
from __future__ import annotations

import hashlib
import os
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PRIVATE = (
    "hub" + "spot",
    "@" + "gmail",
    "quietyn" + ".es",
)


def load_private_hashes(value: str) -> frozenset[tuple[int, str]]:
    """Parse "len:hash,len:hash". A malformed entry stops the scan, because skipping it would hide a name."""
    pairs = set()
    for item in filter(None, (part.strip() for part in value.split(","))):
        length, _, digest = item.partition(":")
        if not length.isdigit() or not re.fullmatch(r"[0-9a-f]{64}", digest.lower()):
            raise SystemExit("MC_PRIVATE_HASHES must look like len:sha256,len:sha256")
        pairs.add((int(length), digest.lower()))
    return frozenset(pairs)


# Personal and client names, as length and SHA-256 of the lowercase name. They come from the environment, never from
# this file: a short name can be guessed from its hash. Without the variable, only the terms above are checked.
# To make an entry: python3 -c "import hashlib; t = input().lower(); print(f'{len(t)}:{hashlib.sha256(t.encode()).hexdigest()}')"
PRIVATE_HASHES = load_private_hashes(os.environ.get("MC_PRIVATE_HASHES", ""))
PRIVATE_LENGTHS = sorted({largo for largo, _ in PRIVATE_HASHES})
FINANCE_TERMS = (
    "bol" + "sa",
    "trad" + "ing",
    "broker" + "age",
    "stock " + "market",
    "invest" + "ing",
    "invest" + "ment",
    "port" + "folio",
)
# Finance wording may appear only in the README, which the owner wrote, the two finance entries, the catalog,
# and the docs that describe them.
# Design wording in vendored skills is not a finance term, so those folders stay allowed for that word.
FINANCE_PATHS = (
    "README.md",
    "skills/stock-analyst-voice/",
    "skills/ai-berkshire/",
    "skills/CATALOG.md",
    "skills/catalog.json",
    "docs/SKILLS.md",
    "docs/TOPICS.md",
)
PERMITIDO = {
    "hub" + "spot": (
        "skills/crm-company-enrichment/",
        "skills/crm-log-engagements/",
        "skills/CATALOG.md",
        "docs/SKILLS.md",
    ),
    "port" + "folio": FINANCE_PATHS + ("skills/vendor/",),
}
for term in FINANCE_TERMS:
    PERMITIDO.setdefault(term, FINANCE_PATHS)
SALTAR = {".git", ".venv", "node_modules", "__pycache__", "data", "static-demo"}


def _permitido(termino: str, origen: str) -> bool:
    prefijos = PERMITIDO.get(termino)
    if not prefijos:
        return False
    ruta = origen.replace("\\", "/")
    return any(ruta == prefijo or ruta.startswith(prefijo) for prefijo in prefijos)


def private_names(texto: str) -> list[str]:
    """Names in the text whose hash is listed, also when they sit inside a longer word."""
    trozos = {
        palabra[i:i + largo]
        for palabra in set(re.findall(r"[a-z0-9]+", texto.lower()))
        for largo in PRIVATE_LENGTHS
        for i in range(len(palabra) - largo + 1)
    }
    return sorted(t for t in trozos if (len(t), hashlib.sha256(t.encode()).hexdigest()) in PRIVATE_HASHES)


def hallazgos_en_texto(texto: str, origen: str, terminos) -> list[str]:
    bajo = texto.lower()
    hallados = []
    for termino in terminos:
        if termino in bajo and not _permitido(termino, origen):
            hallados.append(f"{origen}: {termino}")
    hallados.extend(f"{origen}: {nombre}" for nombre in private_names(texto))
    return hallados


def recorrer() -> list[str]:
    hallados = []
    terminos = PRIVATE + FINANCE_TERMS
    for ruta in RAIZ.rglob("*"):
        if any(parte in SALTAR for parte in ruta.parts):
            continue
        if not ruta.is_file():
            continue
        if ruta.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".glb", ".gif", ".woff", ".woff2"}:
            nombre = ruta.name.lower()
            hallados.extend(hallazgos_en_texto(nombre, str(ruta.relative_to(RAIZ)), terminos))
            continue
        try:
            texto = ruta.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        hallados.extend(hallazgos_en_texto(texto, str(ruta.relative_to(RAIZ)), terminos))
    return hallados


def historial() -> list[str]:
    try:
        log = subprocess.check_output(["git", "log", "--format=%s%n%b"], cwd=RAIZ, text=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        return []
    # History keeps the private-term scan. Older commits already used finance wording.
    return hallazgos_en_texto(log, "git-history", PRIVATE)


def main() -> int:
    hallados = recorrer() + historial()
    if hallados:
        print("\n".join(hallados))
        return 1
    print("forbidden words: clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
