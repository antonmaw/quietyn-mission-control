# Install and start Quietyn Mission Control on Windows.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { $python = Get-Command python3 -ErrorAction SilentlyContinue }
if (-not $python) { throw "Python 3 is required." }

& $python.Source -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)"
if ($LASTEXITCODE -ne 0) { throw "Python 3.10 or newer is required." }

if (-not (Test-Path "config.json")) {
  & $python.Source -m core setup --yes
}
& $python.Source tools/prepare_demo.py | Out-Null
$port = & $python.Source -c "from pathlib import Path; from core.auth import load_env; from core.config import cargar_config; load_env(Path('.env')); print(cargar_config()['port'])"

$docker = Get-Command docker -ErrorAction SilentlyContinue
if ($docker) {
  docker compose version | Out-Null
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Starting with Docker Compose."
    if (-not (Test-Path "data/settings")) {
      New-Item -ItemType Directory -Path "data/settings" | Out-Null
      Copy-Item config.json data/settings/config.json
    }
    Write-Host "Open http://127.0.0.1:$port/"
    $env:MC_PORT = "$port"
    docker compose up --build
    exit 0
  }
}

Write-Host "Open http://127.0.0.1:$port/"
if (-not (Test-Path ".venv/Scripts/python.exe")) {
  & $python.Source -m venv .venv
  if ($LASTEXITCODE -ne 0) {
    if (Test-Path ".venv") { Remove-Item -Recurse -Force ".venv" }
    Write-Host "No virtual environment here. Starting with the system Python."
    & $python.Source server.py
    exit $LASTEXITCODE
  }
}
Write-Host "Starting with the Python virtual environment."
& .\.venv\Scripts\python.exe server.py
