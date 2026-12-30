# Contributing

Issues and pull requests are welcome. Keep real operational data, personal data, and credentials out of issues, commits, and screenshots. Use the fictional demo data instead. To report a vulnerability, follow [`SECURITY.md`](SECURITY.md).

## Setup

```bash
python3 -m pip install -r requirements-dev.txt
python3 tools/prepare_demo.py
python3 server.py
```

Open `http://127.0.0.1:8787/`.

## Tests

```bash
python3 tools/lint.py
python3 -m pytest -q
for test in tests/*.test.js; do node "$test"; done
python3 tests/smoke_boot.py
python3 tools/forbidden_words.py
```

## Commits

Use conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`.

Keep each commit focused on one change. Do not commit `data/`, `config.json`, `.env`, logs, or real credentials.

## Adding a panel or a map

See `docs/ADD-PANEL.md` and `docs/ADD-MAP.md`.
