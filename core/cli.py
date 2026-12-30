"""Command line: serve, setup, doctor, demo."""
from __future__ import annotations

import argparse
import json
import sys

from core.doctor import diagnosticar
from core.server import main as servir
from core.wizard import cambiar_lugar, ejecutar_cli, lugar_directo
from tools.prepare_demo import preparar


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="mc", description="Mission Control")
    sub = parser.add_subparsers(dest="cmd")
    sub.add_parser("serve", help="run the dashboard")
    setup = sub.add_parser("setup", help="first-run wizard")
    setup.add_argument("--yes", action="store_true", help="write defaults without questions")
    setup.add_argument("--org", default="Example Harbor")
    setup.add_argument("--tipo", default="custom")
    setup.add_argument("--lang", default="en")
    setup.add_argument("--theme", default="night")
    setup.add_argument("--map", default="pixel-office")
    setup.add_argument("--panels", default="")
    setup.add_argument("--connectors", default="")
    setup.add_argument("--location", default="", help="city or address for the sky and the weather")
    lugar = sub.add_parser("location", help="change the city used for the sky and the weather")
    lugar.add_argument("place", nargs="*", help="city or address; asks when empty")
    sub.add_parser("doctor", help="diagnose the install")
    sub.add_parser("demo", help="copy fictional demo data into data/")
    args = parser.parse_args(argv)
    if args.cmd in {None, "serve"}:
        servir()
        return 0
    if args.cmd == "setup":
        if args.yes:
            respuestas = {
                "org_name": args.org,
                "org_type": args.tipo,
                "locale": args.lang,
                "theme": args.theme,
                "map": args.map,
                "panels": args.panels,
                "connectors": args.connectors,
                **(lugar_directo(args.location) if args.location else {}),
            }
            ejecutar_cli(respuestas=respuestas)
        else:
            ejecutar_cli()
        return 0
    if args.cmd == "location":
        return 0 if cambiar_lugar(" ".join(args.place)) else 1
    if args.cmd == "doctor":
        informe = diagnosticar()
        print(json.dumps(informe, ensure_ascii=False, indent=2))
        return 0 if informe["ok"] else 1
    if args.cmd == "demo":
        print(preparar())
        return 0
    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())
