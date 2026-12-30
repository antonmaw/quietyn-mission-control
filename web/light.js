/* One clock and one sun for every map. The place and the time zone come from the config; the sun comes from sky.js. */
(function (raiz) {
  let zona = "";

  function configurar(cfg) {
    const lugar = (cfg && cfg.location) || {};
    if (raiz.CieloLocal) raiz.CieloLocal.configurar(lugar);
    zona = zonaValida(cfg && cfg.timezone);
  }

  function zonaValida(valor) {
    if (!valor) return "";
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: valor });
      return valor;
    } catch (_) {
      return "";
    }
  }

  function hora(fecha, idioma) {
    const opciones = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    if (zona) opciones.timeZone = zona;
    return new Intl.DateTimeFormat(idioma === "es" ? "es-ES" : "en-GB", opciones).format(fecha || new Date());
  }

  function tramo(valor, desde, hasta) {
    return Math.max(0, Math.min(1, (valor - desde) / (hasta - desde)));
  }

  /* From the sun's altitude to what the maps read. `noche` goes from 0 with the sun up to 1 in full darkness. */
  function desdeSol(altura, manana) {
    const noche = 1 - tramo(altura, -8, 1);
    const dorado = tramo(altura, -2, 2) * (1 - tramo(altura, 4, 12));
    const bajo = tramo(altura, -9, -3) * (1 - tramo(altura, -1, 4));
    return {
      altura, noche,
      dorM: manana ? dorado : 0,
      dorT: manana ? 0 : dorado,
      rosa: manana ? bajo : 0,
      ata: manana ? 0 : bajo,
      estrellas: 1 - tramo(altura, -14, -5),
      fl: [],
    };
  }

  function actual(fecha) {
    const ahora = fecha || new Date();
    if (!raiz.CieloLocal) return desdeSol(30, true);
    const sol = raiz.CieloLocal.posicionSol(ahora);
    return desdeSol(sol.altDeg, sol.haDeg < 0);
  }

  function aplicar() {
    const luz = actual();
    document.documentElement.style.setProperty("--sn", luz.noche.toFixed(3));
    return luz;
  }

  const api = { configurar, zonaValida, hora, desdeSol, actual, aplicar };
  raiz.MCLuz = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
