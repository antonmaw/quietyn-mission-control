---
name: mission-control-add-connector
description: Add a data connector. Use when the user wants to connect GitHub, a JSON or webhook feed, a CSV file, or an agents roster to Quietyn Mission Control.
---

# Add a connector

Existing connectors:

- `connectors/github`
- `connectors/json_feed`
- `connectors/csv_feed`
- `connectors/agents`

Each folder has `manifest.json` and `connector.py`. The module exposes `CONNECTOR` with `leer(config, respaldo)`. If the source is missing, return `respaldo`.

To add one:

1. Create `connectors/<id>/manifest.json` and `connector.py`.
2. Call it from `core/data.py` only if the dashboard should merge that source.
3. Add the path or token name to `config.example.json` and `.env.example`.
4. Add a unit test that covers the fallback.

See `docs/CONNECTORS.md`.
