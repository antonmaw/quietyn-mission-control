# Install, upgrade, and uninstall

## Pinned release

Clone the tag, verify the checksum of the installer, then run it. Replace `v0.1.0` with the release you want. If that tag does not exist yet, use the local checkout below.

```bash
git clone --branch v0.1.0 --depth 1 https://github.com/antonmaw/quietyn-mission-control mission-control
cd mission-control
sha256sum -c install.sh.sha256
bash install.sh
```

On macOS, use `shasum -a 256 -c install.sh.sha256`.

Windows PowerShell:

```powershell
git clone --branch v0.1.0 --depth 1 https://github.com/antonmaw/quietyn-mission-control mission-control
Set-Location mission-control
$expected = (Get-Content install.ps1.sha256).Split()[0]
$actual = (Get-FileHash install.ps1 -Algorithm SHA256).Hash.ToLower()
if ($actual -ne $expected) { throw "install.ps1 checksum mismatch" }
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

The checksum files ship beside the scripts: `install.sh.sha256` and `install.ps1.sha256`.

## Local checkout

```bash
bash install.sh
```

The installer checks Python 3.10+, then uses Docker Compose when Docker is available. Otherwise it creates `.venv` and starts the Python server. If Python cannot create a virtual environment, it starts with the system Python: the server only needs the standard library.

## Docker

```bash
docker compose up
```

The container starts just long enough to make the mounted `data/` directory writable, then runs the server as the unprivileged `mc` user.

On Linux, that user owns `data/` from then on. To edit or delete those files from outside the container, use `sudo`, for example `sudo nano data/prospects.csv`.

To use another port on your computer, set `MC_PORT` in `.env` or in front of the command: `MC_PORT=9000 docker compose up`.

The container keeps its own settings in `data/settings/`, so they survive a rebuild. `install.sh` copies your `config.json` there the first time. After that, change them in `/onboarding.html` or inside the container:

```bash
docker compose exec -u mc mission-control python -m core location "Lisbon"
```

If the folder has a `.env` with `MC_REPORT_TOKEN`, the container uses that token. Otherwise it writes its own:

```bash
docker compose exec mission-control cat .env
```

Only `data/` is mounted. Put nightly dreams in `data/dreams/` and prospects in `data/prospects.csv`.

## Python

```bash
python3 -m core setup --yes
python3 server.py
```

Open `http://127.0.0.1:8787/`.

## Wizard

```bash
python3 -m core setup
```

Or open `/onboarding.html`. Both write `config.json` and `.env`, and both ask for your city or address. `install.sh` and `setup --yes` do not ask, so set the place afterwards:

```bash
python3 -m core location "Lisbon"
```

## Doctor

```bash
python3 -m core doctor
# or
python3 bin/mc doctor
```

## Upgrade

```bash
git pull
python3 -m core doctor
```

With Docker:

```bash
git pull
docker compose up --build
```

Keep `config.json`, `.env`, and `data/`. They are not overwritten by a pull.

## Uninstall

Stop the server, then remove the checkout. To keep nothing:

```bash
docker compose down
rm -rf .venv data config.json .env
```

After using Docker on Linux, removing `data/` needs `sudo`.

This does not delete the repository clone unless you remove that directory yourself.
