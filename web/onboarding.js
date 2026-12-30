(function () {
  const PANELES = [
    ["links", "panelLinks", "panelLinksDesc"],
    ["projects", "panelProjects", "panelProjectsDesc"],
    ["usage", "panelUsage", "panelUsageDesc"],
    ["routines", "panelRoutines", "panelRoutinesDesc"],
    ["bots", "panelBots", "panelBotsDesc"],
    ["alerts", "panelAlerts", "panelAlertsDesc"],
    ["agents", "panelAgents", "panelAgentsDesc"],
    ["waiting", "panelWaiting", "panelWaitingDesc"],
    ["done", "panelDone", "panelDoneDesc"],
    ["parked", "panelParked", "panelParkedDesc"],
    ["repos", "panelRepos", "panelReposDesc"],
    ["pipeline", "panelPipeline", "panelPipelineDesc"],
    ["social", "panelSocial", "panelSocialDesc"],
    ["journal", "panelJournal", "panelJournalDesc"],
    ["automations", "panelAutomations", "panelAutomationsDesc"],
    ["chats", "panelChats", "panelChatsDesc"],
    ["watcher", "panelWatcher", "panelWatcherDesc"],
    ["contacts", "panelContacts", "panelContactsDesc"],
    ["dreams", "panelDreams", "panelDreamsDesc"],
    ["skills", "panelSkills", "panelSkillsDesc"],
    ["todo", "panelTodo", "panelTodoDesc"],
    ["ideas", "panelIdeas", "panelIdeasDesc"],
  ];
  const FUENTES = [
    ["github", "sourceGithub", "sourceGithubDesc"],
    ["json", "sourceJson", "sourceJsonDesc"],
    ["csv", "sourceCsv", "sourceCsvDesc"],
    ["agents", "sourceAgents", "sourceAgentsDesc"],
  ];
  const PRESETS = {
    bakery: ["presetBakery", "presetBakeryDesc"],
    agency: ["presetAgency", "presetAgencyDesc"],
    logistics: ["presetLogistics", "presetLogisticsDesc"],
    ngo: ["presetNgo", "presetNgoDesc"],
    founder: ["presetFounder", "presetFounderDesc"],
    custom: ["presetCustom", "presetCustomDesc"],
  };
  const MAPAS = {
    "pixel-office": ["/docs/screenshots/office.png", "mapOffice", "mapOfficeDesc"],
    "city-build": ["/docs/screenshots/city.png", "mapCity", "mapCityDesc"],
    "world-3d": ["/docs/screenshots/world.png", "mapWorld", "mapWorldDesc"],
    conquest: ["/docs/screenshots/conquest.png", "mapConquest", "mapConquestDesc"],
    legacy: ["/maps/legacy/preview.webp", "mapLegacy", "mapLegacyDesc"],
  };
  const TEMAS = {
    night: ["themeNight", "themeNightDesc"],
    day: ["themeDay", "themeDayDesc"],
    harbor: ["themeHarbor", "themeHarborDesc"],
  };
  const ICONOS = {
    bakery: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v8H4z"/><path d="M7 11c0-3 2-5 5-5s5 2 5 5"/><path d="M8 15h2M14 15h2"/></svg>',
    agency: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="12" rx="1"/><path d="M8 21h8M12 17v4"/></svg>',
    logistics: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11v8H3z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
    ngo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"/></svg>',
    founder: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 19c1.4-3 4-4.5 7-4.5S17.6 16 19 19"/></svg>',
    custom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="11" cy="17" r="1.4"/></svg>',
  };

  const estado = { locale: "en", textos: {}, presets: [], cfg: {}, lugares: [], buscado: "", aviso: null };

  function idiomaInicial() {
    const guardado = localStorage.getItem("mc-locale");
    if (guardado === "en" || guardado === "es") return guardado;
    return estado.cfg.locale === "es" ? "es" : "en";
  }

  function t(clave) {
    return estado.textos[clave] || clave;
  }

  function aplicarTextos() {
    document.documentElement.lang = estado.locale;
    document.querySelectorAll("[data-i18n]").forEach((nodo) => {
      const clave = nodo.getAttribute("data-i18n");
      if (estado.textos[clave]) nodo.textContent = estado.textos[clave];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((nodo) => { nodo.placeholder = t(nodo.getAttribute("data-i18n-placeholder")); });
    pintarLugares();
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.classList.toggle("on", b.dataset.lang === estado.locale);
    });
    pintarPresets();
    pintarChecks();
    pintarSelectores();
    actualizarPreview();
  }

  function pintarSelectores() {
    const tema = document.getElementById("theme");
    Array.from(tema.options).forEach((op) => {
      if (TEMAS[op.value]) op.textContent = t(TEMAS[op.value][0]);
    });
    const mapa = document.getElementById("map");
    Array.from(mapa.options).forEach((op) => {
      if (MAPAS[op.value]) op.textContent = t(MAPAS[op.value][1]) + (op.value === "pixel-office" ? " (" + t("mapDefault") + ")" : "");
    });
  }

  function pintarPresets() {
    const host = document.getElementById("presets");
    const actual = document.getElementById("orgType").value;
    host.innerHTML = estado.presets.map((preset) => {
      const claves = PRESETS[preset.id] || PRESETS.custom;
      const on = preset.id === actual ? " on" : "";
      return '<button type="button" class="preset-card' + on + '" data-preset="' + preset.id + '">' +
        '<span class="preset-icon">' + (ICONOS[preset.icon] || ICONOS.custom) + "</span>" +
        "<b>" + t(claves[0]) + "</b><span>" + t(claves[1]) + "</span></button>";
    }).join("");
  }

  function fila(nombre, valor, titulo, desc, checked, grupo) {
    return '<label class="check-row"><input type="checkbox" name="' + grupo + '" value="' + valor + '"' + (checked ? " checked" : "") + ">" +
      "<span><b>" + t(titulo) + "</b><small>" + t(desc) + "</small></span></label>";
  }

  function pintarChecks() {
    const marcados = new Set(Array.from(document.querySelectorAll('#panelList input:checked')).map((n) => n.value));
    const fuentes = new Set(Array.from(document.querySelectorAll('#sourceList input:checked')).map((n) => n.value));
    const primera = !document.querySelector("#panelList input");
    document.getElementById("panelList").innerHTML = PANELES.map((p) => fila("panels", p[0], p[1], p[2], primera || marcados.has(p[0]), "panels")).join("");
    document.getElementById("sourceList").innerHTML = FUENTES.map((p) => fila("connectors", p[0], p[1], p[2], fuentes.has(p[0]), "connectors")).join("");
  }

  function actualizarPreview() {
    const tema = document.getElementById("theme").value;
    const mapa = document.getElementById("map").value;
    document.getElementById("temaCss").href = "/themes/" + tema + ".css";
    const info = MAPAS[mapa] || MAPAS["pixel-office"];
    const img = document.getElementById("previewMap");
    img.src = info[0];
    img.alt = t(info[1]);
    const temaInfo = TEMAS[tema] || TEMAS.night;
    document.getElementById("previewCaption").textContent = t(temaInfo[0]) + " · " + t(temaInfo[1]) + " " + t(info[2]);
    document.getElementById("swatch").dataset.theme = tema;
  }

  function cabeceras() {
    const token = document.querySelector('input[name="report_token"]').value.trim();
    return Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {});
  }

  function zonaNavegador() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  }

  function avisar(clave, extra) {
    estado.aviso = { clave, extra: extra || "" };
    document.getElementById("placeStatus").textContent = t(clave) + (extra ? " " + extra : "");
  }

  function pintarLugares() {
    const host = document.getElementById("placeResults");
    const marcado = host.querySelector("input:checked");
    const valor = marcado ? marcado.value : "0";
    host.replaceChildren(...estado.lugares.map((lugar, i) => opcion(String(i), lugar.label, [lugar.lat + ", " + lugar.lon, lugar.timezone].filter(Boolean).join(" · "), valor)));
    if (estado.lugares.length) host.append(opcion("none", t("placeNone"), t("placeNoneDesc"), valor));
    if (estado.aviso) avisar(estado.aviso.clave, estado.aviso.extra);
  }

  function opcion(valor, titulo, detalle, elegido) {
    const label = document.createElement("label");
    label.className = "place-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "place_choice";
    radio.value = valor;
    radio.checked = valor === elegido;
    const texto = document.createElement("span");
    texto.textContent = titulo;
    const small = document.createElement("small");
    small.textContent = detalle;
    texto.append(small);
    label.append(radio, texto);
    return label;
  }

  function abrirManual() {
    const zona = document.getElementById("placeZone");
    if (!zona.value) zona.value = zonaNavegador();
    document.getElementById("placeManual").open = true;
  }

  async function buscarLugar() {
    const texto = document.getElementById("placeQuery").value.trim();
    if (!texto) return;
    const boton = document.getElementById("placeFind");
    boton.disabled = true;
    estado.lugares = [];
    estado.buscado = texto;
    pintarLugares();
    avisar("placeSearching");
    let out = { ok: false, error: "offline" };
    try {
      const resp = await fetch("/api/geocode", { method: "POST", headers: cabeceras(), body: JSON.stringify({ query: texto }) });
      out = resp.status === 401 ? { ok: false, error: "token" } : await resp.json();
    } catch (_) {
      out = { ok: false, error: "offline" };
    }
    boton.disabled = false;
    estado.lugares = out.ok ? out.places : [];
    if (out.ok) avisar(out.only_city ? "placeOnlyCity" : "placeConfirm");
    else if (out.error === "token") avisar("placeToken");
    else {
      avisar(out.error === "offline" ? "placeOffline" : "placeNotFound");
      abrirManual();
    }
    pintarLugares();
  }

  /* Returns what to save, or null when something still has to be confirmed or fixed. */
  function lugarElegido() {
    const elegido = document.querySelector('input[name="place_choice"]:checked');
    const lugar = elegido && estado.lugares[Number(elegido.value)];
    if (lugar) return { location: { name: lugar.name, lat: lugar.lat, lon: lugar.lon }, timezone: lugar.timezone || zonaNavegador() };
    if (!document.getElementById("placeManual").open) return {};
    const lat = document.getElementById("placeLat").value.trim().replace(",", ".");
    const lon = document.getElementById("placeLon").value.trim().replace(",", ".");
    const zona = document.getElementById("placeZone").value.trim();
    if (zona) {
      try {
        new Intl.DateTimeFormat("en", { timeZone: zona });
      } catch (_) {
        avisar("placeBadZone");
        return null;
      }
    }
    if (!lat && !lon) return zona ? { timezone: zona } : {};
    if (!lat || !lon || !(Math.abs(Number(lat)) <= 90) || !(Math.abs(Number(lon)) <= 180)) {
      avisar("placeBadCoords");
      return null;
    }
    return { location: { name: document.getElementById("placeName").value.trim(), lat: Number(lat), lon: Number(lon) }, timezone: zona || zonaNavegador() };
  }

  function aplicarPreset(id) {
    const preset = estado.presets.find((p) => p.id === id) || estado.presets[0];
    if (!preset) return;
    document.getElementById("orgType").value = preset.org_type;
    document.getElementById("theme").value = preset.theme;
    document.getElementById("map").value = preset.map;
    const elegidos = new Set(preset.panels || []);
    document.querySelectorAll('#panelList input').forEach((n) => {
      n.checked = elegidos.has(n.value);
    });
    pintarPresets();
    actualizarPreview();
  }

  async function cargarIdioma(locale) {
    estado.locale = locale === "en" ? "en" : "es";
    estado.textos = await (await fetch("/i18n/" + estado.locale + ".json")).json();
    aplicarTextos();
  }

  document.getElementById("idiomaSeg").addEventListener("click", (ev) => {
    const boton = ev.target.closest("[data-lang]");
    if (!boton) return;
    localStorage.setItem("mc-locale", boton.dataset.lang);
    cargarIdioma(boton.dataset.lang);
  });
  document.getElementById("presets").addEventListener("click", (ev) => {
    const boton = ev.target.closest("[data-preset]");
    if (boton) aplicarPreset(boton.dataset.preset);
  });
  document.getElementById("placeFind").addEventListener("click", buscarLugar);
  document.getElementById("placeQuery").addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    buscarLugar();
  });
  document.getElementById("placeResults").addEventListener("change", (ev) => { if (ev.target.value === "none") abrirManual(); });
  document.getElementById("placeManual").addEventListener("toggle", (ev) => { if (ev.target.open) abrirManual(); });
  document.getElementById("theme").addEventListener("change", actualizarPreview);
  document.getElementById("map").addEventListener("change", actualizarPreview);

  document.getElementById("setup").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const datos = new FormData(ev.target);
    const texto = document.getElementById("placeQuery").value.trim();
    if (texto && texto !== estado.buscado) {
      await buscarLugar();
      document.getElementById("location").scrollIntoView({ block: "center" });
      return;
    }
    const lugar = lugarElegido();
    if (!lugar) {
      document.getElementById("location").scrollIntoView({ block: "center" });
      return;
    }
    const cuerpo = {
      org_name: datos.get("org_name"),
      org_type: datos.get("org_type"),
      locale: estado.locale,
      theme: datos.get("theme"),
      map: datos.get("map"),
      panels: datos.getAll("panels"),
      connectors: Object.fromEntries(datos.getAll("connectors").map((nombre) => [nombre, true])),
      ...lugar,
    };
    const resp = await fetch("/api/setup", {
      method: "POST",
      headers: cabeceras(),
      body: JSON.stringify(cuerpo),
    });
    const out = await resp.json();
    document.getElementById("estado").textContent = out.ok ? t("setupSaved") : (out.error || t("setupError"));
    if (!out.ok) return;
    localStorage.setItem("mc-theme-mode", cuerpo.theme);
    localStorage.setItem("mc-locale", cuerpo.locale);
    window.location.href = "/";
  });

  Promise.all([
    fetch("/api/presets").then((r) => r.json()),
    fetch("/api/config").then((r) => r.json()),
  ]).then(([presets, cfg]) => {
    estado.presets = presets.presets || [];
    estado.cfg = cfg;
    if (cfg.location_set) avisar("placeCurrent", cfg.location.name + " · " + cfg.timezone);
    if (cfg.org_name) document.querySelector('input[name="org_name"]').value = cfg.org_name;
    const tokenField = document.getElementById("tokenField");
    if (tokenField) tokenField.hidden = !cfg.setup_locked;
    return cargarIdioma(idiomaInicial()).then(() => {
      const tipo = cfg.org_type || "custom";
      const preset = estado.presets.find((p) => p.org_type === tipo) || estado.presets.find((p) => p.id === "custom");
      if (preset) aplicarPreset(preset.id);
      if (cfg.theme) document.getElementById("theme").value = cfg.theme;
      if (cfg.map === "legacy") document.querySelector('#map option[value="legacy"]').hidden = document.querySelector('#map option[value="legacy"]').disabled = false;
      if (cfg.map) document.getElementById("map").value = cfg.map;
      if (cfg.setup_complete && cfg.panels) document.querySelectorAll("#panelList input").forEach((n) => { n.checked = cfg.panels.includes(n.value); });
      actualizarPreview();
      if (window.location.hash === "#location") document.getElementById("location").scrollIntoView({ block: "center" });
    });
  }).catch(() => cargarIdioma(idiomaInicial()));
})();
