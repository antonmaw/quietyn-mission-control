# Connectors

Each connector lives in `connectors/<id>/` and exposes `CONNECTOR.leer(config, respaldo)`.

| Id | Source |
| --- | --- |
| `github` | Repository metadata when `GITHUB_TOKEN` and repo names are set |
| `json_feed` | A local JSON file, including a file written by a webhook receiver |
| `csv_feed` | A CSV of routines or contacts, and the prospects CSV of the two conquest maps, with its optional `pitch.json`. See [MAPS.md](MAPS.md#the-two-conquest-maps) |
| `agents` | A JSON roster of agents and routines |

If a connector cannot read its source, the fictional demo data stays in place.
