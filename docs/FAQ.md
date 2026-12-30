# FAQ

**Does this need an account?** No. It runs on your machine.

**Is the demo data real?** No. The four organizations are fictional.

**Can another agent platform feed the dashboard?** Yes. Post JSON to the reporting API in `docs/API.md`.

**Where do secrets go?** In `.env`, which is not committed.

**Can I host the static demo?** Yes. `python3 tools/build_static.py` writes `static-demo/`, which any static host can serve.

**Why does it ask where I am?** To draw your real sun, moon and weather, and to know when it is night. A city is enough. See [CONFIG.md](CONFIG.md).

**Is my address stored or shared?** The text goes once to the geocoder, when you press the button: Open-Meteo for cities, OpenStreetMap for addresses. The config keeps only the city name, coordinates rounded to about one kilometre, and the time zone.

**I moved. How do I change the place?** Run `python3 -m core location "New city"` and reload.

**Does it work offline?** Yes. The sun, the moon, and day and night are calculated on your machine. Only the clouds, the rain, the temperature and the tiles of the street map need a connection.

**How do I turn the weather off?** Set `"weather": {"enabled": false}` in `config.json`.

**Who sees my prospects on the street map?** Nobody but you. The browser downloads map tiles from OpenFreeMap or Esri, so they receive your IP address and the area on screen, not the CSV. The territory map asks nobody for anything.

**How do I see my own agents and projects on the maps?** Give `skills/mission-control-build-map/` to your agent, or edit the files listed in [MAPS.md](MAPS.md).

**Where do the dreams on the map come from?** From the files that the `nightly-dream` skill writes, or from the reporting API. See [API.md](API.md).

**Can the skills panel run a skill?** No. It reads each skill's name and description and shows them.
