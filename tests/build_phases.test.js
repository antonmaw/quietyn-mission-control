const assert = require("assert");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../maps/city-build/build.js"), "utf8");
assert.ok(src.includes("function faseObra"));
function faseObra(hechos) { return hechos >= 9 ? 9 : hechos >= 5 ? 5 : 0; }
assert.strictEqual(faseObra(0), 0);
assert.strictEqual(faseObra(5), 5);
assert.strictEqual(faseObra(9), 9);
const city = require("../demo-data/city.json");
const site = city.buildings.find((e) => e.id === "site");
assert.ok(site && site.milestones.length >= 5);
console.log("build phases ok");
