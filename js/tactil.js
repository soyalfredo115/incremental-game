/* TÁCTIL — los controles de teléfono y tableta. Media pantalla izquierda: palanca donde se apoye el pulgar.
   El resto: arrastrar gira la vista y un toque corto da un tirón. El botón grande también gira al arrastrarlo,
   para apuntar y cortar con el mismo dedo. entrada.js le pasa `m`: por ahí entra todo al juego. */
'use strict';
(function () {
  const T = K.Tactil = { activo: false, suelta() {} }, RADIO = 52, TOQUE_MS = 230, TOQUE_PX = 12, GIRO = 0.0055, $ = (id) => document.getElementById(id);
  let botones = {}, util = '';

  T.enciende = function () {
    T.activo = true; K.Entrada.modo = 'tactil'; $('tactil').hidden = false; for (const [a, t] of [['cortar', 'Arrancar'], ['saltar', 'Saltar'], ['pausa', 'Pausa']]) botones[a].setAttribute('aria-label', K.tr(t)); document.body.classList.add('tactil');
  };
  /** En el navegador del teléfono: pantalla entera y tumbada, si deja. En la aplicación ya lo está. */
  T.pantallaEntera = function () {
    const d = document.documentElement; if (K.Plat.nombre !== 'web' || !matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !d.requestFullscreen) return;
    try { d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* se juega sin pantalla entera */ }
  };

  T.monta = function (cv, juega, m) {
    const caja = $('tactil'), pal = $('palanca'), bola = pal.firstElementChild; let palanca = null, ox = 0, oy = 0;
    const giran = new Map(); // dedo → { x, y, x0, y0, t, toque }
    for (const b of caja.querySelectorAll('button')) botones[b.dataset.a] = b;

    // si el dedo tarda en levantarse, Android lo toma por una pulsación larga y se calla el clic: lo damos nosotros
    let largo = null; const boton = (e) => { const b = e.target.closest && e.target.closest('button'); return b && !caja.contains(b) ? b : null; };
    addEventListener('contextmenu', (e) => { if (e.pointerType !== 'mouse') largo = boton(e); });
    addEventListener('pointerup', (e) => { const b = largo; largo = null; if (b && e.pointerType === 'touch' && !b.disabled && b.contains(document.elementFromPoint(e.clientX, e.clientY))) b.click(); });
    for (const t of ['pointerdown', 'pointercancel']) addEventListener(t, () => { largo = null; }, true);

    const mueve = (x, y) => { const dx = x - ox, dy = y - oy, l = Math.hypot(dx, dy), k = l > RADIO ? RADIO / l : 1, f = l < 5 ? 0 : 1; bola.style.transform = `translate(${dx * k}px, ${dy * k}px)`; pal.classList.toggle('corre', l > RADIO * 0.97); m.anda(dx * k / RADIO * f, -dy * k / RADIO * f); };
    const quieta = () => { palanca = null; m.anda(0, 0); bola.style.transform = pal.style.left = pal.style.top = pal.style.bottom = ''; pal.classList.remove('viva', 'corre'); };
    const apoya = (e, toque) => giran.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, toque });

    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !juega()) return; e.preventDefault(); T.enciende();
      if (palanca === null && e.clientX < innerWidth * 0.42) { palanca = e.pointerId; ox = e.clientX; oy = e.clientY; pal.style.left = ox - pal.offsetWidth / 2 + 'px'; pal.style.top = oy - pal.offsetHeight / 2 + 'px'; pal.style.bottom = 'auto'; pal.classList.add('viva'); mueve(ox, oy); } else apoya(e, true);
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerId === palanca) { mueve(e.clientX, e.clientY); return; } const d = giran.get(e.pointerId); if (!d) return;
      m.gira((e.clientX - d.x) * GIRO, (e.clientY - d.y) * GIRO * 0.85); d.x = e.clientX; d.y = e.clientY;
    });
    const suelta = (e) => {
      if (e.pointerId === palanca) quieta(); const d = giran.get(e.pointerId); if (!d) return; giran.delete(e.pointerId);
      if (e.type === 'pointerup' && d.toque && e.timeStamp - d.t < TOQUE_MS && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < TOQUE_PX && juega()) m.golpe();
    };
    addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

    for (const [a, b] of Object.entries(botones)) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (a === 'cortar') { b.setPointerCapture(e.pointerId); b.classList.add('dentro'); m.corta(true); apoya(e, false); } else m.da(a); });
    for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) botones.cortar.addEventListener(q, () => { botones.cortar.classList.remove('dentro'); m.corta(false); });
    // al pausar o abrir las mejoras no debe quedar ningún dedo apoyado
    T.suelta = () => { quieta(); giran.clear(); botones.cortar.classList.remove('dentro'); };
    for (const q of ['touchstart', 'touchmove']) cv.addEventListener(q, (e) => e.preventDefault(), { passive: false });
    for (const q of ['gesturestart', 'dblclick']) document.addEventListener(q, (e) => e.preventDefault());
  };

  /** Pone al día los botones: la figura de la herramienta en el grande, y lo que se puede hacer aquí en el naranja. */
  T.anda = function () {
    if (!T.activo) return; const id = K.Jugador.def.id;
    if (id !== util) { const s = document.querySelector(`#cinto [data-id=${id}] svg`); if (s) { util = id; botones.cortar.replaceChildren(s.cloneNode(true)); } }
    const u = $('usar'), t = u.hidden ? '' : u.lastElementChild.textContent, b = botones.usar; if (b.hidden !== !t) b.hidden = !t; if (t && b.textContent !== t) b.textContent = t; b.classList.toggle('pobre', u.classList.contains('pobre'));
  };
})();
