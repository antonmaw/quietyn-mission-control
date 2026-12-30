#!/usr/bin/env bash
# Install and start Quietyn Mission Control.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

need() {
  command -v "$1" >/dev/null 2>&1
}

if ! need python3; then
  echo "Python 3 is required." >&2
  exit 1
fi

python3 - << 'PY'
import sys
if sys.version_info < (3, 10):
    raise SystemExit("Python 3.10 or newer is required.")
print("python", sys.version.split()[0])
PY

if [ ! -f config.json ]; then
  python3 -m core setup --yes
fi

python3 tools/prepare_demo.py >/dev/null
PORT="$(python3 -c "from pathlib import Path; from core.auth import load_env; from core.config import cargar_config; load_env(Path('.env')); print(cargar_config()['port'])")"

if need docker && docker compose version >/dev/null 2>&1; then
  echo "Starting with Docker Compose."
  if [ ! -d data/settings ] && mkdir -p data/settings 2>/dev/null; then
    cp config.json data/settings/config.json
  fi
  echo "Open http://127.0.0.1:${PORT}/"
  MC_PORT="$PORT" docker compose up --build
  exit 0
fi

# The server uses the standard library only, so it also runs without the virtual environment.
echo "Open http://127.0.0.1:${PORT}/"
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv || { rm -rf .venv; echo "No virtual environment here. Starting with the system Python."; exec python3 server.py; }
fi
echo "Starting with the Python virtual environment."
exec .venv/bin/python server.py
