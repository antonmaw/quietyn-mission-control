/* Business-type icons for the street map, drawn from scratch on a 24x24 grid.
   Each one is a glyph filled with the status colour, over a black outline. `details` go on top in black. */
(function (root) {
  "use strict";

  const line = (d) => '<path class="l" d="' + d + '"/>';
  const path = (d) => '<path d="' + d + '"/>';
  const dot = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const ring = (x, y, r) => '<circle class="l" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const oval = (x, y, rx, ry, turn) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + turn + " " + x + " " + y + ')"/>';
  const detailLine = (d) => '<path class="dl" d="' + d + '"/>';
  const detailDot = (x, y, r) => '<circle class="dc" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';

  const ICONS = {
    restaurant:
      { shape: line("M6 3v5a2.5 2.5 0 0 0 5 0V3") + line("M8.5 3v18") + line("M16.5 21V3c-2.2 1.6-3.5 4.3-3.5 7.2 0 1.6 1.2 2.8 3.5 2.8") },
    cafe:
      { shape: path("M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z") + line("M17 10.5h1.6a2.4 2.4 0 0 1 0 4.8H16.6") + line("M8 3.5v2.5") + line("M12.5 3.5v2.5") },
    shop:
      { shape: path("M5 9h14l1.2 12H3.8z") + line("M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11") },
    car:
      { shape: path("M2.5 16v-4l2.3-4.5C5.2 6.6 6.1 6 7.1 6h9.8c1 0 1.9.6 2.3 1.5L21.5 12v4a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1z") + dot(7, 17.5, 2.6) + dot(17, 17.5, 2.6),
        details: detailLine("M5.5 11.5h13") + detailDot(7, 17.5, 0.9) + detailDot(17, 17.5, 0.9) },
    bus:
      { shape: path("M5 3h14a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V4.5A1.5 1.5 0 0 1 5 3z") + dot(7.5, 19.6, 1.9) + dot(16.5, 19.6, 1.9),
        details: detailLine("M6.5 6.3h11v4.4h-11z") + detailDot(7.5, 14.5, 1.1) + detailDot(16.5, 14.5, 1.1) },
    salon:
      { shape: ring(6.5, 18.2, 2.9) + ring(17.5, 18.2, 2.9) + line("M8.4 15.9L18.2 3.5") + line("M15.6 15.9L5.8 3.5") },
    clinic:
      { shape: path("M9 3h6v6h6v6h-6v6H9v-6H3V9h6z") },
    dental:
      { shape: path("M12 4.5C10.5 3.4 9.4 3 8 3 5.4 3 4 5.2 4 7.6c0 2.3 1.2 3.6 1.7 5.9C6.2 16 6.6 21 8.7 21c1.8 0 1.8-4.3 3.3-4.3s1.5 4.3 3.3 4.3c2.1 0 2.5-5 3-7.5.5-2.3 1.7-3.6 1.7-5.9C20 5.2 18.6 3 16 3c-1.4 0-2.5.4-4 1.5z") },
    physio:
      { shape: dot(12, 4.8, 2.6) + line("M12 9.5V15") + line("M5.5 11.2L12 9.5l6.5 1.7") + line("M8.8 21l3.2-6 3.2 6") },
    vet:
      { shape: oval(5.8, 11, 2, 2.7, -15) + oval(9.8, 6.2, 2, 2.8, -5) + oval(14.2, 6.2, 2, 2.8, 5) + oval(18.2, 11, 2, 2.7, 15) +
        path("M12 12c-3 0-5.6 3.5-5.6 6 0 2 1.6 2.7 3 2.7 1 0 1.6-.6 2.6-.6s1.6.6 2.6.6c1.4 0 3-.7 3-2.7 0-2.5-2.6-6-5.6-6z") },
    languages:
      { shape: path("M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"),
        details: detailLine("M7.2 8.2h9.6") + detailLine("M7.2 11.8h5.6") },
    academy:
      { shape: path("M12 4L22 9l-10 5L2 9z") + line("M6.5 12.5v4c0 1.4 2.6 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-4") + line("M21 9.6v6") },
    art:
      { shape: path("M12 3C6.5 3 2.5 7 2.5 12c0 5 4 9 8.5 9 1.6 0 2.2-1 1.7-2.3-.6-1.4.4-2.7 2-2.7H17c2.6 0 4.5-1.8 4.5-4.5C21.5 6.6 17.6 3 12 3z"),
        details: detailDot(7.4, 11.4, 1.5) + detailDot(10, 7, 1.5) + detailDot(15, 6.8, 1.5) + detailDot(18, 10.6, 1.5) },
    office:
      { shape: path("M4.5 8h15A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-9A1.5 1.5 0 0 1 4.5 8z") + line("M9 8V5.8c0-.5.4-.8.8-.8h4.4c.4 0 .8.3.8.8V8"),
        details: detailLine("M3 13.2h18") + detailLine("M12 12v2.6") },
    other:
      { shape: path("M12 22S5 14.8 5 9.5a7 7 0 0 1 14 0C19 14.8 12 22 12 22z"), details: detailDot(12, 9.5, 2.6) }
  };

  /* The sector is read first, then the name. The first rule that matches wins. English and Spanish, without accents. */
  const RULES = [
    ["dental", /dental|dentist|orthodon|odont|ortodon|endodon/],
    ["vet", /veterin|\bvets?\b|\bpets?\b|mascota|animal/],
    ["salon", /\bhair|barber|beauty|\bnails?\b|\bsalon\b|peluq|estetic|belleza|estilist|manicur|\bunas\b/],
    ["physio", /physio|chiropr|fisio|osteopat|podolog|podiatr|quiropr|pilates|rehab/],
    ["clinic", /clinic|medic|health|doctor|hospital|pharmac|psycholog|nutrit|optic|audiolog|salud|sanitar|farmac|psicolog|nutric/],
    ["academy", /tutor|nursery school|kindergarten|refuerzo|escolar|oposicion|colegio|guarderia/],
    ["languages", /language|idioma|ingles|english|french|german|frances|aleman|italiano/],
    ["art", /\barts?\b|\bartes?\b|music|danc|danza|paint|pintura|drawing|dibujo|photo|fotograf|theat|teatro/],
    ["academy", /academ|school|training|courses|formacion|escuela|clases|centro de estudios/],
    ["restaurant", /restaur|\b(bar|pub|diner|grill|brewery)\b|pizz|burger|comida|cocina|hamburgues|marisquer|tapas|asador|cerveceri|bodega/],
    ["cafe", /cafe|coffee|tea room|baker|pastr|ice cream|panader|pasteler|heladeri|boller/],
    ["car", /auto (repair|glass|parts|shop)|automo|\bcars?\b|garage|vehic|mechanic|\bt[iy]res?\b|motorcycl|taller|coche|neumatic|mecanic|concesionari|lavadero|motocicl|autoescuela/],
    ["bus", /\bbus|autobus|transport|taxi|coach|shuttle|movers|logisti|\bvtc\b|autocar|mudanza/],
    ["office", /office|law|account|insurance|real estate|agency|consult|architect|gestor|asesor|abogad|notari|inmobil|seguros|contab|despacho|arquitect|oficina/],
    ["shop", /shop|\bstores?\b|retail|book|cloth|fashion|shoe|supermarket|grocer|butcher|hardware|florist|jewel|gift|furnitur|tailor|tienda|comercio|boutique|ropa|moda|zapater|supermerc|fruteri|carniceri|ferreter|floristeri|joyeri|regalo|libreri|mueble/],
  ];

  function match(value) {
    const text = String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const rule = RULES.find((item) => item[1].test(text));
    return rule ? rule[0] : "";
  }

  const typeOf = (row) => match(row.sector) || match(row.name) || "other";

  /* `colour` always comes from the fixed status table, never from the CSV. */
  function svg(type, colour) {
    const icon = ICONS[type] || ICONS.other;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="1.5 1.5 41 41" width="100%" height="100%" aria-hidden="true" focusable="false">' +
      '<g transform="translate(5 5) scale(1.4)" stroke-linecap="round" stroke-linejoin="round">' +
      '<g class="gi-n">' + icon.shape + '</g><g class="gi-c" style="fill:' + colour + ";stroke:" + colour + '">' + icon.shape + "</g>" +
      (icon.details ? '<g class="gi-d">' + icon.details + "</g>" : "") + "</g></svg>";
  }

  const api = { TYPES: Object.keys(ICONS), typeOf: typeOf, svg: svg };
  root.StreetIcons = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
