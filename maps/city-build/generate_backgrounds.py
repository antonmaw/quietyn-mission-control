#!/usr/bin/env python3
"""Placeholder generator: mark the building plot on the city paintings with plain rectangles.

The construction phases that ship in img/ were painted, and this script cannot make them again. By default it writes over
them, so pass --out with another folder. It only reads and writes image files. It does not call a network service.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

AQUI = Path(__file__).resolve().parent
IMG = AQUI / "img"


def fase(base: Image.Image, nivel: int) -> Image.Image:
    out = base.convert("RGB").copy()
    draw = ImageDraw.Draw(out, "RGBA")
    # Plot of the new bakery, in the 2560x1440 painting.
    caja = (1120, 380, 1440, 620)
    if nivel <= 0:
        draw.rectangle(caja, fill=(92, 110, 78, 180))
    elif nivel < 9:
        draw.rectangle(caja, outline=(217, 130, 43, 220), width=6)
        draw.rectangle((1180, 430, 1380, 600), fill=(120, 116, 104, 160))
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description="Draw placeholder construction backgrounds. By default this writes over the painted ones: use --out")
    parser.add_argument("--img", type=Path, default=IMG)
    parser.add_argument("--out", type=Path, default=IMG)
    args = parser.parse_args()
    dia = Image.open(args.img / "city-daytime.webp")
    noche = Image.open(args.img / "city-night-lights-off.webp")
    args.out.mkdir(parents=True, exist_ok=True)
    for nivel in (0, 5, 9):
        fase(dia, nivel).save(args.out / f"city-build-phase{nivel}-day.webp", "WEBP", quality=90)
        fase(noche, nivel).save(args.out / f"city-build-phase{nivel}-night.webp", "WEBP", quality=90)
    print(args.out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
