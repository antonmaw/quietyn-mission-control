/* Pixel office 3/4 for Mission Control. Pure part (tested with node) and browser part.
   Reads the same data as app.js (/api/data). Writes nothing to the server. */
(function (raiz) {
  'use strict';

  var W = 2400, H = 1400, VENTANA_H = 156;
  var ESTADOS = ['work', 'wait', 'charge', 'sleep'];
  var NOMBRE_ESTADO = { work: 'Working', wait: 'Waiting', charge: 'Charging', sleep: 'Nightly dream' };

  var ZONAS = [
    { id: 'dir', nombre: 'Leads', x: 16, y: 176, w: 660, h: 392, color: '#3d6ea8', acento: '#7eb6ff' },
    { id: 'espacio_comun', nombre: 'Shared space', x: 684, y: 176, w: 1032, h: 392, color: '#4a5278', acento: '#f2d27a', abierta: true },
    { id: 'horno', nombre: 'Harbor Bakery', x: 1724, y: 176, w: 660, h: 392, color: '#b45f1c', acento: '#F28A3C' },
    { id: 'taller', nombre: 'North Workshop', x: 16, y: 608, w: 1280, h: 392, color: '#2a5ea8', acento: '#8eb6ff' },
    { id: 'ruta', nombre: 'Clear Route', x: 1304, y: 608, w: 500, h: 392, color: '#6d4f8a', acento: '#c9a6e8' },
    { id: 'casa', nombre: 'Open House', x: 1812, y: 608, w: 572, h: 392, color: '#b56a28', acento: '#f0a0c8' },
    { id: 'ideas', nombre: 'Ideas', x: 16, y: 1036, w: 420, h: 348, color: '#4f7a3a', acento: '#b6d67a' },
    { id: 'dev', nombre: 'Build', x: 444, y: 1036, w: 920, h: 348, color: '#1f8a72', acento: '#6ddea0' },
    { id: 'ops', nombre: 'Ops', x: 1372, y: 1036, w: 1012, h: 348, color: '#3e5368', acento: '#9bb0c4' }
  ];

  function sala(id, zona, corto, x, y, w, h, bots, modo, cols) {
    return { id: id, zona: zona, corto: corto, x: x, y: y, w: w, h: h, bots: bots || [], modo: modo || 'lado', cols: cols || (bots ? bots.length : 0) };
  }

  var SALAS = [
    sala('coord', 'dir', 'Coordination', 28, 208, 156, 164, ['Coordination']),
    sala('ideas_sala', 'dir', 'Ideas', 186, 208, 156, 164, ['Ideas']),
    sala('pm', 'dir', 'Projects', 344, 208, 156, 164, ['Projects']),
    sala('recepcion', 'dir', 'Front desk', 502, 208, 158, 164, ['Front desk']),
    sala('consejo', 'dir', 'Board room', 28, 384, 632, 172, ['Bakery · Lead', 'Workshop · Lead', 'Route · Lead', 'House · Lead']),
    sala('horno_pedidos', 'horno', 'Orders', 1736, 208, 204, 164, ['Bakery · Orders']),
    sala('horno_obrador', 'horno', 'Kitchen', 1948, 208, 204, 164, ['Bakery · Kitchen']),
    sala('horno_tiendas', 'horno', 'Shops', 2160, 208, 208, 164, ['Bakery · Shops']),
    sala('horno_avisos', 'horno', 'Alerts', 1736, 384, 204, 172),
    sala('horno_hitos', 'horno', 'Kitchen milestones', 1948, 384, 420, 90),
    sala('taller_producto', 'taller', 'Product and design', 28, 640, 392, 348, ['Workshop · Product', 'Workshop · Design', 'Workshop · Delivery', 'Workshop · Support'], 'abajo', 4),
    sala('taller_codigo', 'taller', 'Code and docs', 428, 640, 308, 348, ['Workshop · Code', 'Workshop · Docs'], 'abajo', 3),
    sala('taller_arq', 'taller', 'Architecture', 744, 640, 176, 228, [], 'abajo', 2),
    sala('taller_clientes', 'taller', 'Clients', 928, 640, 176, 228),
    sala('taller_entregas', 'taller', 'Delivery', 1112, 640, 176, 228, [], 'abajo', 2),
    sala('ruta_plan', 'ruta', 'Plan', 1310, 640, 160, 172, ['Route · Plan']),
    sala('ruta_flota', 'ruta', 'Fleet', 1474, 640, 160, 172, ['Route · Fleet']),
    sala('ruta_almacen', 'ruta', 'Warehouse', 1638, 640, 160, 172, ['Route · Warehouse']),
    sala('ruta_clientes', 'ruta', 'Clients', 1310, 820, 160, 172, ['Route · Clients']),
    sala('ruta_turnos', 'ruta', 'Shifts', 1474, 820, 160, 172, ['Route · Shifts']),
    sala('fase0', 'ruta', 'Open bay', 1638, 820, 160, 172),
    sala('mkt', 'casa', 'Programs', 1824, 640, 548, 172, ['House · Programs', 'House · Comms', 'House · Volunteers']),
    sala('sis', 'casa', 'Systems', 1824, 820, 262, 172, ['House · Systems']),
    sala('casa_libre', 'casa', 'Unassigned', 2094, 820, 278, 172),
    sala('ideas_captacion', 'ideas', 'Intake', 28, 1068, 194, 164, ['Ideas · Intake']),
    sala('ideas_entregas', 'ideas', 'Delivery', 230, 1068, 194, 164, ['Ideas · Delivery']),
    sala('ideas_tablon', 'ideas', 'Idea board', 28, 1240, 396, 128),
    sala('dev_flujos', 'dev', 'Flows', 456, 1068, 288, 148, ['Build · Flows']),
    sala('dev_revision', 'dev', 'Review', 752, 1068, 288, 148, ['Build · Review']),
    sala('dev_cambios', 'dev', 'Changes', 1048, 1068, 300, 148),
    sala('dev_codigo', 'dev', 'Code and map', 456, 1224, 430, 148, ['Build · Code', 'Build · Map']),
    sala('ops', 'ops', 'Ops room', 1384, 1068, 988, 304, ['Ops · Shift', 'Ops · Alerts'], 'abajo', 2)
  ];
  /* Changes (PRs and CI) has no label (the repo board has its own title) and no glass on the front or the right. */
  var SIN_ROTULO = { dev_cambios: true }, SIN_CRISTAL = { dev_cambios: { inf: true, der: true } };
  /* Open floor of the DEV zone, with its meeting table: no label or glass, it reaches both corridors. It is not a room. */
  var SUELO_DEV = { id: 'dev:mesa', zona: 'dev', x: 892, y: 1224, w: 474, h: 162, abierto: true };

  /* Open stretches in the dark line around each zone. DEV opens from the last top glass, along the whole right side and
     the bottom, with no leftover pieces at the corners; Ops, whose line runs next to DEV, opens in front of the table. */
  var HUECOS_BORDE = [
    { zona: 'dev', lado: 'sup', a: 1289, b: 1364 }, { zona: 'dev', lado: 'der', a: 1036, b: 1384 }, { zona: 'dev', lado: 'inf', a: 824, b: 1364 }, { zona: 'ops', lado: 'izq', a: 1062, b: 1384 }
  ];

  var ESCRITORIO_W = 72, ESCRITORIO_H = 82, HUECO_W = 46, BASE_H = 76;
  var CONTORNO = '#141926', SOMBRA = 'rgba(15, 20, 35, 0.28)';
  var COLOR_BOT = {
    'Coordination': '#f97316', 'Ideas': '#f59e0b', 'Projects': '#14b8a6', 'Front desk': '#ff2d3d',
    'Bakery · Orders': '#f0a04a', 'Bakery · Kitchen': '#d4843a', 'Bakery · Shops': '#c46a28',
    'Workshop · Code': '#1d8cf8', 'Workshop · Product': '#4a86ff', 'Route · Plan': '#2fd6b4',
    'House · Programs': '#a077ff', 'Build · Flows': '#1d8cf8', 'Ops · Shift': '#8b5cf6'
  };
  var MODELO_PRO = { coordinacion: 1, ideas: 1 };
  var MODELO_CURSOR = { 'desarrollo-revision': 1, 'desarrollo-flujos': 1 };
  function modeloDe(n) {
    var k = clave(n);
    if (MODELO_PRO[k]) return 'pro';
    if (MODELO_CURSOR[k]) return 'cursor';
    return 'estandar';
  }
  function colorDe(n) {
    if (Object.prototype.hasOwnProperty.call(COLOR_BOT, n)) return COLOR_BOT[n];
    var k = clave(n), nombres = Object.keys(COLOR_BOT), i;
    for (i = 0; i < nombres.length; i++) if (clave(nombres[i]) === k) return COLOR_BOT[nombres[i]];
    return '#7b8494';
  }

  var PANTALLAS = [
    { id: 'ahora', titulo: 'Right now', x: 700, y: 200, w: 486, h: 176, ir: '#panel-bots' },
    { id: 'proyectos', titulo: 'Projects', x: 1214, y: 200, w: 486, h: 176, ir: '#panel-projects' }
  ];
  var MONITOR = { id: 'monitor_ops', x: 2088, y: 1092, w: 260, h: 132 };
  /* Red EXIT sign with its outline, as drawn on the window. */
  var RECT_EXIT = { x: 2271, y: 17, w: 82, h: 26 };
  /* Full screen of the map: the CSS class full on #ciudad (button "Full screen" / "Explore", pantallaCompleta() in app.js)
     or the native Fullscreen API (button for the whole interface). */
  function mapaExpandido(doc) {
    try { var c = doc && doc.getElementById && doc.getElementById('ciudad'); return Boolean(c && c.classList && c.classList.contains('full')); } catch (_) { return false; }
  }
  function enPantallaCompleta(doc) { return Boolean(doc && (doc.fullscreenElement || doc.webkitFullscreenElement)) || mapaExpandido(doc); }
  /* The sign exists as a button only in full screen. */
  function salidaEn(m, doc) {
    return enPantallaCompleta(doc) && m.x >= RECT_EXIT.x && m.x < RECT_EXIT.x + RECT_EXIT.w && m.y >= RECT_EXIT.y && m.y < RECT_EXIT.y + RECT_EXIT.h;
  }
  function salirPantallaCompleta(doc) {
    /* CSS mode of the map: exit the same way as the "Exit" button (pantallaCompleta(false) in app.js). */
    if (mapaExpandido(doc)) {
      try {
        if (typeof pantallaCompleta === 'function') pantallaCompleta(false);
        else { doc.getElementById('ciudad').classList.remove('full'); if (doc.documentElement && doc.documentElement.classList) doc.documentElement.classList.remove('mapa-full'); }
      } catch (_) {}
    }
    var salir = doc.exitFullscreen || doc.webkitExitFullscreen;
    if (!salir) return;
    try { var p = salir.call(doc); if (p && p.catch) p.catch(function () {}); } catch (_) {}
  }
  var OBRAS = { id: 'obrador_obras', x: 1398, y: 1106, w: 214, h: 246 };
  var PROYECTOR = { id: 'proyector', x: 1174, y: 178, w: 46, h: 18 };
  var PANELES_COMUN = [
    { id: 'esperan', titulo: 'Waiting on you', x: 700, y: 388, w: 245, h: 80, ir: '#panel-waiting' },
    { id: 'pend', titulo: 'Pending', x: 957, y: 388, w: 245, h: 80, ir: '#panel-todo' },
    { id: 'hecho', titulo: 'Done', x: 1214, y: 388, w: 245, h: 80, ir: '#panel-done' },
    { id: 'rutinas', titulo: 'Routines', x: 1471, y: 388, w: 245, h: 80, ir: '#panel-routines' },
    { id: 'inscritos', titulo: 'Organizations', x: 700, y: 476, w: 330, h: 80 },
    { id: 'diario', titulo: 'Notes', x: 1042, y: 476, w: 330, h: 80, ir: '#panel-journal' },
    { id: 'almacen', titulo: 'Parked', x: 1384, y: 476, w: 332, h: 80, ir: '#panel-parked' }
  ];

  /* Counters and panels with real data. Each one carries its action when clicked. */
  var PANELES = PANELES_COMUN.concat([
    { id: 'repos', x: 1060, y: 1108, w: 274, h: 128, ir: '#panel-repos' },
    { id: 'hitos', x: 1956, y: 418, w: 404, h: 48, ir: '#panel-projects' },
    { id: 'qestado', x: 1956, y: 488, w: 196, h: 62, ir: '#panel-projects' },
    { id: 'qpend', x: 2164, y: 488, w: 196, h: 62, ir: '#panel-projects' },
    { id: 'taller_panel', x: 750, y: 884, w: 532, h: 100 },
    { id: 'ideas', x: 40, y: 1276, w: 372, h: 82, ir: '#panel-parked' },
    { id: 'ahora', ir: '#panel-bots', x: 700, y: 200, w: 486, h: 176 },
    { id: 'proyectos', ir: '#panel-projects', x: 1214, y: 200, w: 486, h: 176 },
    { id: 'monitor_ops', x: MONITOR.x, y: MONITOR.y, w: MONITOR.w, h: MONITOR.h, ir: '#panel-repos' }
  ]);


  /* Comparable name: no accents, no middle dots, no uppercase. */
  function slug(n) {
    return String(n == null ? '' : n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  var ALIAS = {};
  /* Chat groups (the responsible person, 24 Dec 2026): they are not bots and have no desk or charging base. Server groups arrive with `grupo`. */
  var GRUPOS_CHAT = [];
  var gruposClave = {};
  GRUPOS_CHAT.forEach(function (n) { gruposClave[slug(n)] = true; });
  function esGrupo(b) { return !!(b && (b.grupo || b.groupJson || gruposClave[slug(b.nombre)] || gruposClave[slug(b.original)])); }
  function clave(n) { var s = slug(n); return Object.prototype.hasOwnProperty.call(ALIAS, s) ? ALIAS[s] : s; }
  function excluido(n) { return /hub-?spot/.test(slug(n)); }

  function caja(x, y, w, h) { return { x: x, y: y, w: w, h: h }; }

  /* Geometry of a room: desks and charging base, all inside the partitions. */
  function disponer(s) {
    var n = s.bots.length;
    if (!n) return { mesas: [], base: null, huecos: [] };
    var interior = caja(s.x + 14, s.y + 40, s.w - 28, s.h - 60);
    if (s.id === 'ops') interior = caja(s.x + 14, s.y + 40, 620, s.h - 60);
    var cols = Math.min(s.cols || n, n), filas = Math.ceil(n / cols);
    var mw = cols * ESCRITORIO_W, mh = filas * ESCRITORIO_H + (filas - 1) * 4;
    var bw = n * HUECO_W + 8;
    var mx, my, bx, by, sep;
    if (s.modo === 'lado') {
      sep = Math.max(2, Math.min(24, interior.w - mw - bw));
      mx = interior.x + Math.floor((interior.w - mw - bw - sep) / 2);
      my = interior.y + Math.floor((interior.h - mh) / 2);
      bx = mx + mw + sep;
      by = interior.y + Math.floor((interior.h - BASE_H) / 2);
    } else {
      sep = Math.max(4, Math.min(24, interior.h - mh - BASE_H));
      mx = interior.x + Math.floor((interior.w - mw) / 2);
      my = interior.y + Math.floor((interior.h - mh - BASE_H - sep) / 2);
      bx = interior.x + Math.floor((interior.w - bw) / 2);
      by = my + mh + sep;
    }
    var mesas = [], huecos = [], i;
    for (i = 0; i < n; i++) {
      var cx = mx + (i % cols) * ESCRITORIO_W, cy = my + Math.floor(i / cols) * (ESCRITORIO_H + 4);
      mesas.push({ x: cx + 38, y: cy + 54, caja: caja(cx, cy, ESCRITORIO_W, ESCRITORIO_H) });
      var hx = bx + 4 + i * HUECO_W;
      huecos.push({ x: hx + 20, y: by + 46, caja: caja(hx, by + 14, HUECO_W, BASE_H - 14) });
    }
    if (s.id === 'consejo') {
      mesas = asientosDe(MESA_CONSEJO, 'dir').map(function (a) { return { x: a.x, y: a.y, caja: caja(a.x - 22, a.y - 28, 44, 48) }; });
    }
    return { mesas: mesas, base: caja(bx, by, bw, BASE_H), huecos: huecos };
  }

  function plano() {
    var porClave = {}, bases = [], mesas = [];
    SALAS.forEach(function (s) {
      var d = disponer(s);
      if (d.base) bases.push({ sala: s.id, zona: s.zona, caja: d.base, huecos: d.huecos, bots: s.bots.map(clave) });
      s.bots.forEach(function (nombre, i) {
        porClave[clave(nombre)] = { sala: s, mesa: d.mesas[i], hueco: d.huecos[i] };
        mesas.push({ x: d.mesas[i].x, y: d.mesas[i].y, caja: d.mesas[i].caja, sala: s.id });
      });
    });
    return { porClave: porClave, bases: bases, mesas: mesas, sueno: [] };
  }

  var MIN = 60000;
  var DREAM_RX = /^\s*(nightly dream|dream)\b/i;
  function ms(x) {
    if (typeof x === 'number') return x < 1e12 ? x * 1000 : x;
    var t = Date.parse(x || ''); return isNaN(t) ? 0 : t;
  }
  /* Nightly dream: only while the routine is running (executed 15 min ago or less) or if the active bot declares "Dream...". */
  function suenoEnCurso(b, rutinas, ahora) {
    if (b.activo && DREAM_RX.test(b.que || '')) return true;
    return (rutinas || []).some(function (r) {
      var t = ms(r.ultima);
      return r.bot === b.id && r.activa && /nightly dream|dream/i.test(r.nombre || '') && t > 0 && ahora - t >= 0 && ahora - t <= 15 * MIN;
    });
  }
  /* Waiting on something active: its recent signal is a running Cursor agent and it has gone 3 min without speaking or heartbeat. */
  function esperaTarea(b, ahora) {
    if (!b.activo) return false;
    if (/^\s*(waiting|on hold)\b/i.test(b.que || '')) return true;
    var sen = b.senales || [];
    var cursor = sen.some(function (s) { return s.fuente === 'Cursor agent running' || s.fuente === 'agente de Cursor en marcha'; });
    return cursor && !sen.some(function (s) { return s.fuente !== 'Cursor agent running' && s.fuente !== 'agente de Cursor en marcha' && ahora - ms(s.iso) <= 3 * MIN; });
  }
  /* Idle robots keep the hours of the sun: by day they stand around the shared space, after sunset they
     walk home to their charging bay and sleep there. Working and waiting robots are not touched. */
  function conHorario(robots, esNoche) {
    robots.forEach(function (r) {
      if (r.estado === 'charge' && !r.esperaPersona && !r.reunion && !r.destino) r.libre = true;
      if (!r.libre) return;
      r.estado = esNoche ? 'sleep' : 'charge';
      r.destino = esNoche ? null : 'espacio_comun';
    });
    return robots;
  }
  function nombreEstado(r) {
    if (!r.libre) return NOMBRE_ESTADO[r.estado];
    return r.estado === 'sleep' ? 'Asleep' : (r.pies != null ? 'Idle' : NOMBRE_ESTADO.charge);
  }
  function estadoDe(b, ctx) {
    if (b.estado === 'sleep' || b.estado === 'durmiendo') return 'sleep';
    if (suenoEnCurso(b, ctx.rutinas, ctx.ahora)) return 'sleep';
    if (b.activo) return esperaTarea(b, ctx.ahora) ? 'wait' : 'work';
    return ctx.esperan[b.id] ? 'wait' : 'charge';
  }

  var MESAS_REUNION = ['consejo:mesa', 'dev:mesa', 'ops:mesa'];
  function textoDato(x) { return typeof x === 'string' && x.trim() ? x.trim() : null; }
  function motivoLimpio(x) { var s = textoDato(x); return s && !/hub[\s_-]*spot/i.test(s) ? s : null; }
  /* Open question for the responsible person that the server sends on each bot; null if missing or without text. */
  function preguntaAbierta(b) { return textoDato((b.preguntaAbierta || {}).texto); }
  /* The "?" appears in any state except sleep, and only while there is a question. */
  function llevaPregunta(r) { return !!r.esperaPersona && r.estado !== 'sleep'; }
  function textoPregunta(r) { var s = motivoLimpio(r.pregunta); return s ? s.replace(/\s+/g, ' ') : 'Waiting on you'; }
  /* Splits text into at most `max` lines of width `ancho`, by words; if it does not all fit, the last line ends with "...". `medir(texto)` gives its width. */
  function partirTexto(texto, ancho, max, medir) {
    var out = [], linea = '', resto = texto.split(' '), p, sigue, letras;
    while (resto.length) {
      p = resto[0]; sigue = linea ? linea + ' ' + p : p;
      if (medir(sigue) <= ancho) { linea = sigue; resto.shift(); continue; }
      if (out.length === max - 1) {
        letras = Array.from(linea || p);
        while (letras.length > 1 && medir(letras.join('') + '…') > ancho) letras.pop();
        return out.concat(letras.join('').replace(/[\s,;:.]+$/, '') + '…');
      }
      if (!linea) {
        /* word wider than the line: split by letters */
        letras = Array.from(p);
        while (letras.length > 1 && medir(letras.join('')) > ancho) letras.pop();
        linea = letras.join(''); resto[0] = p.slice(linea.length);
        if (!resto[0]) resto.shift();
      }
      out.push(linea); linea = '';
    }
    return linea ? out.concat(linea) : out;
  }
  /* Current scenes, by bot. `hasta` is compared with the server clock, which set it. */
  function citasDeEscenas(datos, ahora) {
    var out = {}, reloj = ms(datos && datos.ahora) || ahora, escenas = datos && datos.escenas;
    (Array.isArray(escenas) ? escenas : []).forEach(function (e) {
      if (!e || !textoDato(e.donde) || !Array.isArray(e.bots)) return;
      var fin = ms(e.hasta);
      if (fin && fin <= reloj) return;
      e.bots.forEach(function (n) { var k = clave(n); if (!out[k]) out[k] = { donde: textoDato(e.donde), motivo: e.motivo }; });
    });
    return out;
  }

  /* Meetings in progress, by bot id: { mesa, tema }. If a bot is in two, the later start wins. */
  function citasDeReuniones(datos, ahora, buscar) {
    var out = {}, reloj = ms(datos && datos.ahora) || ahora, lista = datos && datos.reuniones;
    if (!Array.isArray(lista)) lista = ((datos && datos.vivo) || {}).reuniones;
    (Array.isArray(lista) ? lista : []).forEach(function (e) {
      if (!e || MESAS_REUNION.indexOf(e.mesa) < 0 || !Array.isArray(e.bots)) return;
      if (e.hasta != null && e.hasta !== '' && !(ms(e.hasta) > reloj)) return;
      var desde = ms(e.desde) || 0;   // no date (presence sends null) counts as the oldest
      e.bots.forEach(function (n) {
        var b = textoDato(n) && buscar(n.trim());
        if (b && (!out[b.id] || desde > out[b.id].desde)) out[b.id] = { mesa: e.mesa, tema: motivoLimpio(e.tema), desde: desde };
      });
    });
    return out;
  }

  /* Removes from rooms any chat group that appears in the data (marked `grupo` by the server, folder with group.json)
     or in the known list: so it no longer gets a desk or a slot on the charging base even if added to SALAS. */
  function limpiarGrupos(datos) {
    var lista = (((datos || {}).vivo) || {}).bots || [], cambio = false;
    (Array.isArray(lista) ? lista : []).forEach(function (b) {
      if (b && (b.grupo || b.groupJson)) { gruposClave[slug(b.nombre)] = true; if (b.original) gruposClave[slug(b.original)] = true; }
    });
    SALAS.forEach(function (s) {
      var quedan = s.bots.filter(function (n) { return !gruposClave[slug(n)]; });
      if (quedan.length !== s.bots.length) { s.bots = quedan; cambio = true; }
    });
    return cambio;
  }
  /* Fits the office to whoever works here. The optional office.json renames zones and rooms, sets their colours and says who
     sits where. An agent nobody seated takes the first desk whose owner is not in the data, and keeps it. */
  var HEX = /^#[0-9a-f]{6}$/i;
  function amueblar(datos) {
    var sec = (datos && datos.secciones) || {}, plan = (sec.oficina || {}).datos || {}, cambio = false;
    var lista = ((((datos || {}).vivo) || {}).bots || []).filter(function (b) { return b && b.nombre && !excluido(b.nombre) && !esGrupo(b); });
    var poner = function (o, campo, valor) { if (valor && o[campo] !== valor) { o[campo] = valor; cambio = true; } };
    ZONAS.forEach(function (z) {
      var p = (plan.zones || {})[z.id]; if (!p) return;
      poner(z, 'nombre', textoDato(p.name));
      if (HEX.test(p.color || '')) poner(z, 'color', p.color);
    });
    SALAS.forEach(function (s) {
      var p = (plan.rooms || {})[s.id]; if (!p) return;
      poner(s, 'corto', textoDato(p.name));
      if (!s.plazas) s.plazas = s.bots.length;
      if (!Array.isArray(p.agents) || s.fijada) return;
      s.fijada = true;
      s.bots = p.agents.filter(textoDato).slice(0, s.plazas);
      while (s.bots.length < s.plazas) s.bots.push('·' + s.id + s.bots.length);
      cambio = true;
    });
    lista.forEach(function (b) { if (HEX.test(b.color || '')) COLOR_BOT[b.nombre] = b.color; });
    var ficha = {}, sentados = {};
    lista.forEach(function (b) { ficha[clave(b.nombre)] = true; });
    SALAS.forEach(function (s) { s.bots.forEach(function (n) { sentados[clave(n)] = true; }); });
    lista.filter(function (b) { return !sentados[clave(b.nombre)]; }).forEach(function (b) {
      SALAS.some(function (s) {
        var i = s.bots.findIndex(function (n) { return !ficha[clave(n)] && !(s.ocupadas || {})[clave(n)]; });
        if (i < 0) return false;
        s.bots = s.bots.slice(); s.bots[i] = b.nombre;
        (s.ocupadas || (s.ocupadas = {}))[clave(b.nombre)] = true;
        cambio = true;
        return true;
      });
    });
    return cambio;
  }
  /* From the /api/data response to the placed robots. */
  function mapear(datos, ahora) {
    var vivo = (datos && datos.vivo) || {}, sec = (datos && datos.secciones) || {};
    var lista = (vivo.bots || []).filter(function (b) { return b && !excluido(b.nombre) && !esGrupo(b); });
    var porId = {}, porNombre = {}, esperan = {};
    lista.forEach(function (b) { porId[b.id] = b; porNombre[clave(b.nombre)] = b; });
    var crudo = (sec.esperan || {}).datos;
    (Array.isArray(crudo) ? crudo : []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var b = porId[e.bot_id] || porNombre[clave(e.bot)];
      if (b) esperan[b.id] = { t: textoDato(e.t) };
    });
    var t = ahora || ms(datos && datos.ahora) || Date.now();
    var ctx = { esperan: esperan, rutinas: vivo.rutinas, ahora: t }, citas = citasDeEscenas(datos, t);
    var tiene = Object.prototype.hasOwnProperty, reuniones = citasDeReuniones(datos, t, function (n) {
      return tiene.call(porId, n) ? porId[n] : (tiene.call(porNombre, clave(n)) ? porNombre[clave(n)] : null);
    });
    var p = plano(), robots = [], sinSitio = [], usados = {};
    lista.forEach(function (b) {
      var k = clave(b.nombre), sitio = p.porClave[k];
      if (!sitio || usados[k]) { sinSitio.push({ id: b.id, nombre: b.nombre, estado: estadoDe(b, ctx) }); return; }
      usados[k] = true;
      var estado = estadoDe(b, ctx), espera = esperan[b.id], abierta = preguntaAbierta(b), junta = estado !== 'sleep' && reuniones[b.id] || null, pos;
      if (estado === 'charge' || estado === 'sleep') pos = sitio.hueco;
      else pos = sitio.mesa;
      robots.push({ id: b.id, nombre: b.nombre, clave: k, grupo: !!b.grupo, zona: sitio.sala.zona, sala: sitio.sala.id,
        estado: estado, esperaPersona: !!(espera || abierta), pregunta: (espera && espera.t) || abierta || (espera ? 'Waiting on you' : ''), casco: sitio.sala.zona === 'horno' && !b.grupo,
        modelo: modeloDe(b.nombre), color: colorDe(b.nombre),
        reunion: junta ? junta.mesa : null,
        destino: junta ? junta.mesa : textoDato(b.destino) || (citas[k] ? citas[k].donde : null),
        motivoDestino: junta ? junta.tema : motivoLimpio(textoDato(b.destino) ? b.motivoDestino : (citas[k] || {}).motivo),
        x: pos.x, y: pos.y });
    });
    var cuenta = { work: 0, wait: 0, charge: 0, sleep: 0 };
    robots.concat(sinSitio).forEach(function (r) { cuenta[r.estado]++; });
    return { robots: robots, sinSitio: sinSitio, cuenta: cuenta };
  }

  /* Counter KPIs. Anything missing from the API stays as "No data". */
  function kpis(datos) {
    var sec = (datos && datos.secciones) || {}, vivo = (datos && datos.vivo) || {};
    var d = function (k) { return (sec[k] || {}).datos; };
    var arr = function (v) { return Array.isArray(v) ? v : []; };
    var val = function (v) { return v == null || v === '' ? 'No data' : String(v); };
    var limpio = function (t) { return !/hub\s*spot/i.test(t); };
    var proyectos = arr((d('ciudad') || {}).edificios).filter(function (e) { return e && arr(e.hitos).length; }).map(function (e) {
      return { id: e.id, nombre: e.nombre || e.id, hechos: e.hitos.filter(function (h) { return h.hecho; }).length, total: e.hitos.length, hitos: e.hitos };
    });
    var obra = proyectos.filter(function (e) { return e.id === 'obra'; })[0] || proyectos.filter(function (e) { return e.hechos < e.total; })[0] || proyectos[0] || { hitos: [] };
    var texto = function (x) { return Array.isArray(x) ? String(x[0] || '') : String((x && (x.t || x.n || x.texto || x.titulo || x.k)) || (typeof x === 'string' ? x : '')); };
    var textos = function (v) { return arr(v).map(texto).filter(function (t) { return t && limpio(t); }); };
    var uso = d('uso') || {};
    return {
      uso: val(uso.v), usoBarra: typeof uso.bar === 'number' ? Math.max(0, Math.min(100, uso.bar)) : null,
      rutinasActivas: val((d('rutinas_activas') || {}).v),
      esperan: textos(d('esperan')), esperanHay: Array.isArray(d('esperan')),
      hecho: textos(d('hecho')),
      rutinas: arr(d('rutinas')).map(function (r) { return r && limpio(r.n || '') ? (r.n + ' · ' + (r.t || '')) : ''; }).filter(Boolean),
      aparcados: textos(d('aparcada')),
      siguiente: obra.hitos.filter(function (h) { return !h.hecho; }).map(function (h) { return h.n; }),
      pendientesGenerales: textos(arr(d('todo')).filter(function (x) { return !(Array.isArray(x) && /^(nightly dream|dream|sue\u00f1o)/i.test(String(x[1] || ''))); })),
      notas: textos((d('diario') || {}).entradas), proyectos: proyectos, obra: obra.nombre || '',
      ahora: arr(vivo.bots).filter(function (b) { return b && b.activo; }).map(function (b) { return { id: b.id, nombre: b.nombre, que: b.que || '', color: b.color }; }),
      esperanBots: arr(d('esperan')).map(function (e) { return e && e.bot; }),
      hitos: obra.hitos.map(function (h) { return { nombre: h.n, estado: h.hecho ? 'hecho' : (h.aparcado ? 'aparcado' : 'pendiente') }; }),
      ideas: textos(d('ideas')),
      repos: arr((d('repos') || {}).repos).map(function (x) { return x && textoDato(x.nombre); }).filter(function (n) { return n && limpio(n); }),
      monitorEstado: estadoMonitor(datos)
    };
  }

  /* Repo board: one name per line and, if they do not all fit, the last line says how many are missing. */
  function lineasRepos(nombres, caben) {
    if (!nombres.length) return ['No repos'];
    return nombres.length <= caben ? nombres.slice() : nombres.slice(0, caben - 1).concat('+' + (nombres.length - caben + 1) + ' more');
  }
  /* Font size at which text fits in `ancho`; if even the smallest does not fit, it is cut with an ellipsis. `medir(texto, cuerpo)` gives its width. */
  function encajarTexto(texto, ancho, mayor, menor, medir) {
    for (var c = mayor; c >= menor; c--) if (medir(texto, c) <= ancho) return { texto: texto, cuerpo: c };
    var letras = Array.from(texto);
    while (letras.length > 1 && medir(letras.join('') + '…', menor) > ancho) letras.pop();
    return { texto: letras.join('') + '…', cuerpo: menor };
  }

  /* Operations monitor: null is never painted green. */
  function estadoMonitor(datos) {
    var v = datos && datos.monitor, lanzado = null, version = null;
    if (v && typeof v === 'object') {
      if (v.lanzado === true) lanzado = true;
      else if (v.lanzado === false) lanzado = false;
      version = v.version == null || v.version === '' ? null : String(v.version);
    }
    if (lanzado === true) return { lanzado: true, version: version, led: '#3dcc6e', texto: 'RUNNING', verde: true };
    if (lanzado === false) return { lanzado: false, version: version, led: '#e05040', texto: 'STOPPED', verde: false };
    return { lanzado: null, version: version, led: '#d99b26', texto: 'NO DATA', verde: false };
  }

  function dentro(c, x, y, m) {
    m = m || 0;
    return x >= c.x + m && x <= c.x + c.w - m && y >= c.y + m && y <= c.y + c.h - m;
  }
  function solapa(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function cajaEtiquetaSala(s) { return caja(s.x + 9, s.y + 12, Math.min(s.w - 18, 8 + s.corto.length * 7), 16); }
  function hashBot(id) {
    var s = String(id == null ? '' : id), h = 2166136261, i;
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function colorOjos(modelo) {
    if (modelo === 'pro') return { ojo: '#ffd84d', brillo: '#fff2a8', tenue: '#8a7428' };
    if (modelo === 'cursor') return { ojo: '#ff7684', brillo: '#ffb6be', tenue: '#8a4048' };
    if (modelo === 'estandar' || modelo === 'standard') return { ojo: '#ffffff', brillo: '#e8fbff', tenue: '#9aa6b4' };
    return { ojo: '#ffffff', brillo: '#e8fbff', tenue: '#9aa6b4' };
  }
  function formaOjos(modelo) {
    if (modelo === 'pro') return { forma: '2x3', w: 2, h: 3 };
    if (modelo === 'cursor') return { forma: '3x2', w: 3, h: 2 };
    if (modelo === 'estandar' || modelo === 'standard') return { forma: '2x2', w: 2, h: 2 };
    return { forma: '2x2', w: 2, h: 2 };
  }
  function modoOjos(id, t, estado) {
    if (estado === 'sleep') return 'sleep';
    if (estado === 'charge') return 'charge';
    var h = hashBot(id);
    var fase = (t * 0.7 + (h % 997) / 997 * 8) % 8;
    if (fase < 4.4) return 'center';
    if (fase < 5.15) return (h & 1) ? 'right' : 'left';
    if (fase < 5.8) return (h & 2) ? 'left' : 'right';
    if (fase < 6.35) return 'up';
    if (fase < 7.15) return 'wink';
    return 'blink';
  }
  function cajaEtiquetaBot(r) {
    var reposo = r.estado === 'charge' || r.estado === 'sleep';
    var w = (reposo ? HUECO_W : ESCRITORIO_W) - 2;
    return caja(r.x - w / 2, r.y + 23, w, 16);
  }
  var REJILLA_BOT = { w: 32, h: 34 };
  function escalaInterna(dpr) {
    var n = Number(dpr);
    if (!isFinite(n) || n <= 0) n = 1;
    return Math.max(2, Math.ceil(n - 1e-9));
  }
  function zonaPorId(id) {
    var i;
    for (i = 0; i < ZONAS.length; i++) if (ZONAS[i].id === id) return ZONAS[i];
    return null;
  }
  function puertaDeSala(s) {
    var zona = zonaPorId(s.zona);
    return {
      lado: (s.y + s.h / 2) < (zona.y + zona.h / 2) ? 'abajo' : 'arriba',
      haciaIzq: (s.x + s.w / 2) > (zona.x + zona.w / 2)
    };
  }
  function restarHuecos(a, b, huecos) {
    var tramos = [{ a: a, b: b }], i, j, t, out;
    for (i = 0; i < huecos.length; i++) {
      out = [];
      for (j = 0; j < tramos.length; j++) {
        t = tramos[j];
        if (huecos[i].b <= t.a || huecos[i].a >= t.b) { out.push(t); continue; }
        if (huecos[i].a > t.a) out.push({ a: t.a, b: huecos[i].a });
        if (huecos[i].b < t.b) out.push({ a: huecos[i].b, b: t.b });
      }
      tramos = out;
    }
    return tramos.filter(function (t) { return t.b - t.a >= 12; });
  }
  function unirTramos(tramos) {
    var ord = tramos.slice().sort(function (p, q) { return p.a - q.a; }), out = [], i, u;
    for (i = 0; i < ord.length; i++) {
      u = out[out.length - 1];
      if (u && ord[i].a <= u.b + 1) u.b = Math.max(u.b, ord[i].b);
      else out.push({ a: ord[i].a, b: ord[i].b });
    }
    return out;
  }
  function murosCristal() {
    var piezas = [], huecos = [], abre = 40, i, j, s, p, grupo, usados, pos, solidos, cortes, tramos, muros = [];
    SALAS.forEach(function (sala) {
      if (sala.zona === 'espacio_comun') return;
      s = sala;
      p = puertaDeSala(s);
      var x0 = s.x, x1 = s.x + s.w, y0 = s.y, y1 = s.y + s.h;
      var topA = x0, topB = x1, botA = x0, botB = x1, izqA = y0, izqB = y1, derA = y0, derB = y1;
      if (p.lado === 'abajo' && p.haciaIzq) {
        botA = x0 + abre; izqB = y1 - abre;
        huecos.push({ ori: 'h', pos: y1, a: x0, b: x0 + abre });
        huecos.push({ ori: 'v', pos: x0, a: y1 - abre, b: y1 });
      } else if (p.lado === 'abajo') {
        botB = x1 - abre; derB = y1 - abre;
        huecos.push({ ori: 'h', pos: y1, a: x1 - abre, b: x1 });
        huecos.push({ ori: 'v', pos: x1, a: y1 - abre, b: y1 });
      } else if (p.haciaIzq) {
        topA = x0 + abre; izqA = y0 + abre;
        huecos.push({ ori: 'h', pos: y0, a: x0, b: x0 + abre });
        huecos.push({ ori: 'v', pos: x0, a: y0, b: y0 + abre });
      } else {
        topB = x1 - abre; derA = y0 + abre;
        huecos.push({ ori: 'h', pos: y0, a: x1 - abre, b: x1 });
        huecos.push({ ori: 'v', pos: x1, a: y0, b: y0 + abre });
      }
      piezas.push({ ori: 'h', pos: y0, a: topA, b: topB });
      var sin = SIN_CRISTAL[s.id] || {};
      piezas.push({ ori: 'h', pos: y1, a: botA, b: botB, guia: sin.inf });
      piezas.push({ ori: 'v', pos: x0, a: izqA, b: izqB });
      piezas.push({ ori: 'v', pos: x1, a: derA, b: derB, guia: sin.der });
    });
    ABERTURAS.forEach(function (h) { huecos.push(h); if (h.canto) huecos.push(h.canto); });
    /* `guia` pieces place no glass. The open DEV floor only aligns the panes of its neighbors and leaves the shared corner free. */
    piezas.push({ ori: 'h', pos: 1224, a: 934, b: 1348, guia: true }, { ori: 'v', pos: 894, a: 1264, b: 1372, guia: true });
    huecos.push({ ori: 'h', pos: 1224, a: 894, b: 934 }, { ori: 'v', pos: 894, a: 1224, b: 1264 });
    ['h', 'v'].forEach(function (ori) {
      var lista = piezas.filter(function (q) { return q.ori === ori && q.b > q.a; });
      usados = {};
      for (i = 0; i < lista.length; i++) {
        if (usados[i]) continue;
        grupo = [lista[i]];
        usados[i] = true;
        /* The group grows while neighboring pieces appear: so each partition has a single pane. */
        for (var g_ = 0; g_ < grupo.length; g_++) {
          for (j = 0; j < lista.length; j++) {
            if (usados[j]) continue;
            if (Math.abs(lista[j].pos - grupo[g_].pos) > 16) continue;
            if (lista[j].b < grupo[g_].a - 8 || lista[j].a > grupo[g_].b + 8) continue;
            grupo.push(lista[j]);
            usados[j] = true;
          }
        }
        pos = Math.round(grupo.reduce(function (acc, q) { return acc + q.pos; }, 0) / grupo.length);
        solidos = unirTramos(grupo.filter(function (q) { return !q.guia; }).map(function (q) { return { a: q.a, b: q.b }; }));
        cortes = huecos.filter(function (h) {
          return h.ori === ori && grupo.some(function (q) { return Math.abs(q.pos - h.pos) <= 16; });
        });
        for (j = 0; j < solidos.length; j++) {
          tramos = restarHuecos(solidos[j].a, solidos[j].b, cortes);
          tramos.forEach(function (t) { muros.push({ ori: ori, pos: pos, a: t.a, b: t.b }); });
        }
      }
    });
    return alzarMuros(muros);
  }

  /* ---------- Bots: real 32x34 grid copied pixel by pixel from the approved sheet ----------
     K outline · V visor · F visor reflection · W white · G gold · A/H/S Pro color (base, highlight, shadow)
     D/B Cursor charcoal (light, dark) · C/c own color (base, highlight) · R red antenna · L gray arm */
  var SPRITES = {
    pro: [
      '................................',
      '................................',
      '................................',
      '...............GG...............',
      '...............GG...............',
      '...............KK...............',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.......KHHHHHHHHHHHHHHHHK.......',
      '......KKHHHHHHHHHHHHHHHHKK......',
      '......KAVFFFFFFFFFFFFFFVAK......',
      '.....KKAVVVVVVVVVVVVVVVVAKK.....',
      '.....GKAVVVVVVVVVVVVVVVVAKG.....',
      '.....GKAVVVVVVVVVVVVVVVVAKG.....',
      '.....GKAVVVVVVVVVVVVVVVVAKG.....',
      '.....KKAVVVVVVVVVVVVVVVVAKK.....',
      '......KAVVVVVVVVVVVVVVVVAK......',
      '......KKVVVVVVVVVVVVVVVVKK......',
      '.......KAAAAAAAAAAAAAAAAK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.....KKKWWAAAAAAAAAAAAWWKKK.....',
      '.....KSKWWAAAAKKKKAAAAWWKSK.....',
      '.....KSKWWAAAAKGGKAAAAWWKSK.....',
      '.....KSKWWAAAAKGGKAAAAWWKSK.....',
      '.....KSKWWAAAAKGGKAAAAWWKSK.....',
      '.....KSKWWAAAAKGGKAAAAWWKSK.....',
      '.....KSKWWAAAAKGGKAAAAWWKSK.....',
      '.....KKKWWAAAAKGGKAAAAWWKKK.....',
      '.......KWWAAAAKKKKAAAAWWK.......',
      '.......KWWAAAAAAAAAAAAWWK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.........KKKKK....KKKKK.........',
      '.........KKKKK....KKKKK.........',
      '................................'
    ],
    cursor: [
      '................................',
      '................................',
      '................................',
      '..........RR........RR..........',
      '..........KK........KK..........',
      '..........KK........KK..........',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.......KCCCCCCCCCCCCCCCCK.......',
      '......KKCCCCCCCCCCCCCCCCKK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KDVVVVVVVVVVVVVVVVDK......',
      '......KKVVVVVVVVVVVVVVVVKK......',
      '.......KDDDDDDDDDDDDDDDDK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.....KKKDDDDDDDDDDDDDDDDKKK.....',
      '.....KLKDDDDDDDDDDDDDDDDKLK.....',
      '.....KLKDDDKKKKKKKKKKDDDKLK.....',
      '.....KLKDDDKCCCCCCCCKDDDKLK.....',
      '.....KLKDDDKCCWWWWCCKDDDKLK.....',
      '.....KLKDDDKCCWWWWCCKDDDKLK.....',
      '.....KLKDDDKCCCCCCCCKDDDKLK.....',
      '.....KKKDDDKKKKKKKKKKDDDKKK.....',
      '.......KDDDDDDDDDDDDDDDDK.......',
      '.......KBBBBBBBBBBBBBBBBK.......',
      '.......KKKKKKKKKKKKKKKKKK.......',
      '.........KKKKK....KKKKK.........',
      '.........KKKKK....KKKKK.........',
      '................................'
    ],
    estandar: [
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '..............KCCK..............',
      '........KKKKKKKKKKKKKKKK........',
      '........KWWWWWWWWWWWWWWK........',
      '.......KKWWWWWWWWWWWWWWKK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KWVVVVVVVVVVVVVVWK.......',
      '.......KKVVVVVVVVVVVVVVKK.......',
      '........KWWWWWWWWWWWWWWK........',
      '........KKKKKKKKKKKKKKKK........',
      '........KKKKKKKKKKKKKKKK........',
      '......KKKCccccccccccccCKKK......',
      '......KWKCccccccccccccCKWK......',
      '......KWKCCCCCCCCCCCCCCKWK......',
      '......KWKCCCCWWWWWWCCCCKWK......',
      '......KWKCCCCWWWWWWCCCCKWK......',
      '......KWKCCCCWWWWWWCCCCKWK......',
      '......KKKCCCCWWWWWWCCCCKKK......',
      '........KCCCCCCCCCCCCCCK........',
      '........KCCCCCCCCCCCCCCK........',
      '........KKKKKKKKKKKKKKKK........',
      '..........KKKK....KKKK..........',
      '..........KKKK....KKKK..........',
      '..........KKKK....KKKK..........',
      '................................'
    ]
  };
  function aclara(hex, n) {
    var v = parseInt(hex.slice(1), 16), out = 0, i;
    for (i = 16; i >= 0; i -= 8) out = (out << 8) | Math.max(0, Math.min(255, ((v >> i) & 255) + n));
    return '#' + ('000000' + out.toString(16)).slice(-6);
  }
  /* Colors of each bot by grid letter. On Cursor only C (stripe and plate) carries the own color. */
  function tintasBot(nombre) {
    var modelo = modeloDe(nombre), color = colorDe(nombre), ojos = colorOjos(modelo);
    var tintas = { K: CONTORNO, V: CONTORNO, F: '#222a40', W: '#f8fafc', C: color, c: aclara(color, 24), ojo: ojos.ojo };
    if (modelo === 'pro') {
      var one = clave(nombre) === 'coordinacion';
      tintas.A = one ? '#f97316' : '#f59e0b';
      tintas.H = one ? '#ff8f32' : '#ffba27';
      tintas.S = one ? '#c24e0c' : '#b46c08';
      tintas.G = '#ffd84d';
      tintas.brazo = tintas.S;
    } else if (modelo === 'cursor') {
      tintas.D = '#262e42';
      tintas.B = '#1b2130';
      tintas.R = '#ff7684';
      tintas.L = '#ced6e2';
      tintas.brazo = tintas.L;
    } else tintas.brazo = tintas.W;
    return tintas;
  }
  function anclaOjos(modelo) {
    if (modelo === 'pro') return { izq: 12, der: 18, y: 12 };
    if (modelo === 'cursor') return { izq: 11, der: 17, y: 13 };
    return { izq: 12, der: 18, y: 12 };
  }

  /* ---------- 2.5D depth: everything is painted by its floor support Y ---------- */
  var CRISTAL_ALTO = 52, MESA_SUELO = 26, MESA_CONSEJO_SUELO = 508;
  var MESA_CONSEJO = { sala: 'consejo', x: 86, y: 464, w: 272, h: 44, suelo: MESA_CONSEJO_SUELO };
  function sentadoEnMesa(bot) {
    return (bot.estado === 'work' || bot.estado === 'wait') && bot.sala !== 'consejo' && bot.pies == null;
  }
  /* Visible vertical strip (antenna to waist) of each possible bot, so a glass rail does not cross it. */
  function siluetas() {
    var out = [], pl = plano();
    pl.mesas.forEach(function (m) {
      if (m.sala === 'consejo') out.push({ x: m.x, a: apoyoAsiento(m) - 30, b: apoyoAsiento(m) - (m.y < MESA_CONSEJO_SUELO - 18 ? 4 : 6) });
      else out.push({ x: m.x, a: m.y - 24, b: m.y + 3 });
    });
    pl.bases.forEach(function (b) { b.huecos.forEach(function (h) { out.push({ x: h.x, a: h.y - 10, b: h.y + 14 }); }); });
    return out;
  }
  /* Height of each pane: the largest that leaves the bot fully behind the glass or fully above the rail. */
  function alzarMuros(muros) {
    var bots = siluetas(), h, i;
    muros.forEach(function (m) {
      m.alto = CRISTAL_ALTO;
      if (m.ori !== 'h') return;
      var detras = bots.filter(function (s) { return s.x + 13 > m.a && s.x - 13 < m.b && s.b < m.pos && s.b > m.pos - 90; });
      if (!detras.length) return;
      for (h = 74; h >= 34; h--) {
        for (i = 0; i < detras.length; i++) if (m.pos - h + 2 >= detras[i].a && m.pos - h <= detras[i].b) break;
        if (i === detras.length) { m.alto = h; return; }
      }
    });
    muros.forEach(function (m) {
      if (m.ori !== 'v') return;
      muros.forEach(function (n) { if (n.ori === 'h' && Math.abs(n.pos - m.b) <= 16 && m.pos >= n.a - 10 && m.pos <= n.b + 10) m.alto = n.alto; });
    });
    return muros;
  }
  /* Floor Y where the bot stands. */
  function apoyoBot(bot) {
    if (bot.pies != null) return bot.pies;   // away from its desk
    if (bot.estado === 'charge' || bot.estado === 'sleep') return bot.y + 20;
    if (sentadoEnMesa(bot)) return bot.y + 6;
    return apoyoAsiento(bot);
  }
  /* In Board room the back row sits behind the table and the other in front. */
  function apoyoAsiento(m) { return m.y < MESA_CONSEJO_SUELO - 18 ? m.y + 14 : m.y + 18; }

  function accesoAsiento(pies, fondo) { return fondo ? pies - 22 : pies + 12; }

  /* Ops room debate table: the same piece as in Board room, with the same six chairs.
     Seat n belongs to bot n of the operations-room round. */
  var RONDA_NOTAS = ['Ops · Shift', 'Ops · Alerts', 'Build · Review', 'Build · Flows', 'Projects', 'Coordination'].map(clave);
  var MESA_DEBATE = { sala: 'ops', x: 1792, y: 1226, w: 272, h: 44, suelo: 1270 };
  var ASIENTOS_DEBATE = asientosDe(MESA_DEBATE, 'ops');
  /* The same table on the open DEV floor, with six other chairs. They have no owner. */
  var MESA_DEV = { sala: SUELO_DEV.id, x: 988, y: 1276, w: 272, h: 44, suelo: 1320 };
  var ASIENTOS_DEV = asientosDe(MESA_DEV, 'dev');
  /* In Board room the first chairs belong to the bots that live there; leftover chairs are for guests. */
  var LIBRES_CONSEJO = asientosDe(MESA_CONSEJO, 'dir').slice(SALAS.filter(function (s) { return s.id === 'consejo'; })[0].bots.length);
  var ASIENTOS_REUNION = ASIENTOS_DEBATE.concat(ASIENTOS_DEV, LIBRES_CONSEJO);
  /* Three chairs at the back and three in front, aligned: position relative to the left corner of the table and its floor line. */
  function asientosDe(mesa, zona) {
    return [[42, -52], [128, -52], [214, -52], [42, 10], [128, 10], [214, 10]].map(function (q) {
      var x = mesa.x + q[0], y = mesa.suelo + q[1], fondo = q[1] < 0, pies = y + (fondo ? 14 : 18);
      return { id: x + ',' + y, x: x, y: y, pies: pies, acceso: { x: x, y: accesoAsiento(pies, fondo) }, sala: mesa.sala, zona: zona, debate: true };
    });
  }

  function mueble(tipo, x, y, w, h, suelo, v) { return { tipo: tipo, x: x, y: y, w: w, h: h, suelo: suelo, v: v || '' }; }
  /* Same pieces and same places as v2e; `suelo` is the support Y that orders painting. */
  var MUEBLES = [
    mueble('pizarra', 42, 236, 52, 20, 264, 'lineas'),
    mueble('pizarra', 200, 236, 58, 20, 264, 'kanban'),
    mueble('credencia', 196, 346, 30, 18, 366),
    mueble('pizarra', 358, 236, 46, 20, 264, 'postit'),
    mueble('planta', 632, 338, 22, 30, 368),
    mueble('silla_visita', 572, 336, 16, 20, 362),
    mueble('pizarra', 150, 408, 200, 22, 436, 'consejo'),
    mueble('mesa_consejo', MESA_CONSEJO.x, MESA_CONSEJO.y, MESA_CONSEJO.w, MESA_CONSEJO.h, MESA_CONSEJO.suelo),
    mueble('proyector', PROYECTOR.x, PROYECTOR.y, PROYECTOR.w, PROYECTOR.h, PROYECTOR.y + PROYECTOR.h),
    mueble('pizarra', 1776, 236, 40, 20, 264, 'barras'),
    mueble('caja_fuerte', 1868, 338, 24, 26, 366),
    mueble('pizarra', 1988, 236, 70, 20, 264, 'bocetos'),
    mueble('tripode', 2198, 232, 20, 32, 264),
    mueble('aro_luz', 2278, 234, 20, 32, 266),
    mueble('pizarra', 1776, 410, 44, 16, 434, 'alerta'),
    mueble('pizarra', 70, 666, 70, 20, 694, 'web'),
    mueble('archivador', 470, 668, 38, 32, 702),
    mueble('archivador', 512, 668, 38, 32, 702),
    mueble('pizarra', 562, 666, 44, 20, 694, 'grafico'),
    mueble('pizarra', 784, 662, 70, 20, 690, 'plano'),
    mueble('mesita', 932, 846, 34, 20, 864),
    mueble('pizarra', 1148, 662, 56, 20, 690, 'ruta'),
    mueble('estanteria', 1324, 666, 20, 32, 700),
    mueble('estanteria', 1346, 666, 20, 32, 700),
    mueble('pizarra', 1490, 666, 48, 20, 694, 'checklist'),
    mueble('estanteria', 1652, 666, 20, 32, 700),
    mueble('estanteria', 1674, 666, 20, 32, 700),
    mueble('pizarra', 1654, 846, 52, 20, 874, 'pendiente'),
    mueble('pizarra', 1858, 664, 38, 20, 692, 'cartel1'),
    mueble('pizarra', 1902, 664, 38, 20, 692, 'cartel2'),
    mueble('rack', 1868, 838, 24, 48, 888),
    mueble('rack', 1896, 838, 24, 48, 888),
    mueble('cajon', 2148, 844, 30, 20, 866),
    mueble('atril', 40, 1096, 24, 24, 1122),
    mueble('paquete', 176, 1100, 20, 18, 1120),
    mueble('reloj', 384, 1090, 18, 34, 1124),
    mueble('rack', 468, 1160, 24, 48, 1210),
    mueble('rack', 764, 1160, 24, 48, 1210),
    mueble('pizarra', 700, 1250, 50, 18, 1276, 'mapa'),
    mueble('ticker', 1648, 1094, 210, 18, 1120),
    mueble('rack', 1868, 1092, 24, 48, 1142),
    mueble('rack', 1896, 1092, 24, 48, 1142),
    mueble('mesa_consejo', MESA_DEBATE.x, MESA_DEBATE.y, MESA_DEBATE.w, MESA_DEBATE.h, MESA_DEBATE.suelo),
    mueble('mesa_consejo', MESA_DEV.x, MESA_DEV.y, MESA_DEV.w, MESA_DEV.h, MESA_DEV.suelo),
    mueble('valla_fondo', OBRAS.x + 4, OBRAS.y + 14, OBRAS.w - 8, 30, OBRAS.y + 46),
    mueble('andamio', OBRAS.x + 148, OBRAS.y + 46, 50, 80, OBRAS.y + 128),
    mueble('lona', OBRAS.x + 24, OBRAS.y + 74, 58, 42, OBRAS.y + 118, 'a'),
    mueble('lona', OBRAS.x + 94, OBRAS.y + 98, 50, 36, OBRAS.y + 136, 'b'),
    mueble('cajas', OBRAS.x + 32, OBRAS.y + 132, 48, 50, OBRAS.y + 184),
    mueble('cono', OBRAS.x + 10, OBRAS.y + OBRAS.h - 32, 16, 22, OBRAS.y + OBRAS.h - 10),
    mueble('cono', OBRAS.x + OBRAS.w - 26, OBRAS.y + OBRAS.h - 32, 16, 22, OBRAS.y + OBRAS.h - 10),
    mueble('valla_frente', OBRAS.x + 30, OBRAS.y + OBRAS.h - 32, OBRAS.w - 60, 28, OBRAS.y + OBRAS.h - 5)
  ];
  var ORDEN_TIPO = { base: 0, silla: 1, mueble: 2, bot: 3, mesa: 4, brazos: 5, cristal: 6, panel: 7 };
  function ordenarProfundidad(items) {
    return items.map(function (it, i) { return { it: it, i: i }; }).sort(function (p, q) {
      return p.it.suelo - q.it.suelo || ORDEN_TIPO[p.it.clase] - ORDEN_TIPO[q.it.clase] || p.i - q.i;
    }).map(function (p) { return p.it; });
  }
  /* Text boards that fall behind a glass wall hang on it: they are painted right after so they stay readable. */
  function sueloPanel(p, muros) {
    var suelo = p.y + p.h;
    muros.forEach(function (m) {
      if (m.ori === 'h' && m.pos >= p.y + p.h && m.pos - m.alto < p.y + p.h && m.b > p.x && m.a < p.x + p.w) suelo = Math.max(suelo, m.pos);
    });
    return suelo;
  }
  /* Full list of what is painted on the floor, already ordered from back to front. */
  function escena(robots, paneles, pl, muros) {
    pl = pl || plano();
    muros = muros || murosCristal();
    var out = [];
    pl.bases.forEach(function (b) { out.push({ clase: 'base', suelo: b.caja.y + 46, ref: b }); });
    pl.mesas.forEach(function (m) {
      if (m.sala === 'consejo') { out.push({ clase: 'silla', suelo: apoyoAsiento(m) - 1, ref: m }); return; }
      out.push({ clase: 'silla', suelo: m.y + 5, ref: m });
      out.push({ clase: 'mesa', suelo: m.y + MESA_SUELO, ref: m });
    });
    ASIENTOS_REUNION.forEach(function (a) { out.push({ clase: 'silla', suelo: a.pies - 1, ref: a }); });
    MUEBLES.forEach(function (d) { out.push({ clase: 'mueble', suelo: d.suelo, ref: d }); });
    muros.forEach(function (w) { out.push({ clase: 'cristal', suelo: w.ori === 'h' ? w.pos : w.b, ref: w }); });
    (paneles || []).forEach(function (p) { out.push({ clase: 'panel', suelo: sueloPanel(p, muros), ref: p }); });
    (robots || []).forEach(function (r) {
      out.push({ clase: 'bot', suelo: apoyoBot(r), ref: r });
      if (sentadoEnMesa(r)) out.push({ clase: 'brazos', suelo: r.y + MESA_SUELO, ref: r });
    });
    return ordenarProfundidad(out);
  }

  /* ---------- Open gaps: stretches without glass that open directly onto a corridor ----------
     [room, side, corner, length, also opens the corner edge] */
  var ABERTURAS = [
    ['coord', 'sup', 'der', 52], ['ideas_sala', 'sup', 'der', 52], ['pm', 'sup', 'der', 52], ['recepcion', 'sup', 'der', 56, true],
    ['consejo', 'inf', 'der', 64, true],
    ['horno_pedidos', 'sup', 'der', 60], ['horno_obrador', 'sup', 'der', 60], ['horno_tiendas', 'sup', 'der', 60, true],
    ['horno_avisos', 'inf', 'der', 60, true], ['horno_hitos', 'lat', 'der'],
    ['taller_producto', 'sup', 'der', 60], ['taller_producto', 'inf', 'der', 60], ['taller_codigo', 'sup', 'der', 60], ['taller_codigo', 'inf', 'der', 60],
    ['taller_arq', 'sup', 'der', 56], ['taller_clientes', 'sup', 'der', 56], ['taller_entregas', 'sup', 'der', 56, true],
    ['ruta_plan', 'sup', 'der', 56], ['ruta_flota', 'sup', 'der', 56], ['ruta_almacen', 'sup', 'der', 56, true],
    ['ruta_clientes', 'inf', 'der', 56], ['ruta_turnos', 'inf', 'der', 56], ['fase0', 'inf', 'der', 56, true],
    ['mkt', 'sup', 'der', 64, true], ['sis', 'inf', 'der', 60], ['casa_libre', 'inf', 'der', 64, true],
    ['ideas_captacion', 'sup', 'der', 56], ['ideas_entregas', 'sup', 'der', 56, true], ['ideas_tablon', 'lat', 'der'],
    ['dev_flujos', 'sup', 'der', 60], ['dev_revision', 'sup', 'der', 60], ['dev_cambios', 'sup', 'der', 60, true],
    ['dev_codigo', 'inf', 'der', 64],
    ['ops', 'sup', 'izq', 64, true], ['ops', 'sup', 'der', 64, true], ['ops', 'inf', 'der', 64, true]
  ].map(function (f) {
    var s = SALAS.filter(function (q) { return q.id === f[0]; })[0], der = f[2] === 'der', x = der ? s.x + s.w : s.x, lat = f[1] === 'lat';
    var y = f[1] === 'inf' ? s.y + s.h : s.y;
    return {
      sala: s.id, zona: s.zona, lado: f[1], ori: lat ? 'v' : 'h', pos: lat ? x : y, fuera: lat ? (der ? 1 : -1) : (f[1] === 'inf' ? 1 : -1),
      a: lat ? s.y : (der ? x - f[3] : x), b: lat ? s.y + s.h : (der ? x : x + f[3]),
      canto: f[4] ? { ori: 'v', pos: x, a: f[1] === 'inf' ? y - 40 : y, b: f[1] === 'inf' ? y : y + 40 } : null
    };
  });

  /* Places without glass where DEV rooms open onto the zone open floor and the right corridor, and Ops room onto that same corridor. */
  var PASOS_DEV = [
    { sala: 'dev_codigo', lado: 'lat', ori: 'v', pos: 890, fuera: 1, a: 1224, b: 1264, centro: 1240 },
    { sala: 'dev_revision', lado: 'inf', ori: 'h', pos: 1219, fuera: 1, a: 1000, b: 1044, centro: 1022 },
    { sala: 'dev_cambios', lado: 'inf', ori: 'h', pos: 1219, fuera: 1, a: 1044, b: 1088, centro: 1052 },
    { sala: 'dev_cambios', lado: 'inf', ori: 'h', pos: 1219, fuera: 1, a: 1300, b: 1348, centro: 1342 },
    { sala: 'dev_cambios', lado: 'lat', ori: 'v', pos: 1348, fuera: 1, a: 1062, b: 1106, centro: 1084 },
    { sala: 'ops', lado: 'lat', ori: 'v', pos: 1384, fuera: -1, a: 1068, b: 1108, centro: 1084 }
  ];

  /* ---------- Transit: corridors, gaps, and running routes ---------- */
  var RADIO = 7;   // half width of a bot's feet
  /* Corridor lanes. `libre` = how far a bot may step off the axis so they do not all walk in a line. */
  var CARRILES = [
    { ori: 'h', pos: 190, a: 14, b: 680, libre: 5 }, { ori: 'h', pos: 170, a: 680, b: 1726, libre: 0 }, { ori: 'h', pos: 190, a: 1726, b: 2386, libre: 5 },
    { ori: 'h', pos: 592, a: 14, b: 2386, libre: 7 }, { ori: 'h', pos: 1020, a: 14, b: 2386, libre: 7 }, { ori: 'h', pos: 1386, a: 14, b: 2386, libre: 5 },
    { ori: 'v', pos: 14, a: 190, b: 1386 }, { ori: 'v', pos: 680, a: 170, b: 592 }, { ori: 'v', pos: 1726, a: 170, b: 592 }, { ori: 'v', pos: 2386, a: 190, b: 1386 },
    { ori: 'v', pos: 1299, a: 592, b: 1020 }, { ori: 'v', pos: 1811, a: 592, b: 1020 }, { ori: 'v', pos: 440, a: 1020, b: 1386 }, { ori: 'v', pos: 1366, a: 1020, b: 1386 },
    /* cross the open DEV floor behind and to the left of the table */
    { ori: 'h', pos: 1250, a: 906, b: 1366, libre: 5 }, { ori: 'v', pos: 906, a: 1240, b: 1386 }
  ];
  /* Places where they stop to look at the Shared space panels. */
  var MIRADORES = [760, 868, 1010, 1130, 1260, 1390, 1500, 1620, 712, 814, 939, 1070, 1195, 1325, 1445, 1560, 1674].map(function (x, i) {
    return { id: 'v' + x + ',580', x: x, pies: 580, acceso: { x: x, y: 592 }, sala: null, zona: 'espacio_comun', nivel: i < 8 ? 0 : 1 };
  });
  var FONDO_MUEBLE = { pizarra: 4, ticker: 4, tripode: 6, aro_luz: 6, atril: 6, archivador: 8, mesita: 9 };

  /* Floor footprint of everything that cannot be walked on. `de` identifies chair and base so its owner can still enter. */
  function obstaculos() {
    var out = [], pl = plano();
    var pon = function (x, y, w, h, de) { out.push({ x: x, y: y, w: w, h: h, de: de || '' }); };
    pl.mesas.forEach(function (m) {
      var pies = m.sala === 'consejo' ? apoyoAsiento(m) : m.y + 6;
      pon(m.x - 11, pies - 8, 22, 9, m.x + ',' + m.y);
      if (m.sala !== 'consejo') pon(m.x - 36, m.y + MESA_SUELO - 13, 71, 13);
    });
    ASIENTOS_REUNION.forEach(function (a) { pon(a.x - 11, a.pies - 8, 22, 9, a.id); });
    pl.bases.forEach(function (b) { pon(b.caja.x, b.caja.y + 36, b.caja.w, 40, b.huecos.map(function (h) { return h.x + ',' + h.y; }).join('|')); });
    MUEBLES.forEach(function (d) {
      if (dentro(OBRAS, d.x, d.y)) return;
      if (d.tipo === 'mesa_consejo') { pon(d.x, d.suelo - 30, 274, 30); return; }
      if (d.tipo === 'proyector') { pon(d.x, d.y, d.w, d.h); return; }
      var f = FONDO_MUEBLE[d.tipo] || 7;
      pon(d.x, d.suelo - f, d.w, f);
    });
    pon(OBRAS.x, OBRAS.y, OBRAS.w, OBRAS.h);
    PANELES.forEach(function (p) { pon(p.x, p.y, p.w, p.h); });
    return out;
  }
  function chocaTramo(p, q, c, r) {
    return Math.max(p.x, q.x) > c.x - r && Math.min(p.x, q.x) < c.x + c.w + r && Math.max(p.y, q.y) > c.y - r && Math.min(p.y, q.y) < c.y + c.h + r;
  }
  function cajaMuro(w) { return w.ori === 'h' ? caja(w.a, w.pos, w.b - w.a, 0) : caja(w.pos, w.a, 0, w.b - w.a); }

  var red_ = null;
  /* Waypoint graph: lane crossings, gaps, and lookouts, joined only by clear stretches. */
  function redPasillos() {
    if (red_) return red_;
    var muros = murosCristal().map(cajaMuro), obst = obstaculos(), nodos = {}, puntos = CARRILES.map(function () { return []; });
    var libre = function (p, q) {
      return !muros.some(function (c) { return chocaTramo(p, q, c, RADIO); }) && !obst.some(function (c) { return chocaTramo(p, q, c, RADIO); });
    };
    var nodo = function (x, y) { var k = x + ',' + y; if (!nodos[k]) nodos[k] = { id: k, x: x, y: y, vecinos: [] }; return nodos[k]; };
    var unir = function (p, q) {
      if (p === q) return;
      if (!libre(p, q)) throw new Error('Corridor blocked between ' + p.id + ' and ' + q.id);
      var d = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      p.vecinos.push({ n: q, d: d }); q.vecinos.push({ n: p, d: d });
    };
    var en = function (i, v) { var c = CARRILES[i]; puntos[i].push(c.ori === 'h' ? nodo(v, c.pos) : nodo(c.pos, v)); };
    CARRILES.forEach(function (c, i) {
      en(i, c.a); en(i, c.b);
      CARRILES.forEach(function (o) { if (o.ori !== c.ori && o.pos >= c.a && o.pos <= c.b && c.pos >= o.a && c.pos <= o.b) en(i, o.pos); });
    });
    MIRADORES.forEach(function (m) { en(3, m.x); });
    [980, 1126, 1290].forEach(function (x) { en(5, x); }); en(13, 1320);   // extra edges to enter and leave the open floor
    var huecos = ABERTURAS.concat(PASOS_DEV).map(function (h) {
      var centro = h.centro ? h.centro : h.lado === 'lat' ? h.a + 16 : Math.round((h.a + h.b) / 2), mejor = -1;
      CARRILES.forEach(function (c, i) {
        var d = (c.pos - h.pos) * h.fuera;
        if (c.ori === h.ori && d > 0 && d < 60 && centro >= c.a && centro <= c.b && (mejor < 0 || d < (CARRILES[mejor].pos - h.pos) * h.fuera)) mejor = i;
      });
      if (mejor < 0) throw new Error('Opening has no corridor: ' + h.sala);
      en(mejor, centro);
      var v = h.pos - h.fuera * 14, c = CARRILES[mejor];
      var fuera = c.ori === 'h' ? nodo(centro, c.pos) : nodo(c.pos, centro), dentro_ = h.ori === 'h' ? { x: centro, y: v } : { x: v, y: centro };
      if (!libre(fuera, dentro_)) throw new Error('Opening is blocked: ' + h.sala);
      return { sala: h.sala, abertura: h, fuera: fuera, dentro: dentro_ };
    });
    puntos.forEach(function (lista_, i) {
      var eje = CARRILES[i].ori === 'h' ? 'x' : 'y';
      lista_ = lista_.filter(function (n, j) { return lista_.indexOf(n) === j; }).sort(function (p, q) { return p[eje] - q[eje]; });
      for (var j = 1; j < lista_.length; j++) unir(lista_[j - 1], lista_[j]);
    });
    /* The open floor is entered through any crossing that falls on it or on its edge. */
    Object.keys(nodos).forEach(function (k) {
      if (dentro(SUELO_DEV, nodos[k].x, nodos[k].y)) huecos.push({ sala: SUELO_DEV.id, abertura: null, fuera: nodos[k], dentro: { x: nodos[k].x, y: nodos[k].y } });
    });
    red_ = { nodos: nodos, huecos: huecos, muros: muros, obstaculos: obst };
    return red_;
  }

  function Monton() { this.k = []; this.v = []; }
  Monton.prototype.mete = function (k, v) {
    var i = this.k.length, p;
    while (i && this.k[p = (i - 1) >> 1] > k) { this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; }
    this.k[i] = k; this.v[i] = v;
  };
  Monton.prototype.saca = function () {
    var r = this.v[0], k = this.k.pop(), v = this.v.pop(), n = this.k.length, i = 0, h;
    if (n) {
      while ((h = i * 2 + 1) < n) { if (h + 1 < n && this.k[h + 1] < this.k[h]) h++; if (this.k[h] >= k) break; this.k[i] = this.k[h]; this.v[i] = this.v[h]; i = h; }
      this.k[i] = k; this.v[i] = v;
    }
    return r;
  };
  function largoRuta(ps) { var d = 0, i; for (i = 1; i < ps.length; i++) d += Math.abs(ps[i].x - ps[i - 1].x) + Math.abs(ps[i].y - ps[i - 1].y); return d; }
  function limpiarRuta(ps) {
    return ps.filter(function (p, i) { return !i || p.x !== ps[i - 1].x || p.y !== ps[i - 1].y; }).filter(function (p, i, v) {
      var a = v[i - 1], b = v[i + 1];
      return !a || !b || !((a.x === p.x && b.x === p.x) || (a.y === p.y && b.y === p.y));
    });
  }

  /* Inside a room: A* on a 2 px grid that goes around furniture, with extra cost for turning. */
  var locales = {}, mallas = {};
  function mallaSala(id) {
    if (mallas[id]) return mallas[id];
    var s = SALAS.concat(SUELO_DEV).filter(function (q) { return q.id === id; })[0], red = redPasillos(), nx = (s.w >> 1) + 1, ny = (s.h >> 1) + 1, veda = new Uint8Array(nx * ny);
    red.muros.concat(red.obstaculos).forEach(function (c) {
      var i, j, i0 = Math.max(0, Math.floor((c.x - RADIO - s.x) / 2) + 1), i1 = Math.min(nx - 1, Math.ceil((c.x + c.w + RADIO - s.x) / 2) - 1);
      var j0 = Math.max(0, Math.floor((c.y - RADIO - s.y) / 2) + 1), j1 = Math.min(ny - 1, Math.ceil((c.y + c.h + RADIO - s.y) / 2) - 1);
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) veda[j * nx + i] = 1;
    });
    return (mallas[id] = { x: s.x, y: s.y, nx: nx, ny: ny, veda: veda });
  }
  function rutaLocal(id, p, q) {
    var clave_ = [id, p.x, p.y, q.x, q.y].join();
    if (clave_ in locales) return locales[clave_];
    var m = mallaSala(id), nx = m.nx, ny = m.ny, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
    var celda = function (z) { return Math.round((z.y - m.y) / 2) * nx + Math.round((z.x - m.x) / 2); };
    var ini = celda(p), fin = celda(q), fx = fin % nx, fy = (fin / nx) | 0, coste = new Float32Array(nx * ny * 4).fill(Infinity), de = new Int32Array(nx * ny * 4).fill(-1);
    var cola = new Monton(), d, e, c, g_, x, y, n, k, meta = -1;
    for (d = 0; d < 4; d++) { coste[ini * 4 + d] = 0; cola.mete(0, ini * 4 + d); }
    while (cola.k.length) {
      e = cola.saca(); c = e >> 2;
      if (c === fin) { meta = e; break; }
      x = c % nx; y = (c / nx) | 0;
      for (d = 0; d < 4; d++) {
        if (x + DX[d] < 0 || x + DX[d] >= nx || y + DY[d] < 0 || y + DY[d] >= ny) continue;
        n = c + DX[d] + DY[d] * nx;
        if (m.veda[n]) continue;
        g_ = coste[e] + 1 + (d === (e & 3) ? 0 : 6); k = n * 4 + d;
        if (g_ < coste[k]) { coste[k] = g_; de[k] = e; cola.mete(g_ + Math.abs(x + DX[d] - fx) + Math.abs(y + DY[d] - fy), k); }
      }
    }
    if (meta < 0) return (locales[clave_] = null);
    var ps = [];
    for (e = meta; e >= 0; e = de[e]) ps.push({ x: m.x + ((e >> 2) % nx) * 2, y: m.y + (((e >> 2) / nx) | 0) * 2 });
    ps.reverse();
    /* Endpoints may fall on odd pixels: entry and exit always stay at right angles. */
    ps = limpiarRuta(ps);
    var a = ps[0], z = ps[ps.length - 1];
    if (ps.length > 1) {
      if (ps[1].x === a.x) ps[1] = { x: p.x, y: ps[1].y }; else ps[1] = { x: ps[1].x, y: p.y };
      ps[0] = { x: p.x, y: p.y };
      var u = ps[ps.length - 2];
      if (u.x === z.x) ps.splice(ps.length - 1, 1, { x: u.x, y: q.y }, { x: q.x, y: q.y }); else ps.splice(ps.length - 1, 1, { x: q.x, y: u.y }, { x: q.x, y: q.y });
    } else ps = [{ x: p.x, y: p.y }, { x: q.x, y: p.y }, { x: q.x, y: q.y }];
    return (locales[clave_] = limpiarRuta(ps));
  }
  /* Distances from a corridor node to the rest (Dijkstra, with cache). */
  var arboles = {};
  function arbolDesde(id) {
    if (arboles[id]) return arboles[id];
    var red = redPasillos(), dist = {}, de = {}, cola = new Monton(), n;
    dist[id] = 0; cola.mete(0, id);
    while (cola.k.length) {
      n = cola.saca();
      red.nodos[n].vecinos.forEach(function (v) {
        var d = dist[n] + v.d;
        if (!(v.n.id in dist) || d < dist[v.n.id]) { dist[v.n.id] = d; de[v.n.id] = n; cola.mete(d, v.n.id); }
      });
    }
    return (arboles[id] = { dist: dist, de: de });
  }

  /* Real desk of a robot by its state: where it stands and where it gets up. */
  function puestoDe(r) {
    var pies = apoyoBot({ estado: r.estado, sala: r.sala, x: r.x, y: r.y }), base = r.estado === 'charge' || r.estado === 'sleep';
    var y = base ? r.y + 40 : (r.sala === 'consejo' ? accesoAsiento(pies, pies < MESA_CONSEJO_SUELO) : r.y - 12);
    return { id: r.x + ',' + r.y, x: r.x, pies: pies, acceso: { x: r.x, y: y }, sala: r.sala, zona: r.zona };
  }
  /* Places where a visitor stands in a room: floor reachable from its gap, without blocking it and without
     covering whoever works there or the panels. Level 0: in view, with no glass in front, furniture, or label; level 1: if more capacity is needed. */
  var puntos_ = {};
  function puntosVisita(id) {
    if (puntos_[id]) return puntos_[id];
    var s = SALAS.concat(SUELO_DEV).filter(function (q) { return q.id === id; })[0], m = mallaSala(id), red = redPasillos(), pl = plano(), marco_ = caja(s.x - 20, s.y - 80, s.w + 40, s.h + 100);
    var huecos = red.huecos.filter(function (h) { return h.sala === id; }), cerca = function (c) { return solapa(c, marco_); };
    var visto = new Uint8Array(m.nx * m.ny), h0 = huecos[0].dentro, pila = [Math.round((h0.y - m.y) / 2) * m.nx + Math.round((h0.x - m.x) / 2)];
    visto[pila[0]] = 1;
    while (pila.length) {
      var c = pila.pop(), cx = c % m.nx, cy = (c / m.nx) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var n = c + d[0] + d[1] * m.nx;
        if (cx + d[0] < 0 || cx + d[0] >= m.nx || cy + d[1] < 0 || cy + d[1] >= m.ny || visto[n] || m.veda[n]) return;
        visto[n] = 1; pila.push(n);
      });
    }
    var fijos = PANELES.concat([OBRAS]).filter(cerca), muros = murosCristal().filter(function (w) { return w.ori === 'h'; });
    pl.mesas.concat(ASIENTOS_REUNION).forEach(function (q) {
      if (q.sala !== id) return;
      var deReunion = q.debate || id === 'consejo', pies = q.debate ? q.pies : (deReunion ? apoyoAsiento(q) : q.y + 6);
      fijos.push(caja(q.x - 15, pies - 32, 30, deReunion ? 34 : 46));
    });
    pl.bases.forEach(function (q) { if (q.sala === id) q.huecos.forEach(function (h) { fijos.push(caja(h.x - 14, h.y - 12, 28, 32)); }); });
    var adornos = MUEBLES.map(function (d) { return caja(d.x, d.y, d.w, d.suelo - d.y); }).filter(cerca).concat(s.abierto || SIN_ROTULO[s.id] ? [] : [cajaEtiquetaSala(s)]);
    var delante = red.obstaculos.filter(cerca);
    var out = [];
    [0, 1].forEach(function (nivel) {
      var cand = [], x, y;
      for (y = s.y + (nivel ? 8 : 34); y <= s.y + s.h - 8; y += 4) for (x = s.x + 18; x <= s.x + s.w - 18; x += 4) {
        if (!visto[((y - m.y) >> 1) * m.nx + ((x - m.x) >> 1)]) continue;
        var cuerpo = caja(x - 15, y - 33, 30, 35), choca = function (q) { return solapa(q, cuerpo); };
        if (fijos.some(choca)) continue;
        if (s.abierto && CARRILES.some(function (q) { return q.ori === 'h' ? Math.abs(y - q.pos) < 18 : Math.abs(x - q.pos) < 24; })) continue;
        if (huecos.some(function (h) { var q = h.abertura; return !q ? false : q.ori === 'h' ? x > q.a - 14 && x < q.b + 14 && Math.abs(y - q.pos) < 46 : Math.abs(x - q.pos) < 36; })) continue;
        if (muros.some(function (w) { return w.pos > y && x > w.a - 14 && x < w.b + 14 && w.pos - w.alto > y - 28 && w.pos - w.alto < y - 9; })) continue;
        if (!nivel && (adornos.some(choca) || muros.some(function (w) { return w.pos > y && w.pos - w.alto < y && x > w.a - 14 && x < w.b + 14; })
           || delante.some(function (o) { return o.y + o.h > y && solapa(caja(o.x, o.y - 26, o.w, o.h + 26), cuerpo); }))) continue;
        cand.push({ x: x, y: y });
      }
      /* They are spread starting from the center and always taking the candidate farthest from those already chosen. */
      cand.forEach(function (q) { q.d = Infinity; out.forEach(function (p) { q.d = Math.min(q.d, Math.max(Math.abs(p.x - q.x), Math.abs(p.pies - q.y))); }); });
      while (cand.length && out.length < 16) {
        var mejor = null, valor = -Infinity;
        cand.forEach(function (q) { var v = q.d === Infinity ? 1e4 - Math.abs(q.x - s.x - s.w / 2) - Math.abs(q.y - s.y - s.h / 2) : q.d; if (v > valor) { valor = v; mejor = q; } });
        if (valor < 38) break;
        out.push({ id: 'v' + mejor.x + ',' + mejor.y, x: mejor.x, pies: mejor.y, acceso: { x: mejor.x, y: mejor.y }, sala: id, zona: s.zona, nivel: nivel });
        cand.forEach(function (q) { q.d = Math.min(q.d, Math.max(Math.abs(mejor.x - q.x), Math.abs(mejor.y - q.y))); });
      }
    });
    return (puntos_[id] = out);
  }
  /* All visit points: those of each room and the Shared space lookouts. */
  function visitas() {
    return SALAS.concat(SUELO_DEV).reduce(function (out, s) { return out.concat(puntosVisita(s.id)); }, []).concat(MIRADORES);
  }
  /* Destination that actually takes the bot off its desk; null if it has none, if it is its own room or zone, or if it is not in the vocabulary. */
  function destinoFuera(r) {
    var d = r.destino;
    if (r.reunion) return r.reunion;
    if (!d || d === r.sala || d === r.zona || (d === 'consejo:mesa' && r.sala === 'consejo')) return null;
    return d === 'ops:mesa' || d === 'consejo:mesa' || d === 'dev:mesa' || SALAS.concat(ZONAS).some(function (q) { return q.id === d; }) ? d : null;
  }
  /* Places of a destination, in order of preference. */
  function sitiosDe(d) {
    var todos = d === 'espacio_comun' ? MIRADORES : SALAS.concat(SUELO_DEV).filter(function (s) { return s.id === d || s.zona === d; }).reduce(function (out, s) { return out.concat(puntosVisita(s.id)); }, []);
    return (d === 'dev:mesa' ? [ASIENTOS_DEV] : []).concat([0, 1].map(function (nivel) { return todos.filter(function (p) { return p.nivel === nivel; }); }));
  }
  /* Seat of a notes-round bot at the debate table; null for the rest. */
  function asientoDebate(r) { return ASIENTOS_DEBATE[RONDA_NOTAS.indexOf(r.clave)] || null; }
  /* Board room chairs, in the order of their bots, who own them. */
  function asientosConsejo() {
    return plano().mesas.filter(function (q) { return q.sala === 'consejo'; }).map(function (q) {
      var pies = apoyoAsiento(q);
      return { id: q.x + ',' + q.y, x: q.x, y: q.y, pies: pies, acceso: { x: q.x, y: accesoAsiento(pies, pies < MESA_CONSEJO_SUELO) }, sala: 'consejo', zona: 'dir', debate: true };
    });
  }
  /* Fixed chair of a bot at the table it goes to: its own in Board room or the notes-round chair at the debate table. */
  function sillaPropia(r, d) {
    if (d === 'ops:mesa') return asientoDebate(r);
    if (d !== 'consejo:mesa' || r.sala !== 'consejo') return null;
    return asientosConsejo()[SALAS.filter(function (s) { return s.id === 'consejo'; })[0].bots.map(clave).indexOf(r.clave)] || null;
  }
  /* Places of a meeting: the table chairs and, if none remain, standing on the nearest free floor. */
  function sitiosReunion(d) {
    var enConsejo = d === 'consejo:mesa', mesa = enConsejo ? MESA_CONSEJO : (d === 'dev:mesa' ? MESA_DEV : MESA_DEBATE);
    var lejos = function (p) { return Math.max(mesa.x - p.x, p.x - mesa.x - mesa.w, 0) + Math.max(mesa.suelo - 30 - p.pies, p.pies - mesa.suelo, 0); };
    var dePie = puntosVisita(mesa.sala).slice().sort(function (p, q) { return lejos(p) - lejos(q); });
    dePie.cercanos = true;   // occupied in this order, not spread out
    return (enConsejo ? [LIBRES_CONSEJO, asientosConsejo()] : [d === 'dev:mesa' ? ASIENTOS_DEV : ASIENTOS_DEBATE]).concat([dePie]);
  }
  /* Right-angle route. It only walks the origin room, the destination room, the corridors, and the open DEV floor. Points with `lugar` (endpoints)
     or `nodo` (corridor crossing) can start another route, so a bot can change its mind halfway. */
  function trazar(o, d, desvio) {
    var red = redPasillos(), extremo = function (p) { return { x: p.x, y: p.pies, lugar: p }; }, mejor = null;
    if (o.id && o.id === d.id) return [extremo(d)];
    if (o.sala && o.sala === d.sala) {
      var directo = rutaLocal(o.sala, o.acceso, d.acceso);
      if (directo) return [extremo(o)].concat(directo, [extremo(d)]);
    }
    var puertas = function (s) {
      if (!s.sala) return [{ nodo: s.acceso.x + ',' + s.acceso.y, tramo: [] }];
      return red.huecos.filter(function (h) { return h.sala === s.sala; }).map(function (h) { return { nodo: h.fuera.id, tramo: rutaLocal(s.sala, s.acceso, h.dentro) }; })
        .filter(function (h) { return h.tramo; });
    };
    puertas(o).forEach(function (a) {
      var arbol = arbolDesde(a.nodo);
      puertas(d).forEach(function (b) {
        var total = largoRuta(a.tramo) + arbol.dist[b.nodo] + largoRuta(b.tramo);
        if (!mejor || total < mejor.total) mejor = { total: total, a: a, b: b, arbol: arbol };
      });
    });
    if (!mejor) return null;
    var medio = [], n = mejor.b.nodo;
    while (n) { medio.push(red.nodos[n]); n = mejor.arbol.de[n]; }
    medio = medio.reverse().map(function (p) {
      var c = CARRILES.filter(function (q) { return q.ori === 'h' && q.pos === p.y && p.x >= q.a && p.x <= q.b; });
      var margen = c.length ? Math.min.apply(null, c.map(function (q) { return q.libre; })) : 0;
      return { x: p.x, y: p.y + Math.round((desvio || 0) * margen), nodo: p };
    });
    return (o.nodo ? [] : [extremo(o)]).concat(mejor.a.tramo, medio, mejor.b.tramo.slice().reverse(), [extremo(d)]);
  }
  function rutaEntre(o, d, desvio) {
    var ps = trazar(o, d, desvio);
    return ps && limpiarRuta(ps.map(function (p) { return { x: p.x, y: p.y }; }));
  }

  /* Movement: each bot goes to the `destino` given by the data and stays there while it keeps it; with no destination, at its desk.
     It does not change anyone's real state, only on-screen position. */
  var VELOCIDAD = 135, ZANCADA = 9, RELEVO = 0.15;   // RELEVO: seconds between two departures, so they do not all start at once
  /* A bot goes to a meeting even while waiting, charging, or with an open question; never while asleep. */
  function puedeSalir(r) { return r.reunion ? r.estado !== 'sleep' : (r.estado === 'work' || (r.libre && r.estado === 'charge')) && !r.esperaPersona; }
  function crearTrafico() {
    var vivos = {}, turno = 0;
    function origenEn(p) { return p.lugar || { nodo: true, sala: null, acceso: { x: p.nodo.x, y: p.nodo.y } }; }
    /* Heads toward `meta`. If already running, it continues or backtracks on its own route to the most convenient crossing. */
    function dirigir(v, meta) {
      var mejor = null;
      var probar = function (tramo) {
        var resto = trazar(origenEn(tramo[tramo.length - 1]), meta, v.desvio);
        if (!resto) throw new Error('No route to ' + (meta.sala || meta.zona));
        var ps = [{ x: v.x, y: v.y }].concat(tramo, resto), largo = largoRuta(ps);
        if (!mejor || largo < mejor.largo) mejor = { largo: largo, ps: ps };
      };
      if (!v.ruta) probar([{ x: v.x, y: v.y, lugar: v.en }]);
      else {
        var i = v.tramo, j = Math.min(i, v.ruta.length - 1), k = i - 1, sirve = function (p) { return p.lugar || p.nodo; };
        while (!sirve(v.ruta[j])) j++;
        probar(v.ruta.slice(Math.min(i, j), j + 1));
        while (k >= 0 && !sirve(v.ruta[k])) k--;
        if (k >= 0) probar(v.ruta.slice(k, i).reverse());
      }
      v.ruta = mejor.ps; v.tramo = 1; v.destino = meta; v.andado = 0;
    }
    function avanzar(v, dt) {
      var queda = VELOCIDAD * dt, q, dx, dy, d;
      while (queda > 0 && v.ruta) {
        q = v.ruta[v.tramo];
        if (!q) { v.ruta = null; v.en = v.destino; return; }
        dx = q.x - v.x; dy = q.y - v.y; d = Math.abs(dx) + Math.abs(dy);
        if (d) v.dir = dx > 0 ? 'der' : (dx < 0 ? 'izq' : (dy < 0 ? 'arr' : 'aba'));
        if (d <= queda) { v.x = q.x; v.y = q.y; v.tramo++; queda -= d; v.andado += d; }
        else { v.x += Math.sign(dx) * queda; v.y += Math.sign(dy) * queda; v.andado += queda; queda = 0; }
      }
    }
    /* Assigns places. Each bot keeps its own while the destination stays the same; owned chairs are for that owner. */
    function repartir(robots) {
      var ocupado = {}, sinSitio = [];
      robots.forEach(function (r) {
        var v = vivos[r.id], quiere = puedeSalir(r) ? destinoFuera(r) : null, silla_ = quiere ? sillaPropia(r, quiere) : null;
        if (v.plaza && v.plaza.destino !== quiere) v.plaza = null;
        if (!quiere) ocupado[puestoDe(r).id] = r.id;   // at its desk: nobody else sits there
        if (silla_) { v.plaza = { destino: quiere, sitio: silla_ }; ocupado[silla_.id] = r.id; }
        else if (quiere) sinSitio.push({ r: r, v: v, quiere: quiere });
      });
      sinSitio = sinSitio.filter(function (q) {
        var sitio = q.v.plaza && q.v.plaza.sitio;
        if (!sitio || ocupado[sitio.id]) { q.v.plaza = null; return true; }
        ocupado[sitio.id] = q.r.id;
        return false;
      });
      sinSitio.forEach(function (q) {
        (q.r.reunion || q.quiere === 'ops:mesa' || q.quiere === 'consejo:mesa' ? sitiosReunion : sitiosDe)(q.quiere).some(function (lista_) {
          var libres = lista_.filter(function (p) { return !ocupado[p.id]; });
          if (!libres.length) return false;
          q.v.plaza = { destino: q.quiere, sitio: libres[lista_.cercanos ? 0 : hashBot(q.r.id) % libres.length] };
          ocupado[q.v.plaza.sitio.id] = q.r.id;
          return true;
        });
      });
    }
    function paso(robots, dt) {
      var hay = {};
      robots.forEach(function (r) {
        var casa = puestoDe(r);
        hay[r.id] = casa;
        if (!vivos[r.id]) vivos[r.id] = { x: casa.x, y: casa.pies, en: casa, plaza: null, desvio: (hashBot(r.id) % 3) - 1 };
      });
      Object.keys(vivos).forEach(function (id) { if (!hay[id]) delete vivos[id]; });
      repartir(robots);
      turno -= dt;
      robots.forEach(function (r) {
        var v = vivos[r.id], meta = v.plaza ? v.plaza.sitio : hay[r.id];
        if ((v.ruta ? v.destino : v.en).id !== meta.id && turno <= 0) { dirigir(v, meta); turno = RELEVO; }
        if (v.ruta) avanzar(v, dt);
      });
    }
    /* The same robots with their on-screen position. `corre` and `parado` exist only away from the desk. */
    function vista(robots) {
      return robots.map(function (r) {
        var v = vivos[r.id];
        if (!v || (!v.ruta && v.en.id === r.x + ',' + r.y)) return r;
        var o = {}, k; for (k in r) o[k] = r[k];
        o.x = Math.round(v.x); o.pies = Math.round(v.y); o.y = o.pies - 20;
        if (v.ruta) o.corre = { dir: v.dir || 'aba', fase: Math.floor(v.andado / ZANCADA) % 4 }; else o.parado = true;
        if (!v.ruta && v.en.debate) { o.y = v.en.y; o.reunido = true; }
        return o;
      });
    }
    return { paso: paso, vista: vista };
  }

  /* ---------- Bot strokes: shared by the map and the card avatar ---------- */
  function estaCorriendo(pose) { return !!(pose && pose.dir); }
  /* pose = null (idle), { brazos: [izq, der] } (typing) or { dir, fase } (running). Returns [x, y, w, h, color] on the 32x34 grid. */
  function trazosCuerpo(nombre, pose) {
    var modelo = modeloDe(nombre), mapa = SPRITES[modelo], tintas = tintasBot(nombre), out = [], est = modelo === 'estandar';
    var corre = estaCorriendo(pose), patas = est ? 30 : 31, bi = est ? 6 : 5, bd = est ? 24 : 25, f = corre ? pose.fase : 0;
    var sube = corre ? (f & 1 ? 3 : 2) : 0, lado = corre ? (pose.dir === 'der' ? 1 : (pose.dir === 'izq' ? -1 : 0)) : 0;
    var vaiven = corre ? [[-2, 1], [0, 0], [1, -2], [0, 0]][f] : ((pose && pose.brazos) || [0, 0]), x, y, c, dx, dy;
    if (corre) {
      var cerca = '#141926', lejos = '#3a465c', y0 = patas - sube, pata = function (px_, py, w, h, col) { out.push([px_, py, w, h, col]); };
      if (lado) {
        var espejo = function (px_, py, w, h, col) { pata(lado > 0 ? px_ : 32 - px_ - w, py, w, h, col); };
        if (f & 1) { espejo(10, y0, 5, 2, f === 1 ? lejos : cerca); espejo(14, y0, 5, 33 - y0, f === 1 ? cerca : lejos); }
        else {
          var del = f ? lejos : cerca, det = f ? cerca : lejos;
          espejo(9, y0, 5, 2, det); espejo(5, y0 + 1, 5, 3, det);
          espejo(18, y0, 5, 2, del); espejo(21, y0 + 1, 4, 2, del); espejo(22, 31, 6, 2, del);
        }
      } else {
        var li = est ? 10 : 9, ld = 18, an = est ? 4 : 5, largo = [[33 - y0, 2], [3, 3], [2, 33 - y0], [3, 3]][f];
        pata(li, y0, an, largo[0], cerca); pata(ld, y0, an, largo[1], cerca);
      }
    }
    for (y = 0; y < mapa.length; y++) for (x = 0; x < 32; x++) {
      c = tintas[mapa[y].charAt(x)];
      if (!c || (corre && y >= patas)) continue;
      dx = corre && y < 19 ? lado : 0; dy = -sube;
      if (y >= 20 && y <= 27) { if (x <= bi + 1) dy += vaiven[0]; else if (x >= bd) dy += vaiven[1]; }
      out.push([x + dx, y + dy, 1, 1, c]);
    }
    return out;
  }
  function trazosOjos(nombre, estado, id, t, pose) {
    var modelo = modeloDe(nombre), pal = colorOjos(modelo), forma = formaOjos(modelo), a = anclaOjos(modelo), modo = modoOjos(id, t, estado), out = [];
    var dx = modo === 'left' ? -2 : (modo === 'right' ? 2 : 0), dy = modo === 'up' ? -1 : 0, cabX = 0, cabY = 0;
    if (estaCorriendo(pose)) {
      if (modo !== 'blink') modo = 'center';
      dx = pose.dir === 'der' ? 2 : (pose.dir === 'izq' ? -2 : 0); dy = pose.dir === 'arr' ? -2 : (pose.dir === 'aba' ? 1 : 0);
      cabX = dx / 2; cabY = pose.fase & 1 ? -3 : -2;
    }
    var ojo = function (x, cerrado, color) {
      if (cerrado) { out.push([x + cabX, a.y + 1 + cabY, forma.w, 1, color]); return; }
      out.push([x + dx + cabX, a.y + dy + cabY, forma.w, forma.h, pal.ojo]);
      out.push([x + dx + cabX, a.y + dy + cabY, 1, 1, pal.brillo]);
    };
    var cerrados = modo === 'sleep' || modo === 'charge' || modo === 'blink', c = modo === 'sleep' ? '#8291af' : pal.tenue;
    ojo(a.izq, cerrados, c);
    ojo(a.der, cerrados || modo === 'wink', modo === 'wink' ? pal.ojo : c);
    return out;
  }

  /* ---------- Card avatar ---------- */
  var MODO_AVATAR = { trabaja: 'work', work: 'work', camina: 'run', run: 'run', reposo: 'charge', charge: 'charge', wait: 'wait', sleep: 'sleep' };
  var AVATAR = { w: 30, h: 36 };
  /* Paints one bot frame on `canvas`, at integer scale. `t` in seconds; without it, uses the clock. */
  function renderBotAvatar(canvas, botName, mode, t) {
    var estado = Object.prototype.hasOwnProperty.call(MODO_AVATAR, mode) ? MODO_AVATAR[mode] : null;
    if (!estado) throw new Error('Unknown avatar mode: ' + mode);
    if (t == null) t = Date.now() / 1000 % 100000;
    var c = canvas.getContext('2d'), s = Math.max(1, Math.floor(Math.min(canvas.width / AVATAR.w, canvas.height / AVATAR.h)));
    var x0 = Math.floor((canvas.width - AVATAR.w * s) / 2) - s, y0 = Math.floor((canvas.height - AVATAR.h * s) / 2) + s, sube = 0, pose = null, i;
    var pon = function (q) { c.fillStyle = q[4]; c.fillRect(x0 + q[0] * s, y0 + (q[1] + sube) * s, q[2] * s, q[3] * s); };
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (estado === 'run') pose = { dir: 'der', fase: Math.floor(t * VELOCIDAD / ZANCADA) % 4 };
    else if (estado === 'work') { i = Math.floor(t * 7) % 2; pose = { brazos: [i ? -1 : 0, i ? 0 : -1] }; }
    pon([7, 32, 18, 2, 'rgba(10, 14, 24, 0.35)']);
    if (estado === 'charge') pon([6, 33, 20, 1, Math.floor(t * 2) % 2 ? '#5cf0b0' : '#2f8f74']);
    if (estado === 'work') sube = Math.sin(t * 3.2) > 0.2 ? -1 : 0;
    if (estado === 'wait') sube = Math.sin(t * 1.6) > 0.4 ? -1 : 0;
    trazosCuerpo(botName, pose).forEach(pon);
    trazosOjos(botName, estado === 'run' ? 'work' : estado, botName, t, pose).forEach(pon);
    if (estado === 'sleep') for (i = 0; i < 2; i++) {
      var zx = 24 + i * 3, zy = 6 - i * 5 + (Math.floor(t * 2 + i) % 2);
      [[0, 0, 4, 1], [2, 1, 1, 1], [1, 2, 1, 1], [0, 3, 4, 1]].forEach(function (q) { pon([zx + q[0], zy + q[1], q[2], q[3], '#c9a0ff']); });
    }
    return { nombre: botName, modelo: modeloDe(botName), estado: estado, escala: s };
  }

  var PURO = { W: W, H: H, ZONAS: ZONAS, SALAS: SALAS, ESTADOS: ESTADOS, NOMBRE_ESTADO: NOMBRE_ESTADO, slug: slug, clave: clave, excluido: excluido,
    disponer: disponer, plano: plano, amueblar: amueblar, suenoEnCurso: suenoEnCurso, estadoDe: estadoDe, conHorario: conHorario, nombreEstado: nombreEstado, mapear: mapear, kpis: kpis,
    modeloDe: modeloDe, colorDe: colorDe, COLOR_BOT: COLOR_BOT, estadoMonitor: estadoMonitor,
    hashBot: hashBot, colorOjos: colorOjos, formaOjos: formaOjos, modoOjos: modoOjos, murosCristal: murosCristal, REJILLA_BOT: REJILLA_BOT,
    escalaInterna: escalaInterna, SPRITES: SPRITES, tintasBot: tintasBot, anclaOjos: anclaOjos, MUEBLES: MUEBLES, CRISTAL_ALTO: CRISTAL_ALTO,
    apoyoBot: apoyoBot, sentadoEnMesa: sentadoEnMesa, ordenarProfundidad: ordenarProfundidad, escena: escena,
    PANTALLAS: PANTALLAS, PANELES_COMUN: PANELES_COMUN, MONITOR: MONITOR, OBRAS: OBRAS, PROYECTOR: PROYECTOR, CONTORNO: CONTORNO,
    PANELES: PANELES, ABERTURAS: ABERTURAS, CARRILES: CARRILES, MIRADORES: MIRADORES, RADIO: RADIO, obstaculos: obstaculos, redPasillos: redPasillos,
    RECT_EXIT: RECT_EXIT, enPantallaCompleta: enPantallaCompleta, salidaEn: salidaEn, salirPantallaCompleta: salirPantallaCompleta,
    puestoDe: puestoDe, visitas: visitas, destinoFuera: destinoFuera, rutaEntre: rutaEntre, crearTrafico: crearTrafico, trazosCuerpo: trazosCuerpo, trazosOjos: trazosOjos,
    renderBotAvatar: renderBotAvatar, AVATAR: AVATAR, MESA_DEBATE: MESA_DEBATE, ASIENTOS_DEBATE: ASIENTOS_DEBATE, SUELO_DEV: SUELO_DEV, MESA_DEV: MESA_DEV, ASIENTOS_DEV: ASIENTOS_DEV, PASOS_DEV: PASOS_DEV, HUECOS_BORDE: HUECOS_BORDE, lineasRepos: lineasRepos, llevaPregunta: llevaPregunta, textoPregunta: textoPregunta, partirTexto: partirTexto, encajarTexto: encajarTexto, SIN_ROTULO: SIN_ROTULO, asientoDebate: asientoDebate, RONDA_NOTAS: RONDA_NOTAS, MESA_CONSEJO: MESA_CONSEJO, asientosConsejo: asientosConsejo, LIBRES_CONSEJO: LIBRES_CONSEJO,
    dentro: dentro, solapa: solapa, cajaEtiquetaSala: cajaEtiquetaSala, cajaEtiquetaBot: cajaEtiquetaBot };
  if (typeof module !== 'undefined' && module.exports) module.exports = PURO;
  if (typeof document === 'undefined') return;

  /* ---------- Drawing: pixel art 3/4, 1 world pixel = 1 grid pixel ---------- */
  var MUNDO_ESCALA = escalaInterna(window.devicePixelRatio || 1);
  var mundo = document.createElement('canvas');
  var lienzoMundo = mundo.getContext('2d', { alpha: false });
  var ctx = lienzoMundo;   // cached sheets change it while they are painted
  function nitidez(c) {
    c.imageSmoothingEnabled = false;
    if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'low';
  }
  function prepararMundo() {
    var escala = escalaInterna(window.devicePixelRatio || 1);
    var bw = W * escala, bh = H * escala;
    if (mundo.width !== bw || mundo.height !== bh) {
      mundo.width = bw;
      mundo.height = bh;
    }
    MUNDO_ESCALA = escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    nitidez(ctx);
  }
  prepararMundo();
  var noche = true;
  var cieloDinamico = Boolean(raiz.CieloLocal && typeof raiz.CieloLocal.dibujarCieloVentana === 'function');
  var PLANO = plano();
  var MUROS = murosCristal();
  var K_ = CONTORNO;

  function px(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }
  function marco(x, y, w, h, c, borde) {
    px(x - 1, y - 1, w + 2, h + 2, borde || K_);
    px(x, y, w, h, c);
  }
  /* Rectangle with 1 px clipped corners, like the bot helmets. */
  function redondo(x, y, w, h, c) {
    px(x + 1, y, w - 2, h, c);
    px(x, y + 1, w, h - 2, c);
  }
  function disco(cx, cy, r, c) {
    ctx.fillStyle = c;
    var rr = r | 0, y, span;
    for (y = -rr; y <= rr; y++) {
      span = Math.floor(Math.sqrt(rr * rr - y * y));
      ctx.fillRect((cx - span) | 0, (cy + y) | 0, span * 2 + 1, 1);
    }
  }
  function discoC(cx, cy, r, c) { disco(cx, cy, r + 1, K_); disco(cx, cy, r, c); }
  function textoMundo(txt, x, y, size, color, align) {
    ctx.font = "700 " + size + "px 'Noto Sans', sans-serif";
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(txt, x, y);
    ctx.textAlign = 'left';
  }
  function ruido(a, b) {
    var h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  /* Cached sheets: each piece of furniture is painted once at 1x and then only copied. */
  var laminas = new Map();
  function lamina(clave, w, h, fn) {
    var c = laminas.get(clave);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    var antes = ctx;
    ctx = c.getContext('2d');
    try { fn(); } finally { ctx = antes; }
    laminas.set(clave, c);
    return c;
  }
  /* Paints fn in local coordinates (0,0 = point x,y) inside the box [left, top, width, height]. */
  function estampa(clave, x, y, cajaLocal, fn) {
    var c = lamina(clave, cajaLocal[2], cajaLocal[3], function () {
      ctx.translate(-cajaLocal[0], -cajaLocal[1]);
      fn();
    });
    ctx.drawImage(c, Math.round(x) + cajaLocal[0], Math.round(y) + cajaLocal[1]);
  }

  var MAT = {
    roble: { top: '#d8a566', hi: '#f2cc92', veta: '#c18d50', canto: '#6f4526', front: '#a87042', lo: '#865430', side: '#70452a', madera: true },
    nogal: { top: '#8c5b3e', hi: '#b98259', veta: '#744a32', canto: '#331d15', front: '#623d2b', lo: '#4b2d20', side: '#3e251b', madera: true },
    claro: { top: '#ead0a0', hi: '#fbeac8', veta: '#d5b67f', canto: '#8f6d42', front: '#c9a56d', lo: '#a98653', side: '#8f6f45', madera: true },
    acero: { top: '#93abbe', hi: '#c6d8e4', veta: '#829aae', canto: '#3f5467', front: '#647d92', lo: '#4e6579', side: '#42576a' },
    grafito: { top: '#566378', hi: '#7f8ea6', veta: '#4b576b', canto: '#1f2633', front: '#3b465a', lo: '#2e3748', side: '#272f3e' },
    chapa: { top: '#b6c2cd', hi: '#e2eaf0', veta: '#a5b2be', canto: '#546270', front: '#8d9baa', lo: '#728190', side: '#5f6d7c' },
    oscuro: { top: '#3a465a', hi: '#5d6c84', veta: '#323d50', canto: '#10141e', front: '#262f40', lo: '#1c2331', side: '#1a202d' },
    carton: { top: '#d9b27c', hi: '#efd2a4', veta: '#c79f69', canto: '#7a5a34', front: '#b98f59', lo: '#9d7646', side: '#86633a' }
  };

  function sombra(x, y, w, h) { px(x, y, w, h, 'rgba(20, 25, 38, 0.26)'); }

  /* 3/4 volume: top face receding to the right, front and right side in shadow.
     (x, y) is the front-left corner on the floor; w includes the side. */
  function bloque(x, y, w, prof, alto, m, lado, sinSombra) {
    var L = lado == null ? 4 : lado, f = w - L, yt = y - alto - prof, r, c, sube, i, n;
    var desp = function (fila) { return prof > 1 ? Math.round(L * (prof - 1 - fila) / (prof - 1)) : 0; };
    if (!sinSombra) sombra(x + 3, y - prof + 3, w + 3, prof);
    for (r = 0; r < prof; r++) px(x + desp(r) - 1, yt + r - 1, f + 2, 3, K_);
    px(x - 1, y - alto - 1, f + 2, alto + 2, K_);
    for (c = 0; c < L; c++) {
      sube = Math.ceil((c + 0.5) * (prof - 1) / L);
      px(x + f + c - 1, y - alto - sube - 1, 3, alto + 2, K_);
    }
    for (r = 0; r < prof; r++) {
      px(x + desp(r), yt + r, f, 1, m.top);
      if (m.madera && r % 3 === 1) {
        for (i = ruido(r, w) % 9; i < f - 5; i += 13 + n % 9) {
          n = ruido(i + r * 17, w);
          px(x + desp(r) + i, yt + r, Math.min(5 + n % 7, f - i), 1, m.veta);
        }
      } else if (!m.madera && r > prof / 2) px(x + desp(r), yt + r, f, 1, m.veta);
      px(x + desp(r), yt + r, 1, 1, m.hi);
    }
    px(x + desp(0), yt, f, 1, m.hi);
    px(x, y - alto - 1, f, 1, m.hi);
    px(x, y - alto, f, alto, m.front);
    px(x, y - alto, f, 1, m.canto);
    px(x, y - 2, f, 2, m.lo);
    if (m.madera && alto > 7) {
      for (i = ruido(w, alto) % 11; i < f - 6; i += 17) px(x + i, y - alto + 3 + ruido(i, w) % Math.max(1, alto - 6), 6, 1, m.lo);
    }
    for (c = 0; c < L; c++) {
      sube = Math.ceil((c + 0.5) * (prof - 1) / L);
      px(x + f + c, y - alto - sube, 1, alto, m.side);
      px(x + f + c, y - alto - sube, 1, 1, m.canto);
    }
  }

  /* ---------- Floors ---------- */
  var SUELOS = {
    dir: { t: ['#b9c6d4', '#aebccc', '#bfccd9'], hi: '#c9d5e0', junta: '#a1b1c1', mota: '#a5b4c4' },
    horno: { t: ['#d6c9bb', '#ccbeae', '#dcd0c3'], hi: '#e4d9ce', junta: '#beae9c', mota: '#c0af9d' },
    taller: { t: ['#bccbdc', '#b1c1d4', '#c3d1e1'], hi: '#cedae7', junta: '#a3b5ca', mota: '#a7b9cd' },
    ruta: { t: ['#c3bdd2', '#b8b0c8', '#c9c4d8'], hi: '#d3cfdf', junta: '#ada5bf', mota: '#afa8c2' },
    casa: { t: ['#c5d1b9', '#bac7ac', '#ccd7c1'], hi: '#d5dfcc', junta: '#abb99c', mota: '#aebc9f' },
    ideas: { t: ['#c5d1b9', '#bac7ac', '#ccd7c1'], hi: '#d5dfcc', junta: '#abb99c', mota: '#aebc9f' },
    ops: { t: ['#bcc6cd', '#b1bcc3', '#c4cdd3'], hi: '#ced6dc', junta: '#a4b0b9', mota: '#a7b3bc' },
    dev: { t: ['#b7cfca', '#acc5bf', '#bfd6d1'], hi: '#c9ddd9', junta: '#9dbab4', mota: '#a1bdb7' },
    espacio_comun: { t: ['#e2d8c4', '#d8cdb7', '#e7dfcd'], hi: '#ede5d6', junta: '#ccc0a7', mota: '#cec2aa' },
    pasillo: { t: ['#ccd0d6', '#c6cad1', '#d1d5da'], hi: '#dadee2', junta: '#b7bdc5', mota: '#bcc2ca' },
    obra: { t: ['#98917f', '#8d8674', '#9f9887'], hi: '#a69f8f', junta: '#847d6c', mota: '#878070' }
  };
  function losas(x, y, w, h, s, tw, th) {
    var fila = 0, yy, xx, n, a, b, i;
    for (yy = y; yy < y + h; yy += th, fila++) {
      b = Math.min(th, y + h - yy);
      for (xx = x; xx < x + w; xx += tw) {
        var x0 = Math.max(x, xx);
        a = Math.min(xx + tw, x + w) - x0;
        if (a <= 0) continue;
        n = ruido(xx, yy);
        px(x0, yy, a, b, s.t[n % 7 === 0 ? 2 : (fila + Math.round((xx - x) / tw)) & 1]);
        px(x0, yy, a, 1, s.hi);
        px(x0, yy + b - 1, a, 1, s.junta);
        if (xx + tw <= x + w) px(xx + tw - 1, yy, 1, b, s.junta);
        for (i = 0; i < 2; i++) {
          n = ruido(n, i + 7);
          var mx = xx + 3 + n % (tw - 6), my = yy + 3 + (n >>> 8) % Math.max(1, th - 5);
          if (mx >= x && mx + 2 <= x + w && my < yy + b - 1) px(mx, my, 1 + (n >>> 5) % 2, 1, s.mota);
        }
      }
    }
  }
  function franjaPeligro(x, y, w, h) {
    var i, r;
    px(x, y, w, h, '#e8b923');
    for (i = -h; i < w; i += 14) for (r = 0; r < h; r++) {
      var a = Math.max(0, i + h - r), b = Math.min(w, i + h - r + 7);
      if (b > a) px(x + a, y + r, b - a, 1, '#20242f');
    }
    px(x, y - 1, w, 1, K_); px(x, y + h, w, 1, K_);
  }
  /* One side of a zone border: dark outline and, inside, two pixels of color. Next to each gap the color is finished with an outline. */
  function bordeZona(z, lado, color) {
    var hor = lado === 'sup' || lado === 'inf', ini = hor ? z.x : z.y, fin = ini + (hor ? z.w : z.h), lejos = lado === 'inf' || lado === 'der';
    var canto = lejos ? (hor ? z.y + z.h : z.x + z.w) - (color ? 3 : 1) : (hor ? z.y : z.x) + (color ? 1 : 0), grueso = color ? 2 : 1;
    restarHuecos(ini, fin, HUECOS_BORDE.filter(function (h) { return h.zona === z.id && h.lado === lado; })).forEach(function (t) {
      var a = color ? t.a + 1 : t.a, b = color ? t.b - 1 : t.b;
      if (hor) px(a, canto, b - a, grueso, color ? z.color : K_); else px(canto, a, grueso, b - a, color ? z.color : K_);
      if (color) [[t.a, ini], [t.b, fin]].forEach(function (e, i) { if (e[0] !== e[1]) { if (hor) px(e[0] - i, canto, 1, 2, K_); else px(canto, e[0] - i, 2, 1, K_); } });
    });
  }
  function sueloZona(z) {
    var s = z.id === 'qui' ? SUELOS.obra : SUELOS[z.id];
    if (!s) throw new Error('Zone has no floor');
    losas(z.x, z.y, z.w, z.h, s, z.abierta ? 34 : 24, z.abierta ? 24 : 17);
    var lados = ['sup', 'inf', 'izq', 'der'];
    lados.forEach(function (l) { bordeZona(z, l, false); });
    lados.forEach(function (l) { bordeZona(z, l, true); });
    restarHuecos(z.x + 3, z.x + z.w - 3, HUECOS_BORDE.filter(function (h) { return h.zona === z.id && h.lado === 'sup'; })).forEach(function (t) { px(t.a, z.y + 3, t.b - t.a, 1, 'rgba(255,255,255,0.35)'); });
    if (z.id === 'qui') franjaPeligro(z.x + 5, z.y + z.h - 13, z.w - 10, 7);
  }
  function sueloObras() {
    var o = OBRAS, i, n;
    losas(o.x, o.y, o.w, o.h, { t: ['#8b919a', '#858b95', '#9197a0'], hi: '#9ea4ac', junta: '#6c727d', mota: '#777d88' }, 34, 20);
    /* lifted tiles and rubble */
    var foso = [[108, 150, 34], [104, 154, 62], [104, 160, 68], [100, 166, 72], [106, 172, 66], [106, 178, 60], [114, 184, 44]];
    foso.forEach(function (f) { px(o.x + f[0] - 1, o.y + f[1] - 1, f[2] + 2, 8, K_); });
    foso.forEach(function (f, k) { px(o.x + f[0], o.y + f[1], f[2], 6, k < 2 ? '#3f382f' : '#5f5546'); });
    for (i = 0; i < 40; i++) { n = ruido(i, 91); px(o.x + 110 + n % 52, o.y + 163 + (n >>> 8) % 20, 2 + n % 3, 1, n & 4 ? '#7d7260' : '#4a4236'); }
    [[92, 176], [160, 144], [172, 184], [98, 146]].forEach(function (p) { marco(o.x + p[0], o.y + p[1], 9, 6, '#9ea4ac'); px(o.x + p[0], o.y + p[1], 9, 1, '#c3c8ce'); px(o.x + p[0], o.y + p[1] + 5, 9, 1, '#6c727d'); });
    for (i = 0; i < 26; i++) { n = ruido(i, 17); px(o.x + 16 + n % 180, o.y + 48 + (n >>> 9) % 150, 2, 1, n & 4 ? '#b0b5bc' : '#666c76'); }
    franjaPeligro(o.x + 1, o.y + 1, o.w - 2, 6);
    franjaPeligro(o.x + 1, o.y + o.h - 7, o.w - 2, 6);
    for (i = 8; i < o.h - 12; i += 12) {
      px(o.x + 1, o.y + i, 5, 6, '#e8b923'); px(o.x + 1, o.y + i + 6, 5, 6, '#20242f');
      px(o.x + o.w - 6, o.y + i, 5, 6, '#e8b923'); px(o.x + o.w - 6, o.y + i + 6, 5, 6, '#20242f');
    }
  }
  /* Clear passage under each gap: the floor stays clean up to the corridor and only lightens a little. */
  function umbrales() {
    ABERTURAS.forEach(function (h) {
      var z = zonaPorId(h.zona), s = h.zona === 'horno' ? SUELOS.obra : SUELOS[h.zona], n = h.b - h.a - 4;
      if (h.ori === 'h') {
        var borde = h.fuera < 0 ? z.y : z.y + z.h, y0 = Math.min(borde, h.pos) - 2, y1 = Math.max(borde, h.pos) + 2;
        px(h.a + 2, h.fuera < 0 ? borde : borde - (h.zona === 'horno' ? 15 : 4), n, h.zona === 'horno' && h.fuera > 0 ? 15 : 4, s.t[0]);
        px(h.a + 2, y0, n, y1 - y0, 'rgba(255, 255, 255, 0.30)');
      } else {
        px(z.x + z.w - 4, h.a + 4, 4, n - 4, s.t[0]);
        px(h.pos - 2, h.a + 4, z.x + z.w - h.pos + 4, n - 4, 'rgba(255, 255, 255, 0.30)');
      }
    });
  }
  function sombrasMuros() {
    MUROS.forEach(function (m) {
      if (m.ori === 'h') {
        px(m.a, m.pos + 1, m.b - m.a, 3, 'rgba(20, 28, 48, 0.20)');
        px(m.a + 2, m.pos + 4, m.b - m.a, 4, 'rgba(20, 28, 48, 0.10)');
      } else {
        px(m.pos + 2, m.a, 3, m.b - m.a, 'rgba(20, 28, 48, 0.20)');
        px(m.pos + 5, m.a, 4, m.b - m.a, 'rgba(20, 28, 48, 0.10)');
      }
    });
  }

  /* ---------- Window ---------- */
  var ESTRELLAS = [40, 22, 90, 48, 140, 18, 250, 40, 340, 20, 510, 46, 600, 24, 690, 42, 820, 18, 910, 36, 1040, 22, 1160, 44, 1280, 20, 1390, 38, 1510, 24, 1620, 46, 1760, 18, 1860, 40, 1980, 22, 2060, 48, 2200, 20, 2320, 36];
  var EDIFICIOS = [
    [18, 42, 34], [64, 58, 28], [108, 48, 42], [168, 62, 26], [210, 36, 36],
    [262, 52, 30], [310, 64, 44], [372, 40, 24], [414, 56, 38], [470, 34, 32],
    [520, 60, 28], [566, 46, 40], [624, 66, 26], [668, 38, 34], [720, 54, 30],
    [768, 62, 42], [828, 40, 28], [874, 58, 36], [928, 32, 30], [976, 50, 44],
    [1038, 64, 26], [1082, 44, 38], [1138, 56, 32], [1188, 36, 28], [1234, 60, 40],
    [1292, 48, 30], [1340, 64, 36], [1394, 38, 26], [1438, 54, 42], [1498, 44, 28],
    [1544, 66, 34], [1596, 34, 30], [1644, 58, 40], [1702, 42, 26], [1746, 62, 36],
    [1800, 50, 32], [1850, 32, 28], [1896, 64, 42], [1956, 46, 30], [2004, 56, 36],
    [2058, 38, 28], [2104, 60, 40], [2162, 48, 26], [2206, 64, 34], [2258, 40, 30],
    [2306, 54, 38], [2360, 44, 28]
  ];
  function nube(x, y) {
    var a = noche ? '#4a4a78' : '#dcebf6', b = noche ? '#6a68a0' : '#ffffff';
    px(x + 2, y + 8, 48, 6, a); px(x, y + 10, 54, 3, a);
    px(x + 10, y + 2, 20, 8, b); px(x + 14, y, 12, 3, b); px(x + 26, y + 5, 18, 5, b); px(x + 4, y + 7, 42, 3, b);
  }
  function cieloYVentanal() {
    var y, x, i, k, wx, wy;
    var bandas = noche ? ['#171a3c', '#1b1e45', '#21244f', '#292a5a', '#333064', '#40376d', '#4f4075']
      : ['#69b0e2', '#7abbe7', '#8cc6eb', '#9ed0ee', '#b0daf1', '#c3e4f3', '#d6edf5'];
    var paso = Math.ceil(VENTANA_H / bandas.length);
    for (i = 0; i < bandas.length; i++) {
      px(0, i * paso, W, paso, bandas[i]);
      if (i) for (x = (i & 1) * 2; x < W; x += 4) { px(x, i * paso, 2, 1, bandas[i - 1]); px(x + 2, i * paso - 1, 2, 1, bandas[i]); }
    }
    if (noche) for (i = 0; i < ESTRELLAS.length; i += 2) {
      px(ESTRELLAS[i], ESTRELLAS[i + 1], 2, 2, '#f4f0ff');
      px(ESTRELLAS[i] + 18, ESTRELLAS[i + 1] + 10, 1, 1, '#c8c0e8');
      px(ESTRELLAS[i] + 41, ESTRELLAS[i + 1] - 4, 1, 1, '#9a96cc');
    }
    [[160, 28], [430, 36], [760, 24], [1100, 40], [1480, 32], [1880, 26]].forEach(function (n) { nube(n[0], n[1]); });
    disco(2140, 36, 15, noche ? '#4c477c' : '#fff0b8');
    disco(2140, 36, 12, noche ? '#f3e8b8' : '#ffdf7a');
    if (noche) { px(2135, 31, 3, 3, '#d8cb94'); px(2143, 38, 4, 3, '#d8cb94'); px(2139, 43, 2, 2, '#d8cb94'); }
    ventanalEncima();
  }
  /* Building skyline, metal frames, clock, and EXIT sign: what sits in front of the sky.
     With the dynamic sky of the configured city it is painted again on every frame, on top of the sky. */
  function ventanalEncima() {
    var x, i, k, wx, wy;
    /* distant skyline */
    for (i = 0; i < EDIFICIOS.length; i++) {
      x = EDIFICIOS[i][0] - 22; k = 34 + ruido(i, 3) % 42;
      px(x, VENTANA_H - k, 34 + ruido(i, 5) % 18, k, noche ? '#2c2c58' : '#a9c6dc');
    }
    for (i = 0; i < EDIFICIOS.length; i++) {
      x = EDIFICIOS[i][0];
      var bw = EDIFICIOS[i][2], bh = Math.round(EDIFICIOS[i][1] * 0.95), ty = VENTANA_H - 10 - bh;
      var cuerpo = noche ? ['#1b2140', '#20264a', '#181d38'][i % 3] : ['#6f8aa6', '#7d97b1', '#64809c'][i % 3];
      px(x - 1, ty - 1, bw + 2, bh + 12, noche ? '#0f1328' : '#435a74');
      px(x, ty, bw, bh + 12, cuerpo);
      px(x, ty, bw, 2, noche ? '#3a4270' : '#a3bad0');
      px(x + bw - 5, ty + 2, 5, bh + 10, noche ? '#141930' : '#597491');
      if (i % 3 === 0) { px(x + (bw >> 1), ty - 9, 1, 8, noche ? '#3a4270' : '#435a74'); px(x + (bw >> 1), ty - 10, 1, 2, '#ff5a5a'); }
      if (i % 4 === 1) { px(x + 4, ty - 5, 9, 5, noche ? '#0f1328' : '#435a74'); px(x + 5, ty - 4, 7, 4, cuerpo); }
      for (wy = ty + 6; wy < VENTANA_H - 12; wy += 7) for (wx = x + 4; wx < x + bw - 8; wx += 6) {
        k = ruido(wx, wy) % 11;
        px(wx, wy, 3, 4, noche ? (k < 3 ? '#ffd978' : (k === 4 ? '#7ec8ff' : (k === 6 ? '#e090c0' : '#262d54'))) : (k < 4 ? '#dcedf8' : '#4d6884'));
      }
    }
    /* metal frames */
    px(0, 0, W, 9, '#2a3345'); px(0, 1, W, 2, '#5b6a82'); px(0, 9, W, 2, K_);
    for (i = 0; i <= 16; i++) {
      x = Math.min(W - 8, Math.round(i * (W / 16)));
      px(x - 1, 9, 9, VENTANA_H - 16, K_);
      px(x, 9, 7, VENTANA_H - 16, '#3a465c'); px(x + 1, 9, 2, VENTANA_H - 16, '#6d7e98'); px(x + 5, 9, 2, VENTANA_H - 16, '#29334a');
      if (i < 16) {
        for (k = 0; k < 46; k++) {
          px(x + 60 - (k >> 1), 22 + k * 2, 9, 2, 'rgba(255,255,255,0.07)');
          px(x + 74 - (k >> 1), 22 + k * 2, 3, 2, 'rgba(255,255,255,0.09)');
        }
      }
    }
    px(0, VENTANA_H - 9, W, 12, K_);
    px(0, VENTANA_H - 8, W, 5, '#8896a8'); px(0, VENTANA_H - 8, W, 1, '#c5d0db'); px(0, VENTANA_H - 3, W, 5, '#4c5a6e');
    /* clock and exit sign */
    discoC(1200, 32, 20, '#3a465c'); disco(1200, 32, 17, '#f6f3ea'); disco(1200, 34, 15, '#e6e1d4'); disco(1200, 32, 15, '#f6f3ea');
    for (i = 0; i < 12; i++) px(1200 + Math.round(Math.cos(i * Math.PI / 6) * 13), 32 + Math.round(Math.sin(i * Math.PI / 6) * 13), i % 3 ? 1 : 2, i % 3 ? 1 : 2, K_);
    var reloj = raiz.MCLuz ? raiz.MCLuz.hora().split(':') : [new Date().getHours(), new Date().getMinutes()];
    var minutos = Number(reloj[1]), horas = Number(reloj[0]) % 12 + minutos / 60;
    [[horas / 12, 7, 2], [minutos / 60, 11, 1]].forEach(function (aguja) {
      for (var paso = 0; paso <= aguja[1]; paso++) px(1200 + Math.round(Math.sin(aguja[0] * 2 * Math.PI) * paso), 32 - Math.round(Math.cos(aguja[0] * 2 * Math.PI) * paso), aguja[2], aguja[2], K_);
    });
    marco(2272, 18, 80, 24, '#c22f36'); px(2272, 18, 80, 2, '#f0656a'); px(2272, 39, 80, 3, '#8b1e28');
  }
  function rotulosVentanal(t) {
    textoMundo('EXIT', 2312, 20, 14, '#fff4f0', 'center');
    var ang = (t * 0.15) % (Math.PI * 2), i;
    for (i = 2; i < 13; i++) px(1200 + Math.round(Math.cos(ang) * i), 32 + Math.round(Math.sin(ang) * i), 1, 1, '#d23a3a');
  }
  /* Light coming through the window: stepped bands that fade with distance. */
  function haces() {
    var i, y, f, x, tope = 620;
    for (i = 0; i < 16; i++) {
      x = Math.round(i * (W / 16)) + 12;
      for (y = VENTANA_H + 6; y < tope; y += 4) {
        f = 1 - (y - VENTANA_H) / (tope - VENTANA_H);
        px(x + ((y - VENTANA_H) >> 2), y, 64, 4, noche ? 'rgba(150, 170, 255, ' + (0.08 * f).toFixed(3) + ')' : 'rgba(255, 244, 205, ' + (0.30 * f).toFixed(3) + ')');
      }
    }
  }
  function pintarFondo() {
    px(0, 0, W, H, '#2a3345');
    cieloYVentanal();
    losas(0, VENTANA_H + 3, W, H - VENTANA_H - 3, SUELOS.pasillo, 40, 22);
    ZONAS.forEach(sueloZona);
    haces();
    sueloObras();
    umbrales();
    sombrasMuros();
  }

  /* ---------- Glass walls: a single thin pane with a metal frame ---------- */
  function cristalH(m) {
    var w = m.b - m.a, A = m.alto;
    estampa('ch' + w + '|' + A, m.a, m.pos, [-2, -A - 2, w + 5, A + 5], function () {
      var i, r;
      px(0, -A + 2, w, A - 3, 'rgba(112, 156, 190, 0.19)');
      px(0, -A + 2, w, 5, 'rgba(214, 238, 250, 0.18)');
      px(0, -8, w, 7, 'rgba(60, 96, 132, 0.12)');
      for (i = 16; i < w - 34; i += 84) for (r = 0; r < A - 7; r++) {
        px(i + (A >> 1) - (r >> 1), -A + 4 + r, 7, 1, 'rgba(240, 250, 255, 0.15)');
        px(i + (A >> 1) + 10 - (r >> 1), -A + 4 + r, 2, 1, 'rgba(240, 250, 255, 0.20)');
      }
      /* joints between panes: a light line, with no post that covers anyone */
      var n = Math.max(1, Math.round(w / 100));
      for (i = 1; i < n; i++) px(Math.round(i * w / n), -A + 2, 1, A - 3, 'rgba(228, 244, 252, 0.34)');
      px(-1, -A - 1, w + 2, 3, K_); px(0, -A, w, 1, '#c9d7e2');
      px(-1, -2, w + 2, 3, K_); px(0, -1, w, 1, '#8fa1b3');
      [0, w - 1].forEach(function (x) { px(x - 1, -A - 1, 3, A + 2, K_); px(x, -A, 1, A, '#c9d7e2'); });
    });
  }
  /* Edge view: light profile, pane, and outline, from the high back rail to the front floor. */
  function cristalV(m) {
    var h = m.b - m.a, A = m.alto;
    estampa('cv' + h + '|' + A, m.pos, m.a, [-4, -A - 3, 9, h + A + 6], function () {
      px(-2, -A - 1, 4, h + A + 2, K_);
      px(-1, -A, 1, h + A, '#dbe6ee'); px(0, -A, 1, h + A, '#86a5bb');
      for (var y = -A + 10; y < h - 8; y += 26) px(0, y, 1, 9, '#d3ebf7');
    });
  }

  /* ---------- Themed furniture ---------- */
  function contenidoPizarra(v, w, h) {
    var i, j;
    var azul = '#2f6fb0', verde = '#2f9a5c', rojo = '#d8434e', gris = '#8493a3';
    switch (v) {
      case 'lineas':
        for (i = 0; i < 4; i++) px(3, 3 + i * 4, [18, 28, 14, 24][i], 1, i === 2 ? rojo : azul);
        px(w - 17, 3, 13, 10, '#dbe7f0'); px(w - 15, 9, 2, 4, azul); px(w - 12, 6, 2, 7, verde); px(w - 9, 4, 2, 9, azul);
        break;
      case 'kanban':
        for (i = 0; i < 3; i++) {
          var cw = Math.floor((w - 4) / 3), cx = 2 + i * cw;
          px(cx, 2, cw - 1, h - 4, '#dfe6ee'); px(cx, 2, cw - 1, 2, [rojo, '#e0a020', verde][i]);
          for (j = 0; j < 3 - i; j++) { px(cx + 2, 6 + j * 4, cw - 5, 3, ['#ffd45c', '#7ad4ea', '#f79ab0'][(i + j) % 3]); px(cx + 3, 7 + j * 4, 5, 1, '#6b5a34'); }
        }
        break;
      case 'postit':
        for (i = 0; i < Math.floor((w - 4) / 10); i++) for (j = 0; j < 2; j++) {
          px(3 + i * 10, 2 + j * 8, 8, 6, ['#ffd45c', '#7ad4ea', '#8fdc9a', '#f79ab0'][(i + j * 3) % 4]);
          px(3 + i * 10, 7 + j * 8, 8, 1, 'rgba(20,25,38,0.25)'); px(5 + i * 10, 4 + j * 8, 4, 1, '#4a4f5c');
        }
        break;
      case 'consejo':
        for (i = 0; i < 4; i++) px(5, 4 + i * 4, [46, 34, 52, 26][i], 1, [azul, gris, azul, verde][i]);
        px(70, 3, 54, 14, '#e2ebf2'); for (i = 0; i < 9; i++) px(73 + i * 6, 15 - [3, 5, 4, 7, 6, 9, 8, 10, 11][i], 4, [3, 5, 4, 7, 6, 9, 8, 10, 11][i], i % 2 ? verde : azul);
        discoC(146, 10, 6, '#ffd45c'); px(146, 4, 6, 6, rojo); px(146, 10, 1, 1, K_);
        for (i = 0; i < 4; i++) { px(162, 4 + i * 4, 3, 2, i < 3 ? verde : gris); px(167, 4 + i * 4, [22, 16, 24, 14][i], 1, gris); }
        break;
      case 'barras':
        px(3, h - 4, w - 6, 1, gris); for (i = 0; i < 6; i++) px(4 + i * 5, h - 4 - (3 + i * 2 - (i === 3 ? 3 : 0)), 3, 3 + i * 2 - (i === 3 ? 3 : 0), i === 5 ? verde : azul);
        break;
      case 'grafico':
        px(3, h - 4, w - 6, 1, gris); px(3, 3, 1, h - 7, gris);
        for (i = 0; i < w - 10; i++) px(5 + i, h - 6 - Math.round(i * 0.22 + Math.sin(i * 0.7) * 2), 1, 2, rojo);
        break;
      case 'bocetos':
        for (i = 0; i < 3; i++) { px(4 + i * 21, 3, 18, 12, '#cfdbe6'); px(4 + i * 21, 3, 18, 3, azul); px(6 + i * 21, 8, 6, 5, '#ffffff'); px(14 + i * 21, 8, 6, 1, gris); px(14 + i * 21, 10, 5, 1, gris); }
        break;
      case 'web':
        px(4, 3, 30, 13, '#23304a'); px(4, 3, 30, 3, '#4d6a92'); px(5, 4, 1, 1, rojo); px(7, 4, 1, 1, '#ffd45c'); px(9, 4, 1, 1, verde);
        for (i = 0; i < 6; i++) px(15 - i, 8 + i, 1 + i * 2, 1, ['#8fd8ff', '#6cbcf0', '#4fa0dc'][i % 3]);
        px(24, 9, 7, 1, '#d8e6f2'); px(24, 11, 5, 1, '#d8e6f2');
        for (i = 0; i < 4; i++) px(39, 4 + i * 3, [24, 18, 22, 12][i], 1, azul);
        break;
      case 'plano':
        for (i = 4; i < w - 2; i += 6) px(i, 2, 1, h - 4, '#3f78b4'); for (i = 4; i < h - 2; i += 5) px(2, i, w - 4, 1, '#3f78b4');
        px(10, 4, 30, 1, '#ffffff'); px(10, 14, 30, 1, '#ffffff'); px(10, 4, 1, 11, '#ffffff'); px(39, 4, 1, 11, '#ffffff'); px(24, 4, 1, 6, '#ffffff'); px(46, 6, 16, 1, '#ffffff'); px(46, 9, 12, 1, '#ffffff');
        break;
      case 'ruta':
        px(2, 2, w - 4, h - 4, '#cfe3cf'); px(2, 9, w - 4, 2, '#ffffff'); px(20, 2, 2, h - 4, '#ffffff'); px(38, 8, 2, h - 10, '#ffffff');
        for (i = 0; i < 10; i++) px(6 + i * 4, 13 - Math.round(i * 0.8), 2, 1, rojo);
        px(5, 11, 3, 3, verde); px(43, 3, 3, 4, rojo); px(44, 7, 1, 2, rojo);
        break;
      case 'checklist':
        for (i = 0; i < 3; i++) { px(4, 3 + i * 5, 3, 3, K_); px(5, 4 + i * 5, 2, 1, verde); px(9, 4 + i * 5, [14, 11, 13][i], 1, gris); px(26, 3 + i * 5, 3, 3, K_); if (i < 2) px(27, 4 + i * 5, 2, 1, verde); px(31, 4 + i * 5, [12, 9, 10][i], 1, gris); }
        break;
      case 'pendiente':
        for (i = 0; i < 3; i++) { px(4, 3 + i * 5, 3, 3, rojo); px(9, 4 + i * 5, [22, 16, 19][i], 1, gris); }
        px(w - 14, 4, 9, 9, '#ffd45c'); px(w - 12, 6, 5, 1, '#6b5a34'); px(w - 12, 8, 4, 1, '#6b5a34');
        break;
      case 'cartel1':
        px(2, 2, w - 4, h - 4, '#ffcf5c'); disco(12, 9, 5, '#f07a3c'); disco(12, 9, 2, '#fff2c4'); px(20, 5, 12, 2, K_); px(20, 9, 9, 1, K_); px(20, 12, 11, 1, K_);
        break;
      case 'cartel2':
        px(2, 2, w - 4, h - 4, '#8b7ae8'); for (i = 0; i < 5; i++) px(5 + i * 4, 14 - i * 2, 3, 2 + i * 2, '#ffffff'); px(27, 4, 6, 1, '#ffffff'); px(29, 6, 4, 1, '#ffffff');
        break;
      case 'alerta':
        for (i = 0; i < 3; i++) { px(4 + i * 9, 4, 6, 6, '#5a4410'); px(5 + i * 9, 5, 4, 4, '#ffd23c'); px(5 + i * 9, 5, 2, 1, '#fff6c8'); }
        px(32, 4, 9, 1, '#9fb4cc'); px(32, 7, 7, 1, '#9fb4cc'); px(32, 10, 8, 1, '#ff6a6a');
        break;
      case 'mapa':
        px(2, 2, w - 4, h - 4, '#bfd8e8'); px(6, 4, 14, 6, '#6fae7c'); px(12, 9, 8, 5, '#6fae7c'); px(28, 3, 14, 8, '#6fae7c'); px(33, 10, 6, 4, '#6fae7c'); px(15, 5, 2, 3, rojo); px(34, 6, 2, 3, rojo);
        break;
      default:
        throw new Error('Board has no drawing: ' + v);
    }
  }
  var FONDO_PIZARRA = { plano: '#28609c', alerta: '#1d2738' };
  /* Board with legs: origin at the top-left corner. */
  function pizarra(d) {
    var alto = d.suelo - d.y;
    estampa('pz' + d.v + d.w, d.x, d.y, [-3, -3, d.w + 12, alto + 6], function () {
      sombra(3, alto - 3, d.w + 3, 4);
      [4, d.w - 7].forEach(function (x) { px(x - 1, d.h, 5, alto - d.h, K_); px(x, d.h, 2, alto - d.h - 1, '#9fb0bd'); px(x + 2, d.h, 1, alto - d.h - 1, '#5f7083'); px(x - 2, alto - 2, 7, 3, K_); px(x - 1, alto - 1, 5, 1, '#5f7083'); });
      px(-1, -1, d.w + 5, d.h + 2, K_);
      px(d.w, 1, 3, d.h - 1, '#5f7083'); px(d.w, 0, 3, 1, '#9fb0bd');
      px(0, 0, d.w, d.h, '#c3d0d9'); px(0, 0, d.w, 1, '#eef5f9'); px(0, d.h - 1, d.w, 1, '#7e90a2');
      px(1, 1, d.w - 2, d.h - 2, FONDO_PIZARRA[d.v] || '#f8fafc');
      contenidoPizarra(d.v, d.w, d.h);
      px(6, d.h - 1, d.w - 12, 2, K_); px(7, d.h - 1, d.w - 14, 1, '#dbe6ee');
    });
  }
  function rack(d, t) {
    var fase = Math.floor(t * 3 + ruido(d.x, 1) % 7) % 4;
    estampa('rack' + fase, d.x, d.suelo, [-3, -52, 36, 56], function () {
      var i, j;
      bloque(0, 0, 25, 6, 41, MAT.oscuro, 4);
      px(2, -39, 17, 36, K_);
      for (i = 0; i < 6; i++) {
        var y = -38 + i * 6;
        px(3, y, 15, 5, '#3b485e'); px(3, y, 15, 1, '#63738e'); px(3, y + 4, 15, 1, '#273143');
        for (j = 0; j < 3; j++) px(4 + j * 2, y + 2, 1, 2, K_);
        px(12, y + 2, 1, 1, (i + fase) % 3 ? '#3dcc6e' : '#1f5a38');
        px(14, y + 2, 1, 1, (i * 2 + fase) % 4 ? '#38bdf8' : '#1c4a66');
        px(16, y + 2, 1, 1, (i + fase) % 5 === 0 ? '#ffb03c' : '#574220');
      }
    });
  }
  function estanteria(d) {
    estampa('est' + ruido(d.x, d.y) % 3, d.x, d.suelo, [-3, -38, 30, 42], function () {
      var cols = ['#d8434e', '#2f6fb0', '#e8b93c', '#2f9a5c', '#8b5cc6', '#e07a3c'], s = ruido(d.x, d.y) % 3, i, j, h, n;
      bloque(0, 0, 21, 5, 29, MAT.roble, 3);
      px(1, -27, 16, 25, '#4b2d20');
      for (i = 0; i < 3; i++) {
        for (j = 0; j < 5; j++) { n = ruido(i * 7 + j, s); h = 5 + n % 2; px(2 + j * 3, -20 + i * 8 - h, 3, h, K_); px(2 + j * 3, -20 + i * 8 - h, 2, h, cols[n % 6]); px(2 + j * 3, -19 + i * 8 - h, 2, 1, '#f8e8c8'); }
        px(1, -20 + i * 8, 16, 1, '#e0b070'); px(1, -19 + i * 8, 16, 1, '#70452a');
      }
    });
  }
  function planta(d) {
    estampa('planta', d.x, d.suelo, [-6, -38, 38, 42], function () {
      sombra(4, -4, 20, 5);
      px(3, -14, 16, 3, K_); px(4, -12, 14, 12, K_); px(5, -12, 12, 11, '#c86a3c'); px(4, -13, 14, 2, '#e88e5a'); px(14, -11, 3, 10, '#96482a'); px(6, -11, 2, 9, '#e08250'); 
      var hojas = [[11, -24, 7], [4, -20, 5], [18, -21, 5], [8, -29, 5], [15, -29, 5]];
      hojas.forEach(function (p) { disco(p[0], p[1], p[2] + 1, K_); });
      hojas.forEach(function (p) { disco(p[0], p[1], p[2], '#2f8a48'); });
      hojas.forEach(function (p) { disco(p[0] - 1, p[1] - 1, p[2] - 2, '#48ab5e'); px(p[0] - 2, p[1] - 3, 2, 1, '#8fdc8a'); px(p[0] + 2, p[1] + 2, 2, 1, '#1f6236'); });
      [[6, -24], [16, -25], [12, -18], [20, -19]].forEach(function (p) { px(p[0], p[1], 2, 2, '#f07a96'); px(p[0], p[1], 1, 1, '#ffc0cc'); });
    });
  }
  function archivador(d) {
    estampa('archivador', d.x, d.suelo, [-3, -38, 48, 42], function () {
      var i, j;
      bloque(0, 0, 38, 7, 26, MAT.chapa, 4);
      for (j = 0; j < 2; j++) for (i = 0; i < 3; i++) {
        px(1 + j * 17, -24 + i * 8, 15, 7, K_); px(2 + j * 17, -23 + i * 8, 13, 5, '#a9b7c4'); px(2 + j * 17, -23 + i * 8, 13, 1, '#d4dfe7');
        px(6 + j * 17, -21 + i * 8, 5, 1, K_); px(3 + j * 17, -21 + i * 8, 2, 2, ['#f8fafc', '#ffd45c', '#8fd0ff'][(i + j) % 3]);
      }
    });
  }
  function cajaFuerte(d) {
    estampa('fuerte', d.x, d.suelo, [-3, -32, 34, 36], function () {
      bloque(0, 0, 25, 6, 20, MAT.acero, 4);
      px(2, -18, 17, 15, K_); px(3, -17, 15, 13, '#7e96aa'); px(3, -17, 15, 1, '#b7cbd9');
      discoC(10, -11, 3, '#dbe6ee'); px(10, -13, 1, 3, K_); px(15, -13, 2, 5, '#ffd45c'); px(6, -29, 8, 3, '#2f9a5c'); px(6, -29, 8, 1, '#7ee0a0');
    });
  }
  function credencia(d) {
    estampa('credencia', d.x, d.suelo, [-3, -26, 40, 30], function () {
      bloque(0, 0, 31, 6, 12, MAT.nogal, 4);
      px(2, -10, 11, 8, K_); px(3, -9, 9, 6, '#7a4e36'); px(14, -10, 11, 8, K_); px(15, -9, 9, 6, '#7a4e36'); px(10, -7, 1, 2, '#ffd84d'); px(16, -7, 1, 2, '#ffd84d');
      marco(5, -22, 8, 6, '#f4efe4'); px(6, -20, 5, 1, '#8493a3'); marco(18, -23, 4, 7, '#7ad4ea'); px(18, -23, 1, 7, '#d8f4ff');
    });
  }
  function sillaVisita(d) {
    estampa('visita', d.x, d.suelo, [-3, -26, 26, 30], function () {
      sombra(2, -5, 18, 6);
      px(0, -4, 4, 5, K_); px(13, -4, 4, 5, K_);
      px(-1, -21, 18, 13, K_); redondo(0, -20, 16, 12, '#2f6fb0'); px(1, -20, 14, 1, '#7ab4ea'); px(13, -18, 3, 9, '#22507f');
      px(-1, -10, 19, 7, K_); px(0, -9, 16, 4, '#4a8fd0'); px(0, -9, 16, 1, '#8cc4f0'); px(0, -5, 16, 1, '#22507f');
    });
  }
  function tripode(d) {
    estampa('tripode', d.x, d.suelo, [-3, -34, 30, 38], function () {
      sombra(2, -3, 18, 4);
      var i;
      for (i = 0; i < 14; i++) { px(8 - (i >> 1), -15 + i, 3, 1, K_); px(10 + (i >> 1), -15 + i, 3, 1, K_); }
      px(9, -16, 3, 16, K_); px(10, -15, 1, 14, '#8496a8');
      marco(3, -28, 15, 11, '#3b485e'); px(3, -28, 15, 2, '#63738e'); discoC(9, -22, 3, '#6cbcf0'); px(8, -24, 2, 1, '#ffffff'); px(15, -26, 2, 2, '#ff4d5a'); marco(6, -32, 7, 3, '#566378');
    });
  }
  function aroLuz(d) {
    estampa('aro', d.x, d.suelo, [-4, -36, 32, 40], function () {
      sombra(3, -3, 16, 4);
      px(8, -14, 4, 14, K_); px(9, -14, 2, 13, '#8496a8'); px(3, -2, 14, 3, K_); px(4, -1, 12, 1, '#8496a8');
      disco(10, -22, 10, K_); disco(10, -22, 9, '#fff6d8'); disco(10, -22, 8, '#ffe9a8'); disco(10, -22, 6, K_); disco(10, -22, 5, '#566378');
      px(8, -26, 5, 9, K_); px(9, -25, 3, 7, '#7ad4ea');
    });
  }
  function mesita(d) {
    estampa('mesita', d.x, d.suelo, [-5, -24, 50, 30], function () {
      sombra(2, -4, 38, 6);
      [[-1, 0], [28, 0]].forEach(function (p) { px(p[0], -15, 9, 14, K_); px(p[0] + 1, -14, 7, 6, '#4a5a78'); px(p[0] + 1, -14, 7, 1, '#8496b8'); px(p[0] + 1, -7, 7, 3, '#384660'); });
      bloque(5, -1, 26, 7, 8, MAT.roble, 3, true);
      marco(12, -14, 3, 3, '#f8fafc'); marco(19, -14, 6, 2, '#f4efe4');
    });
  }
  function cajon(d) {
    estampa('cajon', d.x, d.suelo, [-3, -24, 42, 28], function () {
      bloque(0, 0, 31, 6, 11, MAT.carton, 4);
      px(12, -17, 4, 6, '#f0dcb0'); px(12, -11, 4, 6, '#e0c48c'); px(3, -6, 5, 3, '#8b6b40'); px(20, -7, 4, 1, '#7a5a34'); px(20, -5, 4, 1, '#7a5a34');
    });
  }
  function paquete(d) {
    estampa('paquete', d.x, d.suelo, [-3, -22, 32, 26], function () {
      bloque(0, 0, 20, 6, 10, MAT.carton, 4);
      px(6, -16, 4, 6, '#f0dcb0'); px(6, -10, 4, 5, '#e0c48c'); px(11, -6, 4, 3, '#f8fafc'); px(12, -5, 2, 1, K_);
    });
  }
  function atril(d) {
    estampa('atril', d.x, d.suelo, [-3, -28, 34, 32], function () {
      sombra(3, -3, 20, 4);
      px(3, -8, 3, 8, K_); px(18, -8, 3, 8, K_); px(4, -8, 1, 7, '#d8a566'); px(19, -8, 1, 7, '#d8a566');
      px(-1, -25, 26, 18, K_); px(22, -23, 2, 15, '#70452a'); px(0, -24, 22, 16, '#d8a566'); px(0, -24, 22, 1, '#f2cc92'); px(2, -22, 18, 12, '#fbf3e0');
      disco(7, -17, 3, '#2f9a5c'); px(12, -20, 6, 1, K_); px(12, -18, 5, 1, '#8493a3'); px(12, -16, 6, 1, '#8493a3'); px(4, -12, 13, 1, '#d8434e');
    });
  }
  function relojPie(d) {
    estampa('relojpie', d.x, d.suelo, [-3, -37, 28, 41], function () {
      sombra(3, -3, 16, 4);
      px(7, -18, 4, 17, K_); px(8, -18, 2, 16, '#9fb0bd'); px(2, -2, 14, 3, K_); px(3, -1, 12, 1, '#8496a8');
      discoC(9, -26, 8, '#3a465c'); disco(9, -26, 6, '#f8fafc'); px(9, -30, 1, 5, K_); px(9, -26, 4, 1, K_); px(9, -31, 1, 1, '#d8434e');
    });
  }
  function proyector(d) {
    estampa('proyector', d.x, d.y, [-2, -2, 54, 26], function () {
      px(18, -1, 5, 6, K_); px(19, -1, 2, 6, '#9fb0bd');
      px(3, 4, 40, 13, K_); px(4, 5, 34, 3, '#c3d0d9'); px(4, 5, 34, 1, '#eef5f9'); px(4, 8, 34, 8, '#5f7083'); px(4, 14, 34, 2, '#44536a'); px(38, 6, 4, 9, '#37445a');
      [7, 10, 13].forEach(function (x) { px(x, 10, 1, 4, K_); });
      discoC(29, 11, 3, '#ffe9a8'); px(28, 9, 2, 1, '#ffffff'); px(19, 10, 2, 2, '#3dcc6e');
    });
  }
  function mesaConsejo(d) {
    estampa('consejo', d.x, d.suelo, [-3, -50, 284, 56], function () {
      var i;
      bloque(0, 0, 274, 30, 13, MAT.nogal, 8);
      px(10, -10, 246, 7, K_); px(11, -9, 244, 5, '#734a33');
      for (i = 0; i < 5; i++) { px(12 + i * 49, -9, 1, 5, K_); px(13 + i * 49, -9, 46, 1, '#9a6a4a'); }
      for (i = 0; i < 4; i++) { px(20 + i * 62, -36 + (i % 2) * 8, 26, 1, '#a87250'); px(44 + i * 56, -24 + (i % 3) * 2, 18, 1, '#744a32'); }
      px(112, -35, 44, 13, K_); px(113, -34, 42, 11, '#3a465c'); px(113, -34, 42, 1, '#63738e'); px(116, -32, 36, 7, '#23405c'); px(118, -30, 14, 1, '#7ad4ea'); px(118, -28, 20, 1, '#7ad4ea'); px(140, -31, 8, 4, '#3dcc6e');
      [[34, -36], [202, -36], [68, -23], [176, -23]].forEach(function (p) { marco(p[0], p[1], 14, 7, '#f8fafc'); px(p[0] + 2, p[1] + 2, 9, 1, '#8493a3'); px(p[0] + 2, p[1] + 4, 7, 1, '#8493a3'); });
      [[56, -34], [226, -28], [96, -28]].forEach(function (p) { marco(p[0], p[1], 4, 4, '#f8fafc'); px(p[0] + 1, p[1], 2, 2, '#6b3f26'); });
    });
  }
  function ticker(d, t) {
    estampa('ticker', d.x, d.y, [-3, -3, d.w + 12, 32], function () {
      sombra(4, 23, d.w, 4);
      [10, d.w - 14].forEach(function (x) { px(x - 1, d.h, 5, 8, K_); px(x, d.h, 2, 7, '#9fb0bd'); });
      px(-1, -1, d.w + 6, d.h + 2, K_); px(d.w, 1, 4, d.h - 1, '#37445a'); px(0, 0, d.w, d.h, '#566378'); px(0, 0, d.w, 1, '#8496a8'); px(2, 2, d.w - 4, d.h - 4, '#0e1622');
    });
    var i, paso = Math.floor(t * 2) % 12;
    textoMundo('ALERTS  ·  SHIFT  ·  QUEUE', d.x + 7, d.y + 2, 10, '#7ad4ea');
    for (i = 0; i < 12; i++) {
      var h = 2 + ruido(i + paso, 5) % 9, sube = ruido(i + paso, 9) & 1;
      px(d.x + 136 + i * 6, d.y + 14 - h, 4, h, sube ? '#3dcc6e' : '#ff5a66');
    }
  }
  /* ---------- Kitchen under construction ---------- */
  function planchaRayada(x, y, w, h) {
    px(x - 1, y - 1, w + 2, h + 2, K_);
    var r, i, a, b;
    px(x, y, w, h, '#f8fafc');
    for (i = -h; i < w; i += 16) for (r = 0; r < h; r++) { a = Math.max(0, i + r); b = Math.min(w, i + r + 8); if (b > a) px(x + a, y + r, b - a, 1, '#f0622c'); }
    px(x, y, w, 1, 'rgba(255,255,255,0.45)'); px(x, y + h - 1, w, 1, 'rgba(20,25,38,0.30)');
  }
  function pataValla(x, y, h) { px(x - 1, y - h, 5, h, K_); px(x, y - h, 2, h - 1, '#c3d0d9'); px(x + 2, y - h, 1, h - 1, '#6f8093'); px(x - 4, y - 2, 11, 3, K_); px(x - 3, y - 1, 9, 1, '#6f8093'); }
  function vallaFondo(d) {
    estampa('vallaf', d.x, d.suelo, [-6, -40, d.w + 16, 46], function () {
      var i;
      sombra(2, -3, d.w, 5);
      for (i = 0; i < 4; i++) pataValla(4 + i * Math.floor((d.w - 14) / 3), 0, 30);
      planchaRayada(0, -14, d.w - 4, 6);
      px(24, -35, 154, 20, K_); px(176, -33, 4, 16, K_); px(25, -34, 150, 18, '#ffcf3c'); px(25, -34, 150, 1, '#fff0b0'); px(25, -18, 150, 2, '#c9962a'); px(28, -31, 144, 12, '#1a2230');
    });
    textoMundo(corta(K.obra || 'No project yet', 22), d.x + 100, d.suelo - 31, 10, '#ffe9a8', 'center');
  }
  function vallaFrente(d) {
    estampa('vallad', d.x, d.suelo, [-6, -32, d.w + 16, 38], function () {
      var i;
      sombra(2, -3, d.w + 2, 5);
      for (i = 0; i < 4; i++) pataValla(6 + i * Math.floor((d.w - 16) / 3), 0, 26);
      planchaRayada(0, -24, d.w, 7); planchaRayada(0, -12, d.w, 6);
      [8, d.w - 12].forEach(function (x) { discoC(x, -28, 3, '#ffb03c'); px(x - 1, -30, 2, 1, '#fff0b0'); });
    });
  }
  function lona(d) {
    estampa('lona' + d.v, d.x, d.suelo, [-4, -d.h - 8, d.w + 16, d.h + 12], function () {
      var i, r, w = d.w, h = d.h, a = d.v === 'a', base = a ? '#4f86c0' : '#8c9aa9', cl = a ? '#7fb0e2' : '#b7c3cf', os = a ? '#356397' : '#6b7a8b';
      sombra(3, -8, w + 5, 9);
      for (r = 0; r < h; r++) { var s = Math.round(Math.max(0, 7 - r) * 0.7); px(s - 1, -h + r - 1, w - s * 2 + 2, 3, K_); }
      for (r = 0; r < h; r++) { var q = Math.round(Math.max(0, 7 - r) * 0.7); px(q, -h + r, w - q * 2, 1, r < h * 0.42 ? cl : base); }
      px(5, -h, w - 10, 1, '#e6f1fa');
      for (i = 6; i < w - 4; i += 9) { px(i, -Math.round(h * 0.58), 2, Math.round(h * 0.5), os); px(i + 2, -Math.round(h * 0.55), 1, Math.round(h * 0.4), cl); }
      for (i = 0; i < w; i += 6) px(i, -2, 3, 2, K_);
      px(3, -Math.round(h * 0.62), w - 6, 1, '#f0c23c'); px(Math.round(w * 0.4), -h, 1, Math.round(h * 0.4), '#f0c23c');
      px(w - 4, -h + 8, 4, h - 10, os);
    });
  }
  function cajasObra(d) {
    estampa('cajasobra', d.x, d.suelo, [-3, -58, 60, 62], function () {
      bloque(16, -3, 28, 8, 17, MAT.carton, 4);
      bloque(0, 0, 28, 8, 17, MAT.carton, 4);
      bloque(9, -21, 26, 8, 15, MAT.carton, 4, true);
      [[10, -17], [18, -36]].forEach(function (p) { px(p[0], p[1], 4, 7, '#e8cd9a'); });
      px(3, -8, 7, 4, '#f8fafc'); px(4, -7, 4, 1, K_); px(27, -28, 3, 4, '#d8434e'); px(35, -9, 5, 1, '#7a5a34'); px(35, -7, 5, 1, '#7a5a34');
    });
  }
  function andamio(d) {
    estampa('andamio', d.x, d.suelo, [-4, -86, 64, 90], function () {
      var i, r, tubo = function (x, y, h) { px(x - 1, y - h, 4, h, K_); px(x, y - h, 1, h - 1, '#dbe6ee'); px(x + 1, y - h, 1, h - 1, '#7e90a2'); };
      sombra(2, -4, 54, 6);
      tubo(10, -8, 74); tubo(48, -8, 74);
      for (i = 0; i < 2; i++) for (r = 0; r < 34; r++) { px(4 + r, -6 - i * 38 - r, 2, 2, K_); px(4 + r, -6 - i * 38 - r, 1, 1, '#9fb0bd'); }
      for (i = 0; i < 2; i++) bloque(0, -32 - i * 36, 52, 8, 4, MAT.roble, 8, true);
      tubo(0, 0, 80); tubo(42, 0, 80);
      px(-2, -80, 48, 3, K_); px(-1, -79, 46, 1, '#dbe6ee');
      marco(14, -48, 8, 7, '#e0503c'); px(14, -48, 8, 2, '#ff8a6a'); px(14, -51, 8, 1, K_); marco(28, -83 + 4, 10, 5, '#8c9aa9');
    });
  }
  function cono(d) {
    estampa('cono', d.x, d.suelo, [-3, -25, 26, 29], function () {
      var r;
      sombra(2, -4, 18, 6);
      px(-1, -5, 18, 6, K_); px(0, -4, 16, 2, '#ff9a4a'); px(0, -2, 16, 2, '#b84c14');
      for (r = 0; r < 18; r++) px(6 - (r >> 2), -22 + r, 5 + (r >> 2) * 2, 1, K_);
      for (r = 1; r < 18; r++) { var a = 7 - (r >> 2), w = 3 + (r >> 2) * 2, banda = (r > 5 && r < 9) || (r > 12 && r < 15); px(a, -22 + r, w, 1, banda ? '#f8fafc' : '#f0762c'); px(a + w - 1, -22 + r, 1, 1, banda ? '#b7c3cf' : '#b84c14'); px(a, -22 + r, 1, 1, banda ? '#ffffff' : '#ffb27a'); }
    });
  }
  var PINTA_MUEBLE = {
    pizarra: pizarra, rack: rack, estanteria: estanteria, planta: planta, archivador: archivador, caja_fuerte: cajaFuerte,
    credencia: credencia, silla_visita: sillaVisita, tripode: tripode, aro_luz: aroLuz, mesita: mesita, cajon: cajon, paquete: paquete,
    atril: atril, reloj: relojPie, proyector: proyector, mesa_consejo: mesaConsejo, ticker: ticker, valla_fondo: vallaFondo,
    valla_frente: vallaFrente, lona: lona, cajas: cajasObra, andamio: andamio, cono: cono
  };

  /* ---------- Desks ---------- */
  function silla(m) {
    var consejo = m.sala === 'consejo', jefe = m.sala === 'coord';
    var y = m.debate ? m.pies : (consejo ? apoyoAsiento(m) : m.y + 6);
    estampa(jefe ? 'sillaj' : 'silla', m.x, y, [-18, -34, 40, 40], function () {
      var a = jefe ? '#4a3a34' : '#46536b', b = jefe ? '#7a6252' : '#7486a4', c = jefe ? '#2f2420' : '#323d52';
      sombra(-12, -3, 28, 6);
      px(-11, -1, 22, 3, K_); px(-9, 0, 5, 2, '#6f8093'); px(5, 0, 5, 2, '#6f8093'); px(-2, -6, 4, 7, K_); px(-1, -6, 1, 6, '#9fb0bd');
      px(-13, -21, 27, 15, K_); px(-14, -20, 29, 13, K_); px(-12, -22, 25, 1, K_);
      redondo(-13, -21, 27, 14, a); px(-11, -21, 23, 1, b); px(-13, -19, 1, 10, b); px(11, -19, 3, 11, c); px(-10, -9, 20, 2, c);
      if (jefe) { px(-6, -18, 1, 1, '#ffd84d'); px(6, -18, 1, 1, '#ffd84d'); }
      px(-12, -8, 25, 6, K_); px(-11, -7, 22, 3, b); px(-11, -5, 22, 1, a);
    });
  }
  var MATERIAL_SALA = { coord: 'nogal', ideas_sala: 'claro', recepcion: 'nogal', taller_producto: 'acero', dev_flujos: 'grafito', dev_revision: 'grafito', dev_codigo: 'grafito', ideas_captacion: 'claro', ideas_entregas: 'claro', ops: 'grafito', sis: 'grafito' };
  var PANTALLA_SALA = { taller_producto: 'web', dev_flujos: 'codigo', dev_revision: 'codigo', dev_codigo: 'codigo', sis: 'codigo', ops: 'graf', horno_pedidos: 'graf', horno_tiendas: 'graf', mkt: 'graf', taller_entregas: 'mapa', coord: 'graf' };
  function contenidoMonitor(tipo, w, h, f) {
    var i, n;
    switch (tipo) {
      case 'codigo':
        for (i = 0; i < Math.floor(h / 2); i++) { n = ruido(i + f, 3); px(1 + n % 3 * 2, 1 + i * 2, 4 + n % 5, 1, ['#7ee0a0', '#8fd0ff', '#ffd45c', '#f79ab0'][(n >>> 4) % 4]); if (n & 8) px(12, 1 + i * 2, 3, 1, '#9fb0c8'); }
        break;
      case 'graf':
        for (i = 0; i < Math.floor((w - 2) / 3); i++) { n = ruido(i + f, 7); px(2 + i * 3, 2 + n % 4, 1, 6, '#9fb0c8'); px(1 + i * 3, 3 + n % 5, 2, 3 + n % 3, n & 16 ? '#3dcc6e' : '#ff5a66'); }
        break;
      case 'web':
        px(1, 1, w - 2, 2, '#e6f4fc'); px(2, 4, 7, 5, '#ffb03c'); px(4, 5, 3, 3, '#fff0b0'); px(11, 4, w - 13, 1, '#ffffff'); px(11, 6, w - 14, 1, '#cfeaf6'); px(2, h - 2, 3 + f * 3, 1, '#ffffff');
        break;
      case 'graf':
        for (i = 0; i < 5; i++) { n = 2 + (ruido(i + (f >> 1), 11) % (h - 4)); px(2 + i * 3, h - 1 - n, 2, n, i % 2 ? '#ffd45c' : '#eafcff'); }
        break;
      case 'mapa':
        px(0, 5, w, 1, '#eafcff'); px(8, 0, 1, h, '#eafcff'); px(3 + f, 3, 2, 2, '#ff4d5a'); px(12, 7, 2, 2, '#ffd45c');
        break;
      case 'doc':
        px(2, 1, w - 6, h - 2, '#f8fafc'); for (i = 0; i < 4; i++) px(3, 2 + i * 2, [9, 7, 10, 3 + f * 2][i], 1, '#6f8093');
        break;
      default:
        throw new Error('Monitor has no content: ' + tipo);
    }
  }
  /* Monitor turned 3/4 toward its bot: each column drops a little toward the outer edge. dir 1 = to the left of the bot. */
  function monitor(x, y, w, h, dir, encendido, tipo, f) {
    var cx = (w >> 1);
    px(x + cx - 5, y - 2, 11, 4, K_); px(x + cx - 4, y - 1, 9, 2, '#8496a8'); px(x + cx - 4, y - 1, 9, 1, '#c3d0d9');
    px(x + cx - 2, y - 6, 5, 5, K_); px(x + cx - 1, y - 6, 2, 5, '#8496a8');
    var plano_ = document.createElement('canvas'); plano_.width = w - 4; plano_.height = h - 5;
    var antes = ctx; ctx = plano_.getContext('2d');
    var iw = w - 4, ih = h - 5, fondo = tipo === 'web' || tipo === 'graf' || tipo === 'mapa' ? '#2f8fb4' : '#16304a';
    px(0, 0, iw, ih, encendido ? fondo : '#26303f');
    if (encendido) contenidoMonitor(tipo, iw, ih, f);
    var r; for (r = 0; r < ih; r++) { px(iw - 5 - (r >> 1), r, 3, 1, 'rgba(255,255,255,0.20)'); px(iw - 8 - (r >> 1), r, 1, 1, 'rgba(255,255,255,0.20)'); }
    ctx = antes;
    var i, baja, yt = y - 4 - h;
    for (i = 0; i < w; i++) {
      baja = Math.floor((dir > 0 ? w - 1 - i : i) / 6);
      px(x + i - 1, yt + baja - 1, 3, h + 2, K_);
    }
    for (i = 0; i < w; i++) {
      baja = Math.floor((dir > 0 ? w - 1 - i : i) / 6);
      px(x + i, yt + baja, 1, h, '#4a5872'); px(x + i, yt + baja, 1, 1, '#8c9cb8'); px(x + i, yt + baja + h - 1, 1, 1, '#2c3548');
      if (i >= 2 && i < w - 2) ctx.drawImage(plano_, i - 2, 0, 1, ih, x + i, yt + baja + 2, 1, ih);
    }
    px(x + (dir > 0 ? w - 3 : 2), yt + h - 2, 1, 1, encendido ? '#3dcc6e' : '#a04048');
  }
  function lamparita(x, y) {
    px(x - 4, y - 2, 9, 4, K_); px(x - 3, y - 1, 7, 2, '#8496a8'); px(x - 3, y - 1, 7, 1, '#c3d0d9');
    px(x, y - 13, 3, 12, K_); px(x + 1, y - 13, 1, 12, '#c3d0d9');
    px(x - 5, y - 18, 12, 6, K_); px(x - 3, y - 20, 8, 3, K_);
    px(x - 4, y - 17, 10, 4, '#ffc93c'); px(x - 2, y - 19, 6, 2, '#ffe48a'); px(x + 3, y - 17, 3, 4, '#d8961c'); px(x - 4, y - 13, 10, 1, '#fff6d0');
  }
  function teclado(x, y) {
    var j, i;
    /* shadow and plate in perspective: each row shifts right as it recedes */
    px(x - 11, y + 6, 24, 2, 'rgba(20,25,38,0.35)');
    for (j = 0; j < 6; j++) px(x - 11 + Math.floor((5 - j) / 2), y + j, 23, 2, K_);
    for (j = 0; j < 5; j++) px(x - 10 + Math.floor((5 - j) / 2), y + j + 1, 21, 1, j === 4 ? '#8c9cb0' : '#c3cfdb');
    for (j = 0; j < 2; j++) for (i = 0; i < 6; i++) px(x - 8 + i * 3 - j, y + 1 + j * 2, 2, 1, '#f8fafc');
    px(x - 5, y + 4, 11, 1, '#f8fafc');
    /* mouse */
    px(x + 15, y + 1, 6, 6, K_); redondo(x + 16, y + 1, 4, 5, '#e6edf3'); px(x + 17, y + 2, 1, 2, '#4a5872'); px(x + 19, y + 3, 1, 3, '#9fb0bd');
  }
  function mesa(m, encendido, t) {
    var f = encendido ? Math.floor(t * 2.5 + m.x * 0.13 + m.y * 0.07) % 4 : 0;
    var recep = m.sala === 'recepcion', dual = m.sala === 'coord' || m.sala === 'dev_flujos' || m.sala === 'dev_revision' || m.sala === 'dev_codigo' || m.sala === 'ops';
    var tipo = PANTALLA_SALA[m.sala] || 'doc', mat = MATERIAL_SALA[m.sala] || 'roble', var_ = ruido(m.x, m.y) % 3;
    var clave_ = 'mesa' + [recep ? 'r' : '', dual ? 'd' : '', m.sala === 'ops' ? 'b' : '', m.sala === 'ideas_sala' ? 'p' : '', tipo, mat, var_, encendido ? 'on' : 'off', f].join('|');
    estampa(clave_, m.x, m.y, [-42, -36, 90, 72], function () {
      var S = MESA_SUELO, alto = recep ? 13 : 11, M_ = MAT[mat], x0 = -36, ancho = 71, y0 = S - alto;
      bloque(x0, S, ancho, 13, alto, M_, 5);
      if (recep) {
        px(x0 + 3, y0 + 3, 59, 8, K_); px(x0 + 4, y0 + 4, 57, 6, M_.top); px(x0 + 4, y0 + 4, 57, 1, M_.hi);
        px(x0 + 22, y0 + 4, 21, 6, K_); px(x0 + 23, y0 + 5, 19, 4, '#ffd84d'); px(x0 + 25, y0 + 6, 3, 2, K_); px(x0 + 29, y0 + 6, 11, 1, K_);
      } else {
        /* bay with the PC tower, modesty panel, and drawer unit */
        px(x0 + 3, y0 + 2, 13, 8, K_); px(x0 + 5, y0 + 3, 7, 7, '#c3d0d9'); px(x0 + 5, y0 + 3, 7, 1, '#f8fafc'); px(x0 + 10, y0 + 4, 2, 6, '#8496a8'); px(x0 + 6, y0 + 5, 3, 1, '#4a5872'); px(x0 + 6, y0 + 8, 1, 1, '#3dcc6e');
        px(x0 + 18, y0 + 2, 25, 7, M_.lo); px(x0 + 18, y0 + 2, 25, 1, M_.canto); px(x0 + 18, y0 + 8, 25, 1, M_.hi);
        px(x0 + 45, y0 + 1, 19, 9, K_);
        px(x0 + 46, y0 + 2, 17, 3, M_.top); px(x0 + 46, y0 + 6, 17, 3, M_.top); px(x0 + 46, y0 + 2, 17, 1, M_.hi); px(x0 + 46, y0 + 6, 17, 1, M_.hi);
        px(x0 + 52, y0 + 3, 5, 1, K_); px(x0 + 52, y0 + 7, 5, 1, K_);
      }
      if (m.sala === 'ops') monitor(-37, -8, 22, 16, 1, encendido, 'graf', f);
      monitor(-37, 9, 22, 17, 1, encendido, tipo, f);
      if (dual) monitor(15, 9, 21, 17, -1, encendido, m.sala === 'coord' ? 'doc' : tipo, (f + 2) % 4);
      else {
        lamparita(28, 8);
        if (m.sala === 'ideas_sala') { marco(17, 2, 8, 4, '#fbf3e0'); px(18, 3, 5, 1, '#8493a3'); }
        else if (recep) { discoC(19, 5, 2, '#ffd84d'); px(19, 2, 1, 1, K_); }
        else if (var_ === 0) { marco(18, 1, 4, 5, '#f8fafc'); px(19, 1, 2, 1, '#6b3f26'); px(22, 2, 2, 3, K_); }
        else if (var_ === 1) { marco(17, 2, 7, 4, '#ffd45c'); px(18, 4, 4, 1, '#8a6a20'); }
        else { px(17, 3, 7, 4, K_); px(18, 3, 5, 3, '#c86a3c'); disco(20, 1, 3, K_); disco(20, 1, 2, '#48ab5e'); }
      }
      teclado(-1, 7);
    });
  }

  /* ---------- Bots ---------- */
  function pintarTrazos(ox, oy, trazos) { trazos.forEach(function (q) { px(ox + q[0], oy + q[1], q[2], q[3], q[4]); }); }
  function balanceo(bot, t) {
    if (bot.corre) return 0;   // the bounce is already in the stride
    if (bot.estado === 'work') return Math.sin(t * 3.2 + hashBot(bot.id) % 7) > 0.2 ? -1 : 0;
    if (bot.estado === 'wait') return Math.sin(t * 1.6 + hashBot(bot.id) % 7) > 0.4 ? -1 : 0;
    return 0;
  }
  function robot(bot, t) {
    var pies = apoyoBot(bot), x = Math.round(bot.x);
    var ox = x - 16, oy = pies - 33 + balanceo(bot, t);
    if (!sentadoEnMesa(bot)) { px(x - 10, pies - 2, 24, 3, 'rgba(20, 25, 38, 0.30)'); px(x - 7, pies + 1, 19, 1, 'rgba(20, 25, 38, 0.30)'); }
    var pose = bot.corre || null;
    if (pose && !(pose.fase & 1)) {
      /* footstep dust */
      var atras = pose.dir === 'der' ? -13 : (pose.dir === 'izq' ? 11 : -1);
      px(x + atras, pies - 2, 3, 2, 'rgba(255, 255, 255, 0.55)'); px(x + atras + (atras < 0 ? -3 : 4), pies - 4, 2, 2, 'rgba(255, 255, 255, 0.35)');
    }
    ctx.drawImage(lamina('bot' + clave(bot.nombre) + (pose ? pose.dir + pose.fase : ''), REJILLA_BOT.w, REJILLA_BOT.h, function () { pintarTrazos(0, 0, trazosCuerpo(bot.nombre, pose)); }), ox, oy);
    /* away from its base, a bot that was charging has its eyes open */
    pintarTrazos(ox, oy, trazosOjos(bot.nombre, bot.estado === 'charge' && bot.pies != null ? 'wait' : bot.estado, bot.id, t, pose));
  }
  /* Forearms resting on the desk, with hands on the keyboard. */
  function brazos(bot, t) {
    var c = tintasBot(bot.nombre).brazo, x = Math.round(bot.x), y = Math.round(bot.y);
    var tec = bot.estado === 'work' ? Math.floor(t * 7 + hashBot(bot.id)) % 2 : 0;
    var der = bot.estado === 'work' ? 1 - tec : 0;
    [[-1, tec], [1, der]].forEach(function (b) {
      var s = b[0], d = b[1], hx = s < 0 ? x - 11 : x + 8, mx = s < 0 ? x - 9 : x + 5;
      px(hx, y - 1, 3, 5, K_); px(hx + 1, y - 1, 1, 4, c);
      px(mx, y + 2 + d, 5, 5, K_); px(mx + 1, y + 3 + d, 3, 2, c); px(mx + 1, y + 5 + d, 3, 1, bot.modelo === 'pro' ? '#ffd84d' : '#dfe6ee');
    });
    if (bot.estado === 'wait') {
      /* wait: phone resting next to the mouse */
      var luz = Math.floor(t * 2) % 2;
      px(x + 21, y + 1, 7, 10, K_); px(x + 22, y + 2, 5, 8, '#4a5872'); px(x + 23, y + 3, 3, 5, luz ? '#7ad4ea' : '#a8ecfa'); px(x + 24, y + 9, 1, 1, '#c3d0d9');
    }
  }
  /* Status alerts: drawn above the whole scene so they always stay readable. */
  function avisoEstado(bot, t) {
    var x = Math.round(bot.x), oy = apoyoBot(bot) - 33;
    if (bot.estado === 'sleep') {
      if (bot.corre) return;
      var i, f;
      for (i = 0; i < 3; i++) {
        f = Math.round(Math.sin(t * 2.4 + bot.x + i) * 1.4);
        textoMundo('Z', x + 9 + i * 6, oy - 1 - i * 5 + f, 8 + i * 2, '#2a1c4a');
        textoMundo('Z', x + 8 + i * 6, oy - 2 - i * 5 + f, 8 + i * 2, '#c9a0ff');
      }
    } else if (llevaPregunta(bot)) {
      px(x + 10, oy - 4, 11, 12, K_); px(x + 9, oy - 3, 13, 10, K_); redondo(x + 10, oy - 3, 11, 10, '#ffc93c'); px(x + 11, oy - 3, 9, 1, '#fff0b0'); px(x + 11, oy + 8, 3, 2, K_);
      px(x + 13, oy - 1, 5, 1, K_); px(x + 17, oy, 1, 2, K_); px(x + 15, oy + 2, 2, 1, K_); px(x + 15, oy + 3, 1, 1, K_); px(x + 15, oy + 5, 1, 1, K_);
    }
  }

  /* ---------- Charging bases ---------- */
  function dibujarBase(b, ocupantes, t) {
    var c = b.caja, w = c.w, dentro_ = b.huecos.map(function (h) { return ocupantes[h.x + ',' + h.y] || null; });
    estampa('base' + w + '|' + b.huecos.map(function (h) { return h.x - c.x; }).join(), c.x, c.y, [-3, -3, w + 12, c.h + 8], function () {
      var i;
      sombra(4, c.h - 22, w + 4, 24);
      /* backrest */
      px(0, 0, w, 50, K_); px(1, 1, w - 2, 4, '#7ea6b4'); px(1, 1, w - 2, 1, '#c9e4ea'); px(1, 5, w - 2, 44, '#2c5261'); px(1, 5, 1, 44, '#5a8a9a'); px(w - 4, 5, 3, 44, '#1d3a47');
      px(3, 6, w - 7, 11, K_); px(4, 7, w - 9, 9, '#12303a');
      px(6, 7, 3, 3, '#8effc0'); px(5, 10, 5, 1, '#8effc0'); px(7, 11, 2, 2, '#8effc0'); px(6, 13, 2, 2, '#8effc0');
      /* platform */
      px(0, 47, w, 29, K_); px(1, 48, w - 2, 21, '#53707e'); px(1, 48, w - 2, 3, '#35505d'); px(1, 68, w - 2, 1, '#a8c6d0');
      for (i = 6; i < w - 4; i += 8) px(i, 53, 1, 14, '#48636f');
      px(1, 69, w - 2, 6, '#2c4552'); px(1, 71, w - 2, 2, '#3ee0d0'); px(1, 71, w - 2, 1, '#a4fff4');
      for (i = 0; i < b.huecos.length; i++) {
        var hx = b.huecos[i].x - c.x;
        px(hx - 14, 18, 28, 30, K_); px(hx - 13, 19, 26, 29, '#0f2229'); px(hx - 13, 19, 26, 1, '#1f4350'); px(hx - 12, 20, 2, 26, '#1a3a45');
        px(hx - 13, 57, 27, 10, K_); redondo(hx - 12, 58, 25, 8, '#7f9dab'); px(hx - 10, 58, 21, 1, '#c9e4ea'); px(hx - 8, 60, 17, 4, '#35505d');
        px(hx + 15, 19, 9, 28, K_); px(hx + 17, 17, 5, 2, K_); px(hx + 18, 18, 3, 1, '#c9e4ea'); px(hx + 16, 20, 7, 26, '#c9e4ea'); px(hx + 17, 21, 5, 24, '#0b181c');
      }
    });
    textoMundo(w < 90 ? 'CHARGE' : 'CHARGING', c.x + 13, c.y + 6, 8, '#d6fff4');
    b.huecos.forEach(function (h, i) {
      var r = dentro_[i], j, llenos = r ? 1 + Math.floor(t * 2 + h.x) % 4 : 1, hx = h.x, y = c.y;
      for (j = 0; j < llenos; j++) { px(hx + 18, y + 40 - j * 6, 3, 4, r ? '#5cf0b0' : '#2f6f6a'); px(hx + 18, y + 40 - j * 6, 1, 4, r ? '#c0ffe0' : '#47908a'); }
      if (r) {
        var pulso = Math.floor(t * 3 + h.x) % 2;
        px(hx - 7, y + 61, 15, 2, pulso ? '#5cf0b0' : '#8effd0');
        px(hx - 13, y + 22, 1, 24, '#5cf0b0'); px(hx + 12, y + 22, 1, 24, '#5cf0b0');
      }
    });
  }

  /* ---------- Panels and screens ---------- */
  function panel(x, y, w, h, fondo, tinta, titulo, lineas) {
    estampa('panel' + [w, h, fondo].join(), x, y, [-3, -3, w + 12, h + 10], function () {
      sombra(4, h - 2, w + 2, 6);
      px(-1, -1, w + 2, h + 2, K_);
      px(0, 0, w, h, '#8496a8'); px(0, 0, w, 1, '#dbe6ee'); px(0, 0, 1, h, '#c3d0d9'); px(w - 2, 1, 2, h - 1, '#5f7083'); px(0, h - 2, w, 2, '#5f7083');
      px(3, 3, w - 6, h - 6, K_); px(4, 4, w - 8, h - 8, fondo);
      px(4, 4, w - 8, 18, aclara(fondo, -22)); px(4, 22, w - 8, 1, aclara(fondo, -52)); px(4, 4, w - 8, 1, aclara(fondo, 26));
      px(4, h - 6, w - 8, 2, aclara(fondo, -22));
      [[1, 1], [w - 3, 1], [1, h - 3], [w - 3, h - 3]].forEach(function (p) { px(p[0], p[1], 2, 2, '#eef5f9'); px(p[0] + 1, p[1] + 1, 1, 1, K_); });
    });
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 3, w - 8, h - 6); ctx.clip();
    textoMundo(titulo, x + 8, y + 5, 13, tinta);
    lineas.forEach(function (l, i) { if (25 + i * 16 + 14 <= h) textoMundo(l, x + 8, y + 25 + i * 16, 11, tinta); });
    ctx.restore();
  }
  function corta(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function lista(xs, n, ancho, vacio) {
    if (!xs.length) return [vacio];
    var out = xs.slice(0, n).map(function (x) { return corta('· ' + x, ancho); });
    if (xs.length > n) out.push('and ' + (xs.length - n) + ' more');
    return out;
  }

  /* GitHub repos: names only, in list order. */
  function tableroRepos(p, nombres) {
    var alto = 15, medir = function (t, c) { ctx.font = '700 ' + c + "px 'Noto Sans', sans-serif"; return ctx.measureText(t).width; };
    panel(p.x, p.y, p.w, p.h, '#1a2434', '#e6edf5', 'repositories', []);
    lineasRepos(nombres, Math.floor((p.h - 33) / alto)).forEach(function (l, i) {
      var q = encajarTexto(l, p.w - 16, 13, 10, medir);
      textoMundo(q.texto, p.x + 8, p.y + 26 + i * alto + ((13 - q.cuerpo) >> 1), q.cuerpo, '#d0d8e8');
    });
  }

  function contenidoPanel(p, k) {
    var e = k.esperan;
    switch (p.id) {
      case 'esperan': return panel(p.x, p.y, p.w, p.h, '#f6e2a8', '#3a2414', 'Waiting on you', lista(e, 2, 28, k.esperanHay ? 'Nobody is waiting' : 'No data'));
      case 'hecho': return panel(p.x, p.y, p.w, p.h, '#e2f0d0', '#243018', 'Done', lista(k.hecho, 2, 28, 'Nothing yet'));
      case 'diario': return panel(p.x, p.y, p.w, p.h, '#2a4060', '#f4ead8', 'Notes', lista(k.notas, 2, 46, 'No notes yet'));
      case 'inscritos': return panel(p.x, p.y, p.w, p.h, '#6a3a18', '#f4ead8', 'Organizations', [((ultimos && ultimos.organizaciones) || []).map(function (o) { return o.nombre; }).join(', ') || 'No data']);
      case 'repos': return tableroRepos(p, k.repos);
      case 'qestado': { var h = k.hitos.filter(function (x) { return x.estado === 'hecho'; }).length; return panel(p.x, p.y, p.w, p.h, '#6a4428', '#f4ead8', 'Status', [k.hitos.length ? h + ' of ' + k.hitos.length + ' milestones done' : 'No data', corta(k.obra, 28)]); }
      case 'qpend': return panel(p.x, p.y, p.w, p.h, '#6a4428', '#f4ead8', 'Next', lista(k.siguiente, 1, 28, 'All done'));
      case 'taller_panel': return panel(p.x, p.y, p.w, p.h, '#1a2434', '#d0d8e8', 'Ideas', ['Open ideas: ' + k.ideas.length].concat(k.ideas.slice(0, 3).map(function (x) { return corta('· ' + x, 80); })));
      case 'ideas': return panel(p.x, p.y, p.w, p.h, '#2a4a38', '#f4ead8', 'Idea board', lista(k.ideas, 2, 52, 'No ideas yet'));
      case 'almacen': return panel(p.x, p.y, p.w, p.h, '#c4a060', '#2a1c0c', 'Parked', lista(k.aparcados, 2, 40, 'Nothing parked'));
      case 'rutinas': return panel(p.x, p.y, p.w, p.h, '#f0e6c8', '#3a2414', 'Routines', ['Active: ' + k.rutinasActivas].concat(lista(k.rutinas, 1, 28, 'None upcoming')));
      case 'pend': return panel(p.x, p.y, p.w, p.h, '#f0e6c8', '#3a2414', 'Pending', lista(k.pendientesGenerales, 2, 28, 'Nothing pending'));
      case 'ahora': return marcoPantalla(p, 'Right now');
      case 'proyectos': return marcoPantalla(p, 'Projects');
      case 'monitor_ops': return dibujarMonitorOps(p, k.monitorEstado);
      case 'hitos':
        if (!k.hitos.length) return textoMundo('No milestone data', p.x + 8, p.y + 12, 12, '#1a1410');
        k.hitos.slice(0, 9).forEach(function (h, i) {
          var x = p.x + i * 44;
          var tono = h.estado === 'hecho' ? '#2f7a48' : (h.estado === 'aparcado' ? '#8a681f' : '#46557a');
          estampa('hito' + tono, x, p.y, [-2, -2, 50, p.h + 6], function () {
            sombra(4, p.h - 3, 39, 5);
            px(-1, -1, 43, p.h + 1, K_); px(0, 0, 38, p.h - 1, '#c3d0d9'); px(0, 0, 38, 1, '#eef5f9'); px(38, 1, 3, p.h - 2, '#5f7083');
            px(2, 2, 34, p.h - 6, K_); px(3, 3, 32, p.h - 8, tono); px(3, 3, 32, 2, aclara(tono, 34)); px(3, 22, 32, 1, aclara(tono, -30));
          });
          textoMundo('H' + (i + 1), x + 19, p.y + 6, 12, '#f8f1e2', 'center');
          textoMundo(h.estado === 'hecho' ? 'Done' : (h.estado === 'aparcado' ? 'Parked' : 'Open'), x + 19, p.y + 25, 9, '#f8f1e2', 'center');
        });
    }
  }

  /* 3/4 TV with bezel, right edge, and legs. The live interior is painted after the light tint. */
  function marcoPantalla(p, titulo) {
    estampa('tv' + p.w + 'x' + p.h, p.x, p.y, [-4, -4, p.w + 14, p.h + 20], function () {
      sombra(6, p.h + 4, p.w, 7);
      [44, p.w - 62].forEach(function (x) { px(x - 1, p.h, 18, 9, K_); px(x, p.h, 16, 5, '#5f7083'); px(x, p.h, 5, 5, '#9fb0bd'); px(x - 5, p.h + 6, 26, 4, K_); px(x - 4, p.h + 7, 24, 2, '#8496a8'); });
      px(-1, -1, p.w + 7, p.h + 2, K_);
      px(p.w, 2, 5, p.h - 2, '#2a3548'); px(p.w, 1, 5, 1, '#63738e');
      px(0, 0, p.w, p.h, '#46546c'); px(0, 0, p.w, 2, '#8c9cb8'); px(0, 0, 2, p.h, '#6d7e98'); px(p.w - 2, 2, 2, p.h - 2, '#323e54'); px(0, p.h - 3, p.w, 3, '#323e54');
      px(4, 4, p.w - 8, 16, '#1d2738'); px(4, 4, p.w - 8, 1, '#2f3d54');
      px(6, 20, p.w - 12, p.h - 26, K_);
      px(p.w - 16, 9, 6, 6, K_); px(p.w - 15, 10, 4, 4, '#3dcc6e'); px(p.w - 15, 10, 2, 1, '#c0ffd8');
      px(p.w - 26, 11, 5, 2, '#5f7083'); px(p.w - 34, 11, 5, 2, '#5f7083');
    });
    textoMundo(titulo, p.x + 12, p.y + 4, 12, '#f4ead8');
  }
  function interiorPantalla(p) {
    return { x: p.x + 8, y: p.y + 22, w: p.w - 16, h: p.h - 30 };
  }
  function reflejoPantalla(r) {
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    var i;
    for (i = 0; i < r.h; i++) { px(r.x + r.w - 60 - (i >> 1), r.y + i, 22, 1, 'rgba(255,255,255,0.06)'); px(r.x + r.w - 32 - (i >> 1), r.y + i, 6, 1, 'rgba(255,255,255,0.08)'); }
    ctx.restore();
  }
  /* Who is on what: one line per agent with a task, the ones that need you first. */
  function pintarInteriorAhora(p) {
    var r = interiorPantalla(p), alto = 17, caben = Math.floor((r.h - 8) / alto);
    var filas = K.ahora.map(function (b) { return { b: b, pide: K.esperanBots.indexOf(b.nombre) >= 0 }; });
    filas.sort(function (a, b) { return b.pide - a.pide; });
    px(r.x, r.y, r.w, r.h, '#0b1220');
    if (!filas.length) return textoMundo('Nobody has a task right now', r.x + 10, r.y + 10, 13, '#d8f0ff');
    filas.slice(0, filas.length > caben ? caben - 1 : caben).forEach(function (f, i) {
      var y = r.y + 6 + i * alto;
      px(r.x + 10, y + 3, 8, 8, HEX.test(f.b.color || '') ? f.b.color : '#7b8494');
      textoMundo(corta(f.b.nombre, 24), r.x + 26, y, 12, f.pide ? '#ffb4a8' : '#f4ead8');
      textoMundo(corta((f.pide ? 'Needs you · ' : '') + f.b.que, 40), r.x + 196, y, 12, f.pide ? '#ffb4a8' : '#9fc4dc');
    });
    if (filas.length > caben) textoMundo('and ' + (filas.length - caben + 1) + ' more', r.x + 26, r.y + 6 + (caben - 1) * alto, 12, '#7f93a8');
  }
  /* One bar per project, one block per milestone. */
  function pintarInteriorProyectos(p) {
    var r = interiorPantalla(p), n = Math.min(8, K.proyectos.length), alto = n ? Math.min(24, Math.floor((r.h - 8) / n)) : 0;
    px(r.x, r.y, r.w, r.h, '#0b1220');
    if (!n) return textoMundo('No projects yet', r.x + 10, r.y + 10, 13, '#d8f0ff');
    K.proyectos.slice(0, n).forEach(function (e, i) {
      var y = r.y + 6 + i * alto, x0 = r.x + 176, ancho = r.w - 176 - 52, j, a, b;
      textoMundo(corta(e.nombre, 22), r.x + 10, y, 12, '#f4ead8');
      for (j = 0; j < e.total; j++) {
        a = Math.round(j * ancho / e.total); b = Math.round((j + 1) * ancho / e.total) - 2;
        px(x0 + a, y + 2, Math.max(1, b - a), 10, j < e.hechos ? (e.hechos === e.total ? '#3dcc6e' : '#f0b23c') : '#26344a');
      }
      textoMundo(e.hechos + '/' + e.total, r.x + r.w - 10, y, 12, '#9fc4dc', 'right');
    });
  }
  function dibujarPantallasVivas() {
    PANTALLAS.forEach(function (p) {
      if (p.id === 'ahora') pintarInteriorAhora(p);
      else pintarInteriorProyectos(p);
      reflejoPantalla(interiorPantalla(p));
    });
  }
  function dibujarMonitorOps(p, est) {
    est = est || estadoMonitor(null);
    estampa('monv', p.x, p.y, [-4, -4, p.w + 16, p.h + 26], function () {
      var i, j;
      sombra(8, p.h + 8, p.w - 6, 8);
      px(p.w / 2 - 34, p.h, 68, 9, K_); px(p.w / 2 - 33, p.h, 66, 7, '#5f7083'); px(p.w / 2 - 33, p.h, 66, 2, '#37445a');
      px(p.w / 2 - 56, p.h + 7, 112, 7, K_); px(p.w / 2 - 55, p.h + 8, 110, 2, '#c3d0d9'); px(p.w / 2 - 55, p.h + 10, 110, 3, '#6f8093');
      px(-1, -1, p.w + 8, p.h + 2, K_); px(p.w, 2, 6, p.h - 2, '#232d3f'); px(p.w, 1, 6, 1, '#63738e');
      px(0, 0, p.w, p.h, '#46546c'); px(0, 0, p.w, 2, '#8c9cb8'); px(0, 0, 2, p.h, '#6d7e98'); px(p.w - 2, 2, 2, p.h - 2, '#323e54'); px(0, p.h - 3, p.w, 3, '#323e54');
      px(6, 6, p.w - 12, p.h - 14, K_); px(7, 7, p.w - 14, p.h - 16, '#12273c'); px(7, 7, p.w - 14, 18, '#1c3b58'); px(7, 25, p.w - 14, 1, '#2f5d86');
      for (i = 10; i < p.w - 10; i += 6) for (j = 30; j < p.h - 12; j += 6) px(i, j, 1, 1, '#1a3550');
      for (j = 0; j < p.h - 34; j++) { px(p.w - 44 - (j >> 1), 26 + j, 16, 1, 'rgba(255,255,255,0.05)'); px(p.w - 24 - (j >> 1), 26 + j, 4, 1, 'rgba(255,255,255,0.07)'); }
      px(14, 88, p.w - 28, 1, '#2f5d86');
      [14, 20, 26].forEach(function (x, k) { px(p.w - x - 4, p.h - 6, 3, 2, ['#3dcc6e', '#38bdf8', '#ffb03c'][k]); });
    });
    textoMundo('Ops', p.x + 14, p.y + 8, 13, '#d8f0ff');
    if (est.lanzado === true) {
      disco(p.x + 30, p.y + 56, 15, 'rgba(61, 204, 110, 0.20)');
      disco(p.x + 30, p.y + 56, 12, 'rgba(61, 204, 110, 0.25)');
    }
    discoC(p.x + 30, p.y + 56, 9, aclara(est.led, -45));
    disco(p.x + 29, p.y + 55, 7, est.led); disco(p.x + 27, p.y + 53, 2, '#f8fafc');
    textoMundo(est.texto, p.x + 52, p.y + 38, 17, '#f4ead8');
    textoMundo(est.version || 'v—', p.x + 52, p.y + 62, 13, '#8fd0ff');
    textoMundo('Status monitor', p.x + 14, p.y + 97, 11, '#9ab0c4');
  }

  /* ---------- Glows: added after the night tint ---------- */
  function resplandor(x, y, r, rgb, fuerza) {
    var c = lamina('luz' + r + rgb, r * 2, r * 2, function () {
      var i, pasos = 6;
      for (i = 0; i < pasos; i++) disco(r, r, Math.round((r - 1) * (1 - i / pasos)), 'rgba(' + rgb + ', 0.09)');
    });
    ctx.globalAlpha = fuerza;
    ctx.drawImage(c, Math.round(x - r), Math.round(y - r));
    ctx.globalAlpha = 1;
  }
  function luces(porPos) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    PLANO.mesas.forEach(function (m) {
      if (m.sala === 'consejo' || !porPos[m.x + ',' + m.y]) return;
      resplandor(m.x - 26, m.y - 4, 24, '90, 190, 240', 0.8);
      resplandor(m.x + 26, m.y - 4, 24, m.sala === 'recepcion' || !/^(one|dev|ops)/.test(m.sala) ? '255, 190, 90' : '90, 190, 240', 0.8);
    });
    PLANO.bases.forEach(function (b) {
      b.huecos.forEach(function (h) { resplandor(h.x, h.y + 6, 24, '60, 224, 190', porPos[h.x + ',' + h.y] ? 0.7 : 0.3); });
    });
    resplandor(MONITOR.x + 30, MONITOR.y + 56, 48, K.monitorEstado.verde ? '61, 204, 110' : '120, 150, 190', 0.6);
    ctx.restore();
  }

  function pintarElemento(e, t, porPos) {
    var r = e.ref;
    switch (e.clase) {
      case 'base': dibujarBase(r, porPos, t); break;
      case 'silla': silla(r); break;
      case 'mesa': { var b = porPos[r.x + ',' + r.y]; mesa(r, !!b, t); break; }
      case 'bot': robot(r, t); break;
      case 'brazos': brazos(r, t); break;
      case 'cristal': if (r.ori === 'h') cristalH(r); else cristalV(r); break;
      case 'mueble': PINTA_MUEBLE[r.tipo](r, t); break;
      case 'panel': contenidoPanel(r, K); break;
      default: throw new Error('Element has no drawing: ' + e.clase);
    }
  }
  function dibujarMundo(t) {
    prepararMundo();
    ctx.drawImage(lamina('fondo' + (noche ? 'N' : 'D'), W, H, pintarFondo), 0, 0);
    if (cieloDinamico) {
      /* Real sky of the configured city (solar time, sun, moon and its phase, clouds, and live weather) in the window strip;
         in front, the skyline, frames, clock, and EXIT sign. */
      var CM = raiz.CieloLocal;
      CM.dibujarCieloVentana(ctx, { x: 0, y: 0, w: W, h: VENTANA_H }, new Date(), CM.climaActual(), t);
      ventanalEncima();
    }
    rotulosVentanal(t);
    var porPos = {};
    /* The desk stays on if its bot stepped away for a moment; the base only charges whoever is on it. */
    M.robots.forEach(function (r, i) { if (r.estado === 'work' || r.estado === 'wait' || VISTA[i] === r) porPos[r.x + ',' + r.y] = r; });
    escena(VISTA, PANELES, PLANO, MUROS).forEach(function (e) { pintarElemento(e, t, porPos); });
    if (noche) {
      px(0, VENTANA_H + 3, W, H - VENTANA_H - 3, 'rgba(14, 16, 52, 0.26)');
      luces(porPos);
    }
    dibujarPantallasVivas();   // after the tint, so the map and chart are not washed out
    VISTA.forEach(function (r) { avisoEstado(r, t); });
  }
  /* ---------- View state ---------- */
  var CLAVE_MAPA = 'mc-mapa';
  var elegido = 'oficina';
  /* Single map: Pixel office 3/4. There is no longer a selector or classic map. */
  var M = { robots: [], sinSitio: [], cuenta: { work: 0, wait: 0, charge: 0, sleep: 0 } };
  var VISTA = [], trafico = crearTrafico();   // VISTA: the robots of M with their on-screen position
  var K = kpis(null);
  var ultimos = null;
  var raiz_, lienzo, g, cam = { x: 0, y: 0, z: 0.4 }, encajado = true, punteros = new Map(), gesto = null, pinza = null, encima = null, sobreSalida = false, sobreCielo = null, visto = 0, bucle = 0;

  function leerLuz() {
    var v = parseFloat(document.documentElement.style.getPropertyValue('--sn'));
    noche = !(v <= 0.5);
    conHorario(M.robots, noche);
    if (raiz_) raiz_.dataset.luz = noche ? 'noche' : 'dia';
  }

  function actualizar(datos) {
    if (!datos) return;
    ultimos = datos;
    var movido = limpiarGrupos(datos);
    if (amueblar(datos)) { movido = true; laminas.clear(); }
    if (movido) { PLANO = plano(); MUROS = murosCristal(); Object.keys(puntos_).forEach(function (k) { delete puntos_[k]; }); }
    M = mapear(datos, Date.now());
    leerLuz();
    trafico.paso(M.robots, 0); VISTA = trafico.vista(M.robots);
    K = kpis(datos);
    pintarResumen();
  }

  function el(tag, attrs, texto) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (texto != null) n.textContent = texto;
    return n;
  }

  function pintarResumen() {
    var r = document.getElementById('opResumen'); if (!r) return;
    r.textContent = '';
    ESTADOS.forEach(function (e) {
      var s = el('span', { 'data-estado': e });
      s.appendChild(el('i', {}));
      var textos = window.MC_I18N || {};
      var nombres = { work: textos.stateWork || NOMBRE_ESTADO.work, wait: textos.stateWait || 'Waiting', charge: textos.stateCharge || NOMBRE_ESTADO.charge, sleep: textos.stateSleep || NOMBRE_ESTADO.sleep };
      s.appendChild(document.createTextNode((nombres[e] || NOMBRE_ESTADO[e]) + ' ' + M.cuenta[e]));
      r.appendChild(s);
    });
    var te = M.robots.filter(function (x) { return x.esperaPersona; });
    var esperaTxt = (window.MC_I18N && window.MC_I18N.waitingOn) || 'Waiting on you';
    var sinSitioTxt = (window.MC_I18N && window.MC_I18N.noSeat) || 'No desk';
    te.forEach(function (x) { r.appendChild(el('button', { type: 'button', 'data-bot': x.id, 'class': 'op-espera' }, esperaTxt + ': ' + x.nombre)); });
    M.sinSitio.forEach(function (x) { r.appendChild(el('button', { type: 'button', 'data-bot': x.id }, sinSitioTxt + ': ' + x.nombre)); });
    etiquetarControles();
  }

  function etiquetarControles() {
    var textos = window.MC_I18N || {};
    var mapa = {
      menos: [textos.zoomOut || 'Zoom out', textos.zoomOut || 'Zoom out'],
      mas: [textos.zoomIn || 'Zoom in', textos.zoomIn || 'Zoom in'],
      ajustar: [textos.fitAll || 'Fit all', textos.fitAllTitle || 'Show the whole office'],
      full: [textos.fullscreen || 'Full screen', textos.fullscreen || 'Full screen']
    };
    document.querySelectorAll('[data-op]').forEach(function (boton) {
      var par = mapa[boton.getAttribute('data-op')];
      if (!par) return;
      if (boton.getAttribute('data-op') === 'ajustar' || boton.getAttribute('data-op') === 'full') boton.textContent = par[0];
      boton.title = par[1];
      boton.setAttribute('aria-label', par[1]);
    });
    var lienzoNodo = document.getElementById('opLienzo');
    if (lienzoNodo && textos.officeCanvas) lienzoNodo.setAttribute('aria-label', textos.officeCanvas);
  }

  /* ---------- Camera ---------- */
  function tam() { return { w: lienzo.clientWidth || 1, h: lienzo.clientHeight || 1 }; }
  function minimo() { var t = tam(); return Math.min(t.w / W, t.h / H); }
  /* Zoom used to be rounded to a whole buffer pixel (multiples of 1/escalaInterna = 0.5):
     each wheel step (x1.15) or pinch returned to the same value and zoom got stuck
     (in full screen, it did not even move). The camera is no longer rounded; drawing stays on whole pixels. */
  function zoomNitido(z) { return Math.max(minimo(), Math.min(3, z)); }
  function acotar() {
    var t = tam();
    cam.z = zoomNitido(Math.max(minimo(), Math.min(3, cam.z)));
    var vw = t.w / cam.z, vh = t.h / cam.z;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, cam.x));
    cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, cam.y));
  }
  function ajustar() { cam.z = minimo(); cam.x = 0; cam.y = 0; encajado = false; acotar(); }
  /* On narrow screens the height is filled and the view is dragged; otherwise the whole office is shown. */
  function inicial() { var t = tam(); cam.z = t.w < 700 ? t.h / H : minimo(); cam.x = 0; cam.y = 0; encajado = true; acotar(); }
  function zoom(f, sx, sy) {
    var t = tam();
    if (sx == null) { sx = t.w / 2; sy = t.h / 2; }
    var mx = cam.x + sx / cam.z, my = cam.y + sy / cam.z;
    var min = minimo();
    cam.z = Math.max(min, Math.min(3, cam.z * f));
    if (cam.z <= min * 1.001) { ajustar(); return; }   // fully zoomed out: whole view, centered
    cam.x = mx - sx / cam.z; cam.y = my - sy / cam.z;
    encajado = false; acotar();
  }
  function aPantalla(x, y) { return { x: (x - cam.x) * cam.z, y: (y - cam.y) * cam.z }; }

  function pastilla(texto, x, y, fondo, color, cuerpo, borde, acotarVista) {
    g.font = '700 ' + cuerpo + "px 'Noto Sans', sans-serif";
    var w = Math.ceil(g.measureText(texto).width) + 8, h = cuerpo + 6;
    if (acotarVista) {
      var s = tam();
      x = Math.max(2, Math.min(s.w - w - 2, x));
      y = Math.max(2, Math.min(s.h - h - 2, y));
    }
    g.fillStyle = fondo; g.fillRect(Math.round(x), Math.round(y), w, h);
    if (borde) { g.strokeStyle = borde; g.lineWidth = 1; g.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, w - 1, h - 1); }
    g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(texto, Math.round(x) + 4, Math.round(y) + 3);
    return w;
  }
  /* Question bubble: to the right of the alert, or to the left if it does not fit there, and always above the "?". */
  function globoPregunta(r, x, y) {
    g.font = "700 11px 'Noto Sans', sans-serif";
    var s = tam(), medir = function (t) { return g.measureText(t).width; }, lineas = partirTexto(textoPregunta(r), Math.min(300, s.w - 24), 3, medir);
    var w = Math.ceil(Math.max.apply(null, lineas.map(medir))) + 12, h = lineas.length * 14 + 6, izq = x + 17;
    if (izq + w > s.w - 2) izq = x - 17 - w;
    izq = Math.round(Math.max(2, Math.min(s.w - w - 2, izq))); y = Math.round(Math.max(2, Math.min(s.h - h - 2, y - h)));
    g.fillStyle = '#b42818'; g.fillRect(izq, y, w, h);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'top';
    lineas.forEach(function (l, i) { g.fillText(l, izq + 6, y + 4 + i * 14); });
  }
  function ancho(texto, cuerpo) { g.font = '700 ' + cuerpo + "px 'Noto Sans', sans-serif"; return g.measureText(texto).width + 8; }
  var DELANTE = [MESA_CONSEJO, MESA_DEBATE, MESA_DEV].reduce(function (out, q) { return out.concat(asientosDe(q, '').slice(3)); }, []);
  /* Tip of the red alert. On the front row of a table it drops and shifts aside, so it does not cover the name of whoever sits just behind. */
  function anclaAviso(r) {
    var p = aPantalla(r.x, r.y - 30);
    if (cam.z < 0.75 || r.corre || !DELANTE.some(function (a) { return a.x === r.x && a.y === r.y; })) return p;
    return { x: p.x - 20, y: aPantalla(r.x, r.y - 62 + 23).y + 45 };   // 62: from one chair row to the other
  }
  var BORDE = { work: '#3dcc6e', wait: '#e0a020', charge: '#7ec8d8', sleep: '#8a78d8' };

  function etiquetas(t) {
    var z = cam.z, tz = Math.max(8, Math.min(13, Math.round(15 * z)));
    SALAS.forEach(function (s) {
      if (SIN_ROTULO[s.id]) return;
      var p = aPantalla(s.x + 9, s.y + 12), c = Math.max(7, Math.min(11, Math.round(15 * z)));
      var texto = s.corto, max = (s.w - 14) * z;
      while (texto.length > 3 && ancho(texto, c) > max) texto = texto.slice(0, -1);
      if (ancho(texto, c) <= max) pastilla(texto, p.x, p.y - Math.max(0, c + 6 - 13 * z), 'rgba(20,16,12,0.92)', '#f4ead8', c);
    });
    ZONAS.forEach(function (zn) {
      var p = aPantalla(zn.x + 6, zn.y);
      pastilla(zn.nombre, p.x, p.y - (tz + 6) / 2, zn.color, '#fff8ee', tz);
    });
    var puestos = [];
    function choca(a) {
      return puestos.some(function (b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; });
    }
    /* First those at their desks; running bots go on top and never push the others. The highlighted one last, so it is fully readable. */
    var turno = function (r) { return encima === r.id ? 2 : (r.pies != null ? 1 : 0); };
    [0, 1, 2].reduce(function (out, n) { return out.concat(VISTA.filter(function (r) { return turno(r) === n; })); }, []).forEach(function (r) {
      var reposo = r.estado === 'charge' || r.estado === 'sleep', suelto = r.pies != null, mio = encima === r.id;
      if (!mio && z < (reposo && !suelto ? 1.25 : 0.75)) return;
      var texto = r.nombre.replace(/^[^·]+ · /, '');
      var max = (reposo && !suelto ? HUECO_W : ESCRITORIO_W) * z - 4;
      if (mio) {
        texto = r.nombre + ' · ' + nombreEstado(r);
        if (r.motivoDestino && puedeSalir(r)) texto += ' · ' + (r.motivoDestino.length > 70 ? r.motivoDestino.slice(0, 69).trim() + '…' : r.motivoDestino);
      }
      else while (texto.length > 3 && ancho(texto, 10) > max) texto = texto.slice(0, -1);
      var p = aPantalla(r.x, r.y + 23);
      var w = ancho(texto, 10), h = 16, x = p.x - w / 2, y = p.y, intento = 0;
      if (!mio && !suelto) {
        while (choca({ x: x, y: y, w: w, h: h }) && intento < 3) { y += 12; intento++; }
        if (choca({ x: x, y: y, w: w, h: h })) return;
        puestos.push({ x: x, y: y, w: w, h: h });
      }
      pastilla(texto, x, y, '#14110e', '#f4ead8', 10, BORDE[r.estado], mio);
    });
    VISTA.forEach(function (r) {
      if (!llevaPregunta(r)) return;
      var p = anclaAviso(r), salto = Math.round(Math.sin(t * 4) * 3), y = p.y - 24 + salto;
      g.strokeStyle = 'rgba(255,92,72,' + (0.45 + 0.4 * Math.sin(t * 4)) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(p.x, y + 8, 13, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(p.x, y + 8, 9, 0, Math.PI * 2); g.fill();
      g.fillRect(p.x - 1, y + 16, 2, 8);
      g.fillStyle = '#fff'; g.font = "700 13px 'Noto Sans', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', p.x, y + 9); g.textAlign = 'left';
    });
    /* At the end, so no neighboring alert covers the text. */
    VISTA.forEach(function (r) { if (encima === r.id && llevaPregunta(r)) { var q = aPantalla(r.x, r.y - 30); globoPregunta(r, q.x, q.y - 7); } });
    if (sobreCielo && !sobreSalida && !encima && cieloDinamico) {
      var resumen = raiz.CieloLocal.resumenCielo(new Date(), raiz.CieloLocal.climaActual());
      if (resumen) pastilla(resumen, sobreCielo.x + 14, sobreCielo.y + 16, 'rgba(20, 17, 14, 0.88)', '#f4ead8', 11, '#5b6a82', true);
    }
    if (sobreSalida && enPantallaCompleta(document)) {
      var aviso = 'Exit full screen', pe = aPantalla(RECT_EXIT.x + RECT_EXIT.w / 2, RECT_EXIT.y + RECT_EXIT.h);
      pastilla(aviso, pe.x - ancho(aviso, 12) / 2, pe.y + 4, '#14110e', '#f4ead8', 12, '#f0656a', true);
    }
  }

  function pintar() {
    var t = performance.now() / 1000;
    var dpr = escalaInterna(window.devicePixelRatio || 1), s = tam();
    var bw = Math.max(2, Math.round(s.w * dpr)), bh = Math.max(2, Math.round(s.h * dpr));
    if (lienzo.width !== bw || lienzo.height !== bh) {
      lienzo.width = bw; lienzo.height = bh;
      if (encajado) inicial(); else acotar();
    }
    lienzo.style.imageRendering = 'pixelated';
    dibujarMundo(t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    nitidez(g);
    g.fillStyle = '#120e0c'; g.fillRect(0, 0, lienzo.width, lienzo.height);
    g.drawImage(mundo, Math.round(-cam.x * cam.z * dpr), Math.round(-cam.y * cam.z * dpr), Math.round(W * cam.z * dpr), Math.round(H * cam.z * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    etiquetas(t);
    if (!ultimos) pastilla('Loading bot data…', s.w / 2 - 100, s.h / 2, '#14110e', '#ffe08a', 13, '#e0b020', true);
  }

  function fotograma(ahora) {
    bucle = requestAnimationFrame(fotograma);
    if (ahora - visto < 32 || !activa()) return;   // 30 frames per second: running looks continuous
    var r = lienzo.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    trafico.paso(M.robots, Math.min(0.1, (ahora - visto) / 1000)); VISTA = trafico.vista(M.robots);
    visto = ahora; leerLuz(); pintar();
  }

  /* ---------- Pointer input ---------- */
  function punto(ev) { var r = lienzo.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function enMundo(p) { return { x: cam.x + p.x / cam.z, y: cam.y + p.y / cam.z }; }
  function robotEn(p) {
    var m = enMundo(p), margen = Math.max(0, 14 / cam.z - 18), i;
    for (i = VISTA.length - 1; i >= 0; i--) {
      var r = VISTA[i];
      if (Math.abs(m.x - r.x) <= 18 + margen && m.y >= r.y - 32 - margen && m.y <= r.y + 24 + margen) return r;
    }
    return null;
  }
  function panelEn(p) {
    var m = enMundo(p);
    return PANELES.filter(function (q) { return m.x >= q.x && m.x <= q.x + q.w && m.y >= q.y && m.y <= q.y + q.h; })[0] || null;
  }
  function irA(q) {
    if (!q.ir) return;
    var enFull = mapaExpandido(document);
    if (typeof pantallaCompleta === 'function' && enFull) pantallaCompleta(false);
    else if (enFull) { document.getElementById('ciudad').classList.remove('full'); document.documentElement.classList.remove('mapa-full'); }
    var ir = q.ir || '';
    /* Internal jump: same scroll and temporary cyan outline (.resalta) as the cards above (irA in app.js). */
    if (ir.charAt(0) === '#' && typeof raiz.irA === 'function' && raiz.irA !== irA) {
      if (enFull) setTimeout(function () { raiz.irA(ir.slice(1)); }, 80); else raiz.irA(ir.slice(1));
      return;
    }
    var d = document.querySelector(ir);
    if (d) {
      d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (ir.charAt(0) === '#' && d.classList) { d.classList.remove('resalta'); void d.offsetWidth; d.classList.add('resalta'); setTimeout(function () { d.classList.remove('resalta'); }, 2400); }
    }
  }
  function pulsar(p) {
    var r = robotEn(p);
    if (r) { if (typeof abrirFicha === 'function') abrirFicha(r.id); return; }
    var q = panelEn(p); if (q) irA(q);
  }

  function montarEventos() {
    function dosDedos() {
      var v = []; punteros.forEach(function (q) { if (v.length < 2) v.push(q); });
      if (v.length < 2) return null;
      return { d: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y), mx: (v[0].x + v[1].x) / 2, my: (v[0].y + v[1].y) / 2 };
    }
    lienzo.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      try { lienzo.setPointerCapture(ev.pointerId); } catch (_) {}
      var p = punto(ev);
      punteros.set(ev.pointerId, p);
      if (punteros.size === 1) gesto = { x: p.x, y: p.y, movido: false, pinza: false };
      else { if (!gesto) gesto = { movido: true }; gesto.movido = true; gesto.pinza = true; pinza = dosDedos(); }
    });
    lienzo.addEventListener('pointermove', function (ev) {
      var p = punto(ev), antes = punteros.get(ev.pointerId);
      if (!antes) {
        if (ev.pointerType && ev.pointerType !== 'mouse') return;
        sobreSalida = salidaEn(enMundo(p), document);
        var bajo = sobreSalida ? null : robotEn(p); encima = bajo ? bajo.id : null;
        sobreCielo = (!sobreSalida && !encima && enMundo(p).y >= 0 && enMundo(p).y < VENTANA_H - 9 && enMundo(p).x >= 0 && enMundo(p).x < W) ? p : null;
        lienzo.style.cursor = sobreSalida || encima || panelEn(p) ? 'pointer' : 'grab'; return;
      }
      punteros.set(ev.pointerId, p);
      if (punteros.size >= 2) {
        var dd = dosDedos();
        if (dd && pinza) {
          if (gesto) { gesto.movido = true; gesto.pinza = true; }
          /* The world point that was under the previous midpoint stays under the new one: pinch plus two-finger drag. */
          cam.x -= (dd.mx - pinza.mx) / cam.z; cam.y -= (dd.my - pinza.my) / cam.z;
          if (pinza.d > 0 && dd.d > 0) zoom(dd.d / pinza.d, dd.mx, dd.my); else acotar();
        }
        pinza = dd;
        return;
      }
      if (gesto && gesto.pinza) { gesto.x = p.x; gesto.y = p.y; return; }   // one finger left after the pinch: keep dragging without jumps
      if (gesto) {
        if (Math.hypot(p.x - gesto.x, p.y - gesto.y) > 5) gesto.movido = true;
        if (gesto.movido) { cam.x -= (p.x - antes.x) / cam.z; cam.y -= (p.y - antes.y) / cam.z; encajado = false; acotar(); }
      }
    });
    var soltar = function (ev) {
      if (!punteros.has(ev.pointerId)) return;
      punteros.delete(ev.pointerId);
      pinza = punteros.size >= 2 ? dosDedos() : null;
      if (ev.type === 'pointerup' && gesto && !gesto.movido && !gesto.pinza) {
        var p = punto(ev);
        /* The EXIT sign is decided on the click itself: if delayed, it could find a different full-screen state. */
        if (salidaEn(enMundo(p), document)) salirPantallaCompleta(document); else setTimeout(function () { pulsar(p); }, 0);
      }
      if (!punteros.size) gesto = null;
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    lienzo.addEventListener('pointerleave', function () { encima = null; sobreSalida = false; sobreCielo = null; });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (e) {
      document.addEventListener(e, function () { if (sobreSalida) { sobreSalida = false; lienzo.style.cursor = 'grab'; } });
    });
    lienzo.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var p = punto(ev), dy = ev.deltaY;
      if (ev.deltaMode === 1) dy *= 16; else if (ev.deltaMode === 2) dy *= 400;
      if (!dy) return;
      zoom(Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0018), p.x, p.y);
    }, { passive: false });
    lienzo.addEventListener('click', function (ev) { ev.stopPropagation(); });
  }

  function activa() { return elegido === 'oficina'; }

  function elegir(cual, guardar) {
    elegido = cual === 'clasico' ? 'clasico' : 'oficina';
    if (guardar !== false) { try { localStorage.setItem(CLAVE_MAPA, elegido); } catch (_) {} }
    document.body.classList.toggle('mapa-oficina', activa());
    document.querySelectorAll('[data-mapa]').forEach(function (b) {
      var on = b.dataset.mapa === elegido; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (activa()) { inicial(); return; }
    /* When returning to the previous map it must be measured again: it was hidden. */
    try {
      if (typeof V !== 'undefined') { V.ini = false; sigEscena = ''; sigInt = ''; pintarCiudad(); }
      var v3 = null; try { v3 = localStorage.getItem('mc-vista'); } catch (_) {}
      if (v3 === '3d' && window.Modo3D && window.Modo3D.modo() !== '3d') window.Modo3D.elegir('3d');
    } catch (e) { console.warn('Map:', e && e.message ? e.message : e); }
  }

  /* ---------- Bot card: the old SVG is replaced by the real sprite, without touching app.js ---------- */
  var avatar = null, bucleAvatar = 0, vistoAvatar = 0;
  function modoFicha(ficha, nombre) {
    var b = ficha.querySelector('[data-prev].on'), prev = b ? b.dataset.prev : 'trabaja';
    if (prev !== 'reposo') return prev;
    var r = M.robots.filter(function (x) { return x.clave === clave(nombre); })[0];
    return r && r.estado !== 'work' ? r.estado : 'reposo';
  }
  function ponerAvatar() {
    var ficha = document.getElementById('ficha'), caja_ = ficha.querySelector('.avatar'), h3 = ficha.querySelector('h3');
    if (!caja_ || !h3) { avatar = null; return; }
    var viejo = caja_.querySelector('svg'), r = viejo ? viejo.getBoundingClientRect() : { width: 0, height: 0 };
    var dpr = window.devicePixelRatio || 1, ancho_ = Math.max(caja_.clientWidth, r.width), alto_ = Math.max(r.height, ancho_);
    /* Whole pixel on screen and never below 2x: 60x72 at minimum. */
    var k = Math.max(Math.ceil(2 * dpr), Math.floor(Math.min(ancho_ / AVATAR.w, alto_ / AVATAR.h) * dpr));
    var c = document.createElement('canvas'), nombre = h3.textContent;
    c.width = AVATAR.w * k; c.height = AVATAR.h * k;
    c.style.cssText = 'display:block;margin:auto;image-rendering:pixelated;width:' + c.width / dpr + 'px;height:' + c.height / dpr + 'px';
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Sprite of ' + nombre);
    caja_.textContent = '';
    caja_.appendChild(c);
    avatar = { canvas: c, ficha: ficha, nombre: nombre };
    vistoAvatar = 0; cancelAnimationFrame(bucleAvatar); animarAvatar(performance.now());
  }
  function animarAvatar(ahora) {
    if (!avatar || !avatar.canvas.isConnected) { avatar = null; return; }
    bucleAvatar = requestAnimationFrame(animarAvatar);
    if (vistoAvatar && ahora - vistoAvatar < 40) return;
    vistoAvatar = ahora;
    renderBotAvatar(avatar.canvas, avatar.nombre, modoFicha(avatar.ficha, avatar.nombre), ahora / 1000);
  }
  function vigilarFicha() {
    var ficha = document.getElementById('ficha'); if (!ficha) return;
    /* Direct children only: the app redraws the whole card, so our change does not retrigger itself. */
    new MutationObserver(ponerAvatar).observe(ficha, { childList: true });
    ponerAvatar();
  }

  function montar() {
    var ciudad = document.getElementById('ciudad'); if (!ciudad) return;
    raiz_ = el('div', { id: 'oficinaPixel' });
    lienzo = el('canvas', { id: 'opLienzo', 'aria-label': 'Pixel office showing each bot status' });
    var ctl = el('div', { 'class': 'op-zoom' });
    [['menos', '−', 'Zoom out'], ['mas', '+', 'Zoom in'], ['ajustar', 'Fit all', 'Show the whole office'], ['full', 'Full screen', 'Full screen']].forEach(function (b) {
      var n = el('button', { type: 'button', 'data-op': b[0], title: b[2], 'aria-label': b[2] }, b[1]);
      n.addEventListener('click', function () {
        if (b[0] === 'mas') zoom(1.3);
        else if (b[0] === 'menos') zoom(1 / 1.3);
        else if (b[0] === 'ajustar') ajustar();
        else if (typeof pantallaCompleta === 'function') { pantallaCompleta(!ciudad.classList.contains('full')); setTimeout(ajustar, 60); }
      });
      ctl.appendChild(n);
    });
    raiz_.appendChild(lienzo); raiz_.appendChild(ctl);
    ciudad.appendChild(raiz_);
    ciudad.parentNode.insertBefore(el('div', { id: 'opResumen', 'class': 'op-resumen', 'aria-live': 'polite' }), ciudad.nextSibling);
    g = lienzo.getContext('2d', { alpha: false });
    lienzo.style.imageRendering = 'pixelated';
    nitidez(g);
    montarEventos();
    elegido = 'oficina';
    document.body.classList.toggle('mapa-oficina', activa());
    document.querySelectorAll('[data-mapa]').forEach(function (b) { var on = b.dataset.mapa === elegido; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    leerLuz(); pintarResumen();
    if (typeof D !== 'undefined' && D) actualizar(D);
    bucle = requestAnimationFrame(fotograma);
  }

  raiz.OficinaPixel = {
    activa: activa, elegir: elegir, actualizar: actualizar, ajustar: ajustar,
    estado: function () { return M; }, enMovimiento: function () { return VISTA.filter(function (r) { return r.pies != null; }); }, kpisActuales: function () { return K; },
    enPantalla: function (id) { var r = VISTA.filter(function (x) { return x.id === id; })[0]; if (!r) return null; var p = aPantalla(r.x, r.y - 6), c = lienzo.getBoundingClientRect(); return { x: c.left + p.x, y: c.top + p.y }; },
    mirar: function (mx, my, z) { var t = tam(); cam.z = z; cam.x = mx - t.w / z / 2; cam.y = my - t.h / z / 2; encajado = false; acotar(); },
    nitidez: function () {
      return {
        dpr: window.devicePixelRatio || 1,
        escala: escalaInterna(window.devicePixelRatio || 1),
        mundo: { w: mundo.width, h: mundo.height, escala: MUNDO_ESCALA },
        lienzo: { w: lienzo.width, h: lienzo.height, cssW: lienzo.clientWidth, cssH: lienzo.clientHeight },
        smoothingMundo: ctx.imageSmoothingEnabled,
        smoothingVista: g.imageSmoothingEnabled,
        rendering: lienzo.style.imageRendering || getComputedStyle(lienzo).imageRendering
      };
    }
  };
  Object.keys(PURO).forEach(function (k) { raiz.OficinaPixel[k] = PURO[k]; });
  montar();
  if (cieloDinamico) raiz.CieloLocal.iniciarClima('/api/weather', 600000);   // local weather every 10 min
  vigilarFicha();
})(typeof window !== 'undefined' ? window : globalThis);
