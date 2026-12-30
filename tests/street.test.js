const assert = require("assert");
const Icons = require("../maps/street/icons.js");
const Card = require("../maps/street/card.js");
const Conquest = require("../maps/conquest/conquest.js");

const type = (sector, name) => Icons.typeOf({ sector: sector, name: name || "" });
const SECTORS = {
  Restaurant: "restaurant", Cafe: "cafe", "Coffee shop": "cafe", Bakery: "cafe", Barber: "salon", "Dental clinic": "dental", "Medical clinic": "clinic",
  Physiotherapy: "physio", "Veterinary clinic": "vet", "Language school": "languages", "Music school": "art", "Auto repair": "car", "Law office": "office",
  Grocery: "shop", "Peluquería": "salon", "Clínica dental": "dental", "Academia de idiomas": "languages", "Panadería": "cafe", "": "other", Lighthouse: "other",
};
Object.keys(SECTORS).forEach((sector) => assert.strictEqual(type(sector), SECTORS[sector], sector));
assert.strictEqual(type("", "Pier Dental Studio"), "dental", "the name is read when the sector says nothing");
assert.strictEqual(type("Bookshop", "The Old Bakery"), "shop", "the sector comes before the name");
Icons.TYPES.forEach((id) => assert.ok(Icons.svg(id, "#3ddc7a").includes("fill:#3ddc7a"), id));

assert.deepStrictEqual(Card.splitName("Pier Cafe (Pier Cafe LLC)"), ["Pier Cafe", "(Pier Cafe LLC)"]);
assert.deepStrictEqual(Card.splitName("Pier Cafe"), ["Pier Cafe", ""]);
assert.deepStrictEqual(Card.splitName("(Pier)"), ["(Pier)", ""]);
assert.strictEqual(Conquest.title("Pier Cafe (Pier Cafe LLC)"), "Pier Cafe", "both maps show the same name");
assert.strictEqual(Card.httpsUrl("javascript:alert(1)"), "");
assert.strictEqual(Card.httpsUrl("https://pier.example/"), "https://pier.example/");
assert.strictEqual(Card.dateTime("2026-12-15T10:20:00-05:00"), "2026-12-15 10:20");

const text = { stageVisited: "Visited", stageInterested: "Interested", streetVisitBefore: "Previously in «{status}».", streetVisitLast: "Last visit: {date}.", streetVisitNoRecord: "Not recorded." };
const line = (status, visit) => Card.visitLine({ status: status, visit: visit }, (key) => text[key]);
const visit = { visited_at: "2026-12-15T10:20:00-05:00", previous_status: "interested", active: true, undone: false };
assert.strictEqual(line("visited", visit), "Visited. Previously in «Interested».");
assert.strictEqual(line("client", { ...visit, active: false }), "Last visit: 2026-12-15 10:20. Previously in «Interested».");
assert.strictEqual(line("interested", { ...visit, active: false, undone: true }), "");
assert.strictEqual(line("visited", {}), "Not recorded.");
assert.strictEqual(line("pending", {}), "");
console.log("street ok");
