---
name: mission-control-install
description: Install and run Quietyn Mission Control. Use when the user wants to install, start, or repair Quietyn Mission Control, including the setup wizard, Docker, or the Python fallback.

---

# Install Quietyn Mission Control

Work from the repository root.

## Check the machine

```bash
python3 -m core doctor
```

Python 3.10 or newer is required. Docker is optional.

## First run

Interactive wizard:

```bash
python3 -m core setup
```

Non-interactive defaults:

```bash
python3 -m core setup --yes --org "Example Harbor" --tipo custom --lang en --theme night --map pixel-office
```

With `--yes` the wizard does not ask for the place. Ask the user for their city and set it, so the sky, the night and the weather are theirs:

```bash
python3 -m core location "Lisbon"
```

The wizard writes `config.json` and `.env`. Both are gitignored.

Web onboarding: start the server, then open `/onboarding.html`.

## Start

Docker:

```bash
docker compose up
```

Python:

```bash
python3 tools/prepare_demo.py
python3 server.py
```

Open `http://127.0.0.1:8787/`.

## If it fails

Run `python3 -m core doctor` again. See `docs/INSTALL.md` and `docs/TROUBLESHOOTING.md`.
