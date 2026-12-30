# Themes

Themes are CSS variable files in `themes/`:

- `night.css` — Night. Older name: `noche`.
- `day.css` — Day. Older name: `dia`.
- `harbor.css` — Harbor. Older name: `puerto`.

`themes/logo.svg` is the mark. Set `"theme"` in `config.json` to `night`, `day`, or `harbor`.

To add a theme, copy one file, change the variables, and add the new id to `TEMAS` in `core/config.py`, the dashboard theme switch, and the setup wizard.
