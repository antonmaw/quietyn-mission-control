# Maps

| Id | Map | Folder |
| --- | --- | --- |
| `pixel-office` | Pixel office. The default in every install | `maps/pixel-office/` |
| `city-build` | Growing city. One building per project | `maps/city-build/` |
| `world-3d` | 3D world with the same projects and agents | `maps/world-3d/` |
| `conquest` | Conquest map, from the prospects CSV. Two views: street map (the one that opens first) and territories | `maps/street/`, `maps/conquest/` |
| `legacy` | Older painted city. Config option only | `maps/legacy/` |

`"map"` in `config.json` chooses the one that opens first. The header switches between them, except the legacy one.

The city and the 3D world are resources. The skill `skills/mission-control-build-map/SKILL.md` uses them to build your map, with your agents, your projects and your colours.

## Your own data

| File in `data/` | What it sets |
| --- | --- |
| `bots.json` | Agents, their project and their colour |
| `city.json` | Projects, milestones and building colours |
| `office.json` | Optional. Zone and room names, zone colours and desks in the office |
| `prospects.csv` | Prospects of the street map and of the territory map |
| `pitch.json` | Optional. Pitch notes for the cards of the street map |
| `visits.json` | Written by the street map when you mark a visit. You do not need to create it |

Delete `data/.demo` once `data/` holds your own data. While it is there, the dashboard shows the fictional badge and `tools/prepare_demo.py` can copy the demo over your files.

## The two conquest maps

Both read the same prospects CSV, with the same 16 columns in the same order:

```
id,added_at,name,sector,address,phone,website,lat,lon,maps_url,status,service,price_eur,reason,notes,updated_at
```

| | Street map | Territory map |
| --- | --- | --- |
| Where | Conquest, "Street map", or `/prospects` | Conquest, "Territories" |
| Drawing | Pins on real streets | One territory for each prospect, as a diagram |
| `lat`, `lon` | The exact place of the pin | The relative position of the territory |
| `status` | Colour of the pin | Kind of ground |
| `sector` | Icon and filter | Filter |
| `name` | Title of the card. "Name (Legal name)" puts the legal name on its own line | Label, without the legal name |
| Rows without coordinates | Counted, and listed under the map | Counted, and in the list |
| Internet | Needed for the tiles | Not needed |

The switch above the map changes the view, and the browser remembers it. The CSV is looked for in this order: `connectors.prospects_csv` in `config.json` (or `MC_PROSPECTS_CSV`), `data/prospects.csv`, `demo-data/prospects.csv`.

### Layers

| Layer | Tiles |
| --- | --- |
| Vice (opens first) | OpenFreeMap vector tiles, with the style in `maps/street/vice-style.json` |
| Map | Esri World Street Map |
| Satellite | Esri World Imagery, with place names |

They need no key. The browser asks those servers for the tiles of the area on screen, so they receive your IP address and that area. They never receive the CSV. Without WebGL 2, the satellite takes the place of Vice. Before you publish or sell something built on them, read the terms of [OpenFreeMap](https://openfreemap.org/tos/) and [Esri](https://www.esri.com/en-us/legal/terms/full-master-agreement), and keep the credits in the corner of the map visible.

### Pitch notes

`data/pitch.json` is optional. Each entry is joined to a row by its `id`, and every key is optional:

```json
{
  "version": 1,
  "prospects": {
    "P0001": {
      "script": "What to say, up to 1,200 characters",
      "pains": "Pains and objections",
      "study": "What you know about the sector and the company",
      "ice_breakers": ["Up to three", "short", "lines"],
      "author": "Who wrote it",
      "updated_at": "2026-12-14"
    }
  }
}
```

### Marking a visit

"Mark visit" on a card sets `status` to `visited` and updates `updated_at`. "Undo visit" returns to the status it had before. The rest of the file stays the same, byte by byte. The time and the earlier status go to `data/visits.json`.

- Visits are saved only in `data/prospects.csv`. When the CSV comes from the config, or from `demo-data/`, the card is read-only and says so.
- The first change after each start keeps a copy of the CSV beside it, with `.bak-` in its name.
- If another program changed the status in the meantime, its change is kept and the card tells you.
- With the demo in `data/`, `python3 tools/prepare_demo.py` returns the demo visits to their first state.

## On every map

- Click an agent to read its recent nights: loose ends, lessons and pending items. See [API.md](API.md) for the format.
- Click a building to see its milestones.
- Light follows the sun at the place in `location`. See [CONFIG.md](CONFIG.md).
- After sunset, agents with nothing to do go home and sleep. In the office, home is their charging bay. In the city and the 3D world, it is the houses.

Each folder has a `MAP-FROM-SCRATCH.md`. To add a map, see [ADD-MAP.md](ADD-MAP.md).
