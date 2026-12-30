# Legacy map

The legacy view keeps the previous city painting available while the current maps stay the default.

## What ships

- `preview.webp` is a fresh screenshot of the city map with the fictional demo labels.
- The current city map is the supported way to read buildings, bots, and construction phases.
- Older private snapshots from the source archive are not included. They contained names and rooms that this edition does not ship.

## Switch

Set `"map": "legacy"` in `config.json`, and reload. The Legacy button is shown only in installs with that setting. The preview loads from `/maps/legacy/preview.webp`.

## Rebuild

To replace the legacy preview, open the city map with the fictional demo, capture that view, and save it as `maps/legacy/preview.webp`. Use no real names, logos, or addresses.
