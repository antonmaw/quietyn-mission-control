/* Load the 3D world only when that map is selected. */
(function (raiz) {
  let carga = null;

  function script(src) {
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => ok();
      s.onerror = () => ko(new Error(src));
      document.body.appendChild(s);
    });
  }

  function cargar() {
    if (raiz.Mundo && raiz.THREE && raiz.Nav) return Promise.resolve();
    if (carga) return carga;
    carga = script("/maps/world-3d/vendor/three.js")
      .then(() => script("/maps/world-3d/vendor/gltf-loader.js"))
      .then(() => script("/maps/world-3d/nav.js"))
      .then(() => script("/maps/world-3d/layout_outdoor.js"))
      .then(() => script("/maps/world-3d/world3d.js"));
    carga.catch(() => { carga = null; });
    return carga;
  }

  function estadoDesde(datos) {
    const ciudad = (((datos || {}).secciones || {}).ciudad || {}).datos || {};
    if (typeof cargarCiudad === "function") cargarCiudad(ciudad);
    const edificios = ciudad.edificios || [];
    const bots = (((datos || {}).vivo || {}).bots || []).map(b => ({
      id: b.id,
      nombre: b.nombre,
      activo: b.estado === "work" || b.estado === "wait",
      estado: b.estado,
      color: b.color,
      org: b.org,
    }));
    const loc = {};
    const activos = {};
    bots.forEach(b => {
      const propio = b.org === "comun" ? "sede" : b.org;
      const edificio = edificios.some(e => e.id === propio) ? propio : (edificios[0] || {}).id;
      loc[b.nombre] = { k: edificio, i: 0 };
      if (!b.activo) return;
      if (!activos[edificio]) activos[edificio] = [];
      activos[edificio].push(b.nombre);
    });
    return {
      edificios: typeof EDIFICIOS !== "undefined" ? EDIFICIOS : (ciudad.edificios || []),
      nodos: typeof NODOS !== "undefined" ? NODOS : (ciudad.nodos || {}),
      aristas: typeof ARISTAS !== "undefined" ? ARISTAS : (ciudad.aristas || []),
      calles: typeof CALLES !== "undefined" ? CALLES : [],
      puestos: typeof PUESTOS !== "undefined" ? PUESTOS : {},
      bots: bots,
      loc: loc,
      plantas: ((((datos || {}).secciones || {}).bots || {}).datos || {}).plantas || {},
      activos: activos,
      farolas: typeof FAROLAS !== "undefined" ? FAROLAS : [],
      rejilla: ciudad.rejilla || null,
      esperan: [],
    };
  }

  const vista = { cw: 0, ch: 0, k: 1, base: 1, tx: 0, ty: 0, kmin: 0.3, kmax: 3 };
  let corriendo = false;
  const TODO_A_LA_VISTA = 0.72;
  let zoomActual = TODO_A_LA_VISTA;

  function encuadrar() {
    const host = document.getElementById("mundo3d");
    const caja = host.getBoundingClientRect();
    if (!raiz.Mundo || !caja.width || !caja.height) return;
    vista.cw = caja.width;
    vista.ch = caja.height;
    vista.base = Math.min(caja.width / 1280, caja.height / 720);
    vista.k = vista.base * zoomActual;
    vista.kmin = vista.base * 0.5;
    vista.kmax = vista.base * 4;
    vista.tx = (caja.width - 1280 * vista.k) / 2;
    vista.ty = (caja.height - 720 * vista.k) / 2;
    raiz.Mundo.vista(vista, null);
  }

  function zoom(factor) {
    zoomActual = Math.max(0.5, Math.min(4, zoomActual * factor));
    encuadrar();
  }

  function fit() {
    zoomActual = TODO_A_LA_VISTA;
    if (raiz.Mundo) raiz.Mundo.centrar();
    encuadrar();
  }

  function girar(angulo) {
    if (raiz.Mundo) raiz.Mundo.orbitar(angulo);
  }

  /* Agent labels are reused from frame to frame, so the agent is read when the button goes down. */
  function montarGestos(escena) {
    let previo = null;
    let recorrido = 0;
    const propio = (ev) => document.body.classList.contains("mapa-mundo") && ev.target.closest("#mundo3d, #rotulos3d");
    escena.addEventListener("pointerdown", (ev) => {
      if (!propio(ev) || ev.button === 1) return;
      const rotulo = ev.target.closest(".nom-bot, .etiq");
      previo = { x: ev.clientX, y: ev.clientY, bot: rotulo && rotulo.dataset.bot, edif: rotulo && rotulo.dataset.edif, gira: ev.button === 2 || ev.shiftKey };
      recorrido = 0;
    });
    raiz.addEventListener("pointermove", (ev) => {
      if (!previo) return;
      recorrido += Math.abs(ev.clientX - previo.x) + Math.abs(ev.clientY - previo.y);
      if (recorrido > 6 && previo.gira) girar((ev.clientX - previo.x) * 0.006);
      else if (recorrido > 6 && raiz.Mundo.puedeArrastrar()) raiz.Mundo.desplazar(previo.x, previo.y, ev.clientX, ev.clientY);
      previo.x = ev.clientX;
      previo.y = ev.clientY;
    });
    raiz.addEventListener("pointerup", (ev) => {
      const inicio = previo;
      previo = null;
      if (!inicio || inicio.gira || recorrido > 6) return;
      const enRotulo = inicio.bot || inicio.edif;
      const bot = enRotulo ? inicio.bot : raiz.Mundo.botBajoCursor(ev.clientX, ev.clientY);
      if (bot) { raiz.abrirFicha(bot); return; }
      const edificio = enRotulo ? inicio.edif : raiz.Mundo.bajoCursor(ev.clientX, ev.clientY);
      if (edificio) raiz.abrirEdificio(edificio);
    });
    escena.addEventListener("contextmenu", (ev) => { if (propio(ev)) ev.preventDefault(); });
    escena.addEventListener("keydown", (ev) => {
      const rotulo = ev.target.closest(".etiq");
      if (!rotulo || (ev.key !== "Enter" && ev.key !== " ")) return;
      ev.preventDefault();
      raiz.abrirEdificio(rotulo.dataset.edif);
    });
    escena.addEventListener("wheel", (ev) => {
      if (!propio(ev)) return;
      ev.preventDefault();
      zoom(ev.deltaY < 0 ? 1.1 : 1 / 1.1);
    }, { passive: false });
    raiz.addEventListener("pointercancel", () => { previo = null; });
    new ResizeObserver(() => { if (document.body.classList.contains("mapa-mundo")) encuadrar(); }).observe(escena);
  }

  function bucle(host) {
    if (corriendo) return;
    corriendo = true;
    let luz = raiz.MCLuz.aplicar();
    let visto = 0;
    const tick = (t) => {
      if (!document.body.classList.contains("mapa-mundo")) { corriendo = false; return; }
      if (t - visto > 5000) { visto = t; luz = raiz.MCLuz.aplicar(); }
      try {
        raiz.Mundo.frame(t, luz);
      } catch (err) {
        host.dataset.error = err && err.message ? err.message : "frame";
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let montado = false;

  async function mostrar(datos) {
    const host = document.getElementById("mundo3d");
    if (!host) return false;
    try {
      await cargar();
      if (!raiz.Mundo) throw new Error("no 3D");
      raiz.Mundo.sincronizar(estadoDesde(datos));
      if (!host.querySelector("canvas")) return false;
      if (!montado) { montado = true; montarGestos(document.getElementById("escena")); }
      encuadrar();
      bucle(host);
      return true;
    } catch (err) {
      const aviso = (raiz.MC_I18N && raiz.MC_I18N.map3dError) || "The 3D map could not start";
      host.innerHTML = '<p class="mapa-vacio"></p>';
      host.firstChild.textContent = aviso;
      return false;
    }
  }

  raiz.MundoBoot = { mostrar, zoom, fit, girar };
})(typeof window !== "undefined" ? window : globalThis);
