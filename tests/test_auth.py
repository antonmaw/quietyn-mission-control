"""Report and setup endpoints stay closed without the token."""
from __future__ import annotations

import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from core.auth import authorized, bind_host, ensure_report_token

RAIZ = Path(__file__).resolve().parents[1]


def _port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _root(tmp_path: Path, with_config: bool) -> Path:
    root = tmp_path / "root"
    root.mkdir()
    for name in (
        "web", "maps", "panels", "themes", "i18n", "docs", "skills",
        "demo-data", "core", "connectors", "tools",
    ):
        (root / name).symlink_to(RAIZ / name)
    for name in ("config.example.json", "server.py"):
        shutil.copy(RAIZ / name, root / name)
    if with_config:
        shutil.copy(RAIZ / "config.example.json", root / "config.json")
    return root


def _start(root: Path, token: str | None):
    port = _port()
    env = os.environ.copy()
    env["MC_ROOT"] = str(root)
    env["MC_PORT"] = str(port)
    env["MC_HOST"] = "127.0.0.1"
    env["MC_DEMO"] = "1"
    env["MC_DATA_DIR"] = str(root / "data")
    env.pop("MC_REPORT_TOKEN", None)
    if token is not None:
        env["MC_REPORT_TOKEN"] = token
    proc = subprocess.Popen([sys.executable, str(root / "server.py")], cwd=root, env=env)
    url = f"http://127.0.0.1:{port}"
    last = None
    for _ in range(40):
        try:
            with urllib.request.urlopen(url + "/api/health", timeout=1) as resp:
                if json.loads(resp.read().decode("utf-8")).get("ok"):
                    return proc, url
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(0.15)
    proc.kill()
    raise AssertionError(f"server did not start: {last}")


def _call(url: str, path: str, method="GET", body=None, token=None):
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=2) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        payload = exc.read().decode("utf-8")
        try:
            parsed = json.loads(payload)
        except json.JSONDecodeError:
            parsed = {"error": payload}
        return exc.code, parsed


def test_empty_token_never_authorizes(monkeypatch):
    monkeypatch.delenv("MC_REPORT_TOKEN", raising=False)
    assert authorized({"Authorization": "Bearer anything"}) is False
    assert bind_host({}) == "127.0.0.1"
    assert bind_host({"MC_HOST": "0.0.0.0"}) == "0.0.0.0"


def test_missing_token_is_generated(tmp_path, monkeypatch):
    monkeypatch.delenv("MC_REPORT_TOKEN", raising=False)
    token = ensure_report_token(tmp_path)
    assert len(token) >= 16
    assert "MC_REPORT_TOKEN=" + token in (tmp_path / ".env").read_text(encoding="utf-8")


def test_reports_require_token(tmp_path):
    root = _root(tmp_path, with_config=True)
    proc, url = _start(root, "secret-token")
    try:
        code, _ = _call(url, "/api/reports")
        assert code == 401
        code, _ = _call(url, "/api/report/heartbeat", "POST", {"agent": "Ideas", "status": "work"})
        assert code == 401
        code, body = _call(url, "/api/report/heartbeat", "POST", {"agent": "Ideas", "status": "work"}, "secret-token")
        assert code == 200 and body["ok"] is True
        code, body = _call(url, "/api/reports", token="secret-token")
        assert code == 200 and "heartbeats" in body
    finally:
        proc.terminate()
        proc.wait(timeout=3)


def test_generated_token_closes_reports(tmp_path):
    root = _root(tmp_path, with_config=False)
    proc, url = _start(root, None)
    try:
        code, _ = _call(url, "/api/reports")
        assert code == 401
        token = ""
        for line in (root / ".env").read_text(encoding="utf-8").splitlines():
            if line.startswith("MC_REPORT_TOKEN="):
                token = line.split("=", 1)[1]
        assert token
        code, body = _call(url, "/api/reports", token=token)
        assert code == 200 and "heartbeats" in body
    finally:
        proc.terminate()
        proc.wait(timeout=3)


def test_setup_open_only_before_config(tmp_path):
    root = _root(tmp_path, with_config=False)
    proc, url = _start(root, "secret-token")
    try:
        code, body = _call(url, "/api/setup", "POST", {"org_name": "Example Harbor", "locale": "en"})
        assert code == 200 and body["ok"] is True
        code, _ = _call(url, "/api/setup", "POST", {"org_name": "Example Harbor", "locale": "en"})
        assert code == 401
        code, body = _call(
            url, "/api/setup", "POST",
            {"org_name": "Example Harbor", "locale": "en"},
            "secret-token",
        )
        assert code == 200 and body["ok"] is True
    finally:
        proc.terminate()
        proc.wait(timeout=3)
