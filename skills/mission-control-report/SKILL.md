---
name: mission-control-report
description: Report agent heartbeat, tasks, dreams, usage, and ideas. Use when an agent needs to send heartbeat, task, dream, usage, or idea reports to Quietyn Mission Control.
---

# Report to Mission Control

Default URL: `http://127.0.0.1:8787`

Send `Authorization: Bearer <token>` with the `MC_REPORT_TOKEN` from `.env`.

```bash
curl -s http://127.0.0.1:8787/api/report/heartbeat \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"agent":"Coordination","status":"work","task":"Day route"}'
```

Other endpoints:

- `POST /api/report/task` (stored and returned by `GET /api/reports`, not drawn on the dashboard yet)
- `POST /api/report/dream` or `POST /api/report/sueno`
- `POST /api/report/usage`
- `POST /api/report/idea`

Every body needs `agent`. Full examples are in `docs/API.md`.

Read the result with `curl -s http://127.0.0.1:8787/api/data`.
