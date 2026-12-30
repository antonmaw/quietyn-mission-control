/* City that grows. Every building is a project: one floor per finished milestone. The sun and the agents set the lights. */
(function (raiz) {
  const COLS = 4;
  const W = 160;
  const H = 80;
  const PLANTA = 17;
  const ALTO_MAX = 102;
  const ACERA = 0.34;
  const CALLE = 0.1;
  const PASO = 0.05;
  const AGENTE = { w: 30, h: 36, pie: 0.12 };
  const ANCHO_MIN = 640;
  const NIVEL_PX = 24;
  const MS_POR_PASO = 55;
  const CESPED = "#6f9f58";
  const MUROS = [
    ["#d9cdb4", "#a8987c", "#f3ead6", "#cbbd9f"],
    ["#d99a72", "#a96f4e", "#f0bd9a", "#c48a66"],
    ["#c3ccd8", "#8d9aad", "#e6ecf4", "#aab6c8"],
    ["#c98f86", "#955f58", "#e6b5ad", "#b27a72"],
    ["#b9c9ae", "#87997c", "#dbe7d2", "#a3b597"],
    ["#d8c98f", "#a5965f", "#f0e5b8", "#c2b37a"],
  ];
  const TECHOS = [["#1c2e72", "#16245a"], ["#5a3328", "#47281f"], ["#27485e", "#1e3849"], ["#3d3354", "#2f2742"], ["#2f4a36", "#24392a"], ["#4d4226", "#3b331d"]];
  const agentes = new Map();
  let firma = "";
  let marco = null;
  let zoom = 1;
  let ultimo = null;
  let reparto = null;
  let vigia = null;
  let paseando = false;

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const texto = (clave, reserva) => (raiz.MC_I18N && raiz.MC_I18N[clave]) || reserva;
  /* From one colour to the four tones of a building: left wall, right wall and their light edges. */
  function tonos(hex) {
    const n = parseInt(hex.slice(1), 16);
    const mezcla = (k, hacia) => "#" + [16, 8, 0].map((d) => Math.round(((n >> d) & 255) * (1 - k) + hacia * k).toString(16).padStart(2, "0")).join("");
    return [mezcla(0.12, 255), mezcla(0.3, 0), mezcla(0.5, 255), mezcla(0.08, 0)];
  }
  const iso = (i, j) => [(i - j) * W, (i + j) * H];
  const puntos = (lista) => lista.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const rombo = (i, j, m) => [iso(i - m, j - m), iso(i + m, j - m), iso(i + m, j + m), iso(i - m, j + m)];
  const poligono = (lista, color, extra) => '<polygon points="' + puntos(lista) + '" fill="' + color + '" ' + (extra || "") + "/>";
  const azar = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

  function huella(id) {
    let h = 2166136261;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  /* Buildings fill a grid in the order of city.json. The last row is the neighbourhood where agents live. */
  function plano(edificios) {
    const filas = Math.max(2, Math.ceil(edificios.length / COLS));
    const lotes = edificios.map((e, n) => {
      const i = n % COLS;
      const j = Math.floor(n / COLS);
      const [cx, cy] = iso(i, j);
      return Object.assign({}, e, {
        i, j,
        obra: {
          cx, cy: cy - 4, w: 66, h: 33, alto: Math.min(PLANTA, ALTO_MAX / Math.max(1, (e.hitos || []).length, (e.plantas || []).length)),
          parcela: rombo(i, j, 0.27), muro: e.color ? tonos(e.color) : MUROS[n % MUROS.length], techo: TECHOS[n % TECHOS.length],
        },
      });
    });
    const casas = [];
    for (let i = 0; i < COLS; i++) [-0.17, 0.17].forEach((d) => casas.push({ i: i + d, j: filas }));
    const x0 = -(filas + 1.24) * W - 14, x1 = (COLS + 0.24) * W + 14;
    const y0 = Math.min(-1.24 * H, ...lotes.map((e) => cima(e) - 84)), y1 = (COLS + filas + 0.24) * H + 14;
    return { filas, lotes, casas, vista: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  }

  /* ---------- What takes up space, as convex polygons in drawing units ---------- */

  const conGrua = (e) => e.grua && e.estado === "obras";
  const caja = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  function silueta(e) {
    const o = e.obra, n = raiz.plantasObra(e);
    const alto = n * o.alto + (e.estado === "obras" ? (e.andamios ? o.alto : 0) : 0);
    return [[o.cx - o.w, o.cy - alto], [o.cx, o.cy - o.h - alto], [o.cx + o.w, o.cy - alto], [o.cx + o.w, o.cy], [o.cx, o.cy + o.h], [o.cx - o.w, o.cy]];
  }

  function grua(e) {
    if (!conGrua(e)) return [];
    const g = raiz.gruaDe(e);
    return [
      caja(g.mx - 10, g.ty - 14, g.mx + 10, g.my + 8),
      [[g.mx - g.contra, g.ty + 12], [g.mx - g.contra, g.ty], [g.mx, g.ty - 15], [g.mx + g.brazo, g.ty + 4], [g.mx + g.brazo, g.ty + 10]],
      caja(g.hx - 4, g.ty, g.hx + 4, g.hf + 7),
    ];
  }

  function cima(e) {
    const techo = e.obra.cy - e.obra.h - raiz.plantasObra(e) * e.obra.alto;
    return conGrua(e) ? Math.min(techo, raiz.gruaDe(e).ty - 15) : techo;
  }

  function obstaculos(p) {
    const lista = [];
    p.lotes.forEach((e) => {
      lista.push(silueta(e), ...grua(e));
      if (e.estado === "obras") {
        const x = e.obra.cx + e.obra.w * 0.55, y = e.obra.cy + e.obra.h * 1.05;
        lista.push(caja(x - 15, y - 20, x + 15, y + 8));
      }
    });
    p.casas.forEach((c) => {
      const [x, y] = iso(c.i, c.j);
      lista.push(caja(x - 26, y - 38, x + 24, y + 12));
    });
    postes(p).forEach(([x, y]) => lista.push(caja(x - 3, y - 29, x + 3, y + 1)));
    return lista;
  }

  function choca(a, b) {
    for (const [uno, otro] of [[a, b], [b, a]]) {
      for (let k = 0; k < uno.length; k++) {
        const p = uno[k], q = uno[(k + 1) % uno.length], nx = q[1] - p[1], ny = p[0] - q[0];
        const lado = (lista) => lista.map((v) => (v[0] - p[0]) * nx + (v[1] - p[1]) * ny);
        if (Math.max(...lado(uno)) <= Math.min(...lado(otro)) || Math.max(...lado(otro)) <= Math.min(...lado(uno))) return false;
      }
    }
    return true;
  }

  const limites = (q) => { const x = q.map((v) => v[0]), y = q.map((v) => v[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const cerca = (c, l) => c[0][0] < l[2] && c[2][0] > l[0] && c[0][1] < l[3] && c[2][1] > l[1];
  /* `c` is an upright box and `q` a polygon with its limits: { q, l }. */
  const pisa = (c, o) => cerca(c, o.l) && choca(c, o.q);

  /* ---------- One label per building ---------- */

  /* `medidas` are the label sizes on screen and `escala` is pixels per drawing unit. Each label keeps free room above or below for its level banner.
     Returns the centre of every label, or null when they do not all fit. */
  function rotular(p, medidas, escala) {
    const forma = (q) => ({ q, l: limites(q) });
    const gruas = p.lotes.map((e) => grua(e).map(forma)), siluetas = p.lotes.map((e) => forma(silueta(e))), v = p.vista, aire = 4 / escala;
    const opciones = p.lotes.map((e, n) => {
      const w = Math.max(medidas[e.id].w, 72) / escala, h = medidas[e.id].h / escala, extra = NIVEL_PX / escala;
      const techo = e.obra.cy - e.obra.h - raiz.plantasObra(e) * e.obra.alto;
      const lista = [];
      for (let dy = -130; dy <= 110; dy += 8) for (let dx = -96; dx <= 96; dx += 8) for (const abajo of [false, true]) {
        const x = e.obra.cx + dx, y = techo - 5 - h / 2 + dy;
        const zona = caja(x - w / 2 - aire, y - h / 2 - (abajo ? 0 : extra) - aire, x + w / 2 + aire, y + h / 2 + (abajo ? extra : 0) + aire);
        if (zona[0][0] < v.x || zona[0][1] < v.y || zona[2][0] > v.x + v.w || zona[2][1] > v.y + v.h) continue;
        const toca = (k) => gruas[k].some((g) => pisa(zona, g));
        if (gruas.some((_, k) => k !== n && toca(k))) continue;
        const letrero = caja(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
        const ajenos = siluetas.filter((s, k) => k !== n && pisa(letrero, s)).length;
        lista.push({ x, y, zona, l: limites(zona), abajo, ajenos, coste: Math.abs(dx) * 0.8 + Math.abs(dy) + ajenos * 400 + (toca(n) ? 70 : 0) + (abajo ? 6 : 0) });
      }
      return { id: e.id, lista: lista.sort((a, b) => a.coste - b.coste) };
    }).sort((a, b) => a.lista.length - b.lista.length);
    const resolver = () => {
      const puestos = [];
      let intentos = 0;
      const colocar = (k) => {
        if (k === opciones.length) return true;
        for (const o of opciones[k].lista) {
          if (++intentos > 20000) return false;
          if (puestos.some((q) => cerca(o.zona, q.l))) continue;
          puestos.push(o);
          if (colocar(k + 1)) return true;
          puestos.pop();
        }
        return false;
      };
      return colocar(0) ? puestos : null;
    };
    /* A label pushed onto a neighbour chooses first in the next try. */
    let mejor = null;
    for (let k = 0; k < 6; k++) {
      const puestos = resolver();
      if (!puestos) break;
      const coste = puestos.reduce((n, o) => n + o.coste, 0), peor = puestos.findIndex((o) => o.ajenos);
      if (!mejor || coste < mejor.coste) mejor = { coste, sitios: Object.fromEntries(opciones.map((o, n) => [o.id, puestos[n]])) };
      if (peor < 1) break;
      opciones.unshift(opciones.splice(peor, 1)[0]);
    }
    return mejor && mejor.sitios;
  }

  /* ---------- Streets ---------- */

  const cuerpo = (x, y, t) => caja(x - (AGENTE.w * t) / 2, y - AGENTE.h * t * (1 - AGENTE.pie), x + (AGENTE.w * t) / 2, y + AGENTE.h * t * AGENTE.pie);
  const clave = (a, b) => a + "," + b;

  /* Every point of the streets where a whole agent can be seen without touching anything. */
  function calles(p, tapan, t) {
    const libres = new Map();
    const formas = tapan.map((q) => ({ q, l: limites(q) }));
    const enCalle = (u) => Math.abs(u - Math.floor(u) - 0.5) <= CALLE + 1e-6;
    for (let a = -12; a <= Math.round((COLS - 0.4) / PASO); a++) for (let b = -12; b <= Math.round((p.filas + 0.6) / PASO); b++) {
      const i = a * PASO, j = b * PASO;
      if (!enCalle(i) && !enCalle(j)) continue;
      const [x, y] = iso(i, j), c = cuerpo(x, y, t);
      if (formas.some((o) => pisa(c, o))) continue;
      libres.set(clave(a, b), { a, b, i, j, x, y });
    }
    return libres;
  }

  const seTocan = (q, r, t) => Math.abs(q.x - r.x) < AGENTE.w * t + 1 && Math.abs(q.y - r.y) < AGENTE.h * t + 1;

  /* Shortest way along the visible street that touches nobody in `ocupados`, or null. */
  function ruta(libres, desde, hasta, ocupados, t) {
    const pasa = (q) => q && !ocupados.some((o) => seTocan(o, q, t));
    const inicio = libres.get(clave(desde.a, desde.b)), fin = libres.get(clave(hasta.a, hasta.b));
    if (!pasa(inicio) || !pasa(fin)) return null;
    const previo = new Map([[inicio, null]]), cola = [inicio];
    for (let k = 0; k < cola.length; k++) {
      const q = cola[k];
      if (q === fin) {
        const camino = [];
        for (let r = q; r; r = previo.get(r)) camino.unshift(r);
        return camino;
      }
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([da, db]) => {
        const r = libres.get(clave(q.a + da, q.b + db));
        if (r && !previo.has(r) && pasa(r)) { previo.set(r, q); cola.push(r); }
      });
    }
    return null;
  }

  /* Where an agent wants to be: at its project while it works or rests by day, at home and asleep after dark. */
  function destino(b, p, edificios, noche) {
    const enCasa = !trabaja(b) && (noche || b.estado === "sleep");
    if (enCasa) {
      const n = huella(b.id) % p.casas.length, [x, y] = iso(p.casas[n].i, p.casas[n].j);
      return { lugar: "casa" + n, x, y: y + 40, modo: "sleep" };
    }
    const lote = p.lotes.find((l) => l.id === edificioDe(b, edificios));
    return lote ? { lugar: lote.id, x: lote.obra.cx, y: lote.obra.cy + lote.obra.h + 26, modo: trabaja(b) ? b.estado : "charge" } : null;
  }

  /* One free spot for each agent, as near as possible to where it wants to be. An agent that has not moved keeps its spot. */
  function repartir(bots, p, edificios, noche, tapan, previos) {
    for (const t of [1, 0.8, 0.62, 0.48]) {
      const libres = calles(p, tapan, t), puestos = new Map(), ocupados = [], orden = {};
      const lista = bots.map((b) => ({ b, d: destino(b, p, edificios, noche) })).filter((q) => q.d);
      const fijar = (q, s) => { ocupados.push(s); puestos.set(q.b.id, Object.assign({}, s, { lugar: q.d.lugar, modo: q.d.modo })); };
      const pendientes = lista.filter((q) => {
        const antes = previos && previos.get(q.b.id), s = antes && antes.lugar === q.d.lugar && libres.get(clave(antes.a, antes.b));
        if (!s || ocupados.some((o) => seTocan(o, s, t))) return true;
        fijar(q, s);
        return false;
      });
      pendientes.forEach((q) => { q.n = orden[q.d.lugar] = (orden[q.d.lugar] || 0) + 1; });
      pendientes.sort((q, r) => q.n - r.n);
      const todos = Array.from(libres.values());
      const cabe = pendientes.every((q) => {
        let mejor = null, coste = Infinity;
        todos.forEach((s) => {
          const c = Math.hypot(s.x - q.d.x, (s.y - q.d.y) * 1.5);
          if (c < coste && !ocupados.some((o) => seTocan(o, s, t))) { mejor = s; coste = c; }
        });
        if (mejor) fijar(q, mejor);
        return mejor;
      });
      if (cabe || t === 0.48) return { talla: t, libres, puestos };
    }
    return null;
  }

  function arbol(x, y, s) {
    return '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + s.toFixed(2) + ')"><ellipse cx="0" cy="1" rx="9" ry="4" fill="#0003"/>' +
      '<rect x="-1.6" y="-8" width="3.2" height="9" fill="#6b4a30"/><circle cx="0" cy="-15" r="9" fill="#3f7d3a"/><circle cx="-4" cy="-11" r="6.5" fill="#356c32"/><circle cx="3" cy="-18" r="5.5" fill="#5b9c4c"/></g>';
  }

  function suelo(p) {
    const a = -0.62, b = COLS - 0.38, c = p.filas + 0.62;
    let s = poligono([iso(a - 0.16, a - 0.16), iso(b + 0.16, a - 0.16), iso(b + 0.16, c + 0.16), iso(a - 0.16, c + 0.16)], "#5d8f4b");
    s += poligono([iso(a, a), iso(b, a), iso(b, c), iso(a, c)], "#4a505c");
    const linea = (u, v) => '<line x1="' + u[0] + '" y1="' + u[1] + '" x2="' + v[0] + '" y2="' + v[1] + '" stroke="#d9dde6" stroke-width="1.6" stroke-dasharray="9 11" opacity=".55"/>';
    for (let i = 0; i <= COLS; i++) s += linea(iso(i - 0.5, a), iso(i - 0.5, c));
    for (let j = 0; j <= p.filas + 1; j++) s += linea(iso(a, j - 0.5), iso(b, j - 0.5));
    return s;
  }

  function parcela(i, j, verde) {
    let s = poligono(rombo(i, j, ACERA), "#b9bcc4") + poligono(rombo(i, j, ACERA - 0.025), verde ? "#6ba355" : "#a7a294");
    if (verde) [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26]].forEach((d, k) => {
      const [x, y] = iso(i + d[0], j + d[1]);
      s += arbol(x, y, 0.85 + azar(i * 9 + k, j) * 0.4);
    });
    return s;
  }

  function casa(c, n, ventana) {
    const [cx, cy] = iso(c.i, c.j);
    const w = 23, h = 11.5, a = 17;
    const muro = MUROS[(n + 1) % MUROS.length];
    const teja = ["#a5493a", "#7b4a63", "#48698a", "#8a6a34"][n % 4];
    let base = poligono([[cx - w, cy], [cx, cy + h], [cx, cy + h - a], [cx - w, cy - a]], muro[0], 'stroke="#3a3328" stroke-width=".7"');
    base += poligono([[cx, cy + h], [cx + w, cy], [cx + w, cy - a], [cx, cy + h - a]], muro[1], 'stroke="#3a3328" stroke-width=".7"');
    base += poligono([[cx + w, cy - a], [cx + w / 2, cy - a - 15 + h / 2], [cx, cy + h - a]], muro[1], 'stroke="#3a3328" stroke-width=".7"');
    base += poligono([[cx - w - 2, cy - a + 1], [cx - w / 2 - 1, cy - a - 15 - h / 2], [cx + w / 2, cy - a - 15 + h / 2], [cx + 1, cy + h - a + 2]], teja, 'stroke="#3a2820" stroke-width=".7"');
    base += poligono([[cx + w / 2, cy - a - 15 + h / 2], [cx - w / 2 - 1, cy - a - 15 - h / 2], [cx + w * 0.55, cy - a - h * 0.62]], teja, 'opacity=".75"');
    base += poligono([[cx + 8, cy + h - 4], [cx + 14, cy + h - 7], [cx + 14, cy + h - 18], [cx + 8, cy + h - 15]], "#4b3626");
    const v = [[cx - 16, cy + 1], [cx - 8, cy + 5], [cx - 8, cy - 4], [cx - 16, cy - 8]];
    base += poligono(v, "#2a3a58", 'stroke="#efe8d6" stroke-width=".7"');
    return { base, luces: ventana ? poligono(v, "#6c86b8", 'opacity=".55"') : "" };
  }

  function postes(p) {
    const lista = [];
    for (let i = 0; i <= COLS; i++) for (let j = 0; j <= p.filas + 1; j++) if ((i + j) % 2 === 0) lista.push(iso(i - 0.64, j - 0.64));
    return lista;
  }

  function farolas(p, tapan) {
    let base = "", luces = "";
    postes(p).forEach(([x, y]) => {
      base += '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 25) + '" stroke="#2c3240" stroke-width="1.8"/><circle cx="' + x + '" cy="' + (y - 26) + '" r="2.6" fill="#e8e2c8"/>';
      if (tapan.some(([tx, ty, alto]) => Math.abs(x - tx) < 62 && y < ty + 8 && y > ty - alto - 26)) return;
      luces += '<ellipse cx="' + x + '" cy="' + y + '" rx="52" ry="26" fill="url(#charco)"/><circle cx="' + x + '" cy="' + (y - 26) + '" r="3" fill="#fff1c2"/>';
    });
    return { base, luces };
  }

  /* Tints laid over the drawing, bottom to top. The frame around it uses the same ones. */
  function velos(luz) {
    return [
      { color: "#ffb060", opacidad: Math.max(luz.dorM, luz.dorT) * 0.2 },
      { color: "#8a4a7a", opacidad: Math.max(luz.rosa, luz.ata) * 0.22 },
      { color: "#0a1238", opacidad: luz.noche * 0.68 },
    ];
  }

  function fondo(luz) {
    const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const mezcla = velos(luz).reduce((base, velo) => {
      const encima = canales(velo.color);
      return base.map((v, i) => v + (encima[i] - v) * velo.opacidad);
    }, canales(CESPED));
    return "rgb(" + mezcla.map(Math.round).join(", ") + ")";
  }

  /* Pure: the same data and light always give the same drawing. */
  function escena(edificios, activosPor, luz, duermenEn) {
    const p = plano(edificios);
    const piezas = [];
    const f = farolas(p, p.lotes.map((e) => [e.obra.cx, e.obra.cy, raiz.plantasObra(e) * e.obra.alto]));
    let luces = f.luces;
    p.lotes.forEach((e) => {
      const capas = raiz.obraCapas(e, (activosPor[e.id] || 0) > 0);
      piezas.push([e.i + e.j, parcela(e.i, e.j, e.estado !== "obras") + '<g data-edif="' + esc(e.id) + '">' + capas.base + "</g>"]);
      luces += capas.luces;
    });
    for (let n = p.lotes.length; n < p.filas * COLS; n++) piezas.push([(n % COLS) + Math.floor(n / COLS), parcela(n % COLS, Math.floor(n / COLS), true)]);
    for (let i = 0; i < COLS; i++) piezas.push([i + p.filas - 0.3, parcela(i, p.filas, true)]);
    p.casas.forEach((c, n) => {
      const k = casa(c, n, duermenEn && duermenEn.has(n));
      piezas.push([c.i + c.j, k.base]);
      luces += k.luces;
    });
    piezas.sort((a, b) => a[0] - b[0]);
    const v = p.vista;
    const marcoSvg = 'x="' + v.x + '" y="' + v.y + '" width="' + v.w + '" height="' + v.h + '"';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [v.x, v.y, v.w, v.h].join(" ") + '" role="img" aria-label="' + esc(texto("cityAlt", "City of projects")) + '">' +
      '<defs><radialGradient id="charco"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' +
      "<rect " + marcoSvg + ' fill="' + CESPED + '"/>' + suelo(p) + f.base + piezas.map((x) => x[1]).join("") +
      velos(luz).map((velo) => "<rect " + marcoSvg + ' class="velo" fill="' + velo.color + '" opacity="' + velo.opacidad.toFixed(3) + '" pointer-events="none"/>').join("") +
      '<g class="luces" opacity="' + (0.12 + luz.noche * 0.88).toFixed(3) + '" pointer-events="none">' + luces + "</g></svg>";
  }

  const edificioDe = (b, edificios) => {
    const id = b.org === "comun" ? "sede" : b.org;
    return edificios.some((e) => e.id === id) ? id : (edificios[0] || {}).id;
  };
  const trabaja = (b) => b.estado === "work" || b.estado === "wait";

  function enPantalla(p, x, y) {
    return { left: ((x - p.vista.x) / p.vista.w * 100).toFixed(2) + "%", top: ((y - p.vista.y) / p.vista.h * 100).toFixed(2) + "%" };
  }

  function retrato(a, modo) {
    if (raiz.OficinaPixel && raiz.OficinaPixel.renderBotAvatar) raiz.OficinaPixel.renderBotAvatar(a.lienzo, a.nombre, modo, performance.now() / 1000);
  }

  function situar(a, p, s) {
    a.sitio = s;
    Object.assign(a.boton.style, enPantalla(p, s.x, s.y));
    a.boton.style.zIndex = String(10 + Math.round((s.i + s.j) * 10));
    a.boton.dataset.modo = s.modo;
    retrato(a, s.modo);
  }

  /* Agents change place one at a time, so nobody crosses anybody. Those without a clear way go indoors and come out at the other side. */
  async function mover(p) {
    if (paseando) return;
    paseando = true;
    const quieto = raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (;;) {
      const cola = Array.from(agentes.values()).filter((a) => a.meta);
      if (!cola.length) break;
      let camino = null;
      const a = !quieto && cola.find((x) => {
        const otros = Array.from(agentes.values()).filter((y) => y !== x).map((y) => y.sitio);
        camino = ruta(reparto.libres, x.sitio, x.meta, otros, reparto.talla);
        return camino;
      });
      if (!a) {
        await Promise.all(cola.map((x) => (quieto ? null : x.boton.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" }).finished.catch(() => null))));
        cola.forEach((x) => {
          if (x.meta) situar(x, p, x.meta);
          x.meta = null;
          x.boton.getAnimations().forEach((n) => n.cancel());
          if (!quieto) x.boton.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        });
        break;
      }
      const meta = a.meta;
      a.boton.dataset.modo = "run";
      const paso = setInterval(() => retrato(a, "run"), 110);
      const cuadros = camino.map((q) => enPantalla(p, q.x, q.y));
      if (cuadros.length > 1) await a.boton.animate(cuadros, { duration: cuadros.length * MS_POR_PASO, easing: "linear" }).finished.catch(() => null);
      clearInterval(paso);
      if (a.meta === meta) a.meta = null;
      situar(a, p, meta);
    }
    paseando = false;
  }

  function colocarAgentes(bots, p) {
    const vistos = new Set();
    bots.forEach((b) => {
      const s = reparto.puestos.get(b.id);
      if (!s) return;
      vistos.add(b.id);
      let a = agentes.get(b.id);
      const nuevo = !a;
      if (nuevo) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "agente";
        boton.dataset.agent = b.id;
        const lienzo = document.createElement("canvas");
        lienzo.width = 60;
        lienzo.height = 72;
        boton.append(lienzo);
        a = { boton, lienzo };
        agentes.set(b.id, a);
      }
      a.nombre = b.nombre;
      a.boton.title = b.nombre;
      a.boton.setAttribute("aria-label", b.nombre);
      a.boton.style.width = (AGENTE.w * reparto.talla / p.vista.w * 100).toFixed(3) + "%";
      if (a.boton.parentNode !== marco) marco.append(a.boton);
      const cambia = !nuevo && a.sitio.lugar !== s.lugar;
      if (cambia) { if (!a.meta || a.meta.a !== s.a || a.meta.b !== s.b) a.meta = s; }
      else if (nuevo || a.sitio.x !== s.x || a.sitio.y !== s.y || a.sitio.modo !== s.modo) { a.meta = null; situar(a, p, s); }
    });
    agentes.forEach((a, id) => { if (!vistos.has(id)) { a.boton.remove(); agentes.delete(id); } });
    if (Array.from(agentes.values()).some((a) => a.meta)) mover(p);
  }

  function crearRotulos(p, activosPor) {
    marco.querySelectorAll(".marca-edif").forEach((n) => n.remove());
    p.lotes.forEach((e) => {
      const n = activosPor[e.id] || 0, nivel = raiz.nivelActivo(e);
      const marca = document.createElement("button");
      marca.type = "button";
      marca.className = "marca-edif";
      marca.dataset.building = e.id;
      marca.innerHTML = "<b>" + esc(e.nombre) + "</b><small>" + (e.hitos.length ? raiz.hitosHechos(e) + "/" + e.hitos.length : "") +
        (n ? (e.hitos.length ? " · " : "") + n + " " + esc(texto("working", "working")) : "") + "</small>";
      if (nivel) {
        const cinta = document.createElement("span");
        cinta.className = "nivel";
        cinta.style.animationDelay = "-" + (Date.now() - nivel.t) + "ms";
        cinta.textContent = texto("newLevel", "LEVEL") + " " + nivel.n + "!";
        cinta.addEventListener("animationend", () => cinta.remove());
        marca.append(cinta);
      }
      marco.append(marca);
    });
  }

  /* Sizes the drawing to the panel. If the labels need more room it grows, and the panel scrolls. */
  function encajar(p, host) {
    const razon = p.vista.w / p.vista.h, medidas = {};
    const marcas = Array.from(marco.querySelectorAll(".marca-edif"));
    marcas.forEach((m) => { medidas[m.dataset.building] = { w: m.offsetWidth, h: m.offsetHeight }; });
    const visible = Math.min(host.offsetWidth, host.offsetHeight * razon);
    let base = Math.max(visible, ANCHO_MIN), sitios = rotular(p, medidas, base / p.vista.w);
    for (let k = 0; !sitios && k < 8; k++) { base *= 1.15; sitios = rotular(p, medidas, base / p.vista.w); }
    marco.style.setProperty("--base", base.toFixed(1) + "px");
    const escala = base / p.vista.w, zonas = [];
    marcas.forEach((m) => {
      const s = sitios && sitios[m.dataset.building];
      m.hidden = !s;
      if (!s) return;
      Object.assign(m.style, enPantalla(p, s.x, s.y));
      m.classList.toggle("abajo", s.abajo);
      const t = medidas[m.dataset.building], w = t.w / escala / 2 + 2, h = t.h / escala / 2 + 2;
      zonas.push(caja(s.x - w, s.y - h, s.x + w, s.y + h));
    });
    if (base > visible + 1) { host.scrollLeft = (host.scrollWidth - host.clientWidth) / 2; host.scrollTop = (host.scrollHeight - host.clientHeight) / 2; }
    return obstaculos(p).concat(zonas);
  }

  function pintar(datos) {
    const host = document.getElementById("ciudadVista");
    if (!host) return;
    ultimo = datos;
    if (!host.offsetWidth) return;
    const ciudad = (((datos || {}).secciones || {}).ciudad || {}).datos || {};
    const edificios = ciudad.edificios || [];
    const bots = ((datos || {}).vivo || {}).bots || [];
    const luz = raiz.MCLuz.aplicar();
    const noche = luz.noche > 0.5;
    if (!marco || marco.parentNode !== host) {
      host.innerHTML = '<div class="ciudad-marco"><div class="ciudad-dibujo"></div></div>';
      marco = host.firstChild;
      firma = "";
      if (!vigia && raiz.ResizeObserver) { vigia = new raiz.ResizeObserver(() => ultimo && pintar(ultimo)); vigia.observe(host); }
    }
    raiz.nivelDetectar(edificios);
    const activosPor = {};
    bots.forEach((b) => { if (trabaja(b)) { const id = edificioDe(b, edificios); activosPor[id] = (activosPor[id] || 0) + 1; } });
    const p = plano(edificios);
    const duermenEn = new Set(noche ? bots.filter((b) => !trabaja(b)).map((b) => huella(b.id) % p.casas.length) : []);
    const nueva = JSON.stringify([edificios, activosPor, luz.noche.toFixed(2), luz.dorM.toFixed(1), luz.dorT.toFixed(1), Array.from(duermenEn), raiz.MC_I18N && raiz.MC_I18N.newLevel, host.offsetWidth, host.offsetHeight]);
    if (nueva !== firma) {
      marco.style.setProperty("--razon", (p.vista.w / p.vista.h).toFixed(4));
      marco.dataset.luz = noche ? "noche" : "dia";
      marco.parentElement.style.background = fondo(luz);
      marco.querySelector(".ciudad-dibujo").innerHTML = escena(edificios, activosPor, luz, duermenEn);
      crearRotulos(p, activosPor);
      marco.tapan = encajar(p, host);
      firma = nueva;
    }
    const previos = new Map(Array.from(agentes, ([id, a]) => [id, a.meta || a.sitio]));
    reparto = repartir(bots, p, edificios, noche, marco.tapan, previos);
    colocarAgentes(bots, p);
  }

  function acercar(factor) {
    zoom = factor ? Math.max(1, Math.min(4, zoom * factor)) : 1;
    const host = document.getElementById("ciudadVista");
    if (!host || !marco) return;
    const cx = (host.scrollLeft + host.clientWidth / 2) / host.scrollWidth;
    const cy = (host.scrollTop + host.clientHeight / 2) / host.scrollHeight;
    marco.style.setProperty("--zoom", zoom.toFixed(3));
    host.scrollLeft = cx * host.scrollWidth - host.clientWidth / 2;
    host.scrollTop = cy * host.scrollHeight - host.clientHeight / 2;
  }

  raiz.CiudadVista = { pintar, escena, plano, fondo, cima, silueta, grua, obstaculos, choca, rotular, calles, repartir, ruta, cuerpo, zoom: acercar, fit: () => acercar(0), repintar: () => ultimo && pintar(ultimo) };
  if (typeof module !== "undefined" && module.exports) module.exports = raiz.CiudadVista;
})(typeof window !== "undefined" ? window : globalThis);
