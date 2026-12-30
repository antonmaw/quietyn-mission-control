/* MapLibre GL JS ships only as an ES module. The Leaflet bridge is a classic script that expects a global. */
import * as maplibregl from "/maps/street/vendor/maplibre-gl-6.21.0/maplibre-gl.mjs";

maplibregl.setWorkerUrl("/maps/street/vendor/maplibre-gl-6.21.0/maplibre-gl-worker.mjs");
window.maplibregl = maplibregl;
