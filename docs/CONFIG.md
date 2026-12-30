# Configuration reference

`config.example.json` is the committed template. The wizard writes `config.json`, which is gitignored.

Public ids are English. Older Spanish ids still load and are rewritten to the English name.

| Key | Meaning |
| --- | --- |
| `host`, `port` | Bind address. Default `127.0.0.1:8787`. `MC_HOST` overrides the host. A `0.0.0.0` value in `config.json` is ignored unless `MC_HOST` is set. |
| `locale` | `en` or `es`. |
| `theme` | `night`, `day`, or `harbor`. Older values `noche`, `dia`, and `puerto` still load. |
| `map` | The map that opens first. `pixel-office` (default), `city-build`, `world-3d` or `conquest`. `legacy` still works. `conquest` opens on the street map, with a switch to the territories. |
| `owner_color` | `#rrggbb`. Colour of conquered ground on the territory map. Empty: the theme's accent. |
| `org_name`, `org_type` | Display name, and one of `bakery`, `agency`, `logistics`, `ngo`, `founder`, `custom`. |
| `panels` | Panel ids: `links`, `projects`, `usage`, `routines`, `bots`, `alerts`, `agents`, `waiting`, `done`, `parked`, `repos`, `pipeline`, `social`, `journal`, `automations`, `chats`, `watcher`, `contacts`, `dreams`, `skills`, `todo`, `ideas`. |
| `demo_dir` | Fictional dataset. Default `demo-data`. |
| `data_dir` | Runtime data. Default `data`. |
| `connectors` | Optional paths and GitHub repo names. See [CONNECTORS.md](CONNECTORS.md). |
| `location` | `name`, `lat` and `lon`. Used for the sun, the moon and the weather. |
| `timezone` | IANA name, such as `Europe/Lisbon`. Used for the clocks. |
| `weather` | `{"enabled": true, "provider": "open-meteo"}`. On by default, also when the key is missing. |

Panel folders use the English ids. Each manifest `source` points at the demo data section of the same name.

Environment overrides are listed in `.env.example`. They win over `config.json`.

## Place, sky and weather

The real sky, day and night, live weather and the growing city are on in every install. Until you set a place, they follow a sample one and the dashboard says so.

Three ways to set it:

```bash
python3 -m core location "Lisbon"
python3 -m core setup
```

Or the "Where are you?" step in `/onboarding.html`. You can write a city or a full address. The wizard shows the place it found, and you confirm it.

| Step | What happens |
| --- | --- |
| City | Asked to Open-Meteo geocoding. No key |
| Address | Asked to Nominatim (OpenStreetMap), at most one request per second |
| Address not found | Only its city part is tried |
| Nothing found, or offline | You enter latitude and longitude. The browser's time zone is filled in |

What leaves your computer: the text you write, once, when you press the button. After that, only the coordinates, to ask for the weather.

What is stored, in `config.json`: `lat`, `lon`, `timezone` and the name to show. A place found by the geocoder is rounded to two decimals, about one kilometre, and its name is the city, never the street.

To turn the weather off, set `"weather": {"enabled": false}`. The sun, the moon and the night keep working without a connection.

You can also write the keys by hand:

```json
{
  "location": { "name": "Lisbon", "lat": 38.72, "lon": -9.14 },
  "timezone": "Europe/Lisbon"
}
```

## Organization presets

`demo-data/presets.json` lists six fictional starting points: bakery and retail, agency, logistics, NGO, solo founder, and custom. Each preset names a theme and a panel set, and starts on the pixel office. The setup wizard applies the preset when you pick its card, then lets you change the theme, map, and panels. The preview shows the selected map and theme.

The header language switch stores `mc-locale` in the browser. The default language is English. The theme switch stores `mc-theme-mode`. The default theme mode is Night.
