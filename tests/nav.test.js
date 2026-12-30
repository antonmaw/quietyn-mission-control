const assert = require("assert");
const Nav = require("../maps/world-3d/nav.js");
const city = require("../demo-data/city.json");
const buildings = city.buildings.map((building) => ({
  id: building.id,
  nombre: building.name,
  puerta: building.door,
  lab: building.label,
  poly: building.poly,
  plantas: (building.floors || []).map((floor) => ({ n: floor.label, sala: floor.room })),
  estado: building.status === "construction" ? "obras" : building.status,
  obra: building.site,
  hitos: (building.milestones || []).map((item) => ({ n: item.label, hecho: item.done })),
}));

assert.ok(city.nodes.R, "demo graph needs node R");
assert.ok(city.nodes.U, "demo graph needs node U");
const layout = Nav.colocar(buildings, city.nodes);
assert.ok(layout.length >= 4, "expected buildings in the layout");
assert.ok(layout.every((b) => Number.isFinite(b.cx) && Number.isFinite(b.cz)));
console.log("nav ok", layout.length);
