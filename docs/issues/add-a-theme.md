# Add a fourth theme

The dashboard ships three themes: `night`, `day`, and `harbor`.

## Task

1. Copy `themes/night.css` to a new file, for example `themes/dusk.css`.
2. Change the CSS variables.
3. Add the new id to `TEMAS` in `core/config.py`.
4. Add the choice to the setup wizard and the dashboard theme switch.
5. Document the file in `docs/THEMES.md`.

## Done when

- The new theme appears in the header and in `/onboarding.html`.
- An older config that still says `noche` continues to load as `night`.
- The demo data stays fictional.
