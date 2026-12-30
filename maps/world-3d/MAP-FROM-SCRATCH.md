# 3D world, from scratch

The 3D world shows the same projects and agents as the growing city, in Three.js. You can drag, zoom and rotate it.

To show the user's own projects, change data only. See `skills/mission-control-build-map/SKILL.md`.

## What it reads

The same `city.json` as the growing city: `id`, `name`, `color` and `milestones`. Finished milestones become floors. An unfinished building has scaffolding, a crane and a fence. One with none finished is a lot with foundations.

## Files

| File | Job |
| --- | --- |
| `layout_outdoor.js` | Streets, plots, trees and filler blocks. `asignar(ids)` gives each building a plot, up to 9 |
| `nav.js` | Turns the city data into buildings, doors and floors |
| `world3d.js` | Scene, meshes, agents, light and camera |
| `web/world_boot.js` | Loads the scripts only when the map is opened, and handles the mouse and the buttons |

With more than 9 buildings, the world uses the older layout. That one needs `door`, `label`, `poly`, `nodes` and `edges` in `city.json`, in a 1280×720 plan.

## Assets

- `vendor/three.js` and `vendor/gltf-loader.js`: Three.js, MIT.
- `models/*.glb`: CC0 building and prop meshes. Notes in `docs/ASSETS.md`.
- `textures/*`: Poly Haven, CC0. See `textures/LICENSE.txt`.
- Some surfaces are painted on canvas inside `world3d.js`.

## Controls

Drag moves the map. Right drag, or Shift and drag, rotates it. The wheel zooms. The buttons above the map do the same. Clicking an agent opens its card, and clicking a building shows its milestones.

## Light

`web/light.js` gives the sun. At night, a project building lights its windows only if an agent is working there. Agents with nothing to do go home.

## Rebuild checklist

1. Write `city.json`.
2. Run `node tests/nav.test.js` and `node tests/city.test.js`.
3. Open the 3D map and check that every project is there, with the right floors.
4. Rotate it all the way around.
5. Check it by day and by night, and in a browser without WebGL. That one must show a message, not an empty box.
