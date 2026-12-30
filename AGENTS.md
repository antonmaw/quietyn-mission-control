# Agents

Quietyn Mission Control is a local dashboard for a team of agents. Read this file before changing the repo or reporting status.

## Run

```bash
python3 -m core doctor
python3 -m core setup --yes
python3 server.py
```

The dashboard listens on `http://127.0.0.1:8787/` unless `port` in `config.json` or `MC_PORT` says otherwise.

## Report

Post JSON to:

- `/api/report/heartbeat`
- `/api/report/task`
- `/api/report/dream`
- `/api/report/usage`
- `/api/report/idea`

See `docs/API.md` and `skills/mission-control-report/SKILL.md`.

## Skills

Mission Control skills:

- `skills/mission-control-install/SKILL.md`
- `skills/mission-control-customize/SKILL.md`
- `skills/mission-control-add-panel/SKILL.md`
- `skills/mission-control-add-connector/SKILL.md`
- `skills/mission-control-build-map/SKILL.md`
- `skills/mission-control-report/SKILL.md`

Use these too when they apply:

- `skills/nightly-dream/SKILL.md`: nightly review, shown on the maps
- `skills/prospect-map-csv/SKILL.md`: the CSV behind the conquest map

The catalog, with authors and licences, is `skills/CATALOG.md`. Install notes for Claude Code, Cursor, Grok Bot, `npx skills add`, and Codex are in `docs/SKILLS.md`.

## Rules

- Keep demo data fictional.
- Do not commit `config.json`, `.env`, `data/`, or secrets.
- Do not add real client records, personal data, or private machine paths.
