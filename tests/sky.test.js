const assert = require("assert");
const Cielo = require("../maps/pixel-office/sky.js");
globalThis.CieloLocal = Cielo;
const Luz = require("../web/light.js");

const sol = (lugar, fecha) => { Cielo.configurar(lugar); return Cielo.posicionSol(new Date(fecha)); };
const OSLO = { name: "Oslo", lat: 59.91, lon: 10.75 };
const SYDNEY = { name: "Sydney", lat: -33.87, lon: 151.21 };
const cerca = (a, b, margen) => assert.ok(Math.abs(a - b) < margen, a + " is not close to " + b);

cerca(sol({ lat: 0, lon: 0 }, "2026-03-20T12:07:00Z").altDeg, 90, 1.5);
cerca(sol(OSLO, "2026-06-21T11:19:00Z").altDeg, 53.5, 1);
cerca(sol(OSLO, "2026-12-21T11:15:00Z").altDeg, 6.7, 1);
cerca(sol(SYDNEY, "2026-12-21T01:53:00Z").altDeg, 79.6, 1);
cerca(sol(SYDNEY, "2026-06-21T01:57:00Z").altDeg, 32.7, 1);
assert.ok(sol(OSLO, "2026-12-21T22:00:00Z").altDeg < -20);

const fase = (fecha) => Cielo.faseLunar(new Date(fecha));
assert.ok(fase("2026-01-03T10:03:00Z").fraccionIluminada > 0.99);
assert.ok(fase("2026-01-18T19:52:00Z").fraccionIluminada < 0.01);
assert.ok(fase("2026-01-26T04:48:00Z").creciente && !fase("2026-01-10T15:48:00Z").creciente);

Luz.configurar({ location: OSLO, timezone: "Europe/Oslo" });
assert.ok(Luz.actual(new Date("2026-06-21T11:00:00Z")).noche === 0);
assert.ok(Luz.actual(new Date("2026-12-21T22:00:00Z")).noche === 1);
Luz.configurar({ location: SYDNEY, timezone: "Australia/Sydney" });
assert.ok(Luz.actual(new Date("2026-12-21T22:00:00Z")).noche === 0, "the same instant is morning in Sydney");
assert.strictEqual(Luz.hora(new Date("2026-12-21T22:00:00Z"), "en"), "09:00");
assert.strictEqual(Luz.zonaValida("Not/AZone"), "");

const amanecer = Luz.desdeSol(1, true), atardecer = Luz.desdeSol(1, false);
assert.ok(amanecer.dorM > 0 && amanecer.dorT === 0 && atardecer.dorT > 0 && atardecer.dorM === 0);
let antes = 1;
for (let altura = -20; altura <= 20; altura += 1) {
  const noche = Luz.desdeSol(altura, true).noche;
  assert.ok(noche <= antes, "night only fades as the sun rises");
  antes = noche;
}
console.log("sky ok");
