/* ENTRADA — teclado, ratón, mando y pantalla táctil, reducidos a:
     I.mz  avanzar (1) o retroceder (-1)     I.mx  a la derecha (1) o a la izquierda (-1)
     I.usa  ¿se mantiene pulsado el botón?   I.clic  ¿se acaba de pulsar? (lo apaga quien lo use)
     I.corre  correr                         I.gx, I.gy  giro de la vista en este fotograma, en radianes
     I.pulsa(a)  ¿se acaba de pulsar esa acción?   Acciones: usar saltar mejoras pausa mas menos util1 … util6
   El mando lo lee mando.js; aquí solo se suma. */
'use strict';
(function () {
  const U = K.U, I = K.Entrada = { mx: 0, mz: 0, gx: 0, gy: 0, usa: false, clic: false, corre: false, modo: 'teclado', sens: 1 };
  const TECLAS = { KeyQ: 'mejoras', Escape: 'pausa', KeyP: 'pausa', ArrowUp: 'adelante', ArrowDown: 'atras', ArrowLeft: 'izquierda', ArrowRight: 'derecha', ShiftRight: 'correr' };
  for (let i = 1; i <= 6; i++) TECLAS['Digit' + i] = TECLAS['Numpad' + i] = 'util' + i;
  /* las que se pueden cambiar en Ajustes; mandan sobre las fijas de arriba */
  I.DE_FABRICA = { adelante: 'KeyW', atras: 'KeyS', izquierda: 'KeyA', derecha: 'KeyD', correr: 'ShiftLeft', saltar: 'Space', cortar: 'KeyF', usar: 'KeyE', mejoras: 'Tab', mas: 'KeyX', menos: 'KeyZ' };
  I.teclas = Object.assign({}, I.DE_FABRICA); const accion = (c) => { for (const a in I.teclas) if (I.teclas[a] === c) return a; return TECLAS[c]; };
  const ROTULO = { Space: 'Espacio', Tab: 'Tab', ShiftLeft: 'Mayús', ShiftRight: 'Mayús der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', AltLeft: 'Alt', Enter: 'Intro', Backspace: 'Retroceso', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  I.rotulo = (c) => ROTULO[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
  /** Pone una tecla a una acción; si ya la usaba otra, se intercambian. false si es de las fijas. */
  I.asigna = (a, c) => { if (/^(Escape|Digit|Numpad\d|F\d+$|Meta)/.test(c)) return false; for (const b in I.teclas) if (b !== a && I.teclas[b] === c) I.teclas[b] = I.teclas[a]; I.teclas[a] = c; return true; };
  const teclas = new Set(); let nuevas = {}, antesUsa = false, rx = 0, ry = 0, tx = 0, tz = 0, boton = false, lienzo;
  const da = (a) => { nuevas[a] = true; }, T = (a) => { for (const c of teclas) if (accion(c) === a) return 1; return 0; };
  I.pulsa = (a) => { const v = nuevas[a]; nuevas[a] = false; return !!v; };
  I.pide = da;
  I.limpia = () => { nuevas = {}; teclas.clear(); tx = tz = rx = ry = 0; boton = I.usa = I.clic = false; };
  /** Encierra el ratón. Si el navegador no deja, se gira arrastrando. */
  I.captura = (si) => { if (I.modo === 'tactil') return; try { if (si && document.pointerLockElement !== lienzo) { const p = lienzo.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } else if (!si && document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* se gira arrastrando */ } };

  I.monta = function (cv) {
    lienzo = cv; const juega = () => K.jugando && !K.UI.panel; let arrastra = false;
    addEventListener('keydown', (e) => { if (!K.jugando) return; if (K.UI.panel) { if (['mejoras', 'pausa', 'usar'].includes(accion(e.code))) { e.preventDefault(); if (!e.repeat) K.UI.mejoras(false); } return; } if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; I.modo = 'teclado'; teclas.add(e.code); const a = accion(e.code); if (a) da(a); });
    addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', I.limpia); addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', () => { if (I.modo === 'tactil' || !juega()) return; arrastra = boton = I.clic = true; I.captura(true); }); addEventListener('mouseup', () => { arrastra = boton = false; });
    addEventListener('mousemove', (e) => { if (!juega() || I.modo === 'tactil' || !(arrastra || document.pointerLockElement === cv)) return; rx -= U.lim(e.movementX, -200, 200) * 0.0028 * I.sens; ry -= U.lim(e.movementY, -200, 200) * 0.0024 * I.sens; });
    addEventListener('wheel', (e) => { if (juega()) da(e.deltaY < 0 ? 'mas' : 'menos'); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement && !juega()) document.exitPointerLock(); // se concedió tarde, ya en un menú
      if (!document.pointerLockElement && juega() && I.modo === 'teclado') da('pausa'); });
    // táctil: palanca donde se apoya el pulgar izquierdo; a la derecha, arrastrar gira
    const caja = document.getElementById('tactil'), pal = document.getElementById('palanca'), bola = pal.firstElementChild; let dedo = null, vista = null, ox = 0, oy = 0, vx = 0, vy = 0;
    const mueve = (x, y) => { const dx = x - ox, dy = y - oy, l = Math.hypot(dx, dy), k = l > 48 ? 48 / l : 1; tx = dx * k / 48; tz = -dy * k / 48; bola.style.transform = `translate(${dx * k}px, ${dy * k}px)`; };
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || !juega()) return; I.modo = 'tactil'; caja.hidden = false; document.body.classList.add('tactil'); if (e.clientX < innerWidth * 0.45 && dedo === null) { dedo = e.pointerId; ox = e.clientX; oy = e.clientY; pal.style.left = ox - 48 + 'px'; pal.style.top = oy - 48 + 'px'; pal.style.bottom = 'auto'; } else if (vista === null) { vista = e.pointerId; vx = e.clientX; vy = e.clientY; } });
    addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mueve(e.clientX, e.clientY); else if (e.pointerId === vista) { rx -= (e.clientX - vx) * 0.006 * I.sens; ry -= (e.clientY - vy) * 0.005 * I.sens; vx = e.clientX; vy = e.clientY; } });
    const suelta = (e) => { if (e.pointerId === dedo) { dedo = null; tx = tz = 0; bola.style.transform = ''; } if (e.pointerId === vista) vista = null; }; addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
    for (const b of caja.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.dataset.a === 'cortar') { boton = I.clic = true; b.setPointerCapture(e.pointerId); } else da(b.dataset.a); });
    const corta = caja.querySelector('[data-a=cortar]'); for (const q of ['pointerup', 'pointercancel']) corta.addEventListener(q, () => { boton = false; });
  };
  I.lee = function (dt) {
    const D = K.Mando; let x = T('derecha') - T('izquierda') + D.ejes[0], z = T('adelante') - T('atras') - D.ejes[1]; const gx = rx - D.ejes[2] * 3 * dt * I.sens, gy = ry - D.ejes[3] * 2 * dt * I.sens, corre = T('correr') || D.corre; rx = ry = 0; for (const a in D.nuevos) da(a);
    I.mx = U.lim(x + tx, -1, 1); I.mz = U.lim(z + tz, -1, 1); I.gx = gx; I.gy = I.invierte ? -gy : gy; I.usa = !!(boton || T('cortar') || D.gatillo > 0.3 || I.clic); if (I.usa && !antesUsa) I.clic = true; if (!I.usa) I.clic = false; antesUsa = I.usa; I.corre = !!corre || Math.hypot(tx, tz) > 0.97;
  };
})();
