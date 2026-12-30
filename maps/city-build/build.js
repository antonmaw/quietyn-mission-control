/* Construction layers (SVG) for every building of the city view: plot with fences, foundations, one floor per finished milestone,
   scaffolding, crane, and finished building. Changing a milestone in city.json changes the building. */
// Full backgrounds recomposed from emp: no cut-outs or overlaid SVG patches.
function faseObra(hechos) { return hechos >= 9 ? 9 : hechos >= 5 ? 5 : 0; }
function fondoObra(e, modo) {
  return e && e.id === 'obra' ? `img/city-build-phase${faseObra(hitosHechos(e))}-${modo === 'noche' ? 'night' : 'day'}.webp?v=fuente3`
    : (modo === 'noche' ? 'img/city-night-lights-off.webp' : 'img/city-daytime.webp');
}
const OB = { vistos: {}, nuevo: {}, DUR: 2600 };
try { OB.vistos = JSON.parse(localStorage.getItem('mc-hitos') || '{}') || {}; } catch (_) { OB.vistos = {}; }
function nivelDetectar(edificios) { // NEW LEVEL: more finished milestones than this browser has seen. A level is announced once per browser.
  let cambio = false;
  edificios.forEach(e => { if (!e.hitos) return; const n = hitosHechos(e), v = OB.vistos[e.id];
    if (n > (v || 0)) OB.nuevo[e.id] = { n, t: Date.now() };
    if (v !== n) { OB.vistos[e.id] = n; cambio = true; } });
  if (cambio) try { localStorage.setItem('mc-hitos', JSON.stringify(OB.vistos)); } catch (_) {}
}
function nivelActivo(e) { const o = OB.nuevo[e.id]; return o && Date.now() - o.t < OB.DUR ? o : null; }
const P = a => a.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
const poli = (pts, f, extra = '') => `<polygon points="${P(pts)}" fill="${f}" ${extra}/>`;
const linea = (a, b, st, w = 1, extra = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${st}" stroke-width="${w}" ${extra}/>`;
function caraI(o, j, a, u, v) { return [o.cx - o.w + u * o.w, o.cy + u * o.h - (j + v) * a]; }   // left face: u 0→1 from left to front corner
function caraD(o, j, a, u, v) { return [o.cx + u * o.w, o.cy + o.h - u * o.h - (j + v) * a]; }  // right face: u 0→1 from front corner to the right
function rect4(f, o, j, a, u0, u1, v0, v1) { return [f(o, j, a, u0, v0), f(o, j, a, u1, v0), f(o, j, a, u1, v1), f(o, j, a, u0, v1)]; }
/* Tower crane of a building. The arm stays over its own plot. */
function gruaDe(e) {
  const o = e.obra, top = plantasObra(e) * o.alto, mx = o.cx - o.w * .95, my = o.cy + o.h * .98, Hm = Math.max(118, top + 82), ty = my - Hm, brazo = 104, contra = 30, hx = mx + brazo * .84, hy = ty + 7;
  return { mx, my, Hm, ty, brazo, contra, hx, hy, hf: hy + 16 };
}
function obraCapas(e, act) { // returns { base, luces }: base sits under the night light; luces = warm windows (only with an active bot)
  const o = e.obra, n = plantasObra(e), a = o.alto, muro = o.muro || ['#c9c0ad', '#9d9482', '#efe8d6', '#cfc7b3'], techo = o.techo || ['#1c2e72', '#16245a'], top = n * a, nv = nivelActivo(e), el = nv ? Date.now() - nv.t : 0;
  const fin = e.estado !== 'obras', anim = j => nv && j === n - 1 ? `class="subir" style="animation-delay:-${el}ms"` : '';
  let b = '', l = '';
  const suelo = [[o.cx - o.w, o.cy], [o.cx, o.cy - o.h], [o.cx + o.w, o.cy], [o.cx, o.cy + o.h]];
  if (e.vallas && !fin) { // construction fences around the plot (behind the building)
    const par = o.parcela; for (let i = 0; i < par.length; i++) { const p = par[i], q = par[(i + 1) % par.length], back = (p[1] + q[1]) / 2 < o.cy;
      if (!back) continue; b += poli([p, q, [q[0], q[1] - 9], [p[0], p[1] - 9]], '#e9e4cc', 'fill-opacity=".42" stroke="#d9822b" stroke-width=".9"');
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(2, Math.round(L / 26)); for (let s = 0; s <= m; s++) { const x = p[0] + (q[0] - p[0]) * s / m, y = p[1] + (q[1] - p[1]) * s / m; b += linea([x, y], [x, y - 10], '#6a5a3a', 1.6); } }
  }
  // foundations / slab (whenever it is under construction and there are no floors yet, or as a plinth)
  if (!fin) { b += poli(suelo.map(q => [q[0], q[1] + 1]), '#8c8a80', 'stroke="#4b4a45" stroke-width="1"') + poli(suelo.map((q, i) => [o.cx + (q[0] - o.cx) * .82, o.cy + (q[1] - o.cy) * .82]), n ? '#77756c' : '#5a4b3b', 'stroke="#3a342c" stroke-width=".8"');
    if (!n) for (let s = 0; s < 9; s++) { const u = s / 8, x = o.cx - o.w * .7 + u * o.w * 1.4, y = o.cy + (u < .5 ? 0.3 : -0.3) * o.h * .3; b += linea([x, y], [x, y - 7 - (s % 3)], '#2f2a26', 1.2); b += linea([x - 4, y - 5 - (s % 3)], [x + 4, y - 5 - (s % 3)], '#2f2a26', .8); } }
  // floors
  for (let j = 0; j < n; j++) {
    let f = `<g ${anim(j)}>`;
    f += poli([caraI(o, j, a, 0, 0), caraI(o, j, a, 1, 0), caraI(o, j, a, 1, 1), caraI(o, j, a, 0, 1)], muro[0], 'stroke="#3a3328" stroke-width=".8"');
    f += poli([caraD(o, j, a, 0, 0), caraD(o, j, a, 1, 0), caraD(o, j, a, 1, 1), caraD(o, j, a, 0, 1)], muro[1], 'stroke="#3a3328" stroke-width=".8"');
    f += linea(caraI(o, j, a, 0, 1), caraI(o, j, a, 1, 1), muro[2], 1.4) + linea(caraD(o, j, a, 0, 1), caraD(o, j, a, 1, 1), muro[3], 1.4);
    [[.1, .3], [.41, .59], [.7, .9]].forEach(w => { const wi = rect4(caraI, o, j, a, w[0], w[1], .3, .78), wd = rect4(caraD, o, j, a, w[0], w[1], .3, .78);
      f += poli(wi, fin ? '#27427d' : '#1d2f58', 'stroke="#c9ccdc" stroke-width=".7"') + poli(wd, fin ? '#1f3468' : '#18264a', 'stroke="#b5b9cf" stroke-width=".7"');
      if (act) l += poli(wi, '#ffb347', 'opacity=".95"') + poli(wd, '#ff9a2e', 'opacity=".95"'); });
    b += f + '</g>';
  }
  if (e.vallas && !fin) { const par = o.parcela; for (let i = 0; i < par.length; i++) { const p = par[i], q = par[(i + 1) % par.length]; if ((p[1] + q[1]) / 2 < o.cy) continue;
    b += poli([p, q, [q[0], q[1] - 7], [p[0], p[1] - 7]], '#e9e4cc', 'fill-opacity=".38" stroke="#d9822b" stroke-width=".9"');
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(2, Math.round(L / 26)); for (let s = 0; s <= m; s++) { const x = p[0] + (q[0] - p[0]) * s / m, y = p[1] + (q[1] - p[1]) * s / m; b += linea([x, y], [x, y - 8], '#6a5a3a', 1.6); } } }
  // roof terrace
  const T = [[o.cx - o.w, o.cy - top], [o.cx, o.cy - o.h - top], [o.cx + o.w, o.cy - top], [o.cx, o.cy + o.h - top]];
  if (n) { b += poli(T, techo[0], 'stroke="#aab0cc" stroke-width="1.6"') + poli(T.map(q => [o.cx + (q[0] - o.cx) * .86, (o.cy - top) + (q[1] - (o.cy - top)) * .86]), techo[1]);
    if (fin) { b += poli([[o.cx - 22, o.cy - top - 6], [o.cx + 2, o.cy - top - 18], [o.cx + 26, o.cy - top - 6], [o.cx + 2, o.cy - top + 6]], '#2f6fc8', 'stroke="#cfe0ff" stroke-width=".8"') + linea([o.cx + 30, o.cy - top - 4], [o.cx + 30, o.cy - top - 24], '#cfd3e0', 1.4) + `<circle cx="${o.cx + 30}" cy="${o.cy - top - 25}" r="2" fill="#ff5a4d"/>`; } }
  // site hut (always while under construction): the bot office when there are no floors yet
  if (!fin) { const cx = o.cx + o.w * .55, cy = o.cy + o.h * 1.05, w = 15, h = 7.5, hh = 12, c = [cx, cy];
    b += poli([[cx - w, cy], [cx, cy + h], [cx, cy + h - hh], [cx - w, cy - hh]], '#c4a24a', 'stroke="#3a2f12" stroke-width=".7"') + poli([[cx, cy + h], [cx + w, cy], [cx + w, cy - hh], [cx, cy + h - hh]], '#9c7f35', 'stroke="#3a2f12" stroke-width=".7"') + poli([[cx - w, cy - hh], [cx, cy - h - hh], [cx + w, cy - hh], [cx, cy + h - hh]], '#d9d2b8', 'stroke="#3a2f12" stroke-width=".7"');
    const v1 = [[cx - 11, cy + 1], [cx - 4, cy + 4.5], [cx - 4, cy - 3], [cx - 11, cy - 6.5]], v2 = [[cx + 4, cy + 4.5], [cx + 11, cy + 1], [cx + 11, cy - 6.5], [cx + 4, cy - 3]];
    b += poli(v1, '#2a3550') + poli(v2, '#222c44'); if (act && !n) l += poli(v1, '#ffb347') + poli(v2, '#ff9a2e'); }
  // scaffolding (the top two floors, or all of them if there are fewer) + net
  if (e.andamios && !fin) { const j0 = Math.max(0, n - 2), alto = (n - j0) * a + a * .9;
    [[caraI, '#3f7a46'], [caraD, '#356b3d']].forEach(([cara, col]) => { const q = (u, y) => { const p = cara(o, 0, a, u, 0); return [p[0], p[1] - j0 * a - y]; };
      b += poli([q(0, 0), q(1, 0), q(1, alto), q(0, alto)], col, 'fill-opacity=".22"');
      for (let s = 0; s <= 5; s++) b += linea(q(s / 5, 0), q(s / 5, alto), '#d6b24a', 1.3);
      for (let r = 0; r <= (n - j0) + 1; r++) { const y = Math.min(alto, r * a); b += linea(q(0, y), q(1, y), '#d6b24a', 1.1); }
      for (let s = 0; s < 5; s++) b += linea(q(s / 5, 0), q((s + 1) / 5, alto * .5), '#b99633', .7); });
    if (!n) b += ''; }
  // tower crane
  if (e.grua && !fin) { const { mx, my, Hm, ty, brazo, contra, hx, hy, hf } = gruaDe(e), am = '#e8b923', os = '#4a3b0a';
    for (let y = 0; y < Hm; y += 14) { b += linea([mx - 3, my - y], [mx + 3, my - y - 14], am, 1) + linea([mx + 3, my - y], [mx - 3, my - y - 14], am, 1); }
    b += linea([mx - 3, my], [mx - 3, ty], os, 1.6) + linea([mx + 3, my], [mx + 3, ty], os, 1.6) + poli([[mx - 10, my + 3], [mx, my + 8], [mx + 10, my + 3], [mx, my - 2]], '#555');
    b += poli([[mx - 4, ty], [mx + 4, ty], [mx, ty - 14]], am, `stroke="${os}" stroke-width=".7"`) + linea([mx, ty - 14], [mx + brazo * .8, ty + 3], am, 1.6) + linea([mx, ty - 14], [mx - contra + 6, ty + 4], am, 1.6);
    b += linea([mx - 3, ty + 1], [mx + brazo, ty + 8], os, 2.2) + linea([mx - 3, ty + 1], [mx - contra + 6, ty + 4], os, 2.2) + poli([[mx - contra, ty + 2], [mx - contra + 12, ty + 2], [mx - contra + 12, ty + 12], [mx - contra, ty + 12]], '#6a6a6a') + poli([[mx - 6, ty + 1], [mx + 6, ty + 1], [mx + 6, ty + 9], [mx - 6, ty + 9]], am, `stroke="${os}" stroke-width=".7"`);
    b += linea([hx, hy], [hx, hf], '#222', .9) + poli([[hx - 3, hf], [hx + 3, hf], [hx + 3, hf + 6], [hx - 3, hf + 6]], '#d9822b'); }
  return { base: b, luces: l };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { OB, faseObra, fondoObra, nivelDetectar, nivelActivo, gruaDe, obraCapas };
