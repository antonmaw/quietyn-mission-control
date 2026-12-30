# Agent reporting API

Any agent platform can report status with JSON over HTTP. The dashboard reads those reports on the next refresh, except tasks: see [Task](#task).

Base URL for a local install: `http://127.0.0.1:8787`

Send `Authorization: Bearer <token>` with the `MC_REPORT_TOKEN` from `.env`. The first start writes a random token if none is set. An empty token does not authorize a request.

## Heartbeat

```bash
curl -s http://127.0.0.1:8787/api/report/heartbeat \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Bakery · Orders","status":"work","task":"Confirming orders"}'
```

`status` may be `work`, `wait`, `charge`, or `sleep`.

## Task

```bash
curl -s http://127.0.0.1:8787/api/report/task \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Workshop · Code","title":"Panel patch","state":"doing"}'
```

Task reports are stored, and `GET /api/reports` returns them. The dashboard does not draw them yet. To show what an agent is doing now, send `task` in its heartbeat.

## Dream

```bash
curl -s http://127.0.0.1:8787/api/report/dream \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Coordination","summary":"Close the demo loose end","pending":[{"text":"Review the panel","state":"open"}]}'
```

`POST /api/report/sueno` is accepted as the same dream report.

Clicking an agent on a map shows its recent nights. All fields but `agent` are optional:

| Field | Shape |
| --- | --- |
| `date` | `YYYY-MM-DD`. If missing, the day the report arrived |
| `summary` | Text |
| `open_items` or `pending` | List of text, or `{"text", "due", "status"}` |
| `loose_ends` or `loose` | List of text, or `{"text", "type", "link"}` |
| `lessons`, `questions`, `reflections` | List of text |

The `nightly-dream` skill does not need the API. It appends one JSON line per night, with these same fields, to `dreams/<agent>.jsonl`. The dashboard reads that folder and `data/dreams/`. To use another one, set `connectors.dreams_dir` or `MC_DREAMS_DIR`. For the same agent and date, a report sent to the API wins over the file.

## Usage

```bash
curl -s http://127.0.0.1:8787/api/report/usage \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Route · Plan","label":"Weekly usage","value":"44%","bar":44}'
```

## Idea

```bash
curl -s http://127.0.0.1:8787/api/report/idea \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Ideas","title":"Shift panel"}'
```

## Read reports

```bash
curl -s http://127.0.0.1:8787/api/reports \
  -H 'Authorization: Bearer <token>'
curl -s http://127.0.0.1:8787/api/data
```

`GET /api/reports` returns 401 without the token.

## Weather and place

`GET /api/weather` returns the current weather at the configured place, or `{"ok": false}` with a `reason`. It asks Open-Meteo at most every 15 minutes.

`POST /api/geocode` with `{"query": "Lisbon"}` returns up to five places to confirm. It follows the same rule as the setup below. It stores nothing.

## Prospects

The page `/prospects` uses these two. They take no token, because they serve that page.

`GET /prospects/data` returns the rows of the prospects CSV with their `pitch` and `visit`, the errors found in the file, and `can_mark_visits`. The file is chosen in the config, never in the request.

`POST /prospects/visit` with `{"id": "P0001", "action": "mark"}` sets that row to `visited`. `"undo"` returns to the status it had before. It accepts nothing but those two keys, in JSON of up to 512 bytes, and only from a page of this same server (the `Origin` header). It writes only `data/prospects.csv` and `data/visits.json`.

| Code | Meaning |
| --- | --- |
| 400, 413, 415 | The request is not valid, is too long, or is not JSON |
| 403 | It comes from another site, or has no `Origin` |
| 404 | No row has that id |
| 409 | The status changed in the meantime, the id is repeated, or the CSV in use is not `data/prospects.csv` |
| 500 | A file is damaged or could not be saved. Nothing was changed |

## Setup

`POST /api/setup` is allowed on the first run, when `config.json` does not exist. After that it needs the same bearer token.

Reports are stored in `data/reports.json`, which is not committed.
