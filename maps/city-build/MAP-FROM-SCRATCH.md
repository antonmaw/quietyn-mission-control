# Growing city, from scratch

Every building is a project. The city is drawn in code as an isometric SVG: `web/city.js` places the lots, streets, houses and agents, and `build.js` draws one building.

To show the user's own projects, change data only. See `skills/mission-control-build-map/SKILL.md`.

## What it reads

- `data/city.json`, or `demo-data/city.json` in the demo: `buildings[]` with `id`, `name`, an optional `color` (`#rrggbb`, for the walls) and `milestones[]` with `label` and `done`.
- The agents in the dashboard payload. An agent works in the building whose `id` equals its `org`. `shared` is the building `hq`, or the first one.

## Rules of growth

| Milestones finished | What is drawn |
| --- | --- |
| None | Fenced lot with bare foundations |
| Some | One floor for each, plus scaffolding, crane and fence |
| All | One floor for each and a roof. No scaffolding |

A milestone is finished when it has a `done` date. The status is worked out from the milestones, so there is nothing else to update. A building without milestones shows its `floors`, or one floor.

`build.js` announces a new level once in each browser. The last level seen is kept in `localStorage`.

## Layout

- Lots fill a grid of four columns, in the order of `buildings`. Rows are added as needed.
- The last row is the neighbourhood. After sunset, agents with nothing to do walk there and sleep.
- `COLS`, `W`, `H` and `PLANTA` at the top of `web/city.js` set the columns, lot size and floor height. `ALTO_MAX` caps a building, so many milestones make lower floors and not a taller tower.

## Nothing overlaps

`obstaculos` lists what takes up space: buildings, cranes, site huts, houses and lamp posts. Labels and agents are placed around it.

- **Labels:** one for each building, above it or on it. A label never touches another label or another building's crane. It goes over another building only when there is no other room. If they do not all fit, the drawing grows and the panel scrolls.
- **New level banner:** it uses the room that every label keeps free above or below. It is removed when its animation ends.
- **Agents:** only on streets and sidewalks, each with its own spot. They walk one at a time and go around everything. An agent without a clear way fades out and appears at the other side. A crowded city draws them smaller.

## Light

`web/light.js` gives the height of the sun at the configured place. The city adds dawn and dusk tints and a night layer. At night a window is lit only if an agent is working in that building.

## Painted backgrounds

`img/city-*.webp` are the older painted city. They are used only by the legacy view, and are kept as a resource. `generate_backgrounds.py` draws placeholder construction phases with plain rectangles, for a plot of your own. It cannot make the painted ones again, so give it another folder with `--out`. It needs Pillow.

## Rebuild checklist

1. Write `city.json` with one project in each state: none, some and all milestones finished.
2. Open the City view and count the floors.
3. Add a `done` date, reload, and check that the new level is announced once.
4. Check it by day and by night.
5. Run `node tests/build_phases.test.js` and `node tests/city.test.js`.
