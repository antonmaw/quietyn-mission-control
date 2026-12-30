# Panels

Each panel lives in `panels/<id>/` with `manifest.json`, `panel.js`, and `panel.css`.

Public ids are English: `bots`, `usage`, `routines`, `waiting`, `done`, `parked`, `contacts`, `repos`, `dreams`, `skills`, `alerts`, `todo`, `ideas`.

Older Spanish ids in `config.json` still load: `uso`, `rutinas`, `esperan`, `hecho`, `aparcada`, `contactos`, `suenos`, `avisos`.

Enable panels with the `panels` array in `config.json`. The shell loads only those folders.

The `skills` panel is read only. It lists the name and description of each `skills/*/SKILL.md`, and the first paragraph of the `README.md` when a folder only links to another project. It never runs a skill.

To add one, follow `docs/ADD-PANEL.md`.
