/* Street map: the rows of the prospects CSV as pins on real streets. Used by /prospects, alone or inside the dashboard. */
(function () {
  "use strict";

  const LAYER_KEY = "mc-street-layer";
  const LOCALE_KEY = "mc-locale";
  const REFRESH_MS = 30000;
  const NARROW = 600;
  const STREET_ZOOM = 17;
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  const ESRI_LINK = '<a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>';
  const OSM_LINK = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  const VICE_CREDIT = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
    '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a> Data from ' + OSM_LINK;

  const Card = window.StreetCard, Icons = window.StreetIcons;
  const $ = (selector) => document.querySelector(selector);
  const t = (key) => state.text[key] || key;
  const state = {
    text: {}, rows: [], canMark: false, applied: null, waiting: null, loading: false, framed: false,
    layer: "vice", fallback: false, selected: null, notices: {}, pins: {},
  };

  /* ---------- Map and layers ---------- */

  const map = L.map("map");
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  const pins = L.layerGroup().addTo(map);

  const esri = (service, credit) => L.tileLayer(ESRI + service + "/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: credit });
  const layers = {
    satellite: L.layerGroup([
      esri("World_Imagery", "Imagery &copy; " + ESRI_LINK + ", Maxar, Earthstar Geographics, and the GIS User Community"),
      esri("Reference/World_Boundaries_and_Places", "Labels &copy; Esri, HERE, Garmin, &copy; " + OSM_LINK + " contributors"),
    ]),
    map: esri("World_Street_Map", "Tiles &copy; " + ESRI_LINK + ". Sources: Esri, HERE, Garmin, USGS, NGA, EPA, NPS, &copy; " + OSM_LINK + " contributors"),
    vice: L.layerGroup(),
  };
  const LAYER_NAMES = { satellite: "streetLayerSatellite", map: "streetLayerMap", vice: "streetLayerVice" };
  let layerControl = null, legend = null, vice = null;

  function loadScript(src, type) {
    return new Promise((done, fail) => {
      const script = document.createElement("script");
      if (type) script.type = type;
      script.src = src;
      script.onload = done;
      script.onerror = () => fail(new Error("could not load " + src));
      document.head.appendChild(script);
    });
  }

  /* MapLibre is 1.6 MB, so it loads only when somebody opens this layer. It throws while it is added when there is
     no WebGL 2, and Leaflet cannot remove a layer that was half added, so that is checked first. */
  function prepareVice() {
    if (!vice) {
      const ready = document.createElement("canvas").getContext("webgl2") ? Promise.resolve() : Promise.reject(new Error("no WebGL 2"));
      vice = ready.then(() => loadScript("/maps/street/maplibre-global.mjs", "module"))
        .then(() => loadScript("/maps/street/vendor/maplibre-gl-leaflet-0.1.4/leaflet-maplibre-gl.js"))
        .then(() => layers.vice.addLayer(L.maplibreGL({ style: "/maps/street/vice-style.json", attributionControl: { customAttribution: VICE_CREDIT }, interactive: false })));
    }
    return vice;
  }

  function showLayer(id) {
    state.layer = id;
    Object.keys(layers).forEach((other) => { if (other !== id) map.removeLayer(layers[other]); });
    if (id !== "vice") {
      layers[id].addTo(map);
      return;
    }
    prepareVice().then(() => { if (state.layer === "vice") layers.vice.addTo(map); }).catch(() => {
      /* Without WebGL the satellite takes its place, but Vice is still the saved choice. */
      if (state.layer !== "vice") return;
      state.fallback = true;
      layers.satellite.addTo(map);
    });
  }

  function savedLayer() {
    try {
      const saved = localStorage.getItem(LAYER_KEY);
      return Object.hasOwn(layers, saved) ? saved : "vice";
    } catch (_) {
      return "vice";
    }
  }

  function drawLayerControl() {
    if (layerControl) layerControl.remove();
    const ids = Object.keys(layers);
    layerControl = L.control.layers(Object.fromEntries(ids.map((id) => [t(LAYER_NAMES[id]), layers[id]])), null, { position: "topright", collapsed: true }).addTo(map);
    const box = layerControl.getContainer();
    box.querySelector(".leaflet-control-layers-toggle").setAttribute("aria-label", t("streetLayers"));
    box.querySelector(".leaflet-control-layers-toggle").title = t("streetLayers");
    /* Vice may still be loading, so the control does not know yet that it is the chosen one. */
    box.querySelectorAll("input").forEach((input, i) => { input.checked = ids[i] === state.layer; });
  }

  map.on("baselayerchange", (ev) => {
    const id = Object.keys(layers).find((item) => layers[item] === ev.layer);
    if (!id) return;
    if (state.fallback) {
      state.fallback = false;
      if (id === "satellite") return;
    }
    try { localStorage.setItem(LAYER_KEY, id); } catch (_) { /* Private windows may refuse. */ }
    showLayer(id);
  });

  /* ---------- Pins, legend and filters ---------- */

  const narrow = () => window.innerWidth <= NARROW;
  const placed = (row) => row.lat != null && row.lon != null;
  const colour = (row) => Card.STATUSES[row.status].colour;

  function visibleRows() {
    const status = $("#status").value, sector = $("#sector").value;
    return state.rows.filter((row) => (!status || row.status === status) && (!sector || row.sector === sector));
  }

  function pinIcon(row) {
    const size = narrow() ? 40 : 38;
    return L.divIcon({
      className: "st-pin" + (row.id === state.selected ? " on" : ""),
      html: Icons.svg(Icons.typeOf(row), colour(row)), iconSize: [size, size], iconAnchor: [size / 2, size / 2],
    });
  }

  function swatch(html) {
    const holder = document.createElement("span");
    holder.className = "st-type";
    /* Our own drawing, without anything from the CSV. */
    holder.appendChild(document.importNode(new DOMParser().parseFromString(html, "image/svg+xml").documentElement, true));
    return holder;
  }

  function legendGroup(title, items) {
    const box = document.createElement("div"), head = document.createElement("strong"), grid = document.createElement("div");
    head.textContent = title;
    grid.className = "st-legend-grid";
    items.forEach(([mark, label, count]) => {
      const item = document.createElement("div");
      item.append(mark, label + " (" + count + ")");
      grid.appendChild(item);
    });
    box.append(head, grid);
    return box;
  }

  function drawLegend(rows) {
    if (!legend) {
      legend = L.control({ position: "bottomleft" });
      legend.onAdd = () => {
        const box = L.DomUtil.create("details", "st-legend");
        box.open = !narrow();
        L.DomEvent.disableClickPropagation(box);
        L.DomEvent.disableScrollPropagation(box);
        return box;
      };
      legend.addTo(map);
    }
    const summary = document.createElement("summary");
    summary.textContent = t("streetLegend");
    const statuses = Object.keys(Card.STATUSES).map((id) => {
      const dot = document.createElement("i");
      dot.style.background = Card.STATUSES[id].colour;
      return [dot, t(Card.STATUSES[id].label), rows.filter((row) => row.status === id).length];
    });
    const onMap = rows.filter(placed).map(Icons.typeOf);
    const types = Icons.TYPES.map((type) => [type, onMap.filter((item) => item === type).length]).filter((item) => item[1])
      .map(([type, count]) => [swatch(Icons.svg(type, Card.STATUSES.pending.colour)), t("streetType_" + type), count]);
    legend.getContainer().replaceChildren(summary, legendGroup(t("streetStatus"), statuses), ...(types.length ? [legendGroup(t("streetBusinessType"), types)] : []));
  }

  function drawUnplaced(rows) {
    $("#unplaced").hidden = !rows.length;
    $("#unplacedList").replaceChildren(...rows.map((row) => {
      const item = document.createElement("li");
      item.textContent = [row.name, row.sector, row.address].filter(Boolean).join(" · ");
      return item;
    }));
  }

  function draw() {
    const rows = visibleRows(), missing = rows.filter((row) => !placed(row));
    $("#count").textContent = t(rows.length === 1 ? "streetCountOne" : "streetCount").replace("{n}", rows.length).replace("{missing}", missing.length);
    pins.clearLayers();
    state.pins = {};
    rows.filter(placed).forEach((row) => {
      const name = Card.splitName(row.name)[0] + " · " + t("streetType_" + Icons.typeOf(row)) + " · " + t(Card.STATUSES[row.status].label);
      const pin = L.marker([row.lat, row.lon], { icon: pinIcon(row), title: name, alt: name });
      pin.on("click", () => openCard(row));
      pins.addLayer(pin);
      state.pins[row.id] = pin;
    });
    drawLegend(rows);
    drawUnplaced(missing);
    map.invalidateSize();
  }

  function fillSelect(select, all, options) {
    const before = select.value;
    select.replaceChildren(new Option(all, ""), ...options.map(([value, label]) => new Option(label, value)));
    if (options.some((option) => option[0] === before)) select.value = before;
  }

  function fillFilters() {
    const statuses = Object.keys(Card.STATUSES).filter((id) => state.rows.some((row) => row.status === id));
    const sectors = Array.from(new Set(state.rows.map((row) => row.sector).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    fillSelect($("#status"), t("streetAllStatuses"), statuses.map((id) => [id, t(Card.STATUSES[id].label)]));
    fillSelect($("#sector"), t("conquestAllSectors"), sectors.map((name) => [name, name]));
  }

  function fit() {
    const points = visibleRows().filter(placed).map((row) => [row.lat, row.lon]);
    if (!points.length) return;
    const box = legend.getContainer(), left = box.open && window.innerWidth > 900 ? box.offsetWidth + 20 : 30;
    map.fitBounds(points, { paddingTopLeft: [left, 40], paddingBottomRight: [40, 40], maxZoom: 16, animate: false });
  }

  /* ---------- Card ---------- */

  const rowById = (id) => state.rows.find((row) => row.id === id);

  function cardOptions(row) {
    return { t: t, canMark: state.canMark, notice: state.notices[row.id], onVisit: (action) => sendVisit(row, action) };
  }

  /* Keep the pin in the part of the map that the card leaves free. */
  function clearOfCard(row, always) {
    if (narrow()) return;
    const free = $("#card").offsetLeft, size = map.getSize(), at = map.latLngToContainerPoint([row.lat, row.lon]);
    if (!always && at.x > 40 && at.x < free - 40 && at.y > 40 && at.y < size.y - 40) return;
    map.panBy([at.x - free / 2, at.y - size.y / 2], { animate: !always });
  }

  function openCard(row, always) {
    const before = state.selected;
    state.selected = row.id;
    [before, row.id].forEach((id) => { if (state.pins[id]) state.pins[id].setIcon(pinIcon(rowById(id))); });
    $("#cardBody").replaceChildren(Card.build(row, cardOptions(row)));
    $("#card").hidden = false;
    $("#card").scrollTop = 0;
    $("#card").setAttribute("aria-label", Card.splitName(row.name)[0]);
    document.body.classList.add("card-open");
    clearOfCard(row, always);
    $("#cardClose").focus({ preventScroll: true });
  }

  function closeCard() {
    const id = state.selected;
    if (id == null) return;
    state.selected = null;
    $("#card").hidden = true;
    document.body.classList.remove("card-open");
    if (state.pins[id]) {
      state.pins[id].setIcon(pinIcon(rowById(id)));
      state.pins[id].getElement().focus({ preventScroll: true });
    }
    if (state.waiting) {
      const next = state.waiting;
      state.waiting = null;
      if (next !== state.applied) apply(next);
    }
  }

  function repaintVisit(row) {
    if (state.pins[row.id]) state.pins[row.id].setIcon(pinIcon(row));
    if (state.selected !== row.id) return;
    $("#cardBody .st-stage").replaceWith(Card.stageBox(row, t));
    $("#cardBody .st-visit").replaceWith(Card.visitBox(row, cardOptions(row)));
    $("#cardBody .st-fields").replaceWith(Card.fields(row, t));
    const button = $("#cardBody .st-visit-button");
    if (button) button.focus({ preventScroll: true });
  }

  async function sendVisit(row, action) {
    let answer = {};
    try {
      const response = await fetch("/prospects/visit", {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, action: action }),
      });
      answer = await response.json().catch(() => ({ error: "HTTP " + response.status }));
    } catch (_) {
      answer = { error: t("streetVisitOffline") };
    }
    if (Object.hasOwn(Card.STATUSES, answer.status)) row.status = answer.status;
    if (answer.ok) {
      row.visit = answer.visit;
      row.updated_at = answer.updated_at || row.updated_at;
      state.notices[row.id] = {
        kind: "ok",
        text: action === "mark" ? t("streetVisitSaved").replace("{date}", Card.dateTime(row.visit.visited_at))
          : t("streetVisitUndone").replace("{status}", t(Card.STATUSES[row.status].label)),
      };
    } else {
      const reason = answer.conflict && answer.status !== "visited" && answer.status
        ? t("streetVisitConflict").replace("{status}", t(Card.STATUSES[row.status].label)) : answer.error;
      state.notices[row.id] = { kind: "error", text: t("streetVisitFailed") + " " + reason };
    }
    repaintVisit(row);
    /* The legend and the filters catch up when the card closes. */
    state.applied = null;
    refresh();
  }

  /* ---------- Data ---------- */

  function warn(text) {
    $("#notice").textContent = text;
    $("#notice").hidden = !text;
  }

  function warnings(data) {
    const out = [];
    if (data.configured_missing) out.push(t("conquestMissing"));
    if (!data.ok) out.push(t("streetNoCsv"));
    if (data.error_count) {
      const first = data.errors[0];
      out.push(t("conquestErrors") + ": " + data.error_count + ". " + (first.line ? t("conquestLine") + " " + first.line + ": " : "") + first.message);
    }
    return out.join(" ");
  }

  function apply(text) {
    const data = JSON.parse(text);
    state.applied = text;
    state.rows = data.rows;
    state.canMark = data.can_mark_visits;
    state.notices = {};
    warn(warnings(data));
    $("#demo").hidden = !data.demo;
    fillFilters();
    draw();
    if (state.framed) return;
    if (!state.rows.some(placed)) {
      map.setView([20, 0], 2);
      return;
    }
    state.framed = true;
    const row = rowById(decodeURIComponent(location.hash.slice(1)));
    if (row && placed(row)) {
      map.setView([row.lat, row.lon], STREET_ZOOM, { animate: false });
      openCard(row, true);
    } else {
      fit();
    }
  }

  async function load(first) {
    if (state.loading) return;
    state.loading = true;
    try {
      const response = await fetch("/prospects/data", { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const text = await response.text();
      if (text === state.applied) state.waiting = null;
      else if (state.selected != null) state.waiting = text;
      else apply(text);
    } catch (_) {
      /* A failed refresh is tried again on the next turn, without a message. */
      if (first) {
        warn(t("streetNoServer"));
        map.setView([20, 0], 2);
        draw();
      }
    } finally {
      state.loading = false;
    }
  }

  /* A hidden tab, or a hidden frame in the dashboard, does not ask. */
  function refresh() {
    if (!document.hidden && window.innerWidth) load(false);
  }

  /* ---------- Language and start ---------- */

  async function loadText(locale) {
    const id = locale === "es" ? "es" : "en";
    state.text = await (await fetch("/i18n/" + id + ".json")).json();
    document.documentElement.lang = id;
    document.title = t("streetTitle");
    document.querySelectorAll("[data-i18n]").forEach((item) => { item.textContent = t(item.dataset.i18n); });
    $("#map").setAttribute("aria-label", t("streetTitle"));
    $("#cardClose").setAttribute("aria-label", t("close"));
    drawLayerControl();
  }

  async function chosenLocale() {
    try {
      const saved = localStorage.getItem(LOCALE_KEY);
      if (saved) return saved;
    } catch (_) { /* Private windows may refuse. */ }
    return (await (await fetch("/api/config")).json()).locale;
  }

  async function start() {
    const embedded = window.parent !== window;
    document.body.classList.toggle("embedded", embedded);
    $("#wayOut").href = embedded ? "/prospects" : "/";
    $("#wayOut").dataset.i18n = embedded ? "streetFullPage" : "streetBack";
    state.layer = savedLayer();
    await loadText(await chosenLocale());
    showLayer(state.layer);
    drawLegend([]);

    $("#status").addEventListener("change", draw);
    $("#sector").addEventListener("change", draw);
    $("#cardClose").addEventListener("click", closeCard);
    map.on("click", closeCard);
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeCard(); });
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", async (ev) => {
      if (ev.key !== LOCALE_KEY || !ev.newValue) return;
      closeCard();
      await loadText(ev.newValue);
      if (state.applied) apply(state.applied);
    });
    let wasNarrow = narrow();
    new ResizeObserver(() => {
      if (!window.innerWidth) return;
      map.invalidateSize();
      if (wasNarrow === narrow()) return;
      wasNarrow = narrow();
      if (state.selected == null) draw();
    }).observe($("#map"));

    await load(true);
    setInterval(refresh, REFRESH_MS);
  }

  /* The dashboard's own zoom and fit buttons use these. */
  window.StreetMap = { zoom: (factor) => map.setZoom(map.getZoom() + (factor > 1 ? 1 : -1)), fit: fit };
  start();
})();
