/* City geometry (1280×720 image space). Buildings, compounds, nodes, and sidewalks are read from data/city.json (see README). */
const CIUDAD = { w: 1280, h: 720 };
let EDIFICIOS = [], RECINTOS = [], NODOS = {}, ARISTAS = [], PUERTA = {}, ALIAS = {};
const UBIC = { ciudad: 'Example Harbor', lat: 40.4168, lon: -3.7038, zona: 'Europe/Madrid' }; // sun and header; overwritten by city.json
function hitosHechos(e) { return (e.hitos || []).filter(h => h.hecho).length; }
function plantasObra(e) { // number of floors drawn: on construction sites, the finished milestones; otherwise the full building
  const n = (e.hitos || []).length; return e.estado === 'obras' ? hitosHechos(e) : n || Math.max(1, (e.plantas || []).length);
}
function polyObra(e) { // click zone of a building under construction: the plot + the raised volume (grows with the floors)
  const o = e.obra; if (!o) return e.poly || [];
  const H = Math.max(10, plantasObra(e) * o.alto + (e.grua ? 8 : 0)), { cx, cy, w, h } = o;
  return [o.parcela, [[cx - w, cy - H], [cx, cy - h - H], [cx + w, cy - H], [cx + w, cy], [cx, cy + h], [cx - w, cy]]];
}
let SALAS = {}, CALLES = [];
function cargarCiudad(c) { // returns a signature so callers can tell whether anything changed
  if (!c || !c.edificios) return '';
  NODOS = c.nodos || {}; ARISTAS = c.aristas || []; ALIAS = c.alias || {}; RECINTOS = c.recintos || [];
  if (c.ubicacion) Object.assign(UBIC, c.ubicacion);
  PUERTA = {}; SALAS = c.salas || {}; CALLES = c.calles || [];
  EDIFICIOS = c.edificios.map(e => { PUERTA[e.id] = e.puerta;
    const r = { ...e, k: e.id, n: e.nombre, door: NODOS[e.puerta] || e.lab, fl: (e.plantas || []).map(p => [p.n, p.sala, p.cerrada ? 'cl' : 'ab']), };
    r.poly = e.obra ? polyObra(e) : e.poly; return r; });
  return JSON.stringify(c);
}
function rutaEntre(k1, k2) {
  const ini = PUERTA[k1], fin = PUERTA[k2]; if (!ini || !fin || ini === fin) return [];
  const d = {}, prev = {}, q = new Set(Object.keys(NODOS)); Object.keys(NODOS).forEach(n => d[n] = Infinity); d[ini] = 0;
  const vec = n => ARISTAS.filter(e => e.includes(n)).map(e => e[0] === n ? e[1] : e[0]);
  const dist = (a, b) => Math.hypot(NODOS[a][0]-NODOS[b][0], NODOS[a][1]-NODOS[b][1]);
  while (q.size) { let u = null; q.forEach(n => { if (u === null || d[n] < d[u]) u = n; }); q.delete(u); if (u === fin || d[u] === Infinity) break;
    vec(u).forEach(v => { const nd = d[u] + dist(u, v); if (nd < d[v]) { d[v] = nd; prev[v] = u; } }); }
  const r = []; for (let n = fin; n; n = prev[n]) { r.unshift(NODOS[n]); if (n === ini) break; } return r;
}
// Desks for each room type (x, y as % of the room image; y = robot feet).
const PUESTOS = {
  office: [[27,56],[70,60],[48,76],[14,72],[84,76]], dev: [[60,50],[72,66],[33,62],[48,80],[84,78]],
  boss: [[58,64],[34,50],[78,76],[18,72],[46,82]], meeting: [[36,56],[54,70],[68,54],[50,44],[24,70]],
  ideas: [[50,72],[28,64],[72,64],[16,78],[84,78]], site: [[50,62],[28,66],[72,66],[14,80],[86,80]],
  ops: [[50,58],[69,68],[35,72],[82,80],[20,80]], closed: [] };

/* Lamps painted in the city (1280×720): head [x,y] and foot [x,y].
   The light is not a colour circle: escena() reveals the brighter city with a radial mask. */
const FAROLAS = [
  { h: [116, 438], p: [116, 496] },
  { h: [750, 290], p: [751, 322] }
];

/* Fixed stars (only over the visible sky of the image): [x, y, size 0-2] */
const ESTRELLAS = [[637,8,2],[1193,40,1],[1074,14,0],[1035,1,1],[1138,42,0],[1169,25,0],[1112,29,2],[1003,4,1],[1014,22,2],[1233,2,0],[912,13,2],[1274,1,0],[614,3,1],[889,1,1],[1101,7,0],[1136,7,0],[815,7,0],[657,15,1]];
if (typeof module !== 'undefined' && module.exports) module.exports = { hitosHechos, plantasObra };
