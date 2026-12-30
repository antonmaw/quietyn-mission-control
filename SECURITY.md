# Security policy

## Supported versions

Security fixes go to the latest version on the `main` branch. Update to it before you report a problem.

## Reporting a vulnerability

Please report vulnerabilities through GitHub private vulnerability reporting:

1. Open the **Security** tab of this repository on GitHub.
2. Choose **Report a vulnerability**.
3. Describe the problem, the steps to reproduce it, the version or commit, and the impact you expect.

Only the maintainers can see the report. Do not open a public issue, discussion, or pull request for a vulnerability, a leaked secret, or an access-control bug. Leave real tokens and personal data out of the report.

The maintainers will reply in the private report, work on the fix there, and publish an advisory when one is needed. Please keep the details private until the fix is available.

## What this project stores

- Demo data is fictional.
- Runtime files under `data/`, `config.json`, and `.env` stay on the machine that runs the server.
- `MC_REPORT_TOKEN` is read from the environment. The first start writes a random token if none is set. An empty token does not authorize a request.

## Hardening notes

- The default bind address is `127.0.0.1`. Set `MC_HOST` only when you mean to listen elsewhere. Docker Compose sets `MC_HOST=0.0.0.0` inside the container and publishes `127.0.0.1:8787` on the host.
- `GET /api/reports` and `POST /api/report/*` require the report token. `POST /api/setup` is open only on the first run, before `config.json` exists. After that it needs the same token.
- `POST /prospects/visit` takes no token. It accepts only JSON sent by a page of this same server, with a prospect id and an action, and writes only `data/prospects.csv` and `data/visits.json`. If you set `MC_HOST`, anyone who can open the dashboard can also read the prospects and mark visits.
- The street map asks OpenFreeMap or Esri for map tiles, from the browser. They receive the IP address and the area on screen, never the prospects.
- Document serving is limited to files listed in the demo or data whitelist.
- The server uses the Python standard library and does not execute uploaded code.
