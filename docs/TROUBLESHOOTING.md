# Troubleshooting

- `python3 -m core doctor` reports missing files, Python version, and whether the port is free.
- If the page loads and the map stays empty, open the browser console. The pixel office needs `maps/pixel-office/office_pixel.js`. The 3D world needs WebGL.
- If `/api/data` is empty, run `python3 tools/prepare_demo.py`.
- If the clock or the sky belongs to another city, run `python3 -m core location "Your city"` and reload.
- If there are no clouds or temperature, Open-Meteo did not answer. The dashboard tries again after ten minutes.
- If your own data in `data/` still shows the fictional badge, delete `data/.demo`.
- If the street map has pins but no streets, the browser cannot reach `tiles.openfreemap.org` or `server.arcgisonline.com`. Try another layer, or the territories.
- If a card of the street map says that visits are read-only, the CSV is not `data/prospects.csv`. See [MAPS.md](MAPS.md#marking-a-visit).
- If a connector path is wrong, the demo data remains and the dashboard still loads.
- Port 8787 in use: change `port` in `config.json` and restart. With Docker, set `MC_PORT` in `.env`.
- If a change of `port` or `locale` in `config.json` does nothing, look for `MC_PORT` or `MC_LOCALE` in `.env`. The environment wins. Delete those lines and restart. The setup does not write them.
- If a panel is empty or shows the demo after you edited a file, look at the server log. A damaged JSON or CSV is ignored, and the log names it. A damaged `data/reports.json` is kept as `reports.json.damaged` when the next report arrives.
