(function () {
  const estado = { locale: "en", textos: {}, skills: [], cfg: {} };

  function idiomaInicial() {
    const guardado = localStorage.getItem("mc-locale");
    if (guardado === "en" || guardado === "es") return guardado;
    return estado.cfg.locale === "es" ? "es" : "en";
  }

  function t(clave) {
    return estado.textos[clave] || clave;
  }

  const CATEGORIAS = {
    "Mission Control": "catMissionControl",
    "Agents and review": "catAgents",
    "Writing": "catWriting",
    "Engineering": "catEngineering",
    "Sales and CRM": "catSales",
    "Finance": "catFinance",
    "Planning": "catPlanning",
    "Design": "catDesign",
    "Documents": "catDocuments",
    "Learning": "catLearning",
    "Lists": "catLists",
    "Cursor rules": "catCursor",
  };

  function categoria(nombre) {
    return t(CATEGORIAS[nombre] || nombre);
  }

  function aplicarTextos() {
    document.documentElement.lang = estado.locale;
    document.querySelectorAll("[data-i18n]").forEach((nodo) => {
      const clave = nodo.getAttribute("data-i18n");
      if (estado.textos[clave]) nodo.textContent = estado.textos[clave];
    });
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.classList.toggle("on", b.dataset.lang === estado.locale);
    });
    pintarFiltros();
    pintar();
  }

  function categorias() {
    return Array.from(new Set(estado.skills.map((s) => s.category))).sort();
  }

  function plataformas() {
    const set = new Set();
    estado.skills.forEach((s) => (s.platforms || []).forEach((p) => set.add(p)));
    return Array.from(set).sort();
  }

  function pintarFiltros() {
    const cat = document.getElementById("category");
    const plat = document.getElementById("platform");
    const catVal = cat.value;
    const platVal = plat.value;
    cat.innerHTML = '<option value="">' + t("filterAll") + "</option>" + categorias().map((c) => '<option value="' + c + '">' + categoria(c) + "</option>").join("");
    plat.innerHTML = '<option value="">' + t("filterAll") + "</option>" + plataformas().map((c) => '<option value="' + c + '">' + c + "</option>").join("");
    cat.value = catVal;
    plat.value = platVal;
  }

  function pintar() {
    const q = document.getElementById("q").value.trim().toLowerCase();
    const cat = document.getElementById("category").value;
    const plat = document.getElementById("platform").value;
    const filas = estado.skills.filter((s) => {
      if (cat && s.category !== cat) return false;
      if (plat && !(s.platforms || []).includes(plat)) return false;
      if (!q) return true;
      const blob = [s.name, s.summary, s.author, s.category].join(" ").toLowerCase();
      return blob.includes(q);
    });
    document.getElementById("count").textContent = filas.length + " " + t(filas.length === 1 ? "resultOne" : "results");
    const grid = document.getElementById("grid");
    if (!filas.length) {
      grid.innerHTML = '<p class="muted">' + t("noResults") + "</p>";
      return;
    }
    grid.innerHTML = filas.map((s) => {
      const marca = s.vendored ? t("vendored") : t("linked");
      const href = s.href || "#";
      return '<article class="skill-card"><p class="skill-meta">' + categoria(s.category) + " · " + marca + "</p>" +
        '<h3><a href="' + href + '">' + s.name + "</a></h3>" +
        "<p>" + s.summary + "</p>" +
        '<p class="muted">' + s.author + " · " + s.licence + "</p>" +
        '<p class="skill-plats">' + (s.platforms || []).join(" · ") + "</p></article>";
    }).join("");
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
  ["q", "category", "platform"].forEach((id) => {
    document.getElementById(id).addEventListener("input", pintar);
    document.getElementById(id).addEventListener("change", pintar);
  });

  Promise.all([
    fetch("/skills/catalog.json").then((r) => r.json()),
    fetch("/api/config").then((r) => r.json()),
  ]).then(([data, cfg]) => {
    estado.skills = data.skills || [];
    estado.cfg = cfg;
    let tema = localStorage.getItem("mc-theme-mode") || cfg.theme || "night";
    if (tema === "auto") tema = window.matchMedia("(prefers-color-scheme: light)").matches ? "day" : "night";
    document.getElementById("temaCss").href = "/themes/" + tema + ".css";
    return cargarIdioma(idiomaInicial());
  }).catch(() => cargarIdioma(idiomaInicial()));
})();
