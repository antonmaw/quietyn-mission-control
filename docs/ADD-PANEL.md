# How to add a panel

1. Create `panels/<id>/manifest.json` with `id`, `source`, `title`, and `kind`.
2. Add `panel.js` and `panel.css`. `panel.js` may call `MCShell.renderPanel`. The older alias `MCShell.pintarPanel` still points at the same renderer.
3. Add the panel id to `panels` in `config.json`.
4. If the panel needs demo data, add `demo-data/<source>.json` and list the source in `core/data.py`.
5. Add a unit test for the demo shape.
6. Document the fields in `SECTIONS.md`.

Keep panel data generic. Do not hardcode a real company, a person, or a private URL.
