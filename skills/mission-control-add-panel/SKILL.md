---
name: mission-control-add-panel
description: Add a dashboard panel. Use when the user wants to add a new panel to Quietyn Mission Control.
---

# Add a panel

1. Create `panels/<id>/manifest.json`:

```json
{
  "id": "shifts",
  "source": "shifts",
  "title": "Shifts",
  "kind": "list"
}
```

2. Add `panels/<id>/panel.js` and `panels/<id>/panel.css`. The shipped panels call `MCShell.renderPanel`.
3. Add `<id>` to `panels` in `config.json`.
4. If the panel needs data, add `demo-data/<source>.json` and include the source in `SECTIONS` inside `core/data.py`.
5. Add a unit test and document the fields in `SECTIONS.md`.

Read `docs/ADD-PANEL.md` before editing.
