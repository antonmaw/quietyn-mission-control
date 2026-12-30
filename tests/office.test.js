const assert = require("assert");
const RUTA = require.resolve("../maps/pixel-office/office_pixel.js");
const nueva = () => { delete require.cache[RUTA]; return require(RUTA); };
const bot = (nombre, extra) => Object.assign({ id: nombre.toLowerCase(), nombre: nombre, org: "a", estado: "work", activo: true }, extra);
const datos = (bots, oficina, secciones) => ({ secciones: Object.assign({ oficina: { datos: oficina || {} } }, secciones), vivo: { bots: bots } });

let O = nueva();
const plazas = O.SALAS.reduce((suma, sala) => suma + sala.bots.length, 0);
assert.strictEqual(plazas, 34);

const propio = datos([bot("Ada", { color: "#2f6f8f" }), bot("Linus")], {
  zones: { horno: { name: "Online shop", color: "#c2566b" }, taller: { color: "red" } },
  rooms: { horno_pedidos: { name: "Checkout", agents: ["Ada"] } },
});
const colorTaller = O.ZONAS.find((z) => z.id === "taller").color;
assert.strictEqual(O.amueblar(propio), true);
const zona = O.ZONAS.find((z) => z.id === "horno"), sala = O.SALAS.find((s) => s.id === "horno_pedidos");
assert.deepStrictEqual([zona.nombre, zona.color, sala.corto, sala.bots[0]], ["Online shop", "#c2566b", "Checkout", "Ada"]);
assert.strictEqual(O.ZONAS.find((z) => z.id === "taller").color, colorTaller);
assert.strictEqual(O.colorDe("Ada"), "#2f6f8f");
let mapa = O.mapear(propio, Date.now());
assert.deepStrictEqual(mapa.robots.map((r) => r.nombre).sort(), ["Ada", "Linus"]);
assert.strictEqual(mapa.sinSitio.length, 0);
assert.strictEqual(O.amueblar(propio), false, "the second pass changes nothing");

O = nueva();
const muchos = datos(Array.from({ length: plazas + 3 }, (_, i) => bot("Agent " + i)));
O.amueblar(muchos);
mapa = O.mapear(muchos, Date.now());
assert.deepStrictEqual([mapa.robots.length, mapa.sinSitio.length], [plazas, 3]);
assert.strictEqual(new Set(mapa.robots.map((r) => r.x + "," + r.y)).size, plazas, "nobody shares a desk");

const vacio = O.kpis(datos([], {}));
assert.ok(vacio && !/undefined|NaN/.test(JSON.stringify(vacio)));

const demo = require("../demo-data/bots.json");
O = nueva();
const lista = demo.list.map((b) => bot(b.name));
const conDemo = datos(lista);
O.amueblar(conDemo);
assert.strictEqual(O.mapear(conDemo, Date.now()).sinSitio.length, 0, "every demo agent has a desk");
console.log("office ok");
