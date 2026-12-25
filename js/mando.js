/* MANDO — lee el mando una vez por fotograma. Jugando, entrada.js usa Mando.ejes, gatillo y nuevos.
   En los menús, la cruceta o la palanca mueven el foco, A pulsa, B vuelve y LB / RB cambian de pestaña.
   También vibra y dice qué dibujo lleva cada botón según la marca. */
'use strict';
(function () {
  const U = K.U, I = K.Entrada, D = K.Mando = { ejes: [0, 0, 0, 0], gatillo: 0, corre: false, nuevos: {}, marca: 'xbox', vibracion: true }, $ = (id) => document.getElementById(id);
  const BOTON = { 0: 'saltar', 2: 'usar', 3: 'mejoras', 8: 'mejoras', 9: 'pausa', 5: 'mas', 4: 'menos', 15: 'mas', 14: 'menos' }, DIBUJO = { xbox: { usar: 'X', mejoras: 'Y' }, playstation: { usar: '□', mejoras: '△' }, nintendo: { usar: 'Y', mejoras: 'X' } };
  let antes = [], ultimo = -1, trota = false, sigue = 0, dir = null, conMando = false;
  D.boton = (a) => DIBUJO[D.marca][a] || '';
  const marca = (id) => (/054c|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? 'playstation' : /057e|nintendo|switch|joy-con/i.test(id) ? 'nintendo' : 'xbox');
  /** Zona muerta redonda, para que las diagonales no se enganchen a los ejes. */
  const palanca = (x = 0, y = 0, curva = 1) => { const l = Math.hypot(x, y), m = 0.17; if (l < m) return [0, 0]; const k = Math.pow(Math.min(1, (l - m) / (0.96 - m)), curva) / l; return [x * k, y * k]; };
  const pulsado = (p, i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5), vivo = (p) => p.buttons.some((b) => b.pressed) || p.axes.slice(0, 4).some((v) => Math.abs(v) > 0.35);

  /** El último que se haya tocado: puede haber varios conectados. */
  function elige() { let l = []; try { l = [...navigator.getGamepads()].filter((p) => p && p.connected && p.buttons.length > 9); } catch (e) { /* sin mandos */ } const p = l.find((q) => q.index !== ultimo && vivo(q)) || l.find((q) => q.index === ultimo) || l[0]; if (p && p.index !== ultimo) { ultimo = p.index; D.marca = marca(p.id); antes = p.buttons.map((b, i) => pulsado(p, i)); } return p || null; }

  D.anda = function (dt) {
    const p = elige(), menu = !K.jugando || K.UI.panel; D.nuevos = {}; D.ejes = [0, 0, 0, 0]; D.gatillo = 0; D.corre = false;
    if (!p) { if (ultimo >= 0) { ultimo = -1; if (I.modo === 'mando') { I.modo = 'teclado'; if (K.jugando) K.UI.pausa(); } } marcaModo(); return; }
    if (vivo(p)) I.modo = 'mando'; marcaModo(); const izq = palanca(p.axes[0], p.axes[1]), der = palanca(p.axes[2], p.axes[3], 1.7), da = p.buttons.map((b, i) => { const si = pulsado(p, i), v = si && !antes[i]; antes[i] = si; return v; });
    if (!menu) { D.ejes = [...izq, ...der]; D.gatillo = p.buttons[7] ? p.buttons[7].value : 0; if (da[10]) trota = !trota; if (!izq[0] && !izq[1]) trota = false; D.corre = trota || pulsado(p, 6); da.forEach((v, i) => { if (v && BOTON[i]) D.nuevos[BOTON[i]] = true; }); dir = null; return; }
    if (K.jugando) for (const i of [3, 8, 9]) if (da[i]) D.nuevos[BOTON[i]] = true; // cierran el panel, como el tabulador
    navega(p, izq, der, da, dt);
  };
  function marcaModo() { const si = I.modo === 'mando'; if (si !== conMando) { conMando = si; document.body.classList.toggle('con-mando', si); } }
  for (const e of ['keydown', 'mousedown', 'mousemove']) addEventListener(e, (v) => { if (I.modo === 'mando' && (e !== 'mousemove' || Math.abs(v.movementX) + Math.abs(v.movementY) > 4)) I.modo = 'teclado'; });

  /* ----------------------------------------------------------------- menús */
  const caja = () => (!$('final').hidden ? $('final') : K.UI.panel ? $('caja') : $('menu')), sitios = (c) => [...c.querySelectorAll('button, select, input')].filter((e) => !e.disabled && e.getClientRects().length);
  const cambia = (e, d) => { if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + d + e.options.length) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); } else { e.value = +e.value + d * Math.max(+e.step, (e.max - e.min) / 20); e.dispatchEvent(new Event('input', { bubbles: true })); } };
  function mueve(dx, dy) {
    const c = caja(), l = sitios(c), a = document.activeElement; if (!l.includes(a)) { const e = (K.UI.panel && l.find((q) => q.closest('.fila'))) || l[0]; if (e) e.focus(); return; }
    if (dx && (a.tagName === 'SELECT' || a.type === 'range')) { cambia(a, dx); return; }
    const r = a.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; let m = null, md = 1e9; for (const e of l) { if (e === a) continue; const q = e.getBoundingClientRect(), ex = q.x + q.width / 2 - x, ey = q.y + q.height / 2 - y, f = dx ? ex * dx : ey * dy, s = Math.abs(dx ? ey : ex); if (f < 4) continue; const d = f + s * (dx ? 4 : 0.6); if (d < md) { md = d; m = e; } } if (m) m.focus(); else if (dy) desplaza(dy * 120);
  }
  const desplaza = (v) => { const e = K.UI.panel ? $('filas') : ['opciones', 'logros'].map($).find((q) => !q.hidden && q.scrollHeight > q.clientHeight + 2) || $('menu'); e.scrollTop += v; };
  function navega(p, izq, der, da, dt) {
    const UI = K.UI, dx = pulsado(p, 15) || izq[0] > 0.55 ? 1 : pulsado(p, 14) || izq[0] < -0.55 ? -1 : 0, dy = pulsado(p, 13) || izq[1] > 0.55 ? 1 : pulsado(p, 12) || izq[1] < -0.55 ? -1 : 0, q = dy ? '0' + dy : dx ? dx + '0' : null;
    if (q !== dir) { dir = q; sigue = 0.38; if (q) mueve(dy ? 0 : dx, dy); } else if (q && (sigue -= dt) <= 0) { sigue = 0.1; mueve(dy ? 0 : dx, dy); } if (der[1]) desplaza(der[1] * 900 * dt);
    if (da[0]) { const a = document.activeElement; if (!sitios(caja()).includes(a)) mueve(0, 1); else if (a.tagName === 'SELECT') cambia(a, 1); else { a.click(); const c = a.getAttribute('aria-controls'), l = c && !$(c).hidden ? sitios($(c)) : []; if (l.length) l[0].focus(); } }
    if (UI.panel) { if (da[1]) UI.mejoras(false); else if (da[4] || da[5]) UI.ficha(da[5] ? 1 : -1); return; }
    if (da[1] && !UI.vuelve() && UI.empezado) UI.juega(); else if (da[9] && !$('jugar').disabled) UI.juega();
  }

  /* ------------------------------------------------------------- vibración */
  D.vibra = (fuerza, ms) => { if (D.vibracion && fuerza > 0) K.Plat.vibra(fuerza, ms); };
  /** El mando que se está usando, o null. */
  D.actual = () => { try { return navigator.getGamepads()[ultimo] || null; } catch (e) { return null; } };
  /** Se engancha a los avisos del juego sin quitar los que ya hay. */
  D.monta = function () {
    const J = K.Jugador, tras = (o, k, f) => { const v = o[k]; o[k] = (...a) => { v && v(...a); f(...a); }; }, fiesta = () => D.vibra(0.7, 260);
    tras(J.oye, 'arranca', (n) => D.vibra(U.lim(0.18 + n / 160, 0, 0.5), 55)); tras(J.oye, 'resiste', () => D.vibra(0.25, 45)); tras(J.oye, 'lleno', () => D.vibra(0.35, 110)); tras(J.oye, 'oro', () => D.vibra(0.6, 180)); tras(J.oye, 'estalla', () => D.vibra(0.9, 240));
    tras(K.Eco.oye, 'campo', fiesta); tras(K.Cosas.oye, 'abre', fiesta); tras(K.Cosas.oye, 'cofre', fiesta); tras(K.Cosas.oye, 'temporada', fiesta); tras(K.Robots.oye, 'repara', fiesta);
  };
})();
