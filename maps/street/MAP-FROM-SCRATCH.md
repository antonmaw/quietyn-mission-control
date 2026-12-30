# Street map, from scratch

The prospects CSV as pins on real streets. It is the page `/prospects`, and the first view of the Conquest map, which shows the same page in a frame. The other view is in [`maps/conquest/`](../conquest/MAP-FROM-SCRATCH.md).

How to use it, with the layers, the pitch notes and the visits, is in [docs/MAPS.md](../../docs/MAPS.md#the-two-conquest-maps).

## Files

| File | What it does |
| --- | --- |
| `web/prospects.html` | The page |
| `street.js` | Map, layers, pins, legend, filters, refresh |
| `card.js` | The card, and the table of statuses with their colours |
| `icons.js` | The 15 business types: the drawing, and the words of `sector` that choose it |
| `vice-style.json` | The MapLibre style of the Vice layer |
| `maplibre-global.mjs` | Gives MapLibre, which is a module, the global name its Leaflet plug-in needs |
| `vendor/` | Leaflet, MapLibre GL JS and MapLibre GL Leaflet, each with its licence |
| `core/prospects_map.py` | `GET /prospects/data` and `POST /prospects/visit` |
| `connectors/csv_feed/` | `prospects.py` reads the CSV, `pitch.py` the notes, `visits.py` marks and undoes visits |

## Rules that keep it safe

1. Everything from the CSV and the JSON files is written with `textContent`. The only HTML is the icons, which are our own.
2. A link opens only if it starts with `https://`.
3. The server decides the paths from the config. The browser sends an id and an action, nothing else.
4. A visit changes two cells of the file, `status` and `updated_at`. Before saving, the server compares every other cell with the original.
5. No tile needs a key. The credit of each source stays visible on the map.

## Details worth keeping

- MapLibre is 1.6 MB, so it loads only with the Vice layer. It needs WebGL 2. Without it, the satellite takes its place.
- The data is read again every 30 seconds, but not in a hidden tab. While a card is open the new data waits, so the card does not change under your eyes.
- `/prospects#P0001` opens that card at street level.
- `sector` is matched in English and Spanish. The first rule that matches wins, so the specific ones go first. If no rule matches, the name is tried, and then the pin is a plain marker.

## Rebuild checklist

1. Run `python3 -m pytest -q tests/test_street_map.py` and `node tests/street.test.js`.
2. Open `/prospects` and try the three layers, both filters and a card.
3. Mark a visit and undo it. Compare `data/prospects.csv` with its `.bak-` copy: only two cells of one row may change.
4. Open it at 390 px wide. The card must not run off the screen.
5. Never commit real prospects. `data/` is ignored by git. `demo-data/` must stay fictional.
