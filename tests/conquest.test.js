const assert = require("assert");
const C = require("../maps/conquest/conquest.js");

const fila = (id, lat, lon, status, price) => ({ id: id, name: id, lat: lat, lon: lon, status: status || "pending", price_eur: price || "" });
const area = (cell) => Math.abs(cell.reduce((s, p, i) => { const q = cell[(i + 1) % cell.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const cubre = (filas) => {
  const zonas = C.territories(C.project(filas));
  assert.ok(Math.abs(zonas.reduce((s, z) => s + area(z.cell), 0) - C.W * C.H) < 1, "territories fill the map without overlap");
  return zonas;
};

const filas = Array.from({ length: 30 }, (_, i) => fila("P" + i, 40 + Math.sin(i * 7) * 0.05, -3 + Math.cos(i * 13) * 0.05));
assert.strictEqual(cubre(filas).length, 30);
assert.strictEqual(cubre([fila("one", 10, 10)]).length, 1);
assert.strictEqual(cubre([fila("a", 10, 10), fila("b", 10, 10), fila("c", 10, 10)]).length, 3);
assert.deepStrictEqual(C.project([]), []);
assert.strictEqual(C.project([fila("off", null, null), fila("on", 1, 1)]).length, 1);

const [norte, sur, este] = C.project([fila("n", 41, 0), fila("s", 40, 0), fila("e", 40, 1)]);
assert.ok(norte.y < sur.y && este.x > sur.x, "north is up and east is right");
const [oeste, trasLinea] = C.project([fila("w", 0, 179.9), fila("x", 0.1, -179.9)]);
assert.ok(trasLinea.x > oeste.x, "the 180 degree line does not split the map");
C.project(filas).forEach((p) => assert.ok(p.x >= 0 && p.x <= C.W && p.y >= 0 && p.y <= C.H));

const puntos = C.project(filas), isla = C.coast(puntos), marco = C.bounds(isla);
isla.concat(puntos.map((p) => [p.x, p.y])).forEach(([x, y]) => assert.ok(x > marco.x && x < marco.x + marco.w && y > marco.y && y < marco.y + marco.h, "the whole island is in the frame"));

const campañas = C.campaigns([fila("a", 1, 1, "client", "100"), fila("b", 1, 1, "client", "x"), fila("c", 1, 1, "visited", "5")]);
const cliente = campañas.find((c) => c.stage.status === "client");
assert.deepStrictEqual([cliente.count, cliente.value], [2, 100]);
assert.deepStrictEqual(campañas.map((c) => c.stage.term), ["conquestPending", "conquestSiege", "conquestSiege", "conquestLost", "conquestWon"]);
assert.strictEqual(C.safeUrl("javascript:alert(1)"), "");
assert.strictEqual(C.safeUrl("https://pier.example/"), "https://pier.example/");
console.log("conquest ok");
