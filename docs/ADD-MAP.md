# How to add a map

To show your own agents and projects you do not need a new map. See `skills/mission-control-build-map/SKILL.md`.

For a new engine:

1. Create `maps/<id>/` with the engine, its assets and licences, and a `MAP-FROM-SCRATCH.md`.
2. Add the id to `MAPAS` in `core/config.py`.
3. In `web/index.html`, add the script, a container inside `#escena` and a button with `data-mapa`.
4. In `web/app.js`, add the map to `chooseMap`, `paintMap` and `mapTool`.
5. In `web/onboarding.html` and `web/onboarding.js`, add the option and its preview image.
6. Add its texts to `i18n/en.json` and `i18n/es.json`.
7. Add a Node test for its geometry, and list it in `origin.ci.ts` and `.github/workflows/ci.yml`.

Read light from `web/light.js`, and agents and projects from `web/map-payload.js`. Give each agent a `data-agent` attribute and each building a `data-building` one. The shared card then opens on click.

Coordinates and plans belong in the map folder, not in a path on your machine.
