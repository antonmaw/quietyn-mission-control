/* Dynamic sky for the configured city, drawn in the Mission Control window.
   Standalone module: window.CieloLocal in the browser and module.exports in Node.
   - Real-time astronomy for the place set with configurar(): sun, moon, and lunar phase, in both hemispheres.
   - Pixel-art drawing of the sky inside a rectangle (the window strip), with
     live weather from /api/weather (the server asks Open-Meteo).
   Does not touch the DOM or make requests on its own, except iniciarClima() when asked. */
(function (raiz) {
  'use strict';

  var LAT = 40.4168, LON = -3.7038, NOMBRE = 'Example Harbor';
  var RAD = Math.PI / 180, DEG = 180 / Math.PI;
  var SINODICO = 29.530588853;                       // mean synodic month (days)
  var LUNA_NUEVA_REF = Date.UTC(2000, 0, 6, 18, 14) / 86400000; // JD 2451550.26

  function mod(a, n) { return ((a % n) + n) % n; }
  function diasJ2000(ms) { return ms / 86400000 + 2440587.5 - 2451545.0; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* The shell calls this with `location` from the config before anything is drawn. */
  function configurar(lugar) {
    var lat = Number(lugar && lugar.lat), lon = Number(lugar && lugar.lon);
    if (!lugar || lugar.lat == null || lugar.lon == null || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return false;
    LAT = lat; LON = lon; NOMBRE = String(lugar.name || lugar.nombre || '');
    return true;
  }

  /* ---------- Sun (NOAA/Almanac algorithm, precision ~0.01°) ---------- */
  function posicionSol(fecha) {
    var n = diasJ2000(fecha.getTime());
    var L = mod(280.460 + 0.9856474 * n, 360);
    var g = mod(357.528 + 0.9856003 * n, 360) * RAD;
    var lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
    var eps = (23.439 - 0.0000004 * n) * RAD;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
    var dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
    var gmst = mod(18.697374558 + 24.06570982441908 * n, 24);
    var ha = mod(gmst * 15 + LON - ra * DEG + 180, 360) - 180; // hour angle, degrees
    return horizontal(dec, ha * RAD, ra, dec);
  }

  /* Equatorial -> horizontal. Azimuth from north toward east (0 N, 90 E, 180 S, 270 W). */
  function horizontal(dec, haRad) {
    var lat = LAT * RAD;
    var sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(haRad);
    var alt = Math.asin(clamp(sinAlt, -1, 1));
    var az = Math.atan2(Math.sin(haRad), Math.cos(haRad) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
    return { altDeg: alt * DEG, azDeg: mod(az * DEG, 360), haDeg: haRad * DEG, progreso: progresoCruce(dec, haRad) };
  }

  /* ---------- Moon (Paul Schlyter, low precision, ~1-2°) ---------- */
  function posicionLuna(fecha) {
    var jd = fecha.getTime() / 86400000 + 2440587.5;
    var d = jd - 2451543.5;
    var N = mod(125.1228 - 0.0529538083 * d, 360), inc = 5.1454;
    var w = mod(318.0634 + 0.1643573223 * d, 360), a = 60.2666, e = 0.054900;
    var M = mod(115.3654 + 13.0649929509 * d, 360);
    var E = M + DEG * e * Math.sin(M * RAD) * (1 + e * Math.cos(M * RAD));
    var xv = a * (Math.cos(E * RAD) - e), yv = a * (Math.sqrt(1 - e * e) * Math.sin(E * RAD));
    var v = Math.atan2(yv, xv) * DEG, r = Math.sqrt(xv * xv + yv * yv);
    var xh = r * (Math.cos(N * RAD) * Math.cos((v + w) * RAD) - Math.sin(N * RAD) * Math.sin((v + w) * RAD) * Math.cos(inc * RAD));
    var yh = r * (Math.sin(N * RAD) * Math.cos((v + w) * RAD) + Math.cos(N * RAD) * Math.sin((v + w) * RAD) * Math.cos(inc * RAD));
    var zh = r * (Math.sin((v + w) * RAD) * Math.sin(inc * RAD));
    var lonE = Math.atan2(yh, xh) * DEG, latE = Math.atan2(zh, Math.sqrt(xh * xh + yh * yh)) * DEG;
    // Main perturbations
    var Ms = mod(356.0470 + 0.9856002585 * d, 360);
    var ws = 282.9404 + 4.70935e-5 * d, Ls = ws + Ms;
    var Lm = N + w + M, D = Lm - Ls, F = Lm - N;
    lonE += -1.274 * Math.sin((M - 2 * D) * RAD) + 0.658 * Math.sin(2 * D * RAD) - 0.186 * Math.sin(Ms * RAD)
      - 0.059 * Math.sin((2 * M - 2 * D) * RAD) - 0.057 * Math.sin((M - 2 * D + Ms) * RAD) + 0.053 * Math.sin((M + 2 * D) * RAD)
      + 0.046 * Math.sin((2 * D - Ms) * RAD) + 0.041 * Math.sin((M - Ms) * RAD) - 0.035 * Math.sin(D * RAD)
      - 0.031 * Math.sin((M + Ms) * RAD) - 0.015 * Math.sin((2 * F - 2 * D) * RAD) + 0.011 * Math.sin((M - 4 * D) * RAD);
    latE += -0.173 * Math.sin((F - 2 * D) * RAD) - 0.055 * Math.sin((M - F - 2 * D) * RAD) - 0.046 * Math.sin((M + F - 2 * D) * RAD)
      + 0.033 * Math.sin((F + 2 * D) * RAD) + 0.017 * Math.sin((2 * M + F) * RAD);
    var ecl = (23.4393 - 3.563e-7 * d) * RAD;
    lonE *= RAD; latE *= RAD;
    var xg = Math.cos(lonE) * Math.cos(latE), yg = Math.sin(lonE) * Math.cos(latE), zg = Math.sin(latE);
    var xe = xg, ye = yg * Math.cos(ecl) - zg * Math.sin(ecl), ze = yg * Math.sin(ecl) + zg * Math.cos(ecl);
    var ra = Math.atan2(ye, xe) * DEG, dec = Math.atan2(ze, Math.sqrt(xe * xe + ye * ye)) * RAD;
    var gmst = mod(18.697374558 + 24.06570982441908 * (jd - 2451545.0), 24);
    var ha = mod(gmst * 15 + LON - ra + 180, 360) - 180;
    return horizontal(dec, ha * RAD);
  }

  /* ---------- Lunar phase (mean synodic age from the new moon of 6 Jan 2000) ---------- */
  var NOMBRES_FASE = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  function faseLunar(fecha) {
    var dias = fecha.getTime() / 86400000 - LUNA_NUEVA_REF;
    var edad = mod(dias, SINODICO);
    var p = edad / SINODICO;                      // 0 new, 0.25 waxing, 0.5 full, 0.75 waning
    var frac = (1 - Math.cos(2 * Math.PI * p)) / 2;
    var idx;
    if (p < 0.03 || p >= 0.97) idx = 0;
    else if (p < 0.22) idx = 1;
    else if (p < 0.28) idx = 2;
    else if (p < 0.47) idx = 3;
    else if (p < 0.53) idx = 4;
    else if (p < 0.72) idx = 5;
    else if (p < 0.78) idx = 6;
    else idx = 7;
    return {
      edadDias: edad, ciclo: p, fraccionIluminada: frac, creciente: p < 0.5,
      nombre: NOMBRES_FASE[idx], indice: idx, iluminacionPct: Math.round(frac * 100)
    };
  }

  /* Position 0..1 across the window, from rising to setting. The window faces the noon sun, so the east
     is on the left in the northern hemisphere and on the right in the southern one. */
  function progresoCruce(dec, haRad) {
    var c = -Math.tan(LAT * RAD) * Math.tan(dec);
    var medio = c <= -1 ? Math.PI : (c >= 1 ? 0.01 : Math.acos(c));
    var p = clamp((haRad + medio) / (2 * medio), 0, 1);
    return LAT < 0 ? 1 - p : p;
  }

  function faseDelDia(alt, manana) {
    if (alt > 6) return 'dia';
    if (alt > -4) return manana ? 'amanecer' : 'atardecer';
    if (alt > -12) return manana ? 'alba' : 'crepusculo';
    return 'noche';
  }

  function cielo(fecha) {
    fecha = fecha || new Date();
    var s = posicionSol(fecha), m = posicionLuna(fecha), f = faseLunar(fecha);
    var manana = s.haDeg < 0;
    return {
      fecha: fecha.toISOString(),
      sunAltDeg: s.altDeg, sunAzDeg: s.azDeg,
      solSobreHorizonte: s.altDeg > -0.833,
      solProgreso: s.progreso,
      manana: manana,
      faseDia: faseDelDia(s.altDeg, manana),
      moonAltDeg: m.altDeg, moonAzDeg: m.azDeg,
      lunaVisible: m.altDeg > -1,
      lunaProgreso: m.progreso,
      luna: f
    };
  }

  /* ---------- Weather ---------- */
  var ESTADOS = {
    despejado: 'Clear', poco_nublado: 'Partly cloudy', nublado: 'Cloudy', niebla: 'Fog',
    llovizna: 'Drizzle', lluvia: 'Rain', tormenta: 'Storm', nieve: 'Snow'
  };
  function estadoDesdeWmo(codigo, nubosidad) {
    var c = (codigo === null || codigo === undefined || codigo === '') ? NaN : Number(codigo);
    if (isNaN(c)) {
      if (nubosidad === null || nubosidad === undefined) return 'despejado';
      return nubosidad >= 85 ? 'nublado' : (nubosidad >= 25 ? 'poco_nublado' : 'despejado');
    }
    if (c === 0) return 'despejado';
    if (c === 1 || c === 2) return 'poco_nublado';
    if (c === 3) return 'nublado';
    if (c === 45 || c === 48) return 'niebla';
    if (c >= 51 && c <= 57) return 'llovizna';
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'lluvia';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'nieve';
    if (c >= 95 && c <= 99) return 'tormenta';
    return 'nublado';
  }
  function estadoDe(clima) {
    if (!clima || clima.ok === false) return null;
    if (clima.estado && ESTADOS[clima.estado]) return clima.estado;
    return estadoDesdeWmo(clima.codigoWmo, clima.nubosidadPct);
  }

  function resumenCielo(now, clima) {
    var c = cielo(now || new Date());
    var partes = NOMBRE ? [NOMBRE] : [];
    if (clima && clima.ok !== false && typeof clima.temperaturaC === 'number') partes.push(Math.round(clima.temperaturaC) + '°C');
    var est = estadoDe(clima);
    partes.push(est ? (clima.label || clima.etiquetaEs || ESTADOS[est]) : 'No weather data');
    var luna = c.luna.nombre + ' (' + c.luna.iluminacionPct + ' %)';
    partes.push(luna + (c.lunaVisible ? '' : ', below the horizon'));
    return partes.join(' · ');
  }

  /* ---------- Colors ---------- */
  function hex(c) {
    if (c.charCodeAt(0) !== 35) { var m = c.match(/\d+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]]; } // 'rgb(r,g,b)'
    var n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; }
  function mezcla(a, b, t) { t = clamp(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function mezclaHex(a, b, t) { return rgb(mezcla(hex(a), hex(b), t)); }
  function rgba(c, a) { var v = hex(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a.toFixed(3) + ')'; }

  // 7-band palettes (top -> horizon)
  var PAL = {
    noche: ['#0b0e2a', '#10143a', '#161a45', '#1d1f50', '#262359', '#312a63', '#3d316b'],
    crepusculoNoche: ['#141542', '#1d1b50', '#2a225c', '#3a2a66', '#4d336c', '#623c6e', '#7a456c'],
    alba: ['#23235a', '#3a2f6e', '#5a3d7c', '#7d4c82', '#a55f80', '#cc7a78', '#eea070'],
    amanecer: ['#4a78b8', '#6a8cc4', '#9a9cc6', '#c8a8b4', '#eebe96', '#f8d28a', '#ffe3a0'],
    dia: ['#4f9fdc', '#62ace1', '#76b9e6', '#8cc6eb', '#a3d2ef', '#bae0f3', '#d2ecf6'],
    atardecer: ['#3f5a9e', '#5d5f9f', '#865f9c', '#b0688e', '#d67a78', '#f09a5e', '#ffc070'],
    crepusculo: ['#1a1b4a', '#26205a', '#3a2868', '#54306e', '#723a6c', '#904664', '#ad5a5a']
  };
  function paleta(c) {
    var alt = c.sunAltDeg, m = c.manana, arriba, abajo, t;
    function entre(p1, p2, k) { return p1.map(function (col, i) { return mezclaHex(col, p2[i], k); }); }
    if (alt >= 10) return PAL.dia.slice();
    if (alt >= 0) { t = alt / 10; return entre(m ? PAL.amanecer : PAL.atardecer, PAL.dia, t); }
    if (alt >= -6) { t = (alt + 6) / 6; return entre(m ? PAL.alba : PAL.crepusculo, m ? PAL.amanecer : PAL.atardecer, t); }
    if (alt >= -14) { t = (alt + 14) / 8; return entre(PAL.noche, m ? PAL.alba : PAL.crepusculo, t); }
    return PAL.noche.slice();
  }

  /* ---------- Pixel drawing helpers ---------- */
  function rectPx(ctx, x, y, w, h, col) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function discoPx(ctx, cx, cy, r, col) {
    ctx.fillStyle = col;
    for (var dy = -r; dy <= r; dy++) {
      var dx = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.5));
      ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  }
  function ruido(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }

  /* ---------- Sky pieces ---------- */
  function dibujarBandas(ctx, R, cols) {
    var n = cols.length, paso = R.h / n, i, x, y;
    for (i = 0; i < n; i++) {
      var y0 = Math.round(R.y + i * paso), y1 = Math.round(R.y + (i + 1) * paso);
      rectPx(ctx, R.x, y0, R.w, y1 - y0, cols[i]);
      if (i) { // pixel dither between bands
        ctx.fillStyle = cols[i - 1];
        for (x = R.x + (i & 1) * 2; x < R.x + R.w; x += 4) { ctx.fillRect(Math.round(x), y0, 2, 1); ctx.fillRect(Math.round(x + 2), y0 - 1, 2, 1); }
      }
    }
  }

  function dibujarEstrellas(ctx, R, c, nubes, tSec) {
    var oscuridad = clamp((-c.sunAltDeg - 4) / 10, 0, 1);
    var visible = oscuridad * (1 - nubes * 0.9);
    if (visible <= 0.02) return;
    var n = Math.round(R.w / 28), i;
    for (i = 0; i < n; i++) {
      var sx = R.x + ruido(i, 1) * R.w, sy = R.y + 4 + ruido(i, 2) * (R.h * 0.72);
      var fase = ruido(i, 3) * 6.28, vel = 0.8 + ruido(i, 4) * 1.6;
      var parp = 0.55 + 0.45 * Math.sin(tSec * vel + fase);
      var a = visible * parp;
      if (a < 0.08) continue;
      var grande = ruido(i, 5) > 0.75;
      rectPx(ctx, sx, sy, grande ? 2 : 1, grande ? 2 : 1, 'rgba(244, 240, 255, ' + a.toFixed(3) + ')');
      if (grande && a > 0.6) {
        rectPx(ctx, sx - 1, sy, 1, 2, 'rgba(200, 200, 255, ' + (a * 0.4).toFixed(3) + ')');
        rectPx(ctx, sx + 2, sy, 1, 2, 'rgba(200, 200, 255, ' + (a * 0.4).toFixed(3) + ')');
      }
    }
  }

  // Screen position of a body: x by its progress from rising to setting, y by altitude.
  function posAstro(R, altDeg, progreso, margen) {
    var x = R.x + margen + progreso * (R.w - 2 * margen);
    var alto = clamp(altDeg / 75, 0, 1);
    var yHoriz = R.y + R.h - 6, yAlto = R.y + R.h * 0.16;
    var y = yHoriz - alto * (yHoriz - yAlto);
    return { x: x, y: y };
  }

  function dibujarSol(ctx, R, c, nubes) {
    if (c.sunAltDeg <= -1.5) return;
    var p = posAstro(R, c.sunAltDeg, c.solProgreso, 26);
    var bajo = clamp((6 - c.sunAltDeg) / 8, 0, 1);        // 1 near the horizon
    var nucleo = rgb(mezcla(hex('#ffe27a'), hex('#ff9a3c'), bajo));
    var halo = rgb(mezcla(hex('#fff3c0'), hex('#ffb060'), bajo));
    var atenua = 1 - nubes * 0.75;
    var aparicion = clamp((c.sunAltDeg + 1.5) / 2, 0, 1);
    ctx.save(); ctx.globalAlpha = (ctx.globalAlpha == null ? 1 : ctx.globalAlpha) * atenua * aparicion;
    discoPx(ctx, p.x, p.y, 14, rgba('#ffe8a0', 0.30));
    discoPx(ctx, p.x, p.y, 11, halo);
    discoPx(ctx, p.x, p.y, 9, nucleo);
    discoPx(ctx, p.x - 2, p.y - 2, 4, '#fff6c8');
    ctx.restore();
    return p;
  }

  /* Pixel-art moon with its real phase. Waxing is lit on the right in the northern hemisphere and on the left in the southern one. */
  function dibujarLuna(ctx, cx, cy, r, fase, nubes) {
    var p = fase.ciclo, luz = '#f4ecc4', sombra = '#2a2c55', borde = '#1a1c3c';
    var cosP = Math.cos(2 * Math.PI * p), giro = LAT < 0 ? -1 : 1;
    discoPx(ctx, cx, cy, r + 3, rgba('#dfe6ff', 0.10 * (1 - nubes)));
    for (var dy = -r; dy <= r; dy++) {
      var hw = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.5));
      for (var dx = -hw; dx <= hw; dx++) {
        var xn = giro * dx / (hw || 1);         // -1 left .. 1 right
        // terminator position in normalized x: cos(2πp) goes from +1 (new) -> -1 (full)
        var iluminado;
        if (fase.creciente) iluminado = xn >= cosP;   // light from the right
        else iluminado = xn <= -cosP;                // light from the left
        var col = iluminado ? luz : sombra;
        if (Math.abs(dx) === hw || dy === -r || dy === r) col = iluminado ? '#e6dcae' : borde;
        ctx.fillStyle = col; ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
    // soft craters only on the large lit portion
    if (fase.fraccionIluminada > 0.6) {
      var lado = (fase.creciente ? 1 : -1) * giro;
      if (fase.indice === 4) lado = 0;
      [[-2, -3], [3, 1], [-1, 3], [2, -1]].forEach(function (q) {
        var dx = q[0] * (r / 8), dy = q[1] * (r / 8);
        var xn = giro * dx / r;
        var ilum = fase.creciente ? xn >= cosP : xn <= -cosP;
        if (ilum) rectPx(ctx, cx + dx + lado, cy + dy, 2, 2, '#d8cb94');
      });
    }
  }

  function dibujarLunaCielo(ctx, R, c, nubes) {
    if (!c.lunaVisible) return null;
    var p = posAstro(R, Math.max(0, c.moonAltDeg), c.lunaProgreso, 26);
    var aparicion = clamp((c.moonAltDeg + 1) / 3, 0, 1);
    var deDia = clamp((c.sunAltDeg + 2) / 8, 0, 1);
    ctx.save();
    ctx.globalAlpha = (ctx.globalAlpha == null ? 1 : ctx.globalAlpha) * aparicion * (1 - nubes * 0.8) * (1 - deDia * 0.45);
    dibujarLuna(ctx, p.x, p.y, 9, c.luna, nubes);
    ctx.restore();
    return p;
  }

  function coloresNube(c, estado, nubes) {
    var alt = c.sunAltDeg, cuerpo, luz, sombra;
    if (alt < -8) { cuerpo = '#3a3c6e'; luz = '#55578c'; sombra = '#2a2c56'; }
    else if (alt < 4) { cuerpo = '#e8a888'; luz = '#ffd0a0'; sombra = '#a8707a'; }
    else { cuerpo = '#e4eef7'; luz = '#ffffff'; sombra = '#b9cde0'; }
    if (estado === 'lluvia' || estado === 'tormenta' || estado === 'llovizna' || nubes > 0.85) {
      var gris = estado === 'tormenta' ? ['#4a4f60', '#666c7e', '#343848'] : ['#8a94a4', '#a8b1bf', '#6c7585'];
      if (alt < -8) gris = estado === 'tormenta' ? ['#23263a', '#333750', '#181a2a'] : ['#3a3e56', '#4c506c', '#2a2d42'];
      cuerpo = mezclaHex(cuerpo, gris[0], 0.75); luz = mezclaHex(luz, gris[1], 0.75); sombra = mezclaHex(sombra, gris[2], 0.75);
    } else if (estado === 'niebla') {
      cuerpo = mezclaHex(cuerpo, '#c8ccd4', 0.5); luz = mezclaHex(luz, '#dde0e6', 0.5);
    }
    return { cuerpo: cuerpo, luz: luz, sombra: sombra };
  }

  function nubePx(ctx, x, y, s, col) {
    // s: scale (1 = cloud of ~54x16)
    function r(a, b, w, h, c) { rectPx(ctx, x + a * s, y + b * s, w * s, h * s, c); }
    r(2, 8, 48, 6, col.sombra); r(0, 10, 54, 3, col.sombra);
    r(10, 2, 20, 8, col.luz); r(14, 0, 12, 3, col.luz); r(26, 5, 18, 5, col.luz); r(4, 7, 42, 3, col.cuerpo);
    r(4, 10, 46, 2, col.cuerpo);
  }

  function dibujarNubes(ctx, R, c, estado, nubes, viento, tSec) {
    var col = coloresNube(c, estado, nubes);
    var capas = [
      { n: 3, y: 0.10, s: 1.25, vel: 1.0, alfa: 0.95 },
      { n: 3, y: 0.26, s: 0.9, vel: 0.62, alfa: 0.85 },
      { n: 2, y: 0.40, s: 0.7, vel: 0.38, alfa: 0.7 }
    ];
    var total = Math.round(1 + nubes * 9);           // 1 cloud with a clear sky .. 10 heavily overcast
    if (estado === 'despejado') total = Math.min(total, 2);
    if (estado === 'nublado' || estado === 'tormenta') total = Math.max(total, 7);
    var velocidad = (3 + clamp(viento || 0, 0, 80) * 0.35) * (0.7 + nubes * 0.6); // px/s
    var puestas = 0, ancho = R.w + 120;
    ctx.save();
    capas.forEach(function (capa, ci) {
      for (var k = 0; k < capa.n && puestas < total; k++, puestas++) {
        var base = ruido(ci * 7 + k, 11) * ancho;
        var x = R.x - 60 + mod(base + tSec * velocidad * capa.vel + ci * 300, ancho);
        var y = R.y + R.h * capa.y + ruido(k, ci + 3) * 6;
        ctx.globalAlpha = capa.alfa * (0.55 + nubes * 0.45);
        nubePx(ctx, x, y, capa.s, col);
        // second copy if the cloud crosses the right edge
        if (x + 54 * capa.s > R.x + R.w) { nubePx(ctx, x - ancho, y, capa.s, col); }
      }
    });
    // Continuous high-cloud cover when heavily overcast
    if (nubes > 0.7) {
      ctx.globalAlpha = (nubes - 0.7) / 0.3 * 0.35;
      rectPx(ctx, R.x, R.y, R.w, R.h * 0.5, col.sombra);
    }
    ctx.restore();
  }

  function dibujarLluvia(ctx, R, estado, clima, tSec) {
    var fuerte = estado === 'tormenta' ? 1 : (estado === 'lluvia' ? 0.7 : 0.4);
    var mm = clima && typeof clima.precipitacionMm === 'number' ? clima.precipitacionMm : 0;
    if (mm > 2) fuerte = Math.min(1, fuerte + 0.25);
    var n = Math.round((R.w / 14) * fuerte * 1.6);
    var viento = clima && typeof clima.vientoKmh === 'number' ? clima.vientoKmh : 5;
    var inclina = clamp(1 + viento / 25, 1, 3);
    var vel = 140 + fuerte * 120;
    var largo = estado === 'llovizna' ? 3 : 6;
    var col = c_lluvia(estado);
    ctx.save();
    for (var i = 0; i < n; i++) {
      var x0 = ruido(i, 21) * (R.w + 40);
      var y0 = mod(ruido(i, 22) * R.h + tSec * vel * (0.8 + ruido(i, 23) * 0.4), R.h + largo);
      var y = R.y + y0 - largo;
      var x = R.x + mod(x0 - y0 * inclina * 0.5, R.w + 40) - 20;
      for (var s = 0; s < largo; s += 2) {
        var yy = y + s, xx = x + s * inclina * 0.5;
        if (yy < R.y || yy >= R.y + R.h || xx < R.x || xx >= R.x + R.w) continue;
        rectPx(ctx, xx, yy, 1, 2, col);
      }
    }
    ctx.restore();
  }
  function c_lluvia(estado) { return estado === 'llovizna' ? 'rgba(200, 220, 240, 0.55)' : 'rgba(180, 210, 240, 0.75)'; }

  function dibujarNieve(ctx, R, tSec) {
    var n = Math.round(R.w / 16);
    for (var i = 0; i < n; i++) {
      var y = R.y + mod(ruido(i, 31) * R.h + tSec * (18 + ruido(i, 32) * 14), R.h);
      var x = R.x + mod(ruido(i, 33) * R.w + Math.sin(tSec * 0.8 + i) * 6, R.w);
      rectPx(ctx, x, y, ruido(i, 34) > 0.6 ? 2 : 1, ruido(i, 34) > 0.6 ? 2 : 1, 'rgba(255,255,255,0.85)');
    }
  }

  function dibujarNiebla(ctx, R, tSec) {
    ctx.save();
    for (var b = 0; b < 4; b++) {
      var y = R.y + R.h * (0.35 + b * 0.16);
      var desp = mod(tSec * (3 + b * 1.5) * (b & 1 ? -1 : 1), 80);
      ctx.globalAlpha = 0.22 + b * 0.06;
      for (var x = R.x - 80 + desp - 80; x < R.x + R.w + 80; x += 80) {
        rectPx(ctx, x, y, 52, 3, '#d6dbe2');
        rectPx(ctx, x + 30, y + 3, 46, 2, '#c4cad3');
      }
    }
    ctx.globalAlpha = 0.28;
    rectPx(ctx, R.x, R.y, R.w, R.h, '#cfd4dc');
    ctx.restore();
  }

  function dibujarRelampago(ctx, R, tSec, now) {
    // Occasional flash: every ~7 s there is a 0.35 s window in which a bolt may strike (deterministic).
    var ciclo = Math.floor(tSec / 7), dentro = tSec - ciclo * 7;
    if (ruido(ciclo, 41) < 0.45) return 0;
    var fuerza = 0;
    if (dentro < 0.12) fuerza = 1;
    else if (dentro < 0.2) fuerza = 0.25;
    else if (dentro < 0.35) fuerza = 0.7;
    if (!fuerza) return 0;
    ctx.save();
    ctx.globalAlpha = 0.45 * fuerza;
    rectPx(ctx, R.x, R.y, R.w, R.h, '#f4f6ff');
    ctx.restore();
    if (fuerza > 0.6) {
      var x = R.x + R.w * (0.15 + ruido(ciclo, 42) * 0.7), y = R.y + 2;
      ctx.fillStyle = '#fffbe0';
      while (y < R.y + R.h * 0.7) {
        ctx.fillRect(Math.round(x), Math.round(y), 2, 4);
        y += 4; x += (ruido(Math.round(y), ciclo) - 0.5) * 8;
      }
    }
    return fuerza;
  }

  /* ---------- Main drawing ---------- */
  function dibujarCieloVentana(ctx, rect, now, clima, tSec) {
    if (!ctx || !rect) return null;
    now = now || new Date();
    if (tSec == null) tSec = now.getTime() / 1000;
    var R = { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h) };
    var c = cielo(now);
    var estado = estadoDe(clima) || 'despejado';
    var nubPct = clima && typeof clima.nubosidadPct === 'number' ? clima.nubosidadPct : ({ despejado: 5, poco_nublado: 40, nublado: 95, niebla: 90, llovizna: 90, lluvia: 95, tormenta: 98, nieve: 90 })[estado];
    var nubes = clamp(nubPct / 100, 0, 1);
    if (estado === 'nublado') nubes = Math.max(nubes, 0.85);
    var viento = clima && typeof clima.vientoKmh === 'number' ? clima.vientoKmh : 6;

    ctx.save();
    if (ctx.beginPath && ctx.rect && ctx.clip) { ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip(); }

    // 1. Sky bands by solar altitude, dimmed by cloud/fog/rain
    var cols = paleta(c);
    var grisDia = ['#7f8c9c', '#8a96a6', '#95a0af', '#a0aab8', '#abb4c1', '#b6bec9', '#c1c8d2'];
    var grisNoche = ['#1a1c30', '#1e2036', '#22243c', '#262842', '#2a2c48', '#2e304e', '#323454'];
    var atenua = nubes * 0.55;
    if (estado === 'lluvia' || estado === 'tormenta') atenua = Math.max(atenua, estado === 'tormenta' ? 0.8 : 0.68);
    if (estado === 'niebla') atenua = Math.max(atenua, 0.75);
    if (atenua > 0) cols = cols.map(function (col, i) { return mezclaHex(col, (c.sunAltDeg < -6 ? grisNoche : grisDia)[i], atenua); });
    if (estado === 'niebla') cols = cols.map(function (col) { return mezclaHex(col, '#cfd4dc', 0.35); });
    dibujarBandas(ctx, R, cols);

    // 2. Stars
    dibujarEstrellas(ctx, R, c, Math.max(nubes, estado === 'niebla' ? 0.9 : 0), tSec);
    // 3. Sun and moon
    var sol = dibujarSol(ctx, R, c, Math.max(nubes * 0.9, estado === 'niebla' ? 0.9 : 0));
    var luna = dibujarLunaCielo(ctx, R, c, Math.max(nubes * 0.9, estado === 'niebla' ? 0.9 : 0));
    // 4. Clouds
    dibujarNubes(ctx, R, c, estado, nubes, viento, tSec);
    // 5. Precipitation and fog
    if (estado === 'lluvia' || estado === 'llovizna' || estado === 'tormenta') dibujarLluvia(ctx, R, estado, clima, tSec);
    if (estado === 'nieve') dibujarNieve(ctx, R, tSec);
    if (estado === 'niebla') dibujarNiebla(ctx, R, tSec);
    var rayo = estado === 'tormenta' ? dibujarRelampago(ctx, R, tSec, now) : 0;

    ctx.restore();
    return { cielo: c, estado: estado, nubes: nubes, sol: sol || null, luna: luna || null, relampago: rayo, resumen: resumenCielo(now, clima) };
  }

  /* ---------- Live weather from the same server (optional) ---------- */
  var climaActual = null, climaTimer = 0;
  function desdeServidor(j) {
    if (!j || !j.ok) return { ok: false };
    return {
      ok: true, codigoWmo: j.code, nubosidadPct: j.cloud_pct, temperaturaC: j.temperature_c,
      vientoKmh: j.wind_kmh, precipitacionMm: j.precipitation_mm
    };
  }
  function pedirClima(url) {
    if (typeof fetch !== 'function') return Promise.resolve(climaActual);
    return fetch(url || '/api/weather', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) climaActual = desdeServidor(j); return climaActual; })
      .catch(function () { return climaActual; });
  }
  function iniciarClima(url, cadaMs) {
    pedirClima(url);
    if (!climaTimer && typeof setInterval === 'function') climaTimer = setInterval(function () { pedirClima(url); }, cadaMs || 600000);
    return function () { return climaActual; };
  }

  var API = {
    configurar: configurar, lugar: function () { return { lat: LAT, lon: LON, name: NOMBRE }; }, desdeServidor: desdeServidor,
    cielo: cielo, posicionSol: posicionSol, posicionLuna: posicionLuna, faseLunar: faseLunar,
    estadoDesdeWmo: estadoDesdeWmo, estadoDe: estadoDe, resumenCielo: resumenCielo,
    dibujarCieloVentana: dibujarCieloVentana, dibujarLuna: dibujarLuna,
    pedirClima: pedirClima, iniciarClima: iniciarClima, climaActual: function () { return climaActual; },
    ESTADOS: ESTADOS
  };
  raiz.CieloLocal = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
