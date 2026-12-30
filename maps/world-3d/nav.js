/* Mission Control navigation and simulation.
   Street graph (nodes/edges from city.json), in-house A*, building placement,
   and a bot's phases: street → door → lobby → elevator → desk.
   No DOM or Three.js: Node tests and the in-browser map both run it. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.Nav = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const ESCALA = 0.09;
  const ALTURA = 3.05;
  /* The facade sits behind the sidewalk: asphalt does not enter the footprint. */
  const GAP = 1.22;

  const aMundo = (px, py) => [(px - 640) * ESCALA, (py - 360) * ESCALA];
  const mundoAPixel = (x, z) => [x / ESCALA + 640, z / ESCALA + 360];

  function suave(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function plantasDe(e) {
    if (e.fl && e.fl.length) return e.fl.map(f => ({ n: f[0], sala: f[1], cerrada: f[2] === 'cl' }));
    return (e.plantas || []).map(p => ({ n: p.n, sala: p.sala, cerrada: !!p.cerrada }));
  }
  function numeroPlanta(nombre) {
    const m = /Planta\s+(\d+)/i.exec(nombre || '');
    return m ? +m[1] : null;
  }
  /* 0 = ground floor (Planta 1 in the data). */
  function desdeSuelo(i, plantas) {
    const nums = plantas.map(p => numeroPlanta(p.n));
    if (nums[i] != null && nums.every(n => n != null)) return nums[i] - Math.min.apply(null, nums);
    return Math.max(0, plantas.length - 1 - i);
  }
  function indiceDeAltura(plantas, altura) {
    let mejor = Math.max(0, plantas.length - 1), dist = 1e9;
    plantas.forEach((p, i) => {
      const d = Math.abs(desdeSuelo(i, plantas) - altura);
      if (d < dist) { dist = d; mejor = i; }
    });
    return mejor;
  }

  function vecinos(aristas) {
    const m = {};
    (aristas || []).forEach(e => {
      const a = e[0], b = e[1];
      if (!a || !b) return;
      (m[a] || (m[a] = [])).push(b);
      (m[b] || (m[b] = [])).push(a);
    });
    return m;
  }
  function distNodo(nodos, a, b) {
    const A = nodos[a], B = nodos[b];
    if (!A || !B) return 0;
    return Math.hypot(A[0] - B[0], A[1] - B[1]);
  }
  /* A* on the sidewalk graph. Returns [x, y] points in pixels, or [] if there is no path. */
  function ruta(nodos, aristas, ini, fin) {
    if (!ini || !fin || !nodos[ini] || !nodos[fin] || ini === fin) return [];
    const g = vecinos(aristas);
    const coste = {}; coste[ini] = 0;
    const prev = {};
    const visto = new Set();
    const abiertos = [ini];
    while (abiertos.length) {
      let bi = 0;
      for (let i = 1; i < abiertos.length; i++) {
        const fi = coste[abiertos[i]] + distNodo(nodos, abiertos[i], fin);
        const fb = coste[abiertos[bi]] + distNodo(nodos, abiertos[bi], fin);
        if (fi < fb) bi = i;
      }
      const u = abiertos.splice(bi, 1)[0];
      if (u === fin) break;
      if (visto.has(u)) continue;
      visto.add(u);
      (g[u] || []).forEach(v => {
        const nd = coste[u] + distNodo(nodos, u, v);
        if (nd < (coste[v] == null ? Infinity : coste[v])) {
          coste[v] = nd;
          prev[v] = u;
          if (!visto.has(v)) abiertos.push(v);
        }
      });
    }
    if (coste[fin] == null) return [];
    const ids = [];
    for (let n = fin; n; n = prev[n]) {
      ids.unshift(n);
      if (n === ini) break;
    }
    if (ids[0] !== ini) return [];
    return ids.map(id => [nodos[id][0], nodos[id][1]]);
  }

  function largo(rutaPts) {
    let t = 0;
    for (let i = 1; i < rutaPts.length; i++) t += Math.hypot(rutaPts[i][0] - rutaPts[i - 1][0], rutaPts[i][1] - rutaPts[i - 1][1]);
    return t;
  }
  function puntoEn(rutaPts, p) {
    if (!rutaPts || !rutaPts.length) return null;
    if (rutaPts.length === 1) return { x: rutaPts[0][0], z: rutaPts[0][1], dx: 0, dz: 1 };
    const L = largo(rutaPts) * Math.max(0, Math.min(1, p));
    let acc = 0;
    for (let i = 1; i < rutaPts.length; i++) {
      const dx = rutaPts[i][0] - rutaPts[i - 1][0], dz = rutaPts[i][1] - rutaPts[i - 1][1];
      const s = Math.hypot(dx, dz);
      if (acc + s >= L - 1e-8) {
        const f = s ? (L - acc) / s : 0;
        return { x: rutaPts[i - 1][0] + dx * f, z: rutaPts[i - 1][1] + dz * f, dx, dz };
      }
      acc += s;
    }
    const u = rutaPts[rutaPts.length - 1], a = rutaPts[rutaPts.length - 2];
    return { x: u[0], z: u[1], dx: u[0] - a[0], dz: u[1] - a[1] };
  }

  function localAMundo(b, lx, ly, lz) {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return { x: b.cx + c * lx + s * lz, y: ly, z: b.cz - s * lx + c * lz };
  }
  function localDe(b, x, z) {
    const dx = x - b.cx, dz = z - b.cz, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return { lx: c * dx - s * dz, lz: s * dx + c * dz };
  }

  function colocar(edificios, nodos) {
    const items = [];
    (edificios || []).forEach(e => {
      const id = e.id || e.k;
      const puertaId = e.puerta;
      const dp = (puertaId && nodos && nodos[puertaId]) || e.door || e.lab || [640, 360];
      const ring = e.poly && e.poly[0] && e.poly[0].length >= 3 ? e.poly[0] : null;
      let ix = 0, iz = 1;
      if (ring) {
        let sx = 0, sy = 0;
        ring.forEach(p => { sx += p[0]; sy += p[1]; });
        const vx = sx / ring.length - dp[0], vy = sy / ring.length - dp[1];
        const L = Math.hypot(vx, vy);
        if (L > 8) { ix = vx / L; iz = vy / L; }
      }
      const obra = e.estado === 'obras';
      /* While a building is unfinished everybody works on its ground floor. */
      const plantas = obra ? plantasDe(e).slice(-1) : plantasDe(e);
      const n = Math.max(1, plantas.length);
      const ancho = obra ? 7.6 : 6.05;
      const fondo = obra ? 6.15 : 5.45 + Math.min(0.35, Math.max(0, n - 3) * 0.08);
      const hitos = Array.isArray(e.hitos) ? e.hitos : [];
      const hechos = hitos.filter(h => h && h.hecho).length;
      const progreso = hitos.length ? hechos / hitos.length : (obra ? 0.34 : 1);
      const [dx, dz] = aMundo(dp[0], dp[1]);
      const yaw0 = Math.atan2(ix, iz);
      const pl = plano(ancho, fondo);
      items.push({
        id, color: e.color || '', nombre: e.nombre || e.n || id, yaw: yaw0, ancho, fondo, plantas, obra, puertaId,
        dx, dz, cx: dx + Math.sin(yaw0) * (fondo / 2 + GAP), cz: dz + Math.cos(yaw0) * (fondo / 2 + GAP),
        anclaX: 0, anclaZ: 0,
        grua: obra && e.grua !== false, andamios: obra && e.andamios !== false, vallas: obra && e.vallas !== false,
        hitos, hechos, progreso, marca: e.marca || null, marcaColor: e.marcaColor || null,
        ascensorL: { lx: pl.asc.lx, lz: pl.asc.lz },
      });
      const ult = items[items.length - 1];
      ult.anclaX = ult.cx; ult.anclaZ = ult.cz;
    });
    const radio = b => Math.max(b.ancho, b.fondo) / 2;
    for (let it = 0; it < 30; it++) {
      let movido = false;
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        let dx = b.cx - a.cx, dz = b.cz - a.cz;
        const dist = Math.hypot(dx, dz) || 0.001;
        const falta = radio(a) + radio(b) + 1.25 - dist;
        if (falta > 0) {
          dx /= dist; dz /= dist;
          a.cx -= dx * falta * 0.5; a.cz -= dz * falta * 0.5;
          b.cx += dx * falta * 0.5; b.cz += dz * falta * 0.5;
          movido = true;
        }
      }
      items.forEach(a => {
        const dx = a.cx - a.anclaX, dz = a.cz - a.anclaZ, d = Math.hypot(dx, dz);
        if (d > 2.4) { a.cx = a.anclaX + dx / d * 2.4; a.cz = a.anclaZ + dz / d * 2.4; }
      });
      if (!movido) break;
    }
    items.forEach(a => {
      const vx = a.dx - a.cx, vz = a.dz - a.cz;
      const L = Math.hypot(vx, vz) || 1;
      const hx = -vx / L, hz = -vz / L;
      a.yaw = Math.atan2(hx, hz);
      a.cx = a.dx - hx * (a.fondo / 2 + GAP);
      a.cz = a.dz - hz * (a.fondo / 2 + GAP);
      a.puerta = localAMundo(a, 0, 0, -a.fondo / 2);
      a.dentro = localAMundo(a, 0, 0, -a.fondo / 2 + 1.05);
      a.ascensor = localAMundo(a, a.ascensorL.lx, 0, a.ascensorL.lz);
      a.out = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) };
      a.right = { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) };
      a.bancos = [-1.15, 1.15].map(lat => ({
        x: a.puerta.x + a.right.x * lat + a.out.x * 1.45,
        z: a.puerta.z + a.right.z * lat + a.out.z * 1.45,
        yaw: a.yaw,
      }));
    });
    /* A short second pass in case two facades overlap after reorientation. */
    for (let it = 0; it < 8; it++) {
      let movido = false;
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        let dx = b.cx - a.cx, dz = b.cz - a.cz, dist = Math.hypot(dx, dz) || 0.001;
        const falta = radio(a) + radio(b) + 0.7 - dist;
        if (falta > 0) {
          dx /= dist; dz /= dist;
          const ax = a.right.x * dx + a.right.z * dz;
          const bx = b.right.x * dx + b.right.z * dz;
          a.cx -= a.right.x * ax * falta * 0.5; a.cz -= a.right.z * ax * falta * 0.5;
          b.cx += b.right.x * bx * falta * 0.5; b.cz += b.right.z * bx * falta * 0.5;
          movido = true;
        }
      }
      if (!movido) break;
    }
    items.forEach(a => {
      a.puerta = localAMundo(a, 0, 0, -a.fondo / 2);
      a.dentro = localAMundo(a, 0, 0, -a.fondo / 2 + 1.05);
      a.ascensor = localAMundo(a, a.ascensorL.lx, 0, a.ascensorL.lz);
      a.bancos = [-1.15, 1.15].map(lat => ({
        x: a.puerta.x + a.right.x * lat + a.out.x * 1.45,
        z: a.puerta.z + a.right.z * lat + a.out.z * 1.45,
        yaw: a.yaw,
      }));
    });
    return items;
  }

  function asignarPuestos(nombres, tipo, puestos) {
    const pu = (puestos && puestos[tipo]) || [];
    const asignados = [];
    const lista = nombres || [];
    for (let i = 0; i < lista.length && i < pu.length; i++) {
      asignados.push({ nombre: lista[i], indice: i, x: pu[i][0], y: pu[i][1] });
    }
    return { asignados, sinPuesto: lista.slice(pu.length), cupo: pu.length };
  }
  /* Floor: central aisle, desks on the sides, and an elevator at the back left.
     Each slot carries the table centre and the seat, outside the furniture box. */
  function plano(ancho, fondo) {
    const hx = ancho / 2, hz = fondo / 2;
    const asc = { lx: -hx + 0.98, lz: hz - 1.08, hx: 0.62, hz: 0.56 };
    const prof = 0.58, largo = 1.06;
    const hw = prof / 2, hd = largo / 2;
    const xDer = hx - 0.34 - hw;
    const xIzq = -hx + 0.34 + hw;
    const z0 = -hz + 1.2, z1 = hz - 0.72;
    const n = Math.max(1, Math.min(3, Math.floor((z1 - z0) / (largo + 0.16)) + 1));
    const slots = [];
    for (let lado = 0; lado < 2; lado++) {
      const der = lado === 0;
      for (let i = 0; i < n; i++) {
        const lz = n === 1 ? (z0 + z1) / 2 : z0 + (z1 - z0) * (i / (n - 1));
        const lx = der ? xDer : xIzq;
        if (!der && Math.abs(lx - asc.lx) < asc.hx + hw + 0.08 && Math.abs(lz - asc.lz) < asc.hz + hd + 0.12) continue;
        const hueco = hw + 0.4;
        slots.push({
          lx, lz, hw, hd,
          sx: der ? lx - hueco : lx + hueco,
          sz: lz,
          face: der ? 1 : -1,
        });
      }
    }
    if (!slots.length) slots.push({ lx: 0.7, lz: 0, hw: 0.3, hd: 0.5, sx: 0.05, sz: 0, face: 1 });
    return { asc, slots };
  }
  function puestoLocal(pct, ancho, fondo) {
    const s = plano(ancho, fondo).slots;
    const t = Math.abs(((pct && pct[0]) || 50) * 3 + ((pct && pct[1]) || 40));
    const slot = s[Math.floor(t) % s.length];
    return { lx: slot.sx, lz: slot.sz, face: slot.face, slot };
  }
  function yawMirando(lay, dlx, dlz) {
    const o = localAMundo(lay, 0, 0, 0);
    const d = localAMundo(lay, dlx || 0, 0, dlz || 0);
    return yawHacia(d.x - o.x, d.z - o.z, lay.yaw);
  }
  /* A* on a local grid. Desks are impassable boxes. */
  function rutaInterior(lay, desde, hasta) {
    const clave = [desde.lx, desde.lz, hasta.lx, hasta.lz].map(v => Math.round(v * 40)).join(',');
    if (!lay._cam) lay._cam = Object.create(null);
    if (lay._cam[clave]) return lay._cam[clave];
    const paso = 0.3;
    const borde = 0.36;
    const minX = -lay.ancho / 2 + borde, maxX = lay.ancho / 2 - borde;
    const minZ = -lay.fondo / 2 + borde, maxZ = lay.fondo / 2 - borde;
    const cols = Math.max(3, Math.round((maxX - minX) / paso) + 1);
    const rows = Math.max(3, Math.round((maxZ - minZ) / paso) + 1);
    const xDe = i => minX + (cols === 1 ? 0 : (maxX - minX) * i / (cols - 1));
    const zDe = j => minZ + (rows === 1 ? 0 : (maxZ - minZ) * j / (rows - 1));
    const obs = plano(lay.ancho, lay.fondo).slots;
    const holgura = 0.18;
    const libre = (x, z) => !obs.some(o => Math.abs(x - o.lx) < o.hw + holgura && Math.abs(z - o.lz) < o.hd + holgura);
    const cerca = (x, z) => {
      let mi = 0, mj = 0, md = 1e9;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        if (!libre(xDe(i), zDe(j))) continue;
        const d = (xDe(i) - x) * (xDe(i) - x) + (zDe(j) - z) * (zDe(j) - z);
        if (d < md) { md = d; mi = i; mj = j; }
      }
      return [mi, mj];
    };
    const [si, sj] = cerca(desde.lx, desde.lz);
    const [gi, gj] = cerca(hasta.lx, hasta.lz);
    const id = (i, j) => j * cols + i;
    const N = cols * rows;
    const coste = new Array(N).fill(Infinity);
    const prev = new Array(N).fill(-1);
    const visto = new Array(N).fill(false);
    const abierto = [];
    const sid = id(si, sj), gid = id(gi, gj);
    coste[sid] = 0;
    abierto.push(sid);
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (abierto.length) {
      let bi = 0;
      for (let k = 1; k < abierto.length; k++) if (coste[abierto[k]] < coste[abierto[bi]]) bi = k;
      const u = abierto.splice(bi, 1)[0];
      if (u === gid) break;
      if (visto[u]) continue;
      visto[u] = true;
      const ui = u % cols, uj = (u / cols) | 0;
      for (let d = 0; d < dirs.length; d++) {
        const vi = ui + dirs[d][0], vj = uj + dirs[d][1];
        if (vi < 0 || vj < 0 || vi >= cols || vj >= rows) continue;
        if (!libre(xDe(vi), zDe(vj))) continue;
        if (dirs[d][0] && dirs[d][1] && (!libre(xDe(ui + dirs[d][0]), zDe(uj)) || !libre(xDe(ui), zDe(uj + dirs[d][1])))) continue;
        const v = id(vi, vj);
        const nd = coste[u] + Math.hypot(dirs[d][0], dirs[d][1]);
        if (nd < coste[v]) {
          coste[v] = nd;
          prev[v] = u;
          if (!visto[v]) abierto.push(v);
        }
      }
    }
    let camino;
    if (coste[gid] === Infinity) camino = [{ lx: desde.lx, lz: desde.lz }, { lx: hasta.lx, lz: hasta.lz }];
    else {
      const celdas = [];
      for (let n = gid; n !== -1; n = prev[n]) {
        celdas.push({ lx: xDe(n % cols), lz: zDe((n / cols) | 0) });
        if (n === sid) break;
      }
      celdas.reverse();
      camino = [{ lx: desde.lx, lz: desde.lz }].concat(celdas, [{ lx: hasta.lx, lz: hasta.lz }]);
    }
    lay._cam[clave] = camino;
    return camino;
  }
  function enCamino(lay, camino, t) {
    const q = puntoEn(camino.map(p => [p.lx, p.lz]), t);
    return localAMundo(lay, q.x, 0, q.z);
  }

  function tramos(desde) {
    const t = [
      { id: 'calle', dur: 6.4 },
      { id: 'puerta', dur: 2.35 },
      { id: 'vestibulo', dur: 2.15 },
    ];
    if (desde > 0) t.push({ id: 'ascensor', dur: 1.7 + desde * 0.72 });
    t.push({ id: 'pasillo', dur: 2.9 }, { id: 'puesto', dur: 13.5 });
    return t;
  }
  function duracion(desde) { return tramos(desde).reduce((s, t) => s + t.dur, 0); }
  function faseEn(segundos, offset, desde) {
    const tr = tramos(desde);
    const total = tr.reduce((s, t) => s + t.dur, 0);
    let u = ((segundos + (offset || 0)) % total + total) % total;
    for (let i = 0; i < tr.length; i++) {
      if (u <= tr[i].dur || i === tr.length - 1) {
        return { fase: tr[i].id, u: Math.max(0, Math.min(1, u / tr[i].dur)), total };
      }
      u -= tr[i].dur;
    }
    return { fase: 'puesto', u: 1, total };
  }
  function desfase(id, total) {
    let h = 2166136261;
    const s = String(id || '');
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return ((h >>> 0) % 10000) / 10000 * total;
  }
  function yawHacia(dx, dz, respaldo) {
    if (Math.hypot(dx, dz) < 0.05) return respaldo || 0;
    return Math.atan2(dx, dz);
  }

  function puntoFase(fase, lay, mesa, desde) {
    const s = suave(fase.u);
    const fuera = { x: lay.puerta.x + lay.out.x * 3.6, z: lay.puerta.z + lay.out.z * 3.6 };
    const calleIni = (lay._calleIni) || fuera;
    const puertaOut = { x: lay.puerta.x + lay.out.x * 0.42, z: lay.puerta.z + lay.out.z * 0.42 };
    const puertaIn = lay.dentro;
    const asc = lay.ascensor;
    const ySuelo = desde * ALTURA;
    let x = puertaOut.x, z = puertaOut.z, y = 0, andar = 0, sentado = 0, abrePuerta = false, abreAscensor = false;
    if (fase.fase === 'calle') {
      x = lerp(calleIni.x, puertaOut.x, s); z = lerp(calleIni.z, puertaOut.z, s); andar = 1;
      abrePuerta = fase.u > 0.78;
    } else if (fase.fase === 'puerta') {
      x = lerp(puertaOut.x, puertaIn.x, s); z = lerp(puertaOut.z, puertaIn.z, s); andar = 1; abrePuerta = fase.u > 0.06 && fase.u < 0.96;
    } else if (fase.fase === 'vestibulo') {
      const ini = localDe(lay, puertaIn.x, puertaIn.z);
      const cam = rutaInterior(lay, { lx: ini.lx, lz: ini.lz }, { lx: lay.ascensorL.lx, lz: lay.ascensorL.lz });
      const w = enCamino(lay, cam, s);
      x = w.x; z = w.z; andar = 1; abrePuerta = fase.u < 0.28;
      if (desde > 0) abreAscensor = fase.u > 0.72;
    } else if (fase.fase === 'ascensor') {
      x = asc.x; z = asc.z; y = ySuelo * s; abreAscensor = fase.u < 0.2 || fase.u > 0.8;
    } else if (fase.fase === 'pasillo') {
      const asiento = mesa.lx != null ? { lx: mesa.lx, lz: mesa.lz } : localDe(lay, mesa.x, mesa.z);
      const cam = rutaInterior(lay, { lx: lay.ascensorL.lx, lz: lay.ascensorL.lz }, { lx: asiento.lx, lz: asiento.lz });
      const w = enCamino(lay, cam, s);
      x = w.x; z = w.z; y = ySuelo; andar = 1; abreAscensor = fase.u < 0.22;
    } else {
      x = mesa.x; z = mesa.z; y = ySuelo; sentado = 1;
    }
    const yaw = fase.fase === 'puesto' || fase.fase === 'reposo'
      ? (fase.fase === 'puesto' && mesa.yaw != null ? mesa.yaw : lay.yaw)
      : yawHacia(0, 0, lay.yaw);
    return { x, y, z, andar, sentado, abrePuerta, abreAscensor, yaw, fase: fase.fase, planta: desde };
  }

  function mesaDeSlot(lay, slot) {
    const w = localAMundo(lay, slot.sx, 0, slot.sz);
    w.lx = slot.sx; w.lz = slot.sz; w.yaw = yawMirando(lay, slot.face, 0); w.slot = slot;
    return w;
  }
  function mesaMundo(lay, pct) {
    const loc = puestoLocal(pct || [50, 62], lay.ancho, lay.fondo);
    return mesaDeSlot(lay, loc.slot);
  }

  function simular(opts) {
    const edificios = opts.edificios || [];
    const nodos = opts.nodos || {};
    const aristas = opts.aristas || [];
    const layout = opts.layout || colocar(edificios, nodos);
    const porId = {};
    layout.forEach(b => { porId[b.id] = b; });
    const puertaDe = {};
    edificios.forEach(e => { puertaDe[e.id || e.k] = e.puerta; });
    const plantasMap = opts.plantas || {};
    const puestos = opts.puestos || {};
    const ahora = opts.ahora || 0;
    const poses = [];
    const reposoCupo = {};
    (opts.bots || []).forEach(b => {
      if (!b || b.grupo) return;
      const home = (opts.loc && opts.loc[b.nombre]) || null;
      const destId = b.activo && b.lugar ? b.lugar : (home && home.k);
      const lay = porId[destId] || (home && porId[home.k]);
      if (!lay) return;
      const base = {
        id: b.id, nombre: b.nombre, color: b.color || '#4a86ff', edificio: lay.id,
      };
      if (!b.activo) {
        const n = reposoCupo[lay.id] || 0; reposoCupo[lay.id] = n + 1;
        const banco = lay.bancos[n % lay.bancos.length];
        const lateral = ((n % 3) - 1) * 0.38;
        poses.push(Object.assign({}, base, {
          fase: 'reposo', x: banco.x + lay.right.x * lateral, y: 0, z: banco.z + lay.right.z * lateral,
          yaw: lay.yaw, andar: 0, sentado: 1, abrePuerta: false, abreAscensor: false, planta: 0, edificio: home ? home.k : lay.id,
        }));
        return;
      }
      let idx = home && home.k === lay.id ? home.i : indiceDeAltura(lay.plantas, 0);
      if (idx < 0 || idx >= lay.plantas.length) idx = lay.plantas.length - 1;
      const sala = lay.plantas[idx] || { sala: 'office', cerrada: false, n: '' };
      if (sala.cerrada) {
        const banco = lay.bancos[0];
        poses.push(Object.assign({}, base, {
          fase: 'reposo', x: banco.x, y: 0, z: banco.z, yaw: lay.yaw, andar: 0, sentado: 1,
          abrePuerta: false, abreAscensor: false, planta: 0,
        }));
        return;
      }
      const desde = desdeSuelo(idx, lay.plantas);
      const nombres = plantasMap[lay.id + ':' + idx] || [];
      let orden = nombres.indexOf(b.nombre);
      if (orden < 0) orden = Math.abs(desfase(b.id, 5)) | 0;
      const asg = asignarPuestos(nombres.length ? nombres : [b.nombre], sala.sala, puestos);
      const slots = plano(lay.ancho, lay.fondo).slots;
      const cupo = Math.max(1, Math.min(slots.length, asg.cupo || slots.length));
      const mesa = mesaDeSlot(lay, slots[((orden % cupo) + cupo) % cupo]);
      mesa.y = desde * ALTURA;

      const cam = progresoCalle(b, ahora);
      if (cam && porId[cam.hasta] === lay) {
        const origen = porId[cam.desde];
        const a = origen ? origen.puertaId : puertaDe[cam.desde];
        const c = lay.puertaId;
        let pts = ruta(nodos, aristas, a, c).map(p => aMundo(p[0], p[1]));
        const meta = { x: lay.puerta.x + lay.out.x * 0.35, z: lay.puerta.z + lay.out.z * 0.35 };
        if (pts.length) pts.push([meta.x, meta.z]);
        else pts = [[origen ? origen.puerta.x : meta.x, origen ? origen.puerta.z : meta.z], [meta.x, meta.z]];
        if (cam.p < 0.9) {
          const q = puntoEn(pts, cam.p / 0.9);
          poses.push(Object.assign({}, base, {
            fase: 'calle', x: q.x, y: 0, z: q.z, yaw: yawHacia(q.dx, q.dz, lay.yaw),
            andar: 1, sentado: 0, abrePuerta: cam.p > 0.84, abreAscensor: false, planta: desde, dx: q.dx, dz: q.dz,
          }));
          return;
        }
        const u = Math.min(1, (cam.p - 0.9) / 0.1);
        const pf = puntoFase({ fase: 'puerta', u }, lay, mesa, 0);
        pf.y = 0;
        poses.push(Object.assign({}, base, pf, { planta: desde, yaw: lay.yaw }));
        return;
      }

      const total = duracion(desde);
      const off = desfase(b.id, total);
      const f = faseEn(ahora / 1000, off, desde);
      lay._calleIni = null;
      const lejos = Math.hypot(lay.dx - lay.puerta.x, lay.dz - lay.puerta.z);
      if (lejos > 1.3 && lejos < 16) lay._calleIni = { x: lay.dx, z: lay.dz };
      const pf = puntoFase(f, lay, mesa, desde);
      if (f.fase !== 'puesto' && f.fase !== 'ascensor') {
        const sig = puntoFase({ fase: f.fase, u: Math.min(1, f.u + 0.08) }, lay, mesa, desde);
        pf.yaw = yawHacia(sig.x - pf.x, sig.z - pf.z, lay.yaw);
      } else if (f.fase === 'puesto' && mesa.yaw != null) pf.yaw = mesa.yaw;
      poses.push(Object.assign({}, base, pf, { planta: desde }));
    });
    return { poses, layout };
  }

  function progresoCalle(b, ahora) {
    if (!b.caminaDesde || !b.caminaHasta || !b.desde || !b.lugar) return null;
    const t0 = Date.parse(b.caminaDesde), t1 = Date.parse(b.caminaHasta);
    if (!(t1 > t0) || !(ahora < t1)) return null;
    return { p: Math.max(0, Math.min(1, (ahora - t0) / (t1 - t0))), desde: b.desde, hasta: b.lugar };
  }

  /* Stable house: the id does not change block even if more bots arrive. */
  function indiceCasa(id, nCasas) {
    const n = nCasas | 0;
    if (n <= 0) return 0;
    let h = 2166136261;
    const s = String(id == null ? '' : id);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % n;
  }

  /* South rows: the last grid row and one more, outside the named buildings. */
  function celdasBarrio(cols, rows) {
    const out = [];
    const c1 = Math.max(0, (cols | 0) - 1);
    const r0 = Math.max(0, (rows | 0) - 1);
    const r1 = rows | 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = 0; c <= c1; c++) out.push([c, r]);
    }
    return out;
  }

  /* Real nightly review: active, at night, and the activity is a routine or the text already says so. */
  function sonando(bot, noche) {
    if (!bot || !bot.activo || bot.grupo) return false;
    if (!(+noche > 0.55)) return false;
    if (bot.fuenteActividad === 'rutina') return true;
    return /nightly dream|dream|repaso|sue\u00f1|sueno/i.test(bot.que || '');
  }

  /* trabajo = still on its floor. casa = lives in or returns to the neighbourhood. sueno = the notice above the house. */
  function destinoCasa(bot, loc, noche) {
    if (!bot || bot.grupo) return 'trabajo';
    if (sonando(bot, noche)) return 'sueno';
    const sector = loc && loc[bot.nombre] && loc[bot.nombre].k;
    if (!sector && !bot.lugar) return 'casa';
    if (!bot.activo) return 'casa';
    return 'trabajo';
  }

  /* The dense-view horizon is the line x+z = limite. A segment that crosses it looks like a board in the sky. */
  function recortarHorizonte(eje, fijo, a, b, limite) {
    if (eje !== 'x' && eje !== 'z') return null;
    const lim = limite == null ? -44 : +limite;
    if (!(b > a) || !isFinite(fijo) || !isFinite(lim)) return null;
    const aa = Math.max(a, lim - fijo);
    if (!(b > aa + 0.35)) return null;
    return { a: aa, b: b };
  }

  /* Sleeping is a pose: inactive at night, or the review. An active bot on its floor does not lie down. */
  function duerme(bot, noche) {
    if (!bot || bot.grupo || !(+noche > 0.55)) return false;
    if (sonando(bot, noche)) return true;
    return !bot.activo;
  }

  return {
    ESCALA, ALTURA, GAP,
    aMundo, mundoAPixel, suave, lerp,
    plantasDe, desdeSuelo, indiceDeAltura, numeroPlanta,
    ruta, largo, puntoEn,
    localAMundo, localDe, colocar,
    asignarPuestos, puestoLocal, plano, rutaInterior, yawMirando,
    tramos, duracion, faseEn, desfase, puntoFase, mesaMundo, simular, progresoCalle,
    indiceCasa, celdasBarrio, sonando, destinoCasa, duerme, recortarHorizonte,
  };
});
