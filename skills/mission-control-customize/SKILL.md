---
name: mission-control-customize
description: Customize organization, theme, language, panels, and map. Use when the user wants to change the organization name, language, theme, enabled panels, or the active map in Quietyn Mission Control.
---

# Customize Quietyn Mission Control

Edit `config.json`, or run the wizard again.

| Key | Values |
| --- | --- |
| `org_name` | Display name |
| `org_type` | `bakery`, `agency`, `logistics`, `ngo`, `founder`, `custom` |
| `locale` | `en` or `es` |
| `theme` | `night`, `day`, `harbor` |
| `map` | `pixel-office` (default), `city-build`, `world-3d`, `conquest` |
| `owner_color` | `#rrggbb` for conquered ground on the conquest map |
| `location`, `timezone` | Place for the sky, the weather and the clocks. Set both with `python3 -m core location "City or address"` |
| `weather` | `{"enabled": true}`. On by default |
| `panels` | English ids from `panels/`, such as `usage` and `dreams` |

Older Spanish ids still load and are rewritten to these names.

Themes are CSS files in `themes/`. Strings are in `i18n/en.json` and `i18n/es.json`.

To put the user's agents, projects and colours on the maps, use the `mission-control-build-map` skill.

Restart is not required for a file edit if you reload the page after saving `config.json`. The server reads config on each request.

See `docs/CONFIG.md`, `docs/THEMES.md`, and `docs/PANELS.md`.
