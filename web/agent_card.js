/* Card shown on top of any map: an agent with its nightly dreams, or a building with its milestones. */
(function (raiz) {
  const estado = { data: null, text: {}, locale: "en", tipo: "", id: "", firma: "", vuelta: null };

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const t = (clave, reserva) => estado.text[clave] || reserva;
  const ficha = () => document.getElementById("ficha");
  const enlace = (url) => (/^https?:\/\//i.test(url || "") ? url : "");

  function fecha(valor) {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(valor || "") ? new Date(valor + "T12:00:00") : null;
    return d ? d.toLocaleDateString(estado.locale === "es" ? "es-ES" : "en-GB", { weekday: "short", day: "numeric", month: "short" }) : valor || "";
  }

  const agentes = () => ((estado.data || {}).live || {}).bots || [];
  const seccion = (id) => (((estado.data || {}).sections || {})[id] || {}).data || {};
  const suenosDe = (bot) => ((seccion("dreams").bots || {})[bot.slug] || {}).history || [];
  const esNoche = () => !!raiz.MCLuz && raiz.MCLuz.actual().noche > 0.5;
  const trabaja = (bot) => bot.status === "work" || bot.status === "wait";

  function etiquetaEstado(bot) {
    if (trabaja(bot)) return bot.status === "work" ? t("stateWork", "Working") : t("stateWait", "Waiting");
    if (esNoche()) return t("stateAsleep", "Asleep at home");
    return bot.status === "sleep" ? t("stateSleep", "Nightly dream") : t("stateIdle", "Idle");
  }

  function bloque(clave, reserva, items, pinta) {
    if (!items || !items.length) return "";
    return "<h5>" + esc(t(clave, reserva)) + "</h5><ul>" + items.map((item) => "<li>" + pinta(item) + "</li>").join("") + "</ul>";
  }

  function noche(n) {
    return '<p class="sueno-resumen">' + esc(n.summary) + "</p>" +
      bloque("dreamLoose", "Loose ends", n.loose, (x) => {
        const url = enlace(x.link);
        return (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(x.text) + "</a>" : esc(x.text)) +
          (x.type && x.type !== "loose end" ? ' <i class="badge">' + esc(x.type) + "</i>" : "");
      }) +
      bloque("dreamPending", "Pending", n.pending, (x) => (x.status === "closed" ? "<s>" + esc(x.text) + "</s> " + '<i class="badge">' + esc(t("dreamClosed", "closed")) + "</i>" : esc(x.text)) +
        (x.due && x.status !== "closed" ? ' <span class="stamp">' + esc(t("dreamDue", "due")) + " " + esc(fecha(x.due)) + "</span>" : "")) +
      bloque("dreamLessons", "Lessons", n.lessons, esc) +
      bloque("dreamQuestions", "Questions", n.questions, esc) +
      bloque("dreamReflections", "Reflections", n.reflections, esc);
  }

  function htmlAgente(bot) {
    const noches = suenosDe(bot);
    const org = (((estado.data || {}).organizations) || []).find((o) => o.id === bot.org);
    return '<button type="button" class="ficha-cerrar" data-cerrar aria-label="' + esc(t("close", "Close")) + '">×</button>' +
      '<div class="ficha-cab"><div class="avatar"></div><div><h3>' + esc(bot.name) + "</h3><p><i class=\"pill " + esc(bot.status) + '">' + esc(etiquetaEstado(bot)) + "</i>" +
      (org ? ' <span class="muted">' + esc(org.name) + "</span>" : "") + "</p></div></div>" +
      '<span hidden data-prev="reposo" class="on"></span>' +
      (bot.task ? "<p>" + esc(bot.task) + "</p>" : "") +
      "<h4>" + esc(t("dreamsRecent", "Nightly dreams")) + "</h4>" +
      (noches.length ? noches.map((n, i) => "<details" + (i ? "" : " open") + "><summary>" + esc(fecha(n.date)) + "</summary>" + noche(n) + "</details>").join("")
        : '<p class="muted">' + esc(t("dreamsNone", "No dreams yet. They appear after the first nightly review.")) + "</p>");
  }

  function htmlEdificio(e) {
    const hitos = e.milestones || [];
    const hechos = hitos.filter((h) => h.done).length;
    const ids = new Set(((seccion("city").buildings) || []).map((b) => b.id));
    const suyos = agentes().filter((b) => {
      const casa = b.org === "shared" ? "hq" : b.org;
      return ids.has(casa) ? casa === e.id : e.id === Array.from(ids)[0];
    });
    const fase = !hitos.length || hechos === hitos.length ? t("buildDone", "Finished") : (hechos ? t("buildProgress", "Under construction") : t("buildLot", "Fenced lot, foundations only"));
    return '<button type="button" class="ficha-cerrar" data-cerrar aria-label="' + esc(t("close", "Close")) + '">×</button>' +
      "<h3>" + esc(e.name) + '</h3><p><i class="badge">' + esc(fase) + "</i>" + (hitos.length ? ' <span class="muted">' + hechos + "/" + hitos.length + " " + esc(t("buildMilestones", "milestones")) + "</span>" : "") + "</p>" +
      (hitos.length ? '<ol class="hitos">' + hitos.map((h) => '<li class="' + (h.done ? "hecho" : "") + '">' + esc(h.label) +
        (typeof h.done === "string" ? ' <span class="stamp">' + esc(fecha(h.done)) + "</span>" : "") + "</li>").join("") + "</ol>" : "") +
      (suyos.length ? "<h4>" + esc(t("buildAgents", "Agents")) + "</h4>" + suyos.map((b) => '<button type="button" class="ficha-agente" data-agent="' + esc(b.id) + '"><span>' + esc(b.name) +
        '</span><i class="pill ' + esc(b.status) + '">' + esc(etiquetaEstado(b)) + "</i></button>").join("") : "");
  }

  function html() {
    if (estado.tipo === "agente") {
      const bot = agentes().find((b) => String(b.id) === estado.id);
      return bot ? htmlAgente(bot) : "";
    }
    const edificio = (seccion("city").buildings || []).find((b) => b.id === estado.id);
    return edificio ? htmlEdificio(edificio) : "";
  }

  function pintar(nueva) {
    const caja = ficha();
    if (!caja || !estado.tipo) return;
    const contenido = html();
    if (!contenido) { cerrar(); return; }
    if (contenido === estado.firma) return;
    const abiertas = nueva ? null : Array.from(caja.querySelectorAll("details")).map((d) => d.open);
    const y = caja.scrollTop;
    estado.firma = contenido;
    caja.innerHTML = contenido;
    caja.hidden = false;
    if (abiertas) {
      caja.querySelectorAll("details").forEach((d, i) => { if (abiertas[i] !== undefined) d.open = abiertas[i]; });
      caja.scrollTop = y;
    } else {
      caja.scrollTop = 0;
      caja.querySelector("[data-cerrar]").focus({ preventScroll: true });
    }
  }

  function abrir(tipo, id) {
    if (ficha().hidden) estado.vuelta = document.activeElement;
    estado.tipo = tipo;
    estado.id = String(id);
    estado.firma = "";
    ficha().hidden = true;
    pintar(true);
  }

  function cerrar() {
    const caja = ficha();
    estado.tipo = "";
    estado.firma = "";
    if (!caja || caja.hidden) return;
    caja.hidden = true;
    caja.innerHTML = "";
    if (estado.vuelta && estado.vuelta.isConnected) estado.vuelta.focus({ preventScroll: true });
  }

  const A_PAYLOAD = { sede: "hq", obra: "site" };
  raiz.abrirFicha = (id) => abrir("agente", id);
  raiz.abrirEdificio = (id) => {
    const existe = (seccion("city").buildings || []).some((b) => b.id === id);
    abrir("edificio", existe ? id : A_PAYLOAD[id] || id);
  };
  raiz.MCFicha = {
    cerrar,
    abierta: () => !!estado.tipo,
    actualizar(data, text, locale) {
      estado.data = data;
      estado.text = text || {};
      estado.locale = locale || "en";
      pintar(false);
    },
  };

  document.addEventListener("click", (ev) => {
    if (ev.target.closest("#ficha [data-cerrar]")) { cerrar(); return; }
    const agente = ev.target.closest("[data-agent]");
    if (agente) {
      raiz.abrirFicha(agente.dataset.agent);
      if (!agente.closest("#ciudad")) document.getElementById("ciudad").scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    const edificio = ev.target.closest("[data-building]");
    if (edificio) raiz.abrirEdificio(edificio.dataset.building);
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && estado.tipo) { ev.stopPropagation(); cerrar(); } }, true);
})(window);
