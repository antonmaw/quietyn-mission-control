/* Dashboard shell: config, i18n, panel slots, and map switching. */
(function () {
  const state = { data: null, config: null, text: {}, panels: [], org: "all", map: "oficina", conquestView: localStorage.getItem("mc-conquest-view") === "territories" ? "territories" : "street", locale: "en", themeMode: "auto", weather: null };
  const $ = (sel) => document.querySelector(sel);

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function section(id) {
    const block = state.data && state.data.sections && state.data.sections[id];
    return block ? block.data : null;
  }

  function stamp() {
    return window.MCLuz.hora(new Date(), state.locale);
  }

  function statusLabel(key) {
    const map = {
      work: state.text.stateWork, wait: state.text.stateWait, charge: state.text.stateCharge,
      sleep: state.text.stateSleep, live: "Live", review: "Review", idle: "Idle",
      running: "Running", done: "Done", scheduled: "Scheduled", ok: "OK",
    };
    return map[key] || key || "";
  }

  function card(id, title, body, extra) {
    return '<article class="panel" data-panel="' + esc(id) + '"><header class="panel-head"><h2>' + esc(title) +
      "</h2>" + (extra || "") + "</header>" + body + "</article>";
  }

  function updateBtn() {
    return '<button type="button" class="mini" data-refresh>' + esc(state.text.update || "Update") + "</button>";
  }

  function sparkline(values) {
    const nums = (values || []).map(Number).filter((n) => Number.isFinite(n));
    if (nums.length < 2) return "";
    const max = Math.max.apply(null, nums);
    const min = Math.min.apply(null, nums);
    const span = Math.max(1, max - min);
    const points = nums.map((n, i) => {
      const x = (i / (nums.length - 1)) * 100;
      const y = 26 - ((n - min) / span) * 22;
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    return '<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="' + points + '"></polyline></svg>';
  }

  function renderPanel(id, data, text) {
    const manifest = state.panels.find((p) => p.id === id) || { title: { en: id }, source: id };
    const titleKey = "panel" + id.charAt(0).toUpperCase() + id.slice(1);
    const title = state.text[titleKey] || (manifest.title && (manifest.title.en || manifest.title)) || id;
    const source = manifest.source || id;
    const payload = section(source);
    if (id === "links") {
      const links = (payload && payload.links) || [];
      return links.map((item) => '<a class="chip" href="' + esc(item.href) + '">' + esc(item.label) + "</a>").join("");
    }
    if (id === "projects") {
      const projects = (payload && payload.projects) || [];
      return projects.map((item) => '<span class="chip project">' + esc(item.name) +
        '<i class="badge">' + esc(statusLabel(item.status)) + "</i></span>").join("");
    }
    if (id === "usage") {
      const usage = payload || {};
      const bar = Number(usage.bar || 0);
      return '<article class="kpi" data-panel="usage"><div class="kpi-top"><span>' + esc(text.kpiUsage || "Weekly usage") +
        "</span>" + updateBtn() + '</div><b>' + esc(usage.v || "—") + '</b><div class="bar"><i style="width:' + bar +
        '%"></i></div>' + sparkline(usage.spark) + '<p class="muted">' + esc(usage.reset || usage.s || "") + '</p><p class="stamp">' +
        esc(usage.updated || stamp()) + "</p></article>";
    }
    if (id === "agents") {
      const items = (payload && payload.items) || [];
      const cadence = payload && payload.cadence ? '<p class="muted">Reports ' + esc(payload.cadence) + "</p>" : "";
      const body = items.map((item) => '<div class="row"><b>' + esc(item.name) + '</b><i class="badge">' +
        esc(statusLabel(item.status)) + '</i><p class="muted">' + esc(item.detail || "") +
        (item.cadence ? " · " + esc(item.cadence) : "") + "</p></div>").join("");
      return card(id, title, cadence + (body || '<p class="muted">' + esc(text.empty || "No data") + "</p>"),
        '<i class="badge live">' + esc(String((payload && payload.live) || 0)) + " live</i>");
    }
    if (id === "waiting") {
      const rows = Array.isArray(payload) ? payload : [];
      const body = rows.length ? rows.map((item) => '<div class="row"><b>' + esc(item.title || item.t) +
        '</b><p class="muted">' + esc(item.bot || "") + "</p></div>").join("") : '<p class="muted">' + esc(text.empty || "No data") + "</p>";
      return card(id, title, body, updateBtn());
    }
    if (id === "done") {
      const rows = Array.isArray(payload) ? payload : [];
      const shown = rows.slice(0, 8);
      const body = shown.map((item) => '<div class="row"><span class="time">' + esc(item.time || "") +
        "</span><b>" + esc(item.title || item) + '</b><p class="muted">' + esc(item.detail || "") +
        (item.bot ? " · " + esc(item.bot) : "") + "</p></div>").join("");
      return card(id, title, body + '<button type="button" class="see-all" data-see="done">' +
        esc(text.seeAll || "See all") + "</button>", updateBtn());
    }
    if (id === "parked") {
      const rows = Array.isArray(payload) ? payload : [];
      const body = rows.map((item) => '<div class="row"><b>' + esc(item.title || item) +
        '</b><p class="muted">' + esc(item.detail || "") + "</p></div>").join("");
      return card(id, title, body || '<p class="muted">' + esc(text.empty || "No data") + "</p>");
    }
    if (id === "routines") {
      const rows = Array.isArray(payload) ? payload : [];
      const body = rows.map((item) => '<div class="row"><span class="time">' + esc(item.time || item.t || "") +
        "</span><b>" + esc(item.name || item.n || "") + '</b><p class="muted">' + esc(item.bot || "") +
        (item.cadence ? " · " + esc(item.cadence) : "") + "</p></div>").join("");
      return card(id, title, body, updateBtn());
    }
    if (id === "alerts") {
      const rows = Array.isArray(payload) ? payload : [];
      const body = rows.length ? rows.map((item) => '<div class="row"><b>' + esc(item.title || item.t) +
        '</b><p class="muted">' + esc(item.source || item.s || "") + "</p></div>").join("") : '<p class="muted">' + esc(text.empty || "No data") + "</p>";
      return card(id, title, body, updateBtn());
    }
    if (id === "repos") {
      const rows = (payload && payload.repos) || [];
      const body = rows.map((item) => '<div class="row"><b>' + esc(item.name || item.nombre) +
        '</b><i class="badge">' + esc(item.private ? "Private" : "Public") + '</i><p class="muted">' +
        esc(item.description || item.descripcion || "") + "</p></div>").join("");
      return card(id, title, body);
    }
    if (id === "pipeline") {
      const stages = (payload && payload.stages) || [];
      return '<div class="pipe-grid">' + stages.map((stage) => '<article class="panel"><h2>' + esc(stage.label) +
        "</h2>" + (stage.deals || []).map((deal) => '<div class="deal"><b>' + esc(deal.company) +
        '</b><span>' + esc(deal.value || "") + '</span><p class="muted">' + esc(deal.note || "") +
        "</p></div>").join("") + "</article>").join("") + "</div>";
    }
    if (id === "social") {
      const stats = (payload && payload.stats) || [];
      return card(id, title, '<div class="stat-row">' + stats.map((item) => '<div><b>' + esc(item.value) +
        '</b><span>' + esc(item.label) + "</span></div>").join("") + '</div><p class="muted">' +
        esc((payload && payload.note) || "") + "</p>");
    }
    if (id === "journal") {
      const entries = (payload && payload.entries) || [];
      return card(id, title, '<p class="muted">' + esc((payload && payload.date) || "") + "</p><ul>" +
        entries.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ul>");
    }
    if (id === "automations") {
      const items = (payload && payload.items) || [];
      return card(id, title, items.map((item) => '<div class="row"><b>' + esc(item.name) +
        '</b><i class="badge">' + esc(statusLabel(item.status)) + '</i><p class="muted">' + esc(item.when || "") +
        "</p></div>").join(""));
    }
    if (id === "bots") {
      const bots = (state.data && state.data.live && state.data.live.bots) || [];
      const groups = {};
      bots.forEach((bot) => {
        const team = (bot.name || "").includes(" · ") ? bot.name.split(" · ")[0] : "Shared";
        (groups[team] = groups[team] || []).push(bot);
      });
      return '<article class="panel" data-panel="bots"><h2>' + esc(title) + '</h2><div class="bot-grid">' +
        Object.keys(groups).map((team) => '<div class="bot-col"><h3>' + esc(team) + "</h3>" +
          groups[team].map((bot) => '<button type="button" class="bot-line" data-agent="' + esc(bot.id) + '"><span>' + esc(bot.name) + '</span><i class="pill ' +
            esc(bot.status) + '">' + esc(statusLabel(bot.status)) + "</i></button>").join("") +
          "</div>").join("") + "</div></article>";
    }
    if (id === "chats") {
      const items = (payload && payload.items) || [];
      return card(id, title, items.map((item) => '<div class="row"><b>' + esc(item.name) +
        '</b><i class="badge">' + esc(String(item.unread || 0)) + '</i><p class="muted">' + esc(item.last || "") +
        "</p></div>").join(""));
    }
    if (id === "watcher") {
      const checks = (payload && payload.checks) || [];
      return card(id, title, '<p>Version ' + esc((payload && payload.version) || "") + " · Uptime " +
        esc((payload && payload.uptime) || "") + "</p>" + checks.map((item) => '<div class="row"><b>' +
        esc(item.name) + '</b><i class="badge">' + esc(statusLabel(item.status)) + "</i></div>").join(""));
    }
    if (id === "contacts") {
      const rows = (payload && (payload.clients || payload.clientes)) || [];
      return card(id, title, rows.map((item) => '<div class="row"><b>' + esc(item.name || item.nombre) +
        '</b><p class="muted">' + esc(item.status || item.estado || "") + "</p></div>").join(""));
    }
    if (id === "dreams") {
      const bots = (payload && payload.bots) || {};
      const live = (state.data && state.data.live && state.data.live.bots) || [];
      const shown = Object.keys(bots).filter((key) => (bots[key].history || []).length)
        .sort((a, b) => String(bots[b].history[0].date).localeCompare(String(bots[a].history[0].date))).slice(0, 6);
      return card(id, title, shown.map((key) => {
        const bot = live.find((item) => item.slug === key);
        const body = "<b>" + esc(bots[key].bot || key) + '</b><p class="muted">' + esc(bots[key].history[0].summary || "") + "</p>";
        return bot ? '<button type="button" class="row row-btn" data-agent="' + esc(bot.id) + '">' + body + "</button>" : '<div class="row">' + body + "</div>";
      }).join("") || '<p class="muted">' + esc(text.dreamsNone || "No data") + "</p>");
    }
    const rows = Array.isArray(payload) ? payload : [];
    return card(id, title, rows.length ? "<ul>" + rows.map((item) => "<li>" + esc(item.title || item) + "</li>").join("") + "</ul>" : '<p class="muted">' + esc(text.empty || "No data") + "</p>");
  }

  window.MCShell = { renderPanel: renderPanel, pintarPanel: renderPanel };

  function panelHtml(panel) {
    const api = window.MCPanels && window.MCPanels[panel.id];
    return api && api.render ? api.render(state.data, state.text) : renderPanel(panel.id, state.data, state.text);
  }

  /* A board on the office wall leads to its panel below. */
  window.irA = (id) => {
    const node = document.getElementById(id);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    node.classList.remove("resalta");
    void node.offsetWidth;
    node.classList.add("resalta");
  };

  function applyText() {
    document.documentElement.lang = state.locale || "en";
    window.MC_I18N = state.text;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (state.text[key]) node.textContent = state.text[key];
    });
    const badge = $("#demoBadge");
    if (badge) badge.hidden = !(state.data && state.data.demo);
    $("#pie").textContent = state.text.footer || $("#pie").textContent;
  }

  function paintOrgs() {
    const sel = $("#org");
    const orgs = (state.data && state.data.organizations) || [];
    sel.innerHTML = '<option value="all">' + esc(state.text.allOrgs || "All") + "</option>" +
      orgs.map((org) => '<option value="' + esc(org.id) + '">' + esc(org.name || org.nombre) + "</option>").join("");
    sel.value = state.org;
  }

  function paintKpis() {
    const bots = (state.data && state.data.live && state.data.live.bots) || [];
    const activeRoutines = section("active_routines") || {};
    const alerts = section("alerts") || [];
    const usagePanel = state.panels.find((p) => p.id === "usage");
    const cards = [];
    if (usagePanel) cards.push(panelHtml(usagePanel));
    if (state.panels.some((p) => p.id === "routines")) {
      cards.push('<article class="kpi" data-panel="routines-kpi"><div class="kpi-top"><span>' +
        esc(state.text.kpiRoutines || "Active routines") + "</span>" + updateBtn() + "</div><b>" +
        esc(activeRoutines.v || String(((state.data.live || {}).routines || []).length)) +
        "</b>" + sparkline(activeRoutines.spark) + '<p class="muted">' + esc(activeRoutines.s || "") + '</p><p class="stamp">' +
        esc(activeRoutines.updated || stamp()) + "</p></article>");
    }
    if (state.panels.some((p) => p.id === "bots")) {
      cards.push('<article class="kpi" data-panel="bots-kpi"><div class="kpi-top"><span>' +
        esc(state.text.kpiBots || "Bots") + "</span>" + updateBtn() + "</div><b>" + bots.length +
        '</b><div class="kpi-detail"><span>' + bots.filter((b) => b.status === "work").length + " " + esc(state.text.stateWork || "Working") +
        "</span><span>" + bots.filter((b) => b.status === "wait").length + " " + esc(state.text.stateWait || "Waiting") +
        "</span><span>" + bots.filter((b) => b.status === "charge").length + " " + esc(state.text.stateCharge || "Charging") +
        "</span><span>" + bots.filter((b) => b.status === "sleep").length + " " + esc(state.text.stateSleep || "Dreaming") +
        '</span></div><p class="stamp">' + esc(stamp()) + "</p></article>");
    }
    if (state.panels.some((p) => p.id === "alerts")) {
      cards.push('<article class="kpi" data-panel="alerts-kpi"><div class="kpi-top"><span>' +
        esc(state.text.kpiAlerts || "Alerts") + "</span>" + updateBtn() + "</div><b>" +
        (Array.isArray(alerts) ? alerts.length : 0) + '</b><p class="muted">' +
        esc((Array.isArray(alerts) && alerts[0] && (alerts[0].title || alerts[0].t)) || state.text.kpiAlertsHint || "Open notices") +
        '</p><p class="stamp">' + esc(stamp()) + "</p></article>");
    }
    $("#kpis").innerHTML = cards.join("");
  }

  function paintSlots() {
    const chips = $("#chipStrip");
    const agents = $("#agentsSlot");
    const side = $("#lateral");
    const below = $("#belowMap");
    const pipeline = $("#pipelineSlot");
    const trio = $("#trioSlot");
    const bots = $("#botSlot");
    const bottom = $("#bottomSlot");
    const extra = $("#fila");
    const wide = $("#wideSlot");
    const scrolls = Array.from(document.querySelectorAll("[data-scroll]")).map((node) => [node.dataset.scroll, node.scrollTop]);
    chips.innerHTML = "";
    agents.innerHTML = "";
    side.innerHTML = "";
    below.innerHTML = "";
    pipeline.innerHTML = "";
    trio.innerHTML = "";
    bots.innerHTML = "";
    bottom.innerHTML = "";
    extra.innerHTML = "";
    wide.innerHTML = "";
    state.panels.forEach((panel) => {
      const html = panelHtml(panel);
      const slot = panel.slot || "main";
      if (slot === "kpi") return;
      const strip = { chips, side, pipeline, trio, bots, bottom, wide }[slot];
      const place = strip || (panel.id === "agents" ? agents : (["routines", "alerts", "repos"].includes(panel.id) ? below : extra));
      const last = place.lastElementChild;
      place.insertAdjacentHTML("beforeend", html);
      if (place.lastElementChild !== last && !place.lastElementChild.id) place.lastElementChild.id = "panel-" + panel.id;
    });
    scrolls.forEach(([name, top]) => {
      const node = document.querySelector('[data-scroll="' + name + '"]');
      if (node) node.scrollTop = top;
    });
    const live = (state.data && state.data.live && state.data.live.bots) || [];
    const waiting = section("waiting") || [];
    const counts = { work: 0, wait: 0, charge: 0, sleep: 0 };
    live.forEach((bot) => { if (counts[bot.status] != null) counts[bot.status] += 1; });
    $("#statusChips").innerHTML =
      chip(state.text.stateWork || "Working", counts.work) +
      chip(state.text.stateWait || "Waiting", counts.wait) +
      chip(state.text.stateCharge || "Charging", counts.charge) +
      chip(state.text.stateSleep || "Dreaming", counts.sleep) +
      chip(state.text.waitingOn || "Waiting on you", Array.isArray(waiting) ? waiting.length : 0) + '<span id="noDesk"></span>';
  }

  function chip(label, count) {
    return '<span class="status-chip"><i></i>' + esc(label) + " " + count + "</span>";
  }

  function mapPayload() {
    return window.MCMapPayload ? window.MCMapPayload.forMaps(state.data) : state.data;
  }

  function mapFromConfig(map) {
    if (map === "city-build") return "ciudad";
    if (map === "world-3d") return "mundo";
    if (map === "conquest") return "conquista";
    if (map === "legacy") return "legacy";
    return "oficina";
  }

  const MAPS = { oficina: "mapa-oficina", ciudad: "mapa-ciudad", mundo: "mapa-mundo", conquista: "mapa-conquista", legacy: "mapa-legacy" };

  /* The two painted city views stay as they were. The number of finished milestones and the sun pick the painting. */
  function paintLegacy(mapped) {
    const buildings = mapped.secciones.ciudad.datos.edificios;
    const site = buildings.find((item) => item.id === "obra") || buildings.find((item) => item.estado === "obras");
    const src = "/maps/city-build/" + fondoObra(site ? { id: "obra", hitos: site.hitos } : null, window.MCLuz.actual().noche > 0.5 ? "noche" : "dia");
    const host = $("#legacyVista");
    if (host.dataset.src === src) return;
    host.dataset.src = src;
    host.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(state.text.mapLegacyDesc || "Earlier map") + '">';
    host.firstChild.addEventListener("error", () => {
      host.innerHTML = '<div class="ciudad-reserva">' + esc(state.text.legacyCaption || "Legacy map") + "</div>";
    });
  }

  async function paintMap() {
    if (!state.data) return;
    const mapped = mapPayload();
    window.MCLuz.aplicar();
    if (state.map === "oficina") {
      window.OficinaPixel.actualizar(mapped);
      const standing = window.OficinaPixel.estado().sinSitio.length;
      $("#noDesk").innerHTML = standing ? chip(state.text.noSeat || "No desk", standing) : "";
    }
    if (state.map === "ciudad") window.CiudadVista.pintar(mapped);
    if (state.map === "conquista" && state.conquestView === "territories") {
      window.ConquestMap.render($("#conquestVista"), section("prospects"), { ownerColor: state.config.owner_color, locale: state.locale, text: state.text });
    }
    if (state.map === "legacy") paintLegacy(mapped);
    if (state.map === "mundo") await window.MundoBoot.mostrar(mapped);
  }

  /* The street map is the /prospects page in a frame, so there is one version of it. It loads the first time it is shown. */
  const StreetFrame = {
    page: () => ($("#streetVista iframe") || {}).contentWindow,
    show() {
      if (StreetFrame.page()) return;
      const frame = document.createElement("iframe");
      frame.src = "/prospects";
      frame.title = state.text.streetTitle || "Prospects street map";
      $("#streetVista").appendChild(frame);
    },
    zoom(factor) { StreetFrame.page()?.StreetMap?.zoom(factor); },
    fit() { StreetFrame.page()?.StreetMap?.fit(); },
  };

  const conquestMap = () => (state.conquestView === "territories" ? window.ConquestMap : StreetFrame);

  function paintConquestView() {
    const open = state.map === "conquista", street = open && state.conquestView === "street";
    $("#conquestSeg").hidden = !open;
    $("#conquestVista").hidden = !open || street;
    $("#streetVista").hidden = !street;
    document.body.classList.toggle("mapa-conquista", open && !street);
    document.body.classList.toggle("mapa-calles", street);
    document.querySelectorAll("[data-conquest-view]").forEach((button) => {
      button.classList.toggle("on", button.dataset.conquestView === state.conquestView);
      button.setAttribute("aria-pressed", String(button.dataset.conquestView === state.conquestView));
    });
    if (street) StreetFrame.show();
  }

  async function chooseConquestView(view) {
    state.conquestView = view;
    localStorage.setItem("mc-conquest-view", view);
    paintConquestView();
    await paintMap();
  }

  async function chooseMap(which) {
    state.map = which;
    window.MCFicha.cerrar();
    $("#ciudadVista").hidden = which !== "ciudad";
    $("#legacyVista").hidden = which !== "legacy";
    window.OficinaPixel.elegir(which === "oficina" ? "oficina" : "clasico", false);
    Object.keys(MAPS).forEach((id) => document.body.classList.toggle(MAPS[id], id === which));
    paintConquestView();
    document.body.classList.toggle("vista-3d", which === "mundo");
    document.querySelectorAll("[data-mapa]").forEach((button) => {
      button.classList.toggle("on", button.dataset.mapa === which);
      button.setAttribute("aria-pressed", String(button.dataset.mapa === which));
    });
    document.querySelectorAll('[data-map-tool="in"], [data-map-tool="out"], [data-map-tool="fit"]').forEach((button) => { button.hidden = which === "legacy"; });
    document.querySelectorAll('[data-map-tool="left"], [data-map-tool="right"]').forEach((button) => { button.hidden = which !== "mundo"; });
    await paintMap();
  }

  function mapFullscreen(on) {
    $("#ciudad").classList.toggle("full", on);
    window.dispatchEvent(new Event("resize"));
    if (state.map === "conquista" && state.conquestView === "territories") window.ConquestMap.fit();
  }
  /* The office draws its own exit sign and calls this name. */
  window.pantallaCompleta = mapFullscreen;

  function mapTool(tool) {
    if (tool === "full") { mapFullscreen(!$("#ciudad").classList.contains("full")); return; }
    if (state.map === "oficina") {
      const names = { in: "mas", out: "menos", fit: "ajustar" };
      document.querySelector('.op-zoom [data-op="' + names[tool] + '"]').click();
      return;
    }
    const map = { ciudad: window.CiudadVista, mundo: window.MundoBoot, conquista: conquestMap() }[state.map];
    if (!map) return;
    if (tool === "left" || tool === "right") map.girar(tool === "left" ? -Math.PI / 4 : Math.PI / 4);
    else if (tool === "fit") map.fit();
    else map.zoom(tool === "in" ? 1.3 : 1 / 1.3);
  }

  async function loadPanels() {
    const resp = await fetch("/api/panels");
    const data = await resp.json();
    state.panels = data.panels || [];
    await Promise.all(state.panels.map((panel) => new Promise((ok) => {
      if (panel.css) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = panel.css;
        document.head.appendChild(link);
      }
      if (!panel.js) return ok();
      const script = document.createElement("script");
      script.src = panel.js;
      script.onload = () => ok();
      script.onerror = () => ok();
      document.body.appendChild(script);
    })));
  }

  async function refresh() {
    const q = state.org && state.org !== "all" ? "?org=" + encodeURIComponent(state.org) : "";
    const resp = await fetch("/api/data" + q);
    state.data = await resp.json();
    window.D = mapPayload();
    $("#lugar").textContent = (state.config.location && state.config.location.name) || "";
    applyText();
    paintOrgs();
    paintKpis();
    paintSlots();
    window.MCFicha.actualizar(state.data, state.text, state.locale);
    await paintMap();
    $("#refreshAt").textContent = (state.text.lastRefresh || "Last refresh") + " " + stamp();
  }

  function clock() {
    $("#hora").textContent = stamp();
    window.MCLuz.aplicar();
  }

  function skyLabel(code) {
    if (code >= 95) return state.text.skyStorm || "Storm";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return state.text.skySnow || "Snow";
    if (code >= 51) return state.text.skyRain || "Rain";
    if (code === 45 || code === 48) return state.text.skyFog || "Fog";
    if (code === 3) return state.text.skyCloudy || "Cloudy";
    if (code === 2) return state.text.skyPartly || "Partly cloudy";
    return state.text.skyClear || "Clear";
  }

  function paintWeather() {
    const now = state.weather;
    const node = $("#weather");
    if (!now) { node.textContent = ""; return; }
    node.textContent = now.ok ? skyLabel(Number(now.code)) + " · " + Math.round(now.temperature_c) + " °C"
      : (now.enabled ? state.text.skyOffline || "No weather right now" : "");
    node.title = now.ok ? "Open-Meteo.com" : "";
  }

  async function loadWeather() {
    try {
      state.weather = await (await fetch("/api/weather")).json();
    } catch (_) {
      state.weather = { ok: false, enabled: true };
    }
    paintWeather();
  }

  function initialLocale() {
    const saved = localStorage.getItem("mc-locale");
    if (saved === "en" || saved === "es") return saved;
    return state.config.locale === "es" ? "es" : "en";
  }

  function applyTheme(mode) {
    state.themeMode = mode;
    let theme = mode;
    if (mode === "auto") theme = window.matchMedia("(prefers-color-scheme: light)").matches ? "day" : "night";
    $("#temaCss").href = "/themes/" + theme + ".css";
    document.querySelectorAll("[data-theme]").forEach((b) => b.classList.toggle("on", b.dataset.theme === mode));
  }

  async function loadLocale(locale) {
    state.locale = locale === "es" ? "es" : "en";
    state.text = await (await fetch("/i18n/" + state.locale + ".json")).json();
    applyText();
    document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === state.locale));
    paintWeather();
    if (state.data) {
      paintOrgs();
      paintKpis();
      paintSlots();
      window.MCFicha.actualizar(state.data, state.text, state.locale);
      await paintMap();
    }
    clock();
  }

  async function start() {
    const cfgResp = await fetch("/api/config");
    state.config = await cfgResp.json();
    window.MCLuz.configurar(state.config);
    window.MCLuz.aplicar();
    applyTheme(localStorage.getItem("mc-theme-mode") || state.config.theme || "night");
    document.querySelector('[data-mapa="legacy"]').hidden = state.config.map !== "legacy";
    $("#placeTip").hidden = !!state.config.location_set;
    loadWeather();
    await loadLocale(initialLocale());
    await loadPanels();
    $("#org").addEventListener("change", () => {
      state.org = $("#org").value;
      refresh();
    });
    $("#mapaSeg").addEventListener("click", (ev) => {
      const button = ev.target.closest("[data-mapa]");
      if (button) chooseMap(button.dataset.mapa);
    });
    $("#idiomaSeg").addEventListener("click", (ev) => {
      const button = ev.target.closest("[data-lang]");
      if (!button) return;
      localStorage.setItem("mc-locale", button.dataset.lang);
      loadLocale(button.dataset.lang);
    });
    $("#temaSeg").addEventListener("click", (ev) => {
      const button = ev.target.closest("[data-theme]");
      if (!button) return;
      localStorage.setItem("mc-theme-mode", button.dataset.theme);
      applyTheme(button.dataset.theme);
    });
    $("#updateAll").addEventListener("click", () => refresh());
    $("#fullBtn").addEventListener("click", () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    });
    document.body.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-refresh]")) refresh();
      const see = ev.target.closest("[data-see]");
      if (see) {
        const rows = section("done") || [];
        see.insertAdjacentHTML("beforebegin", rows.slice(8).map((item) => '<div class="row"><span class="time">' +
          esc(item.time || "") + "</span><b>" + esc(item.title || "") + '</b><p class="muted">' +
          esc(item.detail || "") + "</p></div>").join(""));
        see.remove();
      }
      const view = ev.target.closest("[data-conquest-view]");
      if (view) chooseConquestView(view.dataset.conquestView);
      const tool = ev.target.closest("[data-map-tool]");
      if (tool) mapTool(tool.dataset.mapTool);
    });
    $("#salirFull").addEventListener("click", () => mapFullscreen(false));
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") mapFullscreen(false); });
    await refresh();
    await chooseMap(mapFromConfig(state.config.map));
    clock();
    setInterval(clock, 15000);
    setInterval(loadWeather, 600000);
    setInterval(refresh, 20000);
  }

  start().catch((err) => {
    $("#pie").textContent = (state.text.loadError || "The dashboard could not load") + ": " + err.message;
  });
})();
