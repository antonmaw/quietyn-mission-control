---
name: mission-control-build-map
description: Build the user's own Mission Control map with their agents, their projects and their colours. Use when the user wants the growing city, the 3D world or the pixel office to show their real team, wants to add or change a project building, milestone, desk, room name or colour, or wants a new map made from the shipped map resources.
---

# Build the user's map

The pixel office is the default map. The growing city (`maps/city-build/`) and the 3D world (`maps/world-3d/`) ship as resources: working engines with fictional demo data. Your job is to turn them into the user's map.

Most users need only data, not code. Do steps 1 to 5 first. Go to "A new map from the resources" only if they ask for something the engines cannot draw.

## 1. Ask what is missing

Read what you can find first, then ask only for the rest, in one message:

- **Agents:** names, and which project each one works on.
- **Projects:** names, and the milestones of each one, with the dates of those already finished.
- **Colours:** one per project, one per agent, and one for the ground they conquer. If they do not care, choose distinct ones and show them.
- **Map:** office, city or 3D world. If they do not say, keep the office.

Do not invent projects, milestones or finish dates. A milestone without a date is not finished.

## 2. Agents: `data/bots.json`

```json
{
  "list": [
    { "id": "ada", "name": "Ada", "org": "shop", "color": "#ff7a59", "status": "work", "active": true, "task": "Checkout copy" },
    { "id": "bo", "name": "Bo", "org": "app", "color": "#59c1ff", "status": "charge", "active": false, "task": "" }
  ]
}
```

- `org` is the `id` of the project building where the agent works. `shared` means the building with id `hq`, or the first building if there is no `hq`.
- `status` is `work`, `wait`, `charge` or `sleep`. After this, the agents keep it up to date through the reporting API. See `skills/mission-control-report/SKILL.md`.
- `color` is `#rrggbb`. It paints the agent on every map.

If the user already has a roster file, set `connectors.agents_json` in `config.json` instead of copying it.

## 3. Projects: `data/city.json`

One building per project. The city and the 3D world read the same file.

```json
{
  "buildings": [
    {
      "id": "shop",
      "name": "Online shop",
      "color": "#c2566b",
      "milestones": [
        { "label": "Catalogue", "done": "2026-11-02" },
        { "label": "Checkout", "done": "2026-12-01" },
        { "label": "Launch" }
      ]
    }
  ]
}
```

- Each finished milestone is one floor. Scaffolding, a crane and a fence stay until the last one is finished.
- No finished milestones means a fenced lot with bare foundations.
- `color` paints the walls. Leave it out to use the built-in palette.
- To finish a milestone later, add its `done` date. The next visit plays the new-level animation once in each browser.
- Positions are automatic. The 3D world places up to 9 buildings. The city has no fixed limit. `door`, `poly`, `nodes` and `edges` are optional.

## 4. Desks, rooms and zone colours: `data/office.json`

Optional, only for the pixel office. Without it, agents who have no named desk take the first free one.

```json
{
  "zones": { "horno": { "name": "Online shop", "color": "#c2566b" } },
  "rooms": { "horno_pedidos": { "name": "Checkout", "agents": ["Ada"] } }
}
```

`agents` are the names from `bots.json`. The zone ids, the room ids and the number of desks in each room are in `maps/pixel-office/MAP-FROM-SCRATCH.md`.

## 5. Settings: `config.json`

```json
{ "map": "city-build", "owner_color": "#c2566b" }
```

- Change only these keys and keep the others.
- `map` is `pixel-office`, `city-build`, `world-3d` or `conquest`. It is the map that opens first. The header switches between them.
- `owner_color` paints conquered ground on the territory view of the conquest map. That map and its street view read the same prospects CSV. See `skills/prospect-map-csv/SKILL.md`.

When `data/` holds the user's data, delete `data/.demo`. The fictional badge goes away and the demo can no longer overwrite their files. Delete the other demo files in `data/` that they do not want, such as `waiting.json`. Do not touch `demo-data/`.

## 6. Check it

1. `python3 -m json.tool data/city.json` and the same for the other files.
2. Start the server and open the dashboard. Look at the office, the city and the 3D world.
3. Every project has a building with the right number of floors, and every agent is there in its colour.
4. Click one agent and one building. The card shows its nights, or its milestones.
5. Tell the user which files you changed and what is still unknown.

## A new map from the resources

Read the guide of the map you start from:

- Growing city: `maps/city-build/MAP-FROM-SCRATCH.md`
- 3D world: `maps/world-3d/MAP-FROM-SCRATCH.md`
- Pixel office: `maps/pixel-office/MAP-FROM-SCRATCH.md`
- Conquest map: `maps/conquest/MAP-FROM-SCRATCH.md` (territories) and `maps/street/MAP-FROM-SCRATCH.md` (streets)

Then:

1. Copy the engine to `maps/<id>/` and change the copy. Keep its assets, licences and generators inside that folder.
2. Read projects, agents and colours from the same data files, so the user keeps one source.
3. Register the id. `docs/ADD-MAP.md` lists every place.
4. Run `python3 -m pytest -q` and `for t in tests/*.test.js; do node "$t"; done`.

`maps/legacy/` is kept only for installs that already use it. Do not start from it.

Do not paint personal names, client logos or street addresses into image files. Names belong in `data/`, which git ignores.
