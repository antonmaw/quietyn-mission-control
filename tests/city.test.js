const assert = require("assert");
Object.assign(globalThis, require("../maps/city-build/geo.js"), require("../maps/city-build/build.js"));
globalThis.CieloLocal = require("../maps/pixel-office/sky.js");
const Luz = require("../web/light.js");
const Ciudad = require("../web/city.js");
const { cityForMaps } = require("../web/map-payload.js");
const Plano = require("../maps/world-3d/layout_outdoor.js");

const hitos = (hechos, total) => Array.from({ length: total }, (_, i) => ({ label: "Step " + i, done: i < hechos ? "2026-12-01" : null }));
const edificio = (id, hechos, total, extra) => Object.assign({ id: id, name: id, milestones: hitos(hechos, total) }, extra);
const mapa = (...lista) => cityForMaps({ buildings: lista }).edificios;

const [solar, obra, listo, sin] = mapa(edificio("a", 0, 3), edificio("b", 2, 3), edificio("c", 3, 3), { id: "d", name: "d" });
assert.deepStrictEqual([solar.estado, obra.estado], ["obras", "obras"]);
assert.notStrictEqual(listo.estado, "obras");
assert.ok(solar.grua && solar.andamios && solar.vallas && obra.grua && !listo.grua && !listo.andamios && !listo.vallas);
assert.deepStrictEqual([solar, obra, listo, sin].map(plantasObra), [0, 2, 3, 1]);
const cerrado = mapa(edificio("e", 3, 3, { status: "construction" }))[0];
assert.notStrictEqual(cerrado.estado, "obras", "finished milestones beat an old status");
assert.strictEqual(mapa(edificio("f", 1, 2, { color: "#2f6f8f" }))[0].color, "#2f6f8f");
assert.strictEqual(mapa(edificio("g", 1, 2, { color: "url(x)" }))[0].color, "");

const luzDe = (altura) => Luz.desdeSol(altura, true);
const dibujo = (lista, activos, altura) => Ciudad.escena(lista, activos, luzDe(altura), new Set());
const cuenta = (svg, texto) => svg.split(texto).length - 1;
const dia = dibujo([obra], {}, 40);
assert.strictEqual(dibujo([obra], {}, 40), dia, "same data, same drawing");
assert.ok(cuenta(dibujo([listo], {}, 40), "<g >") > cuenta(dia, "<g >"), "one more milestone, one more floor");
assert.strictEqual(cuenta(dibujo([solar], {}, 40), "<g >"), 0);
const lucesApagadas = cuenta(dibujo([listo], {}, -30), "#ffb347"), lucesEncendidas = cuenta(dibujo([listo], { c: 1 }, -30), "#ffb347");
assert.ok(lucesApagadas === 0 && lucesEncendidas === 9, "windows are lit only where an agent works");
assert.ok(dibujo(mapa({ id: "x", name: "x", milestones: hitos(1, 2), color: "#2f6f8f" }), {}, 40) !== dibujo(mapa(edificio("x", 1, 2)), {}, 40));
assert.strictEqual(Ciudad.fondo(luzDe(40)), "rgb(111, 159, 88)");
assert.notStrictEqual(Ciudad.fondo(luzDe(1)), Ciudad.fondo(luzDe(40)));
assert.ok(!/undefined|NaN/.test(dibujo(mapa(...Array.from({ length: 11 }, (_, i) => edificio("n" + i, i % 4, 3))), { n2: 2 }, -3)));

OB.vistos = {}; OB.nuevo = {};
nivelDetectar([obra]);
assert.ok(nivelActivo(obra), "a new level is announced");
OB.nuevo = {};
nivelDetectar([obra]);
assert.ok(!nivelActivo(obra), "and only once");

const caja = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
const pares = (lista, f) => lista.forEach((a, i) => lista.slice(i + 1).forEach((b) => f(a, b)));
[1, 3, 8, 12].forEach((total) => [640, 900, 1250, 1880].forEach((ancho) => {
  const obras = mapa(...Array.from({ length: total }, (_, i) => edificio("m" + i, (i * 3) % (i % 7 + 3), i % 7 + 2)));
  const p = Ciudad.plano(obras), caso = total + " buildings at " + ancho + " px";
  const medidas = Object.fromEntries(obras.map((e, i) => [e.id, { w: [70, 100, 125][i % 3], h: 31 }]));
  let base = ancho, sitios = null;
  for (let k = 0; !sitios && k < 9; k++, base *= 1.15) sitios = Ciudad.rotular(p, medidas, base / p.vista.w);
  assert.strictEqual(Object.keys(sitios || {}).length, total, "one label per building: " + caso);
  pares(Object.values(sitios), (a, b) => assert.ok(!Ciudad.choca(a.zona, b.zona), "labels and banners apart: " + caso));
  p.lotes.forEach((e) => Object.entries(sitios).forEach(([id, s]) => {
    if (id !== e.id) Ciudad.grua(e).forEach((g) => assert.ok(!Ciudad.choca(s.zona, g), "no foreign crane on a label: " + caso));
  }));

  const letreros = obras.map((e) => caja(sitios[e.id].x, sitios[e.id].y, medidas[e.id].w / (ancho / p.vista.w), 31 / (ancho / p.vista.w)));
  const tapan = Ciudad.obstaculos(p).concat(letreros);
  const bots = Array.from({ length: total * 4 }, (_, i) => ({ id: "bot" + i, org: "m" + (i % total), estado: i % 3 ? "work" : "idle" }));
  [false, true].forEach((noche) => {
    const r = Ciudad.repartir(bots, p, obras, noche, tapan, null);
    assert.strictEqual(r.puestos.size, bots.length, "every agent has a spot: " + caso);
    const cuerpos = Array.from(r.puestos.values(), (s) => Ciudad.cuerpo(s.x, s.y, r.talla));
    pares(cuerpos, (a, b) => assert.ok(!Ciudad.choca(a, b), "agents apart: " + caso));
    cuerpos.forEach((c) => tapan.forEach((q) => assert.ok(!Ciudad.choca(c, q), "agents only in the street: " + caso)));
  });
}));

const barrio = Ciudad.plano(mapa(edificio("a", 1, 3), edificio("b", 3, 3), edificio("c", 2, 4)));
const reparto = Ciudad.repartir([{ id: "u", org: "a", estado: "work" }, { id: "v", org: "c", estado: "work" }, { id: "w", org: "b", estado: "work" }], barrio, barrio.lotes, false, Ciudad.obstaculos(barrio), null);
const [desde, hasta, quieto] = ["u", "v", "w"].map((id) => reparto.puestos.get(id));
const camino = Ciudad.ruta(reparto.libres, desde, hasta, [quieto], reparto.talla);
assert.ok(camino.length > 2, "there is a way along the street");
camino.forEach((q) => {
  const c = Ciudad.cuerpo(q.x, q.y, reparto.talla);
  assert.ok(!Ciudad.choca(c, Ciudad.cuerpo(quieto.x, quieto.y, reparto.talla)), "walkers go around the others");
  Ciudad.obstaculos(barrio).forEach((o) => assert.ok(!Ciudad.choca(c, o), "walkers never cross a building or a crane"));
});
assert.strictEqual(Ciudad.ruta(reparto.libres, desde, hasta, [hasta], reparto.talla), null);
assert.ok(!dibujo([obra], {}, 40).includes("LEVEL"), "the banner is not part of the drawing");

const ids = Array.from({ length: 9 }, (_, i) => "project-" + i);
const parcelas = Plano.asignar(ids);
assert.strictEqual(new Set(Object.values(parcelas)).size, 9, "nine projects, nine plots");
assert.strictEqual(Plano.asignar(ids.concat("one-more")), null);
assert.strictEqual(Plano.asignar([]), null);
console.log("city ok");
