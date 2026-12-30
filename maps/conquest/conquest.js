/* Conquest map: one territory per prospect, drawn from the rows of the prospects CSV. */
(function (root) {
  const W = 1280, H = 720;
  const SEA = { x0: 70, y0: 118, x1: 1210, y1: 640 };
  const MAX_ZOOM = 14;
  const NS = "http://www.w3.org/2000/svg";
  const STAGES = [
    { status: "pending", term: "conquestPending", raw: "stagePending" },
    { status: "visited", term: "conquestSiege", raw: "stageVisited" },
    { status: "interested", term: "conquestSiege", raw: "stageInterested" },
    { status: "not_interested", term: "conquestLost", raw: "stageNotInterested" },
    { status: "client", term: "conquestWon", raw: "stageClient" },
  ];
  const BY_STATUS = Object.fromEntries(STAGES.map((stage) => [stage.status, stage]));

  /* ---------- Geometry, without the DOM ---------- */

  function noise(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function seedOf(text) {
    let h = 7;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 1000003;
    return h;
  }

  /* Place coordinates inside the sea frame, keep real proportions, and separate points that share a spot. */
  function project(rows) {
    const placed = rows.filter((row) => row.lat != null && row.lon != null);
    if (!placed.length) return [];
    const midLat = placed.reduce((sum, row) => sum + row.lat, 0) / placed.length;
    const squeeze = Math.max(0.05, Math.cos((midLat * Math.PI) / 180));
    /* Longitudes are read around the first one, so a set that crosses the 180° line stays together. */
    const base = placed[0].lon;
    const raw = placed.map((row) => ({ row: row, x: ((((row.lon - base + 540) % 360) + 360) % 360 - 180) * squeeze, y: -row.lat }));
    const xs = raw.map((p) => p.x), ys = raw.map((p) => p.y);
    const min = [Math.min(...xs), Math.min(...ys)], max = [Math.max(...xs), Math.max(...ys)];
    const spanX = max[0] - min[0], spanY = max[1] - min[1];
    const scales = [];
    if (spanX > 0) scales.push((SEA.x1 - SEA.x0) / spanX);
    if (spanY > 0) scales.push((SEA.y1 - SEA.y0) / spanY);
    const scale = scales.length ? Math.min(...scales) : 0;
    const cx = (SEA.x0 + SEA.x1) / 2, cy = (SEA.y0 + SEA.y1) / 2;
    const points = raw.map((p) => ({
      row: p.row,
      x: cx + (p.x - (min[0] + max[0]) / 2) * scale,
      y: cy + (p.y - (min[1] + max[1]) / 2) * scale,
    }));
    const taken = new Map();
    points.forEach((p) => {
      const key = p.x.toFixed(1) + "," + p.y.toFixed(1);
      const turn = taken.get(key) || 0;
      taken.set(key, turn + 1);
      if (!turn) return;
      const angle = turn * 2.399963, radius = 7 * Math.sqrt(turn);
      p.x += Math.cos(angle) * radius;
      p.y += Math.sin(angle) * radius;
    });
    return points;
  }

  function clipHalf(poly, a, b) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = b.x - a.x, ny = b.y - a.y;
    const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
    const out = [];
    for (let i = 0; i < poly.length; i += 1) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = side(p), dq = side(q);
      if (dp <= 0) out.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }

  function reach(poly, p) {
    return Math.max(...poly.map((v) => Math.hypot(v[0] - p.x, v[1] - p.y)));
  }

  /* Voronoi cells by half-plane clipping. Neighbours too far away to cut the cell end the loop. */
  function territories(points) {
    return points.map((p) => {
      let cell = [[0, 0], [W, 0], [W, H], [0, H]];
      const near = points.filter((q) => q !== p).map((q) => ({ q: q, d: Math.hypot(q.x - p.x, q.y - p.y) })).sort((a, b) => a.d - b.d);
      for (const { q, d } of near) {
        if (d / 2 > reach(cell, p)) break;
        cell = clipHalf(cell, p, q);
        if (cell.length < 3) break;
      }
      return { row: p.row, x: p.x, y: p.y, cell: cell };
    });
  }

  function hull(points) {
    const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (sorted.length < 3) return sorted;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => list.reduce((acc, p) => {
      while (acc.length > 1 && cross(acc[acc.length - 2], acc[acc.length - 1], p) <= 0) acc.pop();
      acc.push(p);
      return acc;
    }, []);
    return half(sorted).slice(0, -1).concat(half(sorted.slice().reverse()).slice(0, -1));
  }

  /* An irregular island that always contains every point. */
  function coast(points) {
    const ring = [];
    points.forEach((p, i) => {
      for (let k = 0; k < 10; k += 1) {
        const angle = (k / 10) * Math.PI * 2;
        const radius = 50 + noise(i * 10 + k) * 14;
        ring.push([p.x + Math.cos(angle) * radius, p.y + Math.sin(angle) * radius]);
      }
    });
    const outline = hull(ring);
    const shore = [];
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const steps = Math.max(1, Math.round(length / 26));
      for (let s = 0; s < steps; s += 1) {
        const t = s / steps, wobble = (noise(i * 53 + s * 7) - 0.35) * 13;
        shore.push([
          p[0] + (q[0] - p[0]) * t + ((q[1] - p[1]) / (length || 1)) * wobble,
          p[1] + (q[1] - p[1]) * t - ((q[0] - p[0]) / (length || 1)) * wobble,
        ]);
      }
    });
    return shore;
  }

  /* The part of the map to show whole: the island and a margin for the labels at its edge. */
  function bounds(ring) {
    if (!ring.length) return { x: 0, y: 0, w: W, h: H };
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), margin = 24;
    const x = Math.min(...xs) - margin, y = Math.min(...ys) - margin;
    return { x: x, y: y, w: Math.max(...xs) + margin - x, h: Math.max(...ys) + margin - y };
  }

  function smooth(ring) {
    if (ring.length < 3) return "";
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(ring[ring.length - 1], ring[0]);
    return "M" + start.map((v) => v.toFixed(1)).join(" ") + ring.map((p, i) => {
      const end = mid(p, ring[(i + 1) % ring.length]);
      return "Q" + [p[0], p[1], end[0], end[1]].map((v) => v.toFixed(1)).join(" ");
    }).join("") + "Z";
  }

  function price(value) {
    const number = Number(String(value || "").trim());
    return String(value || "").trim() && Number.isFinite(number) ? number : null;
  }

  function campaigns(rows) {
    return STAGES.map((stage) => {
      const own = rows.filter((row) => row.status === stage.status);
      return { stage: stage, count: own.length, value: own.reduce((sum, row) => sum + (price(row.price_eur) || 0), 0) };
    });
  }

  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (_) {
      return "";
    }
  }

  /* The CSV may hold "Name (Legal name)". Labels show only the name. */
  function title(name) {
    return String(name).replace(/\s*\([^()]+\)$/, "") || String(name);
  }

  /* Split a name in at most two lines near the middle. */
  function lines(name) {
    const words = String(name).split(/\s+/);
    if (words.length < 2 || name.length <= 12) return [name];
    let best = 1, gap = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
      if (diff < gap) { gap = diff; best = i; }
    }
    return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }

  /* Bounds of the cell on the row where the label sits, limited to the island margin around the point. */
  function labelRoom(item) {
    const xs = [];
    item.cell.forEach((p, i) => {
      const q = item.cell[(i + 1) % item.cell.length], y = item.y + 14;
      if ((p[1] - y) * (q[1] - y) < 0) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    });
    if (xs.length < 2) return 0;
    return 2 * Math.min(item.x - Math.min(...xs), Math.max(...xs) - item.x, 66);
  }

  const PURE = { project: project, territories: territories, coast: coast, bounds: bounds, campaigns: campaigns, safeUrl: safeUrl, lines: lines, title: title, W: W, H: H };
  if (typeof module !== "undefined" && module.exports) module.exports = PURE;
  if (typeof document === "undefined") return;

  /* ---------- View ---------- */

  const view = { host: null, svg: null, world: null, items: [], data: null, text: {}, locale: "en", signature: "", status: "", sector: "", selected: "", list: false, z: 1, x: 0, y: 0, box: { x: 0, y: 0, w: W, h: H } };
  const pointers = new Map();
  let drag = null;

  const t = (key, fallback) => view.text[key] || fallback;
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const euros = (value) => new Intl.NumberFormat(view.locale === "es" ? "es-ES" : "en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

  function svg(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((key) => node.setAttribute(key, attrs[key]));
    if (parent) parent.appendChild(node);
    return node;
  }

  function visible(row) {
    return (!view.status || row.status === view.status) && (!view.sector || row.sector === view.sector);
  }

  const DEFS = '<pattern id="cqSea" width="64" height="28" patternUnits="userSpaceOnUse"><path d="M4 14q8-7 16 0t16 0" class="cq-wave"/></pattern>' +
    '<pattern id="cqVisited" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" class="cq-siege-base"/><rect width="2.5" height="12" class="cq-siege-line"/></pattern>' +
    '<pattern id="cqInterested" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" class="cq-siege-base"/><rect width="4" height="8" class="cq-siege-line"/></pattern>' +
    '<pattern id="cqLost" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" class="cq-lost-base"/><path d="M4 4l6 6M10 4l-6 6" class="cq-lost-line"/></pattern>';

  const ICONS = {
    pending: '<circle r="4.5" class="cq-dot"/>',
    visited: '<path d="M-10 6L0-9 10 6zM0-9V6" class="cq-tent"/>',
    interested: '<circle r="17" class="cq-ring"/><path d="M-13 6L-5-7 3 6zM-1 6L6-6 14 6z" class="cq-tent"/>',
    not_interested: '<path d="M-9-9L9 9M9-9L-9 9M-9 4l5 5M9 4l-5 5" class="cq-swords"/>',
    client: '<path d="M-6 9V-15" class="cq-pole"/><path d="M-6-15H12L7-9.5 12-4H-6z" class="cq-flag"/>',
  };

  function drawMap() {
    const rows = view.data.rows;
    view.svg.replaceChildren();
    const defs = svg("defs", {}, view.svg);
    defs.innerHTML = DEFS;
    view.world = svg("g", {}, view.svg);
    svg("rect", { x: -W, y: -H, width: W * 3, height: H * 3, fill: "url(#cqSea)" }, view.world);
    const points = project(rows);
    view.items = territories(points);
    const ring = points.length ? coast(points) : [];
    view.box = bounds(ring);
    view.svg.setAttribute("viewBox", [view.box.x, view.box.y, view.box.w, view.box.h].map((v) => v.toFixed(1)).join(" "));
    if (!points.length) return;
    const shore = smooth(ring);
    const clip = svg("clipPath", { id: "cqLand" }, defs);
    svg("path", { d: shore }, clip);
    svg("path", { d: shore, class: "cq-shallows" }, view.world);
    svg("path", { d: shore, class: "cq-land" }, view.world);
    const land = svg("g", { "clip-path": "url(#cqLand)" }, view.world);
    const marks = svg("g", { class: "cq-marks" }, view.world);
    view.items.forEach((item) => {
      const stage = BY_STATUS[item.row.status];
      const label = item.row.name + ". " + t(stage.term, stage.status) + ", " + t(stage.raw, stage.status);
      item.area = svg("polygon", {
        points: item.cell.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "),
        class: "cq-area cq-" + item.row.status, "data-id": item.row.id, tabindex: "0", role: "button", "aria-label": label,
      }, land);
      svg("title", {}, item.area).textContent = item.row.name + " · " + t(stage.term, stage.status);
      item.mark = svg("g", { class: "cq-mark cq-" + item.row.status, transform: "translate(" + item.x.toFixed(1) + " " + (item.y - 8).toFixed(1) + ")" }, marks);
      item.mark.innerHTML = ICONS[item.row.status];
      const room = labelRoom(item), text = lines(title(item.row.name));
      item.size = Math.min(12.5, room / (Math.max(...text.map((l) => l.length)) * 0.56));
      const node = svg("text", { class: "cq-name", "font-size": Math.max(0.5, item.size).toFixed(2), y: 22 }, item.mark);
      text.forEach((line, i) => { svg("tspan", { x: 0, dy: i ? "1.1em" : 0 }, node).textContent = line; });
      item.label = node;
    });
    svg("path", { d: shore, class: "cq-shore" }, view.world);
    paintState();
    place();
  }

  function paintState() {
    view.items.forEach((item) => {
      const dim = !visible(item.row);
      const on = item.row.id === view.selected;
      [item.area, item.mark].forEach((node) => { node.classList.toggle("dim", dim); node.classList.toggle("on", on); });
      item.area.setAttribute("tabindex", dim ? "-1" : "0");
      item.area.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function place() {
    if (!view.world) return;
    const free = 0.12, b = view.box;
    const clamp = (value, start, size) => Math.min(start + size * free - start * view.z, Math.max(start + size * (1 - free) - (start + size) * view.z, value));
    view.x = clamp(view.x, b.x, b.w);
    view.y = clamp(view.y, b.y, b.h);
    if (view.z <= 1) { view.x = 0; view.y = 0; }
    view.world.setAttribute("transform", "translate(" + view.x.toFixed(2) + " " + view.y.toFixed(2) + ") scale(" + view.z.toFixed(4) + ")");
    const box = view.svg.getBoundingClientRect();
    const scale = Math.min(box.width / b.w, box.height / b.h) || 1;
    /* Marks grow slower than the map, so crowded areas open up when you zoom in. */
    const mark = Math.pow(view.z, -0.55);
    view.items.forEach((item) => {
      item.mark.setAttribute("transform", "translate(" + item.x.toFixed(1) + " " + (item.y - 8 * mark).toFixed(1) + ") scale(" + mark.toFixed(3) + ")");
      const grown = Math.min(12.5, item.size / mark);
      item.label.setAttribute("font-size", Math.max(0.5, grown).toFixed(2));
      item.label.style.display = grown * mark * view.z * scale < 6.4 ? "none" : "";
    });
  }

  function zoom(factor, cx, cy) {
    const next = Math.min(MAX_ZOOM, Math.max(1, view.z * factor));
    const px = cx == null ? view.box.x + view.box.w / 2 : cx, py = cy == null ? view.box.y + view.box.h / 2 : cy;
    view.x = px - ((px - view.x) / view.z) * next;
    view.y = py - ((py - view.y) / view.z) * next;
    view.z = next;
    place();
  }

  function fit() {
    view.z = 1; view.x = 0; view.y = 0;
    place();
  }

  function toMap(ev) {
    const matrix = view.svg.getScreenCTM();
    if (!matrix) return { x: W / 2, y: H / 2 };
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: p.y };
  }

  /* ---------- Overlays ---------- */

  function cards() {
    const rows = view.data.rows.filter((row) => !view.sector || row.sector === view.sector);
    return campaigns(rows).map((item) => {
      const on = view.status === item.stage.status;
      return '<button type="button" class="cq-card cq-' + item.stage.status + (on ? " on" : "") + '" data-stage="' + item.stage.status + '" aria-pressed="' + on + '">' +
        "<i></i><b>" + item.count + "</b><span>" + esc(t(item.stage.term, item.stage.status)) + "<small>" + esc(t(item.stage.raw, item.stage.status)) +
        (item.value ? " · " + esc(euros(item.value)) : "") + "</small></span></button>";
    }).join("");
  }

  function bar() {
    const rows = view.data.rows;
    const won = rows.filter((row) => row.status === "client").length;
    const share = rows.length ? Math.round((won / rows.length) * 100) : 0;
    const sectors = Array.from(new Set(rows.map((row) => row.sector).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const hidden = rows.filter((row) => row.lat == null).length;
    return '<div class="cq-share" title="' + esc(t("conquestShare", "Conquered")) + '"><i style="width:' + share + '%"></i></div>' +
      '<span class="cq-sharetext"><b>' + share + "%</b> " + esc(t("conquestShare", "conquered")) + " · " + won + "/" + rows.length + "</span>" +
      '<label><span class="cq-sr">' + esc(t("conquestSector", "Sector")) + '</span><select data-sector><option value="">' + esc(t("conquestAllSectors", "All sectors")) + "</option>" +
      sectors.map((name) => "<option" + (name === view.sector ? " selected" : "") + ' value="' + esc(name) + '">' + esc(name) + "</option>").join("") + "</select></label>" +
      '<button type="button" data-list aria-expanded="' + view.list + '">' + esc(t("conquestList", "List")) + (hidden ? " · " + hidden + " " + esc(t("conquestUnplaced", "off the map")) : "") + "</button>" +
      (view.data.demo ? '<span class="cq-demo">' + esc(t("conquestDemo", "Fictional territories")) + "</span>" : "");
  }

  function notices() {
    const out = [];
    if (view.data.configured_missing) out.push("<p>" + esc(t("conquestMissing", "The configured prospects CSV was not found.")) + "</p>");
    if (view.data.error_count) {
      out.push("<details><summary>" + esc(t("conquestErrors", "CSV problems")) + ": " + view.data.error_count + "</summary><ul>" +
        view.data.errors.map((e) => "<li>" + (e.line ? esc(t("conquestLine", "Line")) + " " + Number(e.line) + ": " : "") + esc(e.message) + "</li>").join("") + "</ul></details>");
    }
    return out.join("");
  }

  function field(label, value) {
    return value ? "<div><dt>" + esc(label) + "</dt><dd>" + value + "</dd></div>" : "";
  }

  function link(value, label) {
    const href = safeUrl(value);
    return href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(label || value.replace(/^https?:\/\//, "")) + "</a>" : esc(value);
  }

  function detail() {
    const row = view.data.rows.find((item) => item.id === view.selected);
    if (!row) return "";
    const stage = BY_STATUS[row.status], cost = price(row.price_eur);
    return '<header><i class="cq-badge cq-' + row.status + '">' + esc(t(stage.term, stage.status)) + '</i><button type="button" data-close aria-label="' + esc(t("close", "Close")) + '">×</button></header>' +
      "<h3>" + esc(row.name) + '</h3><p class="muted">' + esc([t(stage.raw, stage.status), row.sector, row.id].filter(Boolean).join(" · ")) + "</p>" +
      (row.reason ? '<p class="cq-reason">' + esc(row.reason) + "</p>" : "") + "<dl>" +
      field(t("conquestService", "Offer"), esc(row.service) + (cost != null ? (row.service ? " · " : "") + esc(euros(cost)) : "")) +
      field(t("conquestAddress", "Address"), esc(row.address)) +
      field(t("conquestPhone", "Phone"), esc(row.phone)) +
      field(t("conquestWebsite", "Website"), row.website && link(row.website)) +
      field(t("conquestListing", "Map listing"), row.maps_url && link(row.maps_url, t("conquestOpenListing", "Open listing"))) +
      field(t("conquestNotes", "Notes"), esc(row.notes)) +
      field(t("conquestAdded", "Added"), esc(row.added_at)) +
      field(t("conquestUpdated", "Updated"), esc(row.updated_at.replace("T", " ").slice(0, 16))) + "</dl>";
  }

  function list() {
    const rows = view.data.rows.filter(visible).slice().sort((a, b) => (a.lat == null ? 0 : 1) - (b.lat == null ? 0 : 1) || a.name.localeCompare(b.name));
    return "<header><b>" + rows.length + " " + esc(t("conquestTerritories", "territories")) + '</b><button type="button" data-closelist aria-label="' + esc(t("close", "Close")) + '">×</button></header>' +
      rows.map((row) => '<button type="button" class="cq-row" data-pick="' + esc(row.id) + '"><i class="cq-key cq-' + row.status + '"></i><span>' + esc(row.name) + "<small>" +
        esc(t(BY_STATUS[row.status].term, row.status)) + (row.lat == null ? " · " + esc(t("conquestNoCoordinates", "no coordinates")) : "") + "</small></span></button>").join("");
  }

  function overlays() {
    const q = (name) => view.host.querySelector(name);
    q(".cq-cards").innerHTML = cards();
    q(".cq-bar").innerHTML = bar();
    const notice = notices();
    q(".cq-notice").innerHTML = notice;
    q(".cq-notice").hidden = !notice;
    q(".cq-list").hidden = !view.list;
    q(".cq-list").innerHTML = view.list ? list() : "";
    const open = detail();
    q(".cq-detail").innerHTML = open;
    q(".cq-detail").hidden = !open;
    q(".cq-stage").classList.toggle("with-list", view.list);
    q(".cq-stage").classList.toggle("with-detail", !!open);
    place();
    const empty = !view.data.rows.length;
    q(".cq-empty").hidden = !empty;
    q(".cq-empty").textContent = empty ? t("conquestEmpty", "No territories yet. Point the map at your prospects CSV.") : "";
  }

  function select(id, focus) {
    view.selected = view.selected === id ? "" : id;
    paintState();
    overlays();
    if (focus && view.selected) view.host.querySelector(".cq-detail [data-close]").focus();
  }

  function mount(host) {
    view.host = host;
    host.innerHTML = '<div class="cq-cards"></div><div class="cq-stage"><svg class="cq-map" preserveAspectRatio="xMidYMid meet" role="group"></svg>' +
      '<div class="cq-list" hidden></div><aside class="cq-detail" hidden></aside><p class="cq-empty" hidden></p></div><div class="cq-notice" hidden></div><div class="cq-bar"></div>';
    view.svg = host.querySelector("svg");

    view.svg.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const p = toMap(ev), step = Math.max(-240, Math.min(240, ev.deltaMode ? ev.deltaY * 16 : ev.deltaY));
      zoom(Math.exp(-step * 0.0018), p.x, p.y);
    }, { passive: false });
    view.svg.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      pointers.set(ev.pointerId, toMap(ev));
      if (pointers.size === 1) drag = { x: ev.clientX, y: ev.clientY, moved: false, target: ev.target.closest("[data-id]") };
      else if (drag) drag.moved = true;
    });
    window.addEventListener("pointermove", (ev) => {
      const before = pointers.get(ev.pointerId);
      if (!before || !drag) return;
      const now = toMap(ev);
      if (pointers.size > 1) {
        const other = Array.from(pointers.entries()).find((entry) => entry[0] !== ev.pointerId)[1];
        const was = Math.hypot(before.x - other.x, before.y - other.y), is = Math.hypot(now.x - other.x, now.y - other.y);
        if (was > 0) zoom(is / was, (now.x + other.x) / 2, (now.y + other.y) / 2);
      } else {
        if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 5) drag.moved = true;
        if (!drag.moved) return;
        view.svg.classList.add("dragging");
        view.x += now.x - before.x;
        view.y += now.y - before.y;
        place();
      }
      pointers.set(ev.pointerId, now);
    });
    const release = (ev) => {
      if (!pointers.delete(ev.pointerId) || pointers.size) return;
      view.svg.classList.remove("dragging");
      const done = drag;
      drag = null;
      if (ev.type !== "pointerup" || !done || done.moved) return;
      if (done.target) select(done.target.dataset.id);
      else if (view.selected) select(view.selected);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    view.svg.addEventListener("keydown", (ev) => {
      const area = ev.target.closest("[data-id]");
      if (!area || (ev.key !== "Enter" && ev.key !== " ")) return;
      ev.preventDefault();
      select(area.dataset.id, true);
    });
    host.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || !view.selected) return;
      const id = view.selected;
      select(id);
      const item = view.items.find((entry) => entry.row.id === id);
      if (item) item.area.focus();
    });
    host.addEventListener("click", (ev) => {
      const card = ev.target.closest("[data-stage]"), pick = ev.target.closest("[data-pick]");
      if (card) {
        view.status = view.status === card.dataset.stage ? "" : card.dataset.stage;
        paintState();
        overlays();
        host.querySelector('[data-stage="' + card.dataset.stage + '"]').focus();
      } else if (pick) {
        if (view.selected !== pick.dataset.pick) select(pick.dataset.pick, true);
      } else if (ev.target.closest("[data-close]")) select(view.selected);
      else if (ev.target.closest("[data-list]") || ev.target.closest("[data-closelist]")) {
        view.list = !view.list;
        overlays();
        host.querySelector(view.list ? "[data-closelist]" : "[data-list]").focus();
      }
    });
    host.addEventListener("change", (ev) => {
      if (!ev.target.matches("[data-sector]")) return;
      view.sector = ev.target.value;
      paintState();
      overlays();
      host.querySelector("[data-sector]").focus();
    });
    if (window.ResizeObserver) new ResizeObserver(place).observe(view.svg);
  }

  function render(host, data, options) {
    if (!host) return;
    if (view.host !== host) mount(host);
    const settings = options || {};
    if (settings.ownerColor) host.style.setProperty("--owner", settings.ownerColor);
    const payload = data && Array.isArray(data.rows) ? data : { rows: [], errors: [], error_count: 0 };
    /* The dashboard refreshes every few seconds. An unchanged CSV must not reset the zoom or the open territory. */
    const signature = JSON.stringify([payload, settings.locale]);
    if (signature === view.signature) { place(); return; }
    view.signature = signature;
    view.data = payload;
    view.text = settings.text || {};
    view.locale = settings.locale || "en";
    view.svg.setAttribute("aria-label", t("mapConquest", "Conquest"));
    if (!payload.rows.some((row) => row.sector === view.sector)) view.sector = "";
    if (!payload.rows.some((row) => row.id === view.selected)) view.selected = "";
    drawMap();
    overlays();
  }

  root.ConquestMap = Object.assign({ render: render, zoom: zoom, fit: fit }, PURE);
})(typeof window !== "undefined" ? window : globalThis);
