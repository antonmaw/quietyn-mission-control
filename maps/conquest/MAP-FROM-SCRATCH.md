# Conquest map (territories), from scratch

One CSV becomes a campaign map. `conquest.js` draws it as SVG. `connectors/csv_feed/prospects.py` reads and checks the file. This map never writes to it. The other view of the same CSV, with real streets, is in [`maps/street/`](../street/MAP-FROM-SCRATCH.md).

## The file

The columns are fixed, in this order:

```
id,added_at,name,sector,address,phone,website,lat,lon,maps_url,status,service,price_eur,reason,notes,updated_at
```

It is looked for in this order: `connectors.prospects_csv` in `config.json` (or `MC_PROSPECTS_CSV`), `data/prospects.csv`, `demo-data/prospects.csv`. If the configured file is missing, the map says so. It does not show the demo instead.

The skill `prospect-map-csv` explains how to write the file safely.

## From status to ground

| `status` | On the map |
| --- | --- |
| `pending` | Unclaimed territory |
| `visited`, `interested` | Under siege |
| `not_interested` | Lost battle |
| `client` | Conquered ground, in `owner_color` |

Each status also has its own pattern and symbol, so the map does not depend on colour alone.

## Drawing

1. Longitude and latitude are scaled to the canvas, keeping their proportion.
2. Points that are too close are pushed apart, so every territory can be read. The map is a diagram, not a street map.
3. Each prospect gets the area closest to it (a Voronoi cell), cut by the coast.
4. The drawing is fitted to the island. The cards, the CSV warning and the bar have their own rows, so they never cover a territory. The list and the detail take space beside the map, and cover it only on narrow panels.
5. Rows without coordinates are not placed. They are in the list, with the count of how many are off the map.

## Colour

Set `"owner_color": "#rrggbb"` in `config.json`. Empty means the accent colour of the theme.

## Rebuild checklist

1. Run `python3 -m pytest -q tests/test_prospects.py` and `node tests/conquest.test.js`.
2. Open the Conquest map, choose Territories, click a territory and filter by sector.
3. Break one row on purpose. The map must report the line and keep the others.
4. Never commit real prospects. `data/` is ignored by git. `demo-data/` must stay fictional.
