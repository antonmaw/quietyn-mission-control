/* Convert the English dashboard payload into the shape the maps already read. */
(function (root) {
  function cityForMaps(city) {
    const buildings = (city.buildings || city.edificios || []).map((building) => {
      const site = building.site || building.obra;
      const milestones = building.milestones || building.hitos || [];
      const done = milestones.filter((item) => item.done || item.hecho).length;
      const status = building.status || building.estado;
      const unfinished = milestones.length ? done < milestones.length : status === "construction" || status === "obras";
      return {
        id: building.id === "hq" ? "sede" : building.id === "site" ? "obra" : building.id,
        nombre: building.name || building.nombre,
        estado: unfinished ? "obras" : (status === "construction" || status === "obras" ? "running" : status),
        color: /^#[0-9a-f]{6}$/i.test(building.color || "") ? building.color : "",
        puerta: building.door || building.puerta,
        lab: building.label || building.lab,
        poly: building.poly,
        plantas: (building.floors || building.plantas || []).map((floor) => ({
          n: floor.label || floor.n,
          sala: floor.room || floor.sala,
        })),
        obra: site ? {
          cx: site.cx, cy: site.cy, w: site.w, h: site.h,
          alto: site.height || site.alto,
          parcela: site.plot || site.parcela,
        } : undefined,
        hitos: milestones.map((item) => ({ n: item.label || item.n, hecho: item.done || item.hecho })),
        andamios: building.scaffolds ?? building.andamios ?? unfinished,
        grua: building.crane ?? building.grua ?? unfinished,
        vallas: building.fences ?? building.vallas ?? unfinished,
      };
    });
    const location = city.location || city.ubicacion || {};
    return {
      ubicacion: {
        ciudad: location.city || location.ciudad,
        lat: location.lat,
        lon: location.lon,
        zona: location.timezone || location.zona,
      },
      edificios: buildings,
      nodos: city.nodes || city.nodos || {},
      aristas: city.edges || city.aristas || [],
      salas: city.rooms || city.salas || {},
    };
  }

  function forMaps(payload) {
    const sections = payload.sections || payload.secciones || {};
    const city = ((sections.city || sections.ciudad || {}).data) || ((sections.city || sections.ciudad || {}).datos) || {};
    const bots = ((payload.live || payload.vivo || {}).bots || []).map((bot) => ({
      id: bot.id,
      nombre: bot.name || bot.nombre,
      org: bot.org === "shared" ? "comun" : bot.org,
      color: bot.color,
      activo: bot.active ?? bot.activo,
      que: bot.task || bot.que || "",
      estado: bot.status || bot.estado,
      grupo: bot.group || bot.grupo,
    }));
    const list = (name) => { const data = (sections[name] || {}).data; return Array.isArray(data) ? data : []; };
    const waiting = ((sections.waiting || sections.esperan || {}).data) || ((sections.waiting || {}).datos) || [];
    return {
      ahora: payload.now || payload.ahora,
      monitor: { lanzado: (payload.monitor || {}).started, version: (payload.monitor || {}).version },
      organizaciones: (payload.organizations || payload.organizaciones || []).map((org) => ({
        id: org.id,
        nombre: org.name || org.nombre,
      })),
      secciones: {
        ciudad: { datos: cityForMaps(city) },
        oficina: { datos: (sections.office || {}).data || {} },
        esperan: { datos: waiting.map((item) => ({
          t: item.title || item.t,
          bot: item.bot,
          s: item.detail || item.s,
        })) },
        hecho: { datos: list("done").map((item) => ({ t: item.title })) },
        aparcada: { datos: list("parked").map((item) => ({ t: item.title })) },
        todo: { datos: list("todo").map((item) => ({ t: item.title || item.text })) },
        ideas: { datos: list("ideas").map((item) => ({ t: item.title })) },
        rutinas: { datos: list("routines").map((item) => ({ n: item.name, t: item.time })) },
        rutinas_activas: { datos: { v: list("routines").length } },
        diario: { datos: { entradas: ((sections.journal || {}).data || {}).entries || [] } },
        repos: { datos: { repos: (((sections.repos || {}).data || {}).repos || []).map((repo) => ({ nombre: repo.name })) } },
      },
      vivo: {
        bots: bots,
        activos: (payload.live || payload.vivo || {}).active || (payload.live || {}).activos || 0,
        rutinas: (payload.live || payload.vivo || {}).routines || (payload.live || {}).rutinas || [],
      },
    };
  }

  root.MCMapPayload = { forMaps: forMaps, cityForMaps: cityForMaps };
  if (typeof module !== "undefined" && module.exports) module.exports = root.MCMapPayload;
})(typeof window !== "undefined" ? window : globalThis);
