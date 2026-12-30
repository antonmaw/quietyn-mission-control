# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-30

Initial public release.

### Added

- Plugin layout: `core/`, `panels/`, `connectors/`, `maps/`, `themes/`, `i18n/`, `demo-data/`.
- Fictional demo organizations and the agent reporting API.
- Dashboard shell, setup wizard, and `mc doctor`.
- Pixel office as the default map, plus the growing city, the 3D world and the conquest map, with from-scratch notes.
- Install scripts, Docker Compose, skills, and README.
- Localised bot states, title-case KPIs, routine names, language switch, and a fictional-demo badge.
- The final public skills and a skills catalog.
- Click an agent on any map to read its nightly dreams.
- Read-only skills panel.
- Real sky, live weather, and day and night, on by default. The setup asks for a city or an address.
- Projects as buildings that gain a floor with each finished milestone.
- `data/office.json`, building colours and `owner_color`, to put your own agents, projects and colours on the maps.
- Street map of the prospects CSV, at `/prospects` and as the first view of the conquest map: Satellite, Map and Vice layers, business-type icons, filters, a legend with counts, a card with the pitch, and visits you can mark and undo. The territories are still one click away.
- Fictional prospects in New York: 36 invented businesses.
- Gallery in `docs/gallery/`.
- Asset licence table, organization presets, and a local marketplace page.

### Fixed

- Running the setup again keeps the lines you added to `.env`. The port and the language now live in `config.json`, so editing them there works.
- A damaged JSON or CSV file no longer takes the dashboard down. The server names the file in its log and carries on.
- `install.sh` and `install.ps1` start without a virtual environment when Python cannot create one, and print the port you really use. Docker Compose follows `MC_PORT`.
- The first start no longer copies the demo over a `data/` folder that holds only your own `prospects.csv`.
- The dashboard no longer runs off the side of a phone screen.
