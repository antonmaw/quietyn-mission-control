/* Outdoor composition, by hand. Mission Control does not generate the city at random:
   every building, street, tree, lamp, and lane is declared here.
   The sidewalk rhythm (one tree every fixed step, away from junctions) is also fixed.
   X axis: right of the isometric view. Z axis: toward the camera (down the image).
   Does not change data/*.json: it only places what the map already knows. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.LayoutExterior = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  /* Street centres. The block sits between two consecutive axes (step ~13 m). */
  const vx = [-43.6, -30.4, -17.2, -4.0, 9.2, 22.4, 35.6];
  const hz = [-32.5, -19.9, -7.3, 5.3, 17.9, 30.5, 43.1, 55.7];
  const pasoArbol = 4.6;
  const pasoFarola = 9.2;

  const edificios = {
    /* The construction site stays at the top left. The warehouse that used to sit to its left is no longer placed. */
    obra: { x: -10.6, z: -13.6, yaw: Math.PI, ancho: 7.6, fondo: 6.4, modelo: 'obra' },
    /* In front, off the DEV diagonal: otherwise the label falls on that tower. */
    casa: { x: -10.6, z: 11.6, yaw: Math.PI, ancho: 7.2, fondo: 6.2, modelo: 'mid-b', extras: ['antena'], tinte: '#e4eef6' },
    taller: { x: 15.8, z: -13.6, yaw: Math.PI, ancho: 6.4, fondo: 5.8, modelo: 'tall-b', cristal: true, cuerpo: '#7e97b0' },
    horno: { x: 15.8, z: -1.0, yaw: Math.PI, ancho: 6.2, fondo: 5.6, modelo: 'tall', cristal: true, cuerpo: '#8eabc4' },
    ruta: { x: 2.6, z: -1.0, yaw: Math.PI, ancho: 7.6, fondo: 6.4, modelo: 'ladrillo', toldo: '#1f7a45', alto: 6.4 },
    libre: { x: -23.8, z: -1.0, yaw: Math.PI, ancho: 7.4, fondo: 5.6, modelo: 'low', extras: ['toldo'], toldo: '#c46a4a', tinte: '#f4efe4' },
    comun: { x: 2.6, z: 11.6, yaw: Math.PI, ancho: 7.2, fondo: 6.0, modelo: 'ladrillo', toldo: '#c4785a', alto: 5.2, muro: '#d4846c' },
    sede: { x: 15.8, z: 11.6, yaw: Math.PI, ancho: 7.8, fondo: 6.2, modelo: 'low-b', extras: ['solar'], tinte: '#e7eef3' },
    almacen: { x: -21.4, z: 11.6, yaw: Math.PI, ancho: 7.2, fondo: 5.4, modelo: 'warehouse-a', extras: ['toldo'], toldo: '#3a8f86', tinte: '#f7f4ee', ax: 1.5 },
  };

  /* A single park in the core. The remaining gaps get a filler building. */
  const parcelas = [
    { x: -10.6, z: -1.0, w: 7.2, d: 6.4, tipo: 'parque' },
  ];
  const bancos = [
    { x: -12.2, z: -0.6, yaw: 0.5 },
    { x: -9.0, z: 0.8, yaw: -0.4 },
  ];
  /* Unnamed blocks. Shape and colour differ on each one; light by day, no label. */
  const relleno = [
    { x: 2.6, z: -13.6, yaw: Math.PI, forma: 'beige', ancho: 6.4, fondo: 5.2, alto: 4.4, tinte: '#f3ecdf', techo: '#d9cbb8' },
    { x: -37.0, z: -13.6, yaw: Math.PI, forma: 'ladrillo', ancho: 6.6, fondo: 5.4, alto: 6.2, tinte: '#d4896c', techo: '#c9d0d6' },
    { x: -37.0, z: -1.0, yaw: Math.PI, forma: 'toldo', ancho: 6.4, fondo: 5.2, alto: 4.0, tinte: '#f7f3ea', techo: '#d5dde4', toldo: '#3d8f86' },
    { x: -37.0, z: 11.6, yaw: Math.PI, forma: 'nave', ancho: 6.8, fondo: 5.4, alto: 3.3, tinte: '#f4f7fa', techo: '#b7c3ce' },
    { x: 29.0, z: -13.6, yaw: Math.PI, forma: 'cristal', ancho: 6.2, fondo: 5.2, alto: 9.2, tinte: '#8eabc4', techo: '#d5dee8' },
    { x: 29.0, z: -1.0, yaw: Math.PI, forma: 'beige', ancho: 6.2, fondo: 5.0, alto: 4.6, tinte: '#f6f1e6', techo: '#e0d4c4' },
    { x: 29.0, z: 11.6, yaw: Math.PI, forma: 'buhardilla', ancho: 6.4, fondo: 5.2, alto: 5.4, tinte: '#e7eef3', techo: '#d7c4a8' },
    { x: -23.8, z: -26.2, yaw: Math.PI, forma: 'cristal', ancho: 6.4, fondo: 5.2, alto: 7.6, tinte: '#9bb4c8', techo: '#d5dee8' },
    { x: -10.6, z: -26.2, yaw: Math.PI, forma: 'nave', ancho: 6.6, fondo: 5.0, alto: 3.4, tinte: '#f7f8f6', techo: '#c5ced6' },
    { x: 2.6, z: -26.2, yaw: Math.PI, forma: 'ladrillo', ancho: 6.4, fondo: 5.2, alto: 5.6, tinte: '#e09a82', techo: '#d5dbe2' },
    { x: 15.8, z: -26.2, yaw: Math.PI, forma: 'toldo', ancho: 6.2, fondo: 5.0, alto: 4.2, tinte: '#f4efe6', techo: '#d8e0e6', toldo: '#2f7a72' },
    { x: -37.0, z: -26.2, yaw: Math.PI, forma: 'buhardilla', ancho: 6.4, fondo: 5.2, alto: 5.0, tinte: '#efe6d6', techo: '#c9b89a' },
    { x: 29.0, z: -26.2, yaw: Math.PI, forma: 'beige', ancho: 6.2, fondo: 5.0, alto: 6.8, tinte: '#e4edf4', techo: '#c5d0da' },
    { x: -37.0, z: 24.2, yaw: Math.PI, forma: 'nave', ancho: 6.6, fondo: 5.2, alto: 3.5, tinte: '#f3f6f4', techo: '#b9c6c2' },
    { x: -23.8, z: 24.2, yaw: Math.PI, forma: 'ladrillo', ancho: 6.6, fondo: 5.2, alto: 5.0, tinte: '#d9927a', techo: '#d5dbe2' },
    { x: -10.6, z: 24.2, yaw: Math.PI, forma: 'cristal', ancho: 6.2, fondo: 5.0, alto: 8.4, tinte: '#7f9eb8', techo: '#d5dee8' },
    { x: 2.6, z: 24.2, yaw: Math.PI, forma: 'toldo', ancho: 6.4, fondo: 5.0, alto: 4.1, tinte: '#f7f4ee', techo: '#d8e0e6', toldo: '#c46a4a' },
    { x: 15.8, z: 24.2, yaw: Math.PI, forma: 'beige', ancho: 6.4, fondo: 5.2, alto: 5.8, tinte: '#f1e6d4', techo: '#d5c8b4' },
    { x: 29.0, z: 24.2, yaw: Math.PI, forma: 'buhardilla', ancho: 6.2, fondo: 5.0, alto: 4.8, tinte: '#e8eef2', techo: '#dcc8ae' },
  ];

  const calles = [];
  hz.forEach(function (z) { calles.push({ eje: 'x', fijo: z, a: vx[0], b: vx[vx.length - 1] }); });
  vx.forEach(function (x) { calles.push({ eje: 'z', fijo: x, a: hz[0], b: hz[hz.length - 1] }); });

  function cercaDeEje(u, ejes) {
    for (let i = 0; i < ejes.length; i++) if (Math.abs(u - ejes[i]) < 2.05) return true;
    return false;
  }

  const arboles = [];
  const farolas = [];
  const orilla = 2.05;
  hz.forEach(function (z) {
    for (let x = vx[0] + 2.8, n = 0; x < vx[vx.length - 1] - 2.2; x += pasoArbol, n++) {
      if (cercaDeEje(x, vx)) continue;
      arboles.push([+(x.toFixed(2)), +(z + orilla).toFixed(2), n % 3 === 0 ? 1.15 : 0.95]);
      arboles.push([+(x + 1.8).toFixed(2), +(z - orilla).toFixed(2), n % 3 === 1 ? 1.2 : 0.9]);
      if (n % 2 === 0) farolas.push([+(x.toFixed(2)), +(z + orilla).toFixed(2)]);
    }
  });
  vx.forEach(function (x) {
    for (let z = hz[0] + 2.8, n = 0; z < hz[hz.length - 1] - 2.2; z += pasoArbol, n++) {
      if (cercaDeEje(z, hz)) continue;
      arboles.push([+(x + orilla).toFixed(2), +(z.toFixed(2)), n % 2 ? 1.05 : 0.88]);
      if (n % 2 === 1) farolas.push([+(x - orilla).toFixed(2), +(z.toFixed(2))]);
    }
  });
  /* Park, plaza, and corner trees, placed one by one. */
  [[-12.6, -2.6, 1.2], [-8.6, -2.2, 1.0], [-12.2, 0.6, 1.15], [-8.8, 1.0, 0.95],
   [-12.8, 9.4, 1.1], [-8.4, 10.2, 1.15], [-12.0, 13.6, 0.9], [-8.8, 13.0, 1.05],
   [14.2, -8.4, 0.95], [17.4, -6.2, 1.1],
   [-28.4, -16.8, 1.15], [-28.2, -10.2, 1.0], [20.6, -16.4, 1.1], [20.8, -10.6, 0.95],
   [20.4, 8.4, 1.05], [-28.6, 8.8, 1.1], [-28.2, 14.6, 0.95]].forEach(function (p) {
    arboles.push(p);
  });

  /* Lanes: traffic only uses these lines. */
  const carriles = [];
  hz.forEach(function (z, i) {
    carriles.push({ eje: 'x', fijo: z - 0.42, a: vx[0] + 1.2, b: vx[vx.length - 1] - 1.2, dir: i % 2 ? -1 : 1 });
    carriles.push({ eje: 'x', fijo: z + 0.42, a: vx[0] + 1.2, b: vx[vx.length - 1] - 1.2, dir: i % 2 ? 1 : -1 });
  });
  vx.forEach(function (x, i) {
    carriles.push({ eje: 'z', fijo: x - 0.42, a: hz[0] + 1.2, b: hz[hz.length - 1] - 1.2, dir: i % 2 ? 1 : -1 });
    carriles.push({ eje: 'z', fijo: x + 0.42, a: hz[0] + 1.2, b: hz[hz.length - 1] - 1.2, dir: i % 2 ? -1 : 1 });
  });

  /* Neighbourhood south of the same grid, outside the initial framing. */
  const barrio = [];
  [-23.8, -10.6, 2.6, 15.8, 29.0].forEach(function (x) {
    [36.8, 49.4].forEach(function (z) { barrio.push({ x: x, z: z }); });
  });

  /* Any city.json fits: a building goes to the plot of its kind, and the others take the free plots in order. */
  const PREFERIDA = { bakery: 'horno', workshop: 'taller', route: 'ruta', house: 'casa', hq: 'sede', site: 'obra' };
  function asignar(ids) {
    if (!ids.length || ids.length > Object.keys(edificios).length) return null;
    const libres = Object.keys(edificios);
    const out = {};
    const tomar = function (id, clave) {
      const i = libres.indexOf(clave);
      if (i < 0) return false;
      libres.splice(i, 1);
      out[id] = edificios[clave];
      return true;
    };
    const resto = ids.filter(function (id) { return !tomar(id, edificios[id] ? id : PREFERIDA[id]); });
    resto.forEach(function (id) { tomar(id, libres[0]); });
    return out;
  }

  /* Label anchor: plot centre and a low height, always inside the volume. */
  function anclaEtiqueta(id, parcela) {
    const s = parcela || edificios[id];
    if (!s) return null;
    return { x: s.x + (s.ax || 0), y: 2.15, z: s.z + (s.az || 0) };
  }
  function proyectar(x, y, z, cam) {
    const ojo = cam && cam.ojo ? cam.ojo : [1, 0.78, 1];
    const dist = cam && cam.dist ? cam.dist : 72;
    const mira = cam && cam.mira ? cam.mira : [-7.2, -4.0];
    const miraY = cam && cam.miraY != null ? cam.miraY : 2.6;
    const factor = cam && cam.factor ? cam.factor : 0.20;
    const len = Math.hypot(ojo[0], ojo[1], ojo[2]) || 1;
    const zax = [ojo[0] / len, ojo[1] / len, ojo[2] / len];
    const xax = [0.7071067811865475, 0, -0.7071067811865475];
    const yax = [-0.3415014162459073, 0.8756446570407879, -0.3415014162459073];
    const origen = [mira[0] + zax[0] * dist, miraY + zax[1] * dist, mira[1] + zax[2] * dist];
    const halfH = 800 * 0.09 * factor;
    const halfW = halfH * (1440 / 900);
    const d = [x - origen[0], y - origen[1], z - origen[2]];
    const dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
    return { sx: dot(d, xax) / halfW, sy: dot(d, yax) / halfH };
  }
  /* The label, already with the sign offset upward, falls on the silhouette of ITS building. */
  function etiquetaDentro(id, cam) {
    const s = edificios[id];
    const a = anclaEtiqueta(id);
    if (!s || !a) return false;
    if (Math.abs(a.x - s.x) > s.ancho / 2 || Math.abs(a.z - s.z) > s.fondo / 2) return false;
    if (a.y < 0.4 || a.y > 3.2) return false;
    const p = proyectar(a.x, a.y, a.z, cam);
    const cuerpo = proyectar(a.x, a.y + 1.15, a.z, cam);
    let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    const altos = [0, 4.2];
    const lados = [-s.ancho / 2, s.ancho / 2];
    const fondos = [-s.fondo / 2, s.fondo / 2];
    lados.forEach(function (dx) {
      fondos.forEach(function (dz) {
        altos.forEach(function (yy) {
          const q = proyectar(s.x + dx, yy, s.z + dz, cam);
          if (q.sx < minx) minx = q.sx;
          if (q.sx > maxx) maxx = q.sx;
          if (q.sy < miny) miny = q.sy;
          if (q.sy > maxy) maxy = q.sy;
        });
      });
    });
    const margen = 0.02;
    const dentro = function (q) {
      return q.sx >= minx - margen && q.sx <= maxx + margen && q.sy >= miny - margen && q.sy <= maxy + margen;
    };
    return dentro(p) && dentro(cuerpo);
  }

  /* Four real lights. The remaining lamps are halo only, with no extra point light. */
  const luces = [
    { x: -17.2, z: -7.3 },
    { x: -4.0, z: 5.3 },
    { x: 9.2, z: -7.3 },
    { x: 15.8, z: 11.6 },
  ];

  return {
    vx: vx,
    hz: hz,
    anchoAsfalto: 2.7,
    edificios: edificios,
    asignar: asignar,
    parcelas: parcelas,
    calles: calles,
    arboles: arboles,
    farolas: farolas,
    carriles: carriles,
    barrio: barrio,
    luces: luces,
    bancos: bancos,
    relleno: relleno,
    pasoFarola: pasoFarola,
    /* The label sits low, inside the volume: in isometric view a high Y falls on the block behind. */
    anclaEtiqueta: anclaEtiqueta,
    proyectar: proyectar,
    etiquetaDentro: etiquetaDentro,
    /* Initial framing: the four-by-three core fills a 16:10 view. */
    mira: [-7.2, -4.0],
    miraY: 2.6,
    ojo: [1, 0.78, 1],
    factor: 0.20,
    dist: 72,
    pan: 0.04,
    limite: [-32, 20, -22, 52],
    /* The camera is `dist` metres away. Fog starts past the core and eats the edge. */
    niebla: [88, 148],
    obra: { x: -16.5, z: -10.5 },
  };
});
