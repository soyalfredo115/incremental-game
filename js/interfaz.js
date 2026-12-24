/* INTERFAZ — marcador, carteles que flotan sobre las cosas, el panel de mejoras (Tab) y el menú. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, C = K.Cosas, J = K.Jugador, I = K.Entrada, V = K.Rend, UI = K.UI = { panel: false }, $ = (id) => document.getElementById(id), num = U.monedas; let visto = 0, late = 0, aviso = 0, reloj = 0, ficha = 'manos', monedero = { g: 0, t: 0 };
  const A = { calidad: 'auto', volumen: 0.7, musica: 0.5, sens: 1 }; try { Object.assign(A, JSON.parse(localStorage.getItem('cesped_ajustes'))); } catch (e) { /* sin guardado: los de fábrica */ }
  const guarda = () => { try { localStorage.setItem('cesped_ajustes', JSON.stringify(A)); } catch (e) { /* no pasa nada */ } }, texto = (e, t) => { if (e.textContent !== t) e.textContent = t; }, crea = (tag, clase, t) => { const e = document.createElement(tag); if (clase) e.className = clase; if (t !== undefined) e.textContent = t; return e; };
  const TECLA = (a) => ({ teclado: { usar: 'E', mejoras: 'Tab' }, mando: { usar: 'X', mejoras: 'Y' }, tactil: { usar: 'Usar', mejoras: '' } }[I.modo][a]);
  UI.ajustes = A;
  /* siluetas de las herramientas para las casillas de abajo */
  const DIBUJO = {
    mano: '<path d="M9 28v-7l-5-6c-1.5-2 .5-3.5 2.2-2.200L10 16V6.500c0-2.3 3-2.3 3 0V5c0-2.3 3.2-2.3 3.2 0v1.500c0-2.2 3-2.2 3 0V9c0-2 2.8-2 2.8 0v11l-2 3v5z"/><path d="M8.5 29h12.500v2H8.500z"/>',
    guadana: '<path d="M5 30 20 7l2.2 1.400L7.4 31z"/><path d="M23 9C19 3 11 2 3 6c8-1 13 1 17 7z"/>',
    rastrillo: '<path d="m4 27 14-14 2 2L6 29z"/><path d="M13 9 23 19l-1.5 1.500L11.5 10.500zM15 8l4-5 1.5 1-3.7 5.500zM18.5 11.5 24 6l1.3 1.3-5 6zM22 15l6-4.5 1 1.5-5 5z"/>',
    aspiradora: '<path d="M3 20 14 9l8 8-11 11c-6 3-11-2-8-8z"/><path d="m15 8 5-5c3 0 9 6 9 9l-5 5z" opacity=".65"/>',
    petardos: '<path d="M3 23 18 8l6 6L9 29c-4 1-7-2-6-6z"/><path d="m19 7 3-3 6 6-3 3zM6 14l8-8 1.7 1.7-8 8z"/>',
    cortacesped: '<path d="M4 17h17l4 7H3z"/><path d="M8 11h9v5H8zM21 17l7-13 1.8 1-6.5 13z"/><circle cx="8" cy="26" r="3.5"/><circle cx="21" cy="26" r="3.5"/>',
  };

  UI.monta = function (cambia) {
    for (const k of ['calidad', 'volumen', 'musica', 'sens']) $(k).value = A[k]; K.Sonido.volumen = A.volumen; K.Sonido.musica = A.musica; I.sens = A.sens;
    $('calidad').addEventListener('change', (e) => { A.calidad = e.target.value; V.elige(A.calidad); cambia(); guarda(); }); $('volumen').addEventListener('input', (e) => { A.volumen = +e.target.value; K.Sonido.pon(A.volumen); guarda(); }); $('musica').addEventListener('input', (e) => { A.musica = +e.target.value; K.Sonido.ponMusica(A.musica); guarda(); }); $('sens').addEventListener('input', (e) => { A.sens = I.sens = +e.target.value; guarda(); });
    $('jugar').addEventListener('click', () => UI.juega()); $('cerrar').addEventListener('click', () => UI.mejoras(false)); $('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) UI.mejoras(false); }); $('abrir').addEventListener('pointerdown', (e) => { e.preventDefault(); UI.mejoras(true); });
    $('ajustes').addEventListener('click', () => { const o = $('opciones'); o.hidden = !o.hidden; $('ajustes').setAttribute('aria-expanded', String(!o.hidden)); });
    const nueva = $('nueva'); nueva.addEventListener('click', () => { if (!nueva.dataset.segura) { nueva.dataset.segura = '1'; nueva.textContent = 'Se borra todo. Pulsa otra vez para confirmar'; return; } UI.borrando = true; K.Guardado.borra(); location.reload(); }); nueva.addEventListener('blur', () => { delete nueva.dataset.segura; nueva.textContent = 'Empezar de nuevo'; });
    for (const [id, nombre] of E.GRUPOS) { const b = crea('button', '', nombre); b.type = 'button'; b.dataset.g = id; b.addEventListener('click', () => { ficha = id; pintaPanel(); }); $('fichas').append(b); }
    for (const h of K.Herramientas.lista) { const d = crea('button'); d.type = 'button'; d.dataset.id = h.id; d.title = h.nombre; d.setAttribute('aria-label', h.nombre); d.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${DIBUJO[h.id]}</svg>`; d.append(crea('kbd', '', h.tecla)); d.addEventListener('pointerdown', (e) => { e.preventDefault(); I.pide('util' + h.tecla); }); $('cinto').append(d); }
    $('consejo').textContent = V.consejo(); $('lema').textContent = `${U.puntos(M.total)} matas en doce campos. Empiezas con las manos.`;
  };
  UI.listo = (sigue) => { $('jugar').disabled = false; $('jugar').textContent = sigue ? 'Continuar' : 'Jugar'; $('nueva').hidden = !sigue; visto = E.monedas; };
  UI.juega = () => { K.Sonido.arranca(); I.limpia(); K.jugando = true; $('menu').hidden = true; $('hud').hidden = $('letreros').hidden = false; $('tactil').hidden = I.modo !== 'tactil' && !matchMedia('(pointer: coarse)').matches; if (!$('tactil').hidden) I.modo = 'tactil'; document.body.classList.toggle('tactil', !$('tactil').hidden); I.captura(true); $('mundo').focus(); };
  UI.pausa = () => { if (!K.jugando) return; UI.panel = false; $('panel').hidden = true; K.jugando = false; I.limpia(); I.captura(false); $('menu').hidden = false; $('hud').hidden = $('tactil').hidden = $('letreros').hidden = true; $('jugar').textContent = 'Continuar'; $('nueva').hidden = false; K.Guardado.guarda(); };
  UI.di = (t, s = 3.2) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); aviso = s; };

  /* ----------------------------------------------------------- panel de mejoras */
  UI.mejoras = function (si) { if (!K.jugando || UI.panel === si) return; UI.panel = si; I.limpia(); $('panel').hidden = !si; $('tactil').hidden = si || I.modo !== 'tactil'; if (si) { I.captura(false); pintaPanel(); } else I.captura(true); };
  function pintaPanel() {
    for (const b of $('fichas').children) { b.classList.toggle('esta', b.dataset.g === ficha); b.classList.toggle('hay', E.lista.some((m) => m.grupo === b.dataset.g && E.visible(m) && E.precio(m.id) <= E.monedas)); } const c = $('filas'); c.replaceChildren(); texto($('saldo'), num(E.monedas));
    if (ficha === 'campos') { c.append(mapa()); for (const q of M.campos) { const f = crea('div', 'fila campo' + (q.hecho ? ' lleno' : '')), t = crea('div'), b = crea('div', 'barra'), i = crea('i'); i.style.width = q.vendidas / q.total * 100 + '%'; b.append(i); t.append(crea('strong', '', q.nombre), crea('small', '', `${E.PREMIOS[q.premio[0]](q.premio[1])}${M.puertas.some((p) => p.llave === q.i) ? ' y una llave' : ''}`), b); f.append(t, crea('span', 'nivel', `${U.puntos(q.vendidas)} / ${U.puntos(q.total)}`)); c.append(f); } return; }
    const l = E.lista.filter((m) => m.grupo === ficha), ver = l.filter(E.visible); if (!ver.length) { c.append(crea('p', 'nada', ficha === 'robots' ? 'Todavía no has reparado ningún robot. Los hay averiados junto a los tubos de venta.' : 'Las herramientas se compran dentro del granero. Aquí se mejoran.')); return; }
    for (const m of ver) {
      const n = E.nivel[m.id], p = E.precio(m.id), f = crea('div', 'fila'), t = crea('div'), b = crea('button', p === Infinity ? 'tope' : E.monedas >= p ? 'puede' : '', p === Infinity ? 'Máximo' : num(p)); t.append(crea('strong', '', m.nombre), crea('small', '', p === Infinity ? String(m.que(n)) : `${m.que(n)} → ${m.que(n + 1)}`)); b.type = 'button'; b.dataset.id = m.id; b.disabled = p === Infinity;
      b.addEventListener('click', () => { const y = c.scrollTop; if (E.compra(m.id)) { pintaPanel(); c.scrollTop = y; const q = c.querySelector(`[data-id=${m.id}]`); if (q) { q.classList.add('compra'); q.focus({ preventScroll: true }); } } else { K.Sonido.niega(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }); f.append(t, crea('span', 'nivel', m.tope > 1 ? `Nivel ${n} de ${m.tope}` : ''), b); c.append(f);
    }
  }
  /** Plano del mapa visto desde arriba. */
  function mapa() {
    const cv = crea('canvas'), w = 560, k = w / 256, g = cv.getContext('2d'), X = (x) => (x + 106) * k, Z = (z) => (z + 148) * k; cv.width = w; cv.height = 206 * k; const css = (c) => '#' + c.getHexString(); g.fillStyle = '#3f8f2c'; g.fillRect(0, 0, w, cv.height); g.fillStyle = '#7cc244'; for (const r of M.regiones) g.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
    g.strokeStyle = '#8a5a30'; g.lineWidth = 2; for (const r of M.regiones) g.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k); for (const q of M.campos) { const f = q.vendidas / q.total; g.fillStyle = '#8b5128'; g.fillRect(X(q.x0), Z(q.z0), (q.x1 - q.x0) * k, (q.z1 - q.z0) * k); g.fillStyle = css(q.punta); g.fillRect(X(q.x0), Z(q.z0), (q.x1 - q.x0) * k * (1 - f), (q.z1 - q.z0) * k); }
    g.fillStyle = '#d8392b'; g.fillRect(X(-8), Z(-17), 16 * k, 9 * k); for (const p of M.puertas) { g.fillStyle = p.abierta ? '#fff4dc' : '#ffc62e'; g.beginPath(); g.arc(X(p.x), Z(p.z), 4.5, 0, 7); g.fill(); } g.fillStyle = '#2f8fe8'; for (const q of C.EMBUDOS) { g.beginPath(); g.arc(X(q.x), Z(q.z), 4.5, 0, 7); g.fill(); }
    g.save(); g.translate(X(J.x), Z(J.z)); g.rotate(-J.giro); g.fillStyle = '#fff'; g.strokeStyle = '#1d2b16'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore(); const d = crea('div', 'plano'); d.append(cv, crea('small', '', 'Celeste: tubos de venta. Amarillo: puertas con llave. Rojo: el granero.')); return d;
  }

  /* ----------------------------------------------------------------- qué toca ahora */
  /** [texto, sitio]. La primera que se cumpla. */
  function objetivo() {
    const q0 = M.campos[0], jar = C.EMBUDOS[0], n = J.carga.n, aqui = M.regionEn(J.x, J.z) || M.regiones[0], tecla = TECLA('usar');
    if (!E.ganadas && n < J.cabe()) return [`${I.modo === 'tactil' ? 'Apunta a una mata y pulsa Arrancar' : 'Haz clic en las matas para arrancarlas'} (${n} de ${J.cabe()})`, [q0.cx, q0.cz]]; const l = M.campos.find((q) => q.llave === 1); if (l) return ['Coge la llave dorada', [l.px, l.pz]];
    if (J.hueco() < 1) { const e = C.EMBUDOS.filter((q) => q.abierto).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; return [`Mochila llena: acércate al tubo celeste y pulsa ${tecla}`, [e.x, e.z]]; }
    if (!E.nivel.mantener && E.monedas >= E.precio('mantener')) return [`Abre Mejoras${TECLA('mejoras') ? ' con ' + TECLA('mejoras') : ''} y compra Mantener pulsado`, null]; if (!E.nivel.mochila && E.monedas >= E.precio('mochila')) return ['Compra una mochila más grande en Mejoras', null];
    const p = M.puertas.find((o) => !o.abierta && M.campos[o.llave].llave === 2); if (p) return [`Abre la ${p.nombre}`, [p.x, p.z]]; if (!q0.hecho) return [`Vende todas las matas del Jardín: ${q0.vendidas} de ${q0.total}`, n ? [jar.x, jar.z] : [q0.cx, q0.cz]];
    const em = C.embudoDe(aqui); if (em && !em.abierto && aqui.campos.length) return [`Destapa el tubo de ${aqui.nombre}: ${num(em.precio)}`, [em.x, em.z]]; const rob = K.Robots.lista.find((r) => !r.bien && M.puertas.some((o) => o.abierta && o.a === r.region.id)), util = K.Herramientas.lista.find((h) => !E.tiene[h.id]);
    if (util && E.monedas >= util.precio) return [`Compra ${util.nombre} en el granero`, [0, -13]]; if (rob && E.monedas >= rob.precio) return [`Repara un ${K.Robots.TIPOS[rob.tipo].nombre.toLowerCase()} por ${num(rob.precio)}`, [rob.x, rob.z]];
    const c = M.campos.find((q) => !q.hecho && M.puertas.some((o) => o.abierta && o.a === q.region)) || M.campos.find((q) => !q.hecho);
    if (c && !c.plantadas && !c.sueltas && !n) { const b = C.balas.filter((o) => o.carga.por[c.i]).sort((a, o) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(o.x - J.x, o.z - J.z))[0]; if (b) return [`Lo que falta de ${c.nombre} está en balas: acércate a una y pulsa ${tecla}`, [b.x, b.z]]; }
    if (c) return [`Vacía ${c.nombre}: ${U.puntos(c.vendidas)} de ${U.puntos(c.total)}`, [c.cx, c.cz]]; return ['Todo el mapa está vacío. Tira de la palanca del granero', [9.6, -5]];
  }
  UI.objetivo = objetivo;

  /* ---------------------------------------------------------------------- carteles */
  const pool = [], p3 = new THREE.Vector3(); let flecha;
  UI.carteles = function (cam) {
    const caja = $('letreros'), l = []; if (!flecha) { flecha = crea('div', 'flecha'); flecha.append(crea('b', '', '▼'), crea('span')); caja.append(flecha); }
    for (const c of C.lista) { const d = Math.hypot(c.x - J.x, c.z - J.z); if (d > c.lejos) continue; const t = c.cartel(); if (t) l.push([d, c, t]); } l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, 9);
    while (pool.length < l.length) { const d = crea('div', 'cartel'); d.append(crea('strong'), crea('span'), crea('em')); caja.append(d); pool.push(d); }
    pool.forEach((e, i) => { const q = l[i]; if (!q) { e.hidden = true; return; } const [d, c, t] = q; p3.set(c.x, M.alto(c.x, c.z) + c.y, c.z).project(cam); const px = (p3.x + 1) / 2 * innerWidth, py = (1 - p3.y) / 2 * innerHeight, si = p3.z < 1 && Math.abs(p3.x) < 1.15 && Math.abs(p3.y) < 1.1 && !(px < 340 && py < 215); e.hidden = !si; if (!si) return; texto(e.children[0], t[0]); texto(e.children[1], t[1]); const mas = t[3] && d < 5 ? t[3] : ''; texto(e.children[2], mas); e.children[2].hidden = !mas; e.children[1].hidden = !t[1]; const cl = 'cartel ' + (t[2] || ''); if (e.className !== cl) e.className = cl; const s = U.lim(9 / Math.max(d, 1), 0.62, 1); e.style.transform = `translate(${((p3.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - p3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(3)})`; e.style.opacity = U.lim((c.lejos - d) / 4, 0, 1).toFixed(2); e.style.zIndex = 20 - i; });
    const m = UI.meta; flecha.hidden = !m; if (m) { const d = Math.hypot(m[0] - J.x, m[1] - J.z); flecha.hidden = d < 7; if (!flecha.hidden) { p3.set(m[0], M.alto(m[0], m[1]) + 4.2, m[1]).project(cam); let x = p3.x, y = p3.y; if (p3.z > 1) { x = -x; y = -1; } if (p3.z > 1 && Math.abs(x) < 0.9) x = x < 0 ? -0.9 : 0.9; x = U.lim(x, -0.9, 0.9); y = U.lim(y, -0.55, 0.7); flecha.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; texto(flecha.children[1], Math.round(d) + ' m'); } }
  };

  /** "+123" que sube desde un sitio del mundo. */
  UI.numero = (t, x, y, clase = '') => { const e = crea('span', clase, t); e.style.left = x + 'px'; e.style.top = y + 'px'; e.addEventListener('animationend', () => e.remove()); const c = $('numeros'); if (c.childElementCount > 12) c.firstChild.remove(); c.append(e); };
  UI.gana = (g) => { monedero.g += g; };
  UI.anda = function (dt) {
    visto = Math.abs(E.monedas - visto) < 0.6 ? E.monedas : U.sigue(visto, E.monedas, 14, dt); late = Math.max(0, late - dt * 5); texto($('banco').lastElementChild, num(visto)); $('banco').style.transform = `scale(${(1 + late * 0.1).toFixed(3)})`; if (UI.panel) texto($('saldo'), num(E.monedas));
    monedero.t += dt; if (monedero.g > 0 && monedero.t > 0.28) { late = 1; const e = crea('span', '', '+' + (monedero.g < 100 ? monedero.g.toLocaleString('es', { maximumFractionDigits: 1 }) : num(monedero.g))); e.addEventListener('animationend', () => e.remove()); const c = $('porque'); while (c.childElementCount > 3) c.firstChild.remove(); c.append(e); monedero = { g: 0, t: 0 }; }
    const n = J.carga.n, cabe = J.cabe(), b = $('bolsa'); texto(b.querySelector('span'), `${U.puntos(n)}/${U.puntos(cabe)}`); b.querySelector('i').style.width = Math.min(100, n / cabe * 100) + '%'; b.classList.toggle('llena', n >= cabe);
    if (aviso > 0 && (aviso -= dt) <= 0) $('aviso').classList.remove('ver');
    const u = $('usar'), c = C.cercana(J.x, J.z), bala = J.bala(), a = c ? c.accion() : bala ? `meter ${U.puntos(Math.min(bala.carga.n, J.hueco()))} matas de la bala` : null; u.hidden = !a || !!J.echa; if (a) { const pobre = c && !c.cartel()[2].includes('puede') && c.cartel()[2] === 'no'; u.classList.toggle('pobre', !!pobre); texto(u, `${TECLA('usar')}: ${a}`); }
    reloj -= dt; if (reloj > 0) return; reloj = 0.2; const o = objetivo(); UI.meta = o[1]; texto($('meta').lastElementChild, o[0]); const q = M.campoEn(J.x, J.z, 2), r = M.regionEn(J.x, J.z), z = q ? [q.nombre, q.vendidas, q.total, q.hecho ? 'Vacío' : `Premio: ${E.PREMIOS[q.premio[0]](q.premio[1])}`] : r && r.campos.length ? [r.nombre, r.campos.reduce((a, c) => a + c.vendidas, 0), r.campos.reduce((a, c) => a + c.total, 0), `${r.campos.length === 1 ? '1 campo' : r.campos.length + ' campos'}`] : null, h = $('campo'); h.hidden = !z; if (z) { texto(h.querySelector('b'), String(M.regiones.indexOf(q ? q.r : r))); texto(h.querySelector('header span'), z[0]); texto(h.querySelector('p span:last-child'), `${U.puntos(z[1])} / ${U.puntos(z[2])}`); texto(h.querySelector('small'), z[3]); h.querySelector('i').style.width = z[1] / z[2] * 100 + '%'; }
    const hay = E.lista.filter((m) => E.visible(m) && E.precio(m.id) <= E.monedas).length, s = $('abrir').querySelector('b'); s.hidden = !hay; texto(s, String(hay)); texto($('abrir').firstElementChild, TECLA('mejoras') || '+'); const ll = E.llaves(); $('llaves').hidden = !ll; texto($('llaves'), ll === 1 ? '1 llave' : ll + ' llaves'); $('doble').hidden = E.fuente <= 0; texto($('doble'), `Monedas ×2 · ${Math.ceil(E.fuente)} s`);
    for (const d of $('cinto').children) { d.hidden = !E.tiene[d.dataset.id]; d.classList.toggle('esta', J.def.id === d.dataset.id); } $('cinto').hidden = Object.values(E.tiene).length < 2; texto($('datos'), `${V.fps} fps · ${{ minima: 'mínima' }[V.ahora()] || V.ahora()}`);
  };
})();
