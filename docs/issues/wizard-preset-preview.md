# Keep the wizard preview in sync

The first-run wizard shows organization presets and a live preview of the selected map and theme.

## Task

Add a check that choosing the logistics preset selects the day theme and keeps the pixel office, and that the preview image changes when another map is chosen.

## Done when

- The preset cards show a human label, not a raw id.
- The preview updates when the map or theme select changes.
- Saving writes English ids to `config.json`.
