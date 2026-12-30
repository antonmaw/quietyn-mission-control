"""Load .env and require a report token. An empty token never opens the API."""
from __future__ import annotations

import hmac
import os
import secrets
from pathlib import Path


def load_env(path: Path) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key and key not in os.environ:
            os.environ[key] = value.strip()


def _read_env_value(path: Path, key: str) -> str:
    if not path.is_file():
        return ""
    prefix = key + "="
    for raw in path.read_text(encoding="utf-8").splitlines():
        if raw.startswith(prefix):
            return raw[len(prefix):].strip()
    return ""


def _write_env_value(path: Path, key: str, value: str) -> None:
    lines = path.read_text(encoding="utf-8").splitlines() if path.is_file() else []
    prefix = key + "="
    replaced = False
    out = []
    for line in lines:
        if line.startswith(prefix):
            out.append(prefix + value)
            replaced = True
        else:
            out.append(line)
    if not replaced:
        if out and out[-1] != "":
            out.append("")
        out.append(prefix + value)
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


def ensure_report_token(root: Path) -> str:
    current = (os.environ.get("MC_REPORT_TOKEN") or "").strip()
    if current:
        return current
    env_path = Path(root) / ".env"
    stored = _read_env_value(env_path, "MC_REPORT_TOKEN")
    if stored:
        os.environ["MC_REPORT_TOKEN"] = stored
        return stored
    token = secrets.token_urlsafe(32)
    _write_env_value(env_path, "MC_REPORT_TOKEN", token)
    os.environ["MC_REPORT_TOKEN"] = token
    return token


def bind_host(environ=None) -> str:
    env = os.environ if environ is None else environ
    host = (env.get("MC_HOST") or "").strip()
    return host or "127.0.0.1"


def authorized(headers) -> bool:
    expected = (os.environ.get("MC_REPORT_TOKEN") or "").strip()
    if not expected:
        return False
    received = headers.get("Authorization") or ""
    prefix = "Bearer "
    if not received.startswith(prefix):
        return False
    token = received[len(prefix):]
    if len(token) != len(expected):
        return False
    return hmac.compare_digest(token, expected)
