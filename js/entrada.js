/* ENTRADA — teclado, ratón, mando y pantalla táctil, reducidos a:
     I.mz  avanzar (1) o retroceder (-1)     I.mx  a la derecha (1) o a la izquierda (-1): paso de lado, o giro al conducir
     I.usa  ¿se mantiene pulsado cortar?
     I.gx, I.gy  giro de la vista en este fotograma, en radianes     I.pulsa(a)  ¿se acaba de pulsar?
   Acciones: usar camara crece pausa mas menos herramienta alcance ritmo */
'use strict';
(function () {
  const U = K.U, I = K.Entrada = { mx: 0, mz: 0, gx: 0, gy: 0, usa: false, modo: 'teclado', sens: 1 };
  const TECLAS = { KeyE: 'usar', KeyC: 'camara', Digit1: 'herramienta', Digit2: 'alcance', Digit3: 'ritmo', Numpad1: 'herramienta', Numpad2: 'alcance', Numpad3: 'ritmo', KeyR: 'crece', Escape: 'pausa', KeyP: 'pausa', KeyX: 'mas', KeyZ: 'menos' }, MANDO = { 0: 'usar', 3: 'camara', 2: 'crece', 9: 'pausa', 5: 'mas', 4: 'menos', 12: 'herramienta', 14: 'alcance', 15: 'ritmo' };
  const teclas = new Set(); let nuevas = {}, padAntes = [], rx = 0, ry = 0, tx = 0, tz = 0, boton = false, lienzo;
  const da = (a) => { nuevas[a] = true; }, eje = (v) => (Math.abs(v) < 0.16 ? 0 : v), T = (...c) => c.some((q) => teclas.has(q));
  I.pulsa = (a) => { const v = nuevas[a]; nuevas[a] = false; return !!v; };
  I.pide = da;
  I.limpia = () => { nuevas = {}; teclas.clear(); tx = tz = rx = ry = 0; boton = I.usa = false; };
  /** Encierra el ratón. Si el navegador no deja, se gira arrastrando. */
  I.captura = (si) => { if (I.modo === 'tactil') return; try { if (si && document.pointerLockElement !== lienzo) { const p = lienzo.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } else if (!si && document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* se gira arrastrando */ } };

  I.monta = function (cv) {
    lienzo = cv; const juega = () => K.jugando; let arrastra = false;
    addEventListener('keydown', (e) => { if (!juega()) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; I.modo = 'teclado'; teclas.add(e.code); if (TECLAS[e.code]) da(TECLAS[e.code]); });
    addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', I.limpia); addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', () => { if (I.modo === 'tactil' || !juega()) return; arrastra = boton = true; I.captura(true); }); addEventListener('mouseup', () => { arrastra = boton = false; });
    addEventListener('mousemove', (e) => { if (!juega() || I.modo === 'tactil' || !(arrastra || document.pointerLockElement === cv)) return; rx -= U.lim(e.movementX, -200, 200) * 0.0028 * I.sens; ry -= U.lim(e.movementY, -200, 200) * 0.0024 * I.sens; });
    addEventListener('wheel', (e) => { if (juega()) da(e.deltaY < 0 ? 'mas' : 'menos'); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && juega() && I.modo === 'teclado') da('pausa'); });
    // táctil: palanca donde se apoya el pulgar izquierdo; a la derecha, arrastrar gira
    const caja = document.getElementById('tactil'), pal = document.getElementById('palanca'), bola = pal.firstElementChild; let dedo = null, vista = null, ox = 0, oy = 0, vx = 0, vy = 0;
    const mueve = (x, y) => { const dx = x - ox, dy = y - oy, l = Math.hypot(dx, dy), k = l > 48 ? 48 / l : 1; tx = dx * k / 48; tz = -dy * k / 48; bola.style.transform = `translate(${dx * k}px, ${dy * k}px)`; };
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || !juega()) return; I.modo = 'tactil'; caja.hidden = false; document.body.classList.add('tactil'); if (e.clientX < innerWidth * 0.45 && dedo === null) { dedo = e.pointerId; ox = e.clientX; oy = e.clientY; pal.style.left = ox - 48 + 'px'; pal.style.top = oy - 48 + 'px'; pal.style.bottom = 'auto'; } else if (vista === null) { vista = e.pointerId; vx = e.clientX; vy = e.clientY; } });
    addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mueve(e.clientX, e.clientY); else if (e.pointerId === vista) { rx -= (e.clientX - vx) * 0.006 * I.sens; ry -= (e.clientY - vy) * 0.005 * I.sens; vx = e.clientX; vy = e.clientY; } });
    const suelta = (e) => { if (e.pointerId === dedo) { dedo = null; tx = tz = 0; bola.style.transform = ''; } if (e.pointerId === vista) vista = null; }; addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
    for (const b of caja.querySelectorAll('button')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.dataset.a === 'cortar') { boton = true; b.setPointerCapture(e.pointerId); } else da(b.dataset.a); });
    const corta = caja.querySelector('[data-a=cortar]'); for (const q of ['pointerup', 'pointercancel']) corta.addEventListener(q, () => { boton = false; });
  };
  I.lee = function (dt) {
    let x = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), z = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), gx = rx, gy = ry; rx = ry = 0;
    let p = null, gat = 0; try { p = [...navigator.getGamepads()].find((q) => q && q.connected); } catch (e) { /* sin mandos */ }
    if (p) { const a = p.axes.map(eje), g = (i) => (p.buttons[i] ? p.buttons[i].value : 0); x += a[0] || 0; z -= a[1] || 0; gat = g(7); if (K.Jugador.def.tipo === 'vehiculo') z += g(7) - g(6); gx -= (a[2] || 0) * 2.6 * dt * I.sens; gy -= (a[3] || 0) * 1.8 * dt * I.sens; p.buttons.forEach((b, i) => { if (b.pressed && !padAntes[i] && MANDO[i]) da(MANDO[i]); padAntes[i] = b.pressed; }); if (a.some(Boolean) || p.buttons.some((b) => b.pressed)) I.modo = 'mando'; }
    I.mx = U.lim(x + tx, -1, 1); I.mz = U.lim(z + tz, -1, 1); I.gx = gx; I.gy = gy; I.usa = boton || T('Space') || gat > 0.3;
  };
})();
