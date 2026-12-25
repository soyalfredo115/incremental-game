/* INTERFAZ — marcador, carteles que flotan sobre las cosas, el panel de mejoras (Tab) y el menú. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, C = K.Cosas, J = K.Jugador, I = K.Entrada, tr = K.tr, V = K.Rend, UI = K.UI = { panel: false }, $ = (id) => document.getElementById(id), num = U.monedas; let visto = 0, late = 0, aviso = 0, reloj = 0, ficha = 'manos', monedero = { g: 0, t: 0 };
  const A = { calidad: 'auto', volumen: 0.7, musica: 0.5, sens: 1, fps: false, idioma: 'auto', fov: 68, limite: 0, invierte: false, vibra: true, teclas: {} }; try { Object.assign(A, JSON.parse(K.Plat.lee('cesped_ajustes'))); } catch (e) { /* sin guardado: los de fábrica */ } K.Idioma.pon(A.idioma);
  const guarda = () => K.Plat.escribe('cesped_ajustes', JSON.stringify(A)), texto = (e, t) => { if (e.textContent !== t) e.textContent = t; }, crea = (tag, clase, t) => { const e = document.createElement(tag); if (clase) e.className = clase; if (t !== undefined) e.textContent = t; return e; };
  const TECLA = (a) => (I.modo === 'mando' ? K.Mando.boton(a) : I.modo === 'tactil' ? { usar: tr('Usar'), mejoras: '' }[a] : tr(I.rotulo(I.teclas[a])));
  UI.ajustes = A;
  /* siluetas de las herramientas para las casillas de abajo */
  const DIBUJO = {
    mano: '<path d="M9 28v-7l-5-6c-1.5-2 .5-3.5 2.2-2.200L10 16V6.500c0-2.3 3-2.3 3 0V5c0-2.3 3.2-2.3 3.2 0v1.500c0-2.2 3-2.2 3 0V9c0-2 2.8-2 2.8 0v11l-2 3v5z"/><path d="M8.5 29h12.500v2H8.500z"/>',
    guadana: '<path d="M5 30 20 7l2.2 1.400L7.4 31z"/><path d="M23 9C19 3 11 2 3 6c8-1 13 1 17 7z"/>',
    rastrillo: '<path d="m4 27 14-14 2 2L6 29z"/><path d="M13 9 23 19l-1.5 1.500L11.5 10.500zM15 8l4-5 1.5 1-3.7 5.500zM18.5 11.5 24 6l1.3 1.3-5 6zM22 15l6-4.5 1 1.5-5 5z"/>',
    aspiradora: '<path d="M3 12h3v12H3zM7 13l2-1.500 2 1.500 2-1.500 2 1.500v10l-2 1.500-2-1.500-2 1.500-2-1.500z"/><path d="M16 15c6 0 9-3 11-9l2 .5v23l-2 .5c-2-6-5-9-11-9z" opacity=".7"/>',
    petardos: '<path d="M14 30V19C8 17 5 12 5 4h4c0 6 2 9 7 11 5-2 7-5 7-11h4c0 8-3 13-9 15v11z"/><path d="M9 6c4 4 10 4 14 0v3c-4 4-10 4-14 0z" opacity=".6"/>',
    cortacesped: '<path d="M4 17h17l4 7H3z"/><path d="M8 11h9v5H8zM21 17l7-13 1.8 1-6.5 13z"/><circle cx="8" cy="26" r="3.5"/><circle cx="21" cy="26" r="3.5"/>',
  };

  /** Pone en el idioma elegido lo que está escrito en index.html: cada texto va en un elemento con data-t. */
  UI.traduce = function () {
    document.title = K.TITULO; $('titulo').firstElementChild.alt = K.TITULO; for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t); for (const e of document.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', tr(e.dataset.ta)); for (const d of $('cinto').children) { const h = K.Herramientas.de(d.dataset.id); d.title = tr(h.nombre); d.setAttribute('aria-label', d.title); }
    $('jugar').textContent = tr($('jugar').disabled ? 'Cargando…' : UI.sigue ? 'Continuar' : 'Jugar'); $('consejo').textContent = tr(V.consejo() || ''); if (!$('teclas').hidden) pintaTeclas(); if (UI.panel) pintaPanel();
  };
  UI.monta = function (cambia) {
    for (const k of ['calidad', 'volumen', 'musica', 'sens']) $(k).value = A[k]; K.Sonido.volumen = A.volumen; K.Sonido.musica = A.musica; I.sens = A.sens;
    $('calidad').addEventListener('change', (e) => { A.calidad = e.target.value; V.elige(A.calidad); cambia(); guarda(); }); $('volumen').addEventListener('input', (e) => { A.volumen = +e.target.value; K.Sonido.pon(A.volumen); guarda(); }); $('musica').addEventListener('input', (e) => { A.musica = +e.target.value; K.Sonido.ponMusica(A.musica); guarda(); }); $('sens').addEventListener('input', (e) => { A.sens = I.sens = +e.target.value; guarda(); });
    for (const k of ['fov', 'limite']) $(k).value = A[k]; for (const k of ['invierte', 'vibra']) $(k).checked = A[k]; V.tope = A.limite; I.invierte = A.invierte; K.Mando.vibracion = A.vibra; Object.assign(I.teclas, A.teclas);
    $('fov').addEventListener('input', (e) => { A.fov = +e.target.value; cambia(); guarda(); }); $('limite').addEventListener('change', (e) => { A.limite = V.tope = +e.target.value; V.olvida(); guarda(); }); $('invierte').addEventListener('change', (e) => { A.invierte = I.invierte = e.target.checked; guarda(); }); $('vibra').addEventListener('change', (e) => { A.vibra = K.Mando.vibracion = e.target.checked; K.Mando.vibra(0.6, 160); guarda(); });
    const P = K.Plat; $('pantalla').parentNode.hidden = !P.pantalla; $('pantalla').addEventListener('change', (e) => P.pantalla(e.target.checked)); P.alPantalla((si) => { $('pantalla').checked = si; }); $('abreteclas').addEventListener('click', () => { pintaTeclas(); const o = $('teclas'); o.hidden = !o.hidden; $('abreteclas').setAttribute('aria-expanded', String(!o.hidden)); });
    $('jugar').addEventListener('click', () => UI.juega()); $('cerrar').addEventListener('click', () => UI.mejoras(false)); $('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) UI.mejoras(false); }); $('abrir').addEventListener('pointerdown', (e) => { e.preventDefault(); UI.mejoras(true); });
    $('verfps').checked = A.fps; $('datos').hidden = !A.fps; $('verfps').addEventListener('change', (e) => { A.fps = e.target.checked; $('datos').hidden = !A.fps; guarda(); });
    const abre = (cual) => { for (const [b, o] of [['ajustes', 'opciones'], ['verlogros', 'logros']]) { $(o).hidden = b !== cual || !$(o).hidden; $(b).setAttribute('aria-expanded', String(!$(o).hidden)); } if (!$('logros').hidden) pintaLogros(); if (I.modo === 'mando' && !$('opciones').hidden) $('idioma').focus(); }; $('ajustes').addEventListener('click', () => abre('ajustes')); $('verlogros').addEventListener('click', () => abre('verlogros'));
    const nueva = $('nueva'); nueva.addEventListener('click', () => { if (!nueva.dataset.segura) { nueva.dataset.segura = '1'; nueva.textContent = tr('¿Borrar la partida?'); return; } UI.borrando = true; K.Guardado.borra(); location.reload(); }); nueva.addEventListener('blur', () => { delete nueva.dataset.segura; nueva.textContent = tr('Empezar de nuevo'); });
    for (const [id, nombre] of E.GRUPOS) { const b = crea('button', '', nombre); b.type = 'button'; b.dataset.g = id; b.dataset.t = nombre; b.addEventListener('click', () => { ficha = id; pintaPanel(); }); $('fichas').append(b); }
    for (const h of K.Herramientas.lista) { const d = crea('button'); d.type = 'button'; d.dataset.id = h.id; d.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${DIBUJO[h.id]}</svg>`; d.append(crea('kbd', '', h.tecla)); d.addEventListener('pointerdown', (e) => { e.preventDefault(); I.pide('util' + h.tecla); }); $('cinto').append(d); }
    const si = $('idioma'); si.append(new Option(tr('Automático'), 'auto')); si.firstChild.dataset.t = 'Automático'; for (const id in K.Idioma.nombres) si.append(new Option(K.Idioma.nombres[id], id)); si.value = A.idioma; si.addEventListener('change', () => { A.idioma = si.value; K.Idioma.pon(A.idioma); UI.traduce(); guarda(); });
    const sale = $('salir'); sale.hidden = !K.Plat.sale; sale.addEventListener('click', () => { K.Guardado.guarda(); K.Plat.sale(); }); K.Logros.oye = (l) => { K.Sonido.fiesta(); UI.logro(l); }; UI.traduce();
  };
  /** Tarjeta que asoma al ganar un logro. */
  UI.logro = (l) => { const e = crea('div', 'medalla'); e.append(crea('i', '', '★'), crea('span', '', l.nombre[K.Idioma.id] || l.nombre.en)); e.addEventListener('animationend', () => e.remove()); $('medallas').append(e); };
  /** Asoma el retrato de la figurita encontrada, con las tres de su campo. */
  UI.hallazgo = (o) => { const e = crea('div', 'medalla hallazgo'), n = o.i - o.i % 3; for (let k = 0; k < 3; k++) { const c = crea('b', K.Hallazgos.tiene(n + k) ? 'si' : ''); c.append(foto(n + k)); e.append(c); } e.addEventListener('animationend', () => e.remove()); $('medallas').append(e); };
  function foto(i) { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(UI.retrato(i), 0, 0); return c; }
  function pintaHallazgos(c) { const n = E.cuenta.figuras.length; c.append(crea('p', 'cuantas', `${n} / ${K.Hallazgos.lista.length} · ${E.PREMIOS.valor(0.02 * n)}`)); const r = crea('div', 'vitrina'); M.campos.forEach((q, k) => { const g = crea('div'), l = crea('span'); for (let j = 0; j < 3; j++) { const i = k * 3 + j, b = crea('b', K.Hallazgos.tiene(i) ? 'si' : ''); b.append(foto(i)); l.append(b); } g.append(l, crea('small', '', tr(q.nombre))); r.append(g); }); c.append(r); }
  function pintaSemillas(c) {
    c.append(crea('p', 'cuantas', tr('{0} semillas', E.semillas))); for (const m of E.raices) { const n = E.raiz[m.id], p = E.precioRaiz(m.id), f = crea('div', 'fila'), t = crea('div'), b = crea('button', p === Infinity ? 'tope' : E.semillas >= p ? 'puede' : '', p === Infinity ? tr('Máximo') : tr('{0} semillas', p)); t.append(crea('strong', '', tr(m.nombre)), crea('small', '', p === Infinity ? m.que(n) : `${m.que(n)} → ${m.que(n + 1)}`)); b.type = 'button'; b.dataset.id = m.id; b.disabled = p === Infinity; b.addEventListener('click', () => { if (E.planta(m.id)) { pintaPanel(); const q = c.querySelector(`[data-id=${m.id}]`); if (q) { q.classList.add('compra'); q.focus({ preventScroll: true }); } } else K.Sonido.niega(); }); f.append(t, crea('span', 'nivel', `${n}/${m.tope}`), b); c.append(f); }
  }
  function pintaLogros() { const c = $('logros'), id = K.Idioma.id; c.replaceChildren(crea('p', '', `${K.Logros.cuantos()} / ${K.Logros.lista.length}`)); for (const l of K.Logros.lista) { const si = K.Logros.tiene(l.id), n = !si && l.n(), e = crea('div', si ? 'si' : ''), t = crea('div'); t.append(crea('strong', '', l.nombre[id] || l.nombre.en), crea('small', '', (l.que[id] || l.que.en) + (n && n[1] > 1 ? ` · ${num(Math.min(...n))} / ${num(n[1])}` : ''))); e.append(crea('i', '', '★'), t); c.append(e); } }
  UI.listo = (sigue) => { UI.sigue = sigue; $('jugar').disabled = false; $('jugar').textContent = tr(sigue ? 'Continuar' : 'Jugar'); K.Plat.evento('listo'); $('nueva').hidden = !sigue; visto = E.monedas; };
  UI.juega = () => { K.Plat.evento('juega'); UI.sigue = true; $('logros').hidden = $('opciones').hidden = true; K.Sonido.arranca(); I.limpia(); K.jugando = true; $('menu').hidden = true; $('hud').hidden = $('letreros').hidden = false; $('tactil').hidden = I.modo !== 'tactil' && !matchMedia('(pointer: coarse)').matches; if (!$('tactil').hidden) I.modo = 'tactil'; document.body.classList.toggle('tactil', !$('tactil').hidden); I.captura(true); $('mundo').focus(); };
  UI.pausa = () => { if (!K.jugando) return; UI.panel = false; $('panel').hidden = true; K.jugando = false; I.limpia(); I.captura(false); $('menu').hidden = false; $('hud').hidden = $('tactil').hidden = $('letreros').hidden = true; $('jugar').textContent = tr('Continuar'); $('nueva').hidden = false; K.Guardado.guarda(); K.Plat.evento('pausa'); };
  UI.di = (t, s = 3.2) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); aviso = s; };

  /** Cierra lo que haya desplegado en el menú. false si no había nada. */
  UI.vuelve = () => { for (const [c, b] of [['teclas', 'abreteclas'], ['opciones', 'ajustes'], ['logros', 'verlogros']]) if (!$(c).hidden) { $(c).hidden = true; $(b).setAttribute('aria-expanded', 'false'); $(b).focus(); return true; } return false; };

  /* ------------------------------------------------------------------ teclas */
  const ACCIONES = { adelante: 'Adelante', atras: 'Atrás', izquierda: 'Izquierda', derecha: 'Derecha', correr: 'Correr', saltar: 'Saltar', cortar: 'Arrancar', usar: 'Usar', mejoras: 'Mejoras', mas: 'Herramienta siguiente', menos: 'Herramienta anterior' };
  let escucha = null;
  function pintaTeclas() {
    const o = $('teclas'), guardaT = () => { A.teclas = Object.assign({}, I.teclas); guarda(); }; escucha = null; o.replaceChildren(); for (const a in ACCIONES) { const f = crea('label'), b = crea('button', '', tr(I.rotulo(I.teclas[a]))); b.type = 'button'; b.dataset.a = a; b.addEventListener('click', () => { pintaTeclas(); const q = o.querySelector(`[data-a=${a}]`); q.textContent = '…'; q.focus(); escucha = a; }); f.append(crea('span', '', tr(ACCIONES[a])), b); o.append(f); }
    const r = crea('button', 'fabrica', tr('Restablecer')); r.type = 'button'; r.addEventListener('click', () => { Object.assign(I.teclas, I.DE_FABRICA); guardaT(); pintaTeclas(); }); o.append(r); UI.eligeTecla = (c) => { const a = escucha; if (c !== 'Escape' && I.asigna(a, c)) guardaT(); pintaTeclas(); o.querySelector(`[data-a=${a}]`).focus(); };
  }
  addEventListener('keydown', (e) => { if (!escucha) return; e.preventDefault(); e.stopImmediatePropagation(); UI.eligeTecla(e.code); }, true);

  /* ----------------------------------------------------------- panel de mejoras */
  /** Pasa a la pestaña siguiente o a la anterior. */
  UI.ficha = (d) => { const l = [...$('fichas').children].filter((b) => !b.hidden).map((b) => b.dataset.g); ficha = l[(l.indexOf(ficha) + d + l.length) % l.length]; pintaPanel(); $('filas').scrollTop = 0; const b = $('filas').querySelector('button'); if (b) b.focus(); };
  UI.mejoras = function (si) { if (!K.jugando || UI.panel === si) return; UI.panel = si; I.limpia(); $('panel').hidden = !si; $('tactil').hidden = si || I.modo !== 'tactil'; if (si) { I.captura(false); pintaPanel(); } else I.captura(true); };
  function pintaPanel() {
    for (const b of $('fichas').children) { b.hidden = b.dataset.g === 'semillas' ? !E.vuelta() : b.dataset.g === 'hallazgos' ? !E.cuenta.figuras.length : b.dataset.g !== 'campos' && !E.lista.some((m) => m.grupo === b.dataset.g && E.visible(m)); b.classList.toggle('esta', b.dataset.g === ficha); b.classList.toggle('hay', b.dataset.g === 'semillas' ? E.raices.some((m) => E.precioRaiz(m.id) <= E.semillas) : E.lista.some((m) => m.grupo === b.dataset.g && E.visible(m) && E.precio(m.id) <= E.monedas)); } const c = $('filas'); c.replaceChildren(); texto($('saldo'), num(E.monedas));
    if (ficha === 'campos') { c.append(mapa()); for (const q of M.campos) { const f = crea('div', 'fila campo' + (q.hecho ? ' lleno' : '')), t = crea('div'), b = crea('div', 'barra'), i = crea('i'); i.style.width = q.vendidas / q.total * 100 + '%'; b.append(i); t.append(crea('strong', '', tr(q.nombre)), crea('small', '', M.puertas.some((p) => p.llave === q.i) ? tr('{0} y una llave', E.PREMIOS[q.premio[0]](q.premio[1])) : E.PREMIOS[q.premio[0]](q.premio[1])), b); f.append(t, crea('span', 'nivel', `${U.puntos(q.vendidas)} / ${U.puntos(q.total)}`)); c.append(f); } return; }
    if (ficha === 'hallazgos') { pintaHallazgos(c); return; } if (ficha === 'semillas') { pintaSemillas(c); return; }
    const ver = E.lista.filter((m) => m.grupo === ficha && E.visible(m));
    for (const m of ver) {
      const n = E.nivel[m.id], p = E.precio(m.id), f = crea('div', 'fila'), t = crea('div'), b = crea('button', p === Infinity ? 'tope' : E.monedas >= p ? 'puede' : '', p === Infinity ? tr('Máximo') : num(p)); t.append(crea('strong', '', tr(m.nombre)), crea('small', '', p === Infinity ? String(m.que(n)) : `${m.que(n)} → ${m.que(n + 1)}`)); b.type = 'button'; b.dataset.id = m.id; b.disabled = p === Infinity;
      b.addEventListener('click', () => { const y = c.scrollTop; if (E.compra(m.id)) { pintaPanel(); c.scrollTop = y; const q = c.querySelector(`[data-id=${m.id}]`); if (q) { q.classList.add('compra'); q.focus({ preventScroll: true }); } } else { K.Sonido.niega(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }); f.append(t, crea('span', 'nivel', m.tope > 1 ? `${n}/${E.tope(m)}` : ''), b); c.append(f);
    }
  }
  /** Plano del mapa visto desde arriba. */
  function mapa() {
    const cv = crea('canvas'), w = 560, k = w / M.LIM.ancho, g = cv.getContext('2d'), X = (x) => (x - M.LIM.x0) * k, Z = (z) => (z - M.LIM.z0) * k; cv.width = w; cv.height = M.LIM.fondo * k; const css = (c) => '#' + c.getHexString(); g.fillStyle = '#3f8f2c'; g.fillRect(0, 0, w, cv.height); g.fillStyle = '#7cc244'; for (const r of M.regiones) g.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
    g.strokeStyle = '#8a5a30'; g.lineWidth = 2; for (const r of M.regiones) g.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k); for (const q of [...M.campos].reverse()) { const f = q.vendidas / q.total; g.fillStyle = '#8b5128'; g.fillRect(X(q.x0), Z(q.z0), (q.x1 - q.x0) * k, (q.z1 - q.z0) * k); const d = K.Mosaicos.datos[q.i]; g.drawImage(K.Mosaicos.lienzo, d.x, d.y, d.nx, d.nz, X(q.x0), Z(q.z0), (q.x1 - q.x0) * k, (q.z1 - q.z0) * k); if (f < 1) { g.fillStyle = css(q.punta); g.globalAlpha = 1 - f * 0.75; g.fillRect(X(q.x0), Z(q.z0), (q.x1 - q.x0) * k, (q.z1 - q.z0) * k); g.globalAlpha = 1; } }
    g.fillStyle = '#e9ab35'; g.fillRect(X(-8), Z(-17), 16 * k, 9 * k); for (const p of M.puertas) { g.fillStyle = p.abierta ? '#fff4dc' : '#ffc62e'; g.beginPath(); g.arc(X(p.x), Z(p.z), 4.5, 0, 7); g.fill(); } g.fillStyle = '#fdf3dc'; for (const q of C.EMBUDOS) { g.beginPath(); g.arc(X(q.x), Z(q.z), 4.5, 0, 7); g.fill(); }
    g.save(); g.translate(X(J.x), Z(J.z)); g.rotate(-J.giro); g.fillStyle = '#fff'; g.strokeStyle = '#1d2b16'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore(); const d = crea('div', 'plano'); d.append(cv); return d;
  }

  /* ----------------------------------------------------------------- qué toca ahora */
  /** El sitio [x, z] al que lleva la flecha, sin palabras. La primera que se cumpla. */
  function objetivo() {
    const q0 = M.campos[0], jar = C.EMBUDOS[0], n = J.carga.n, aqui = M.regionEn(J.x, J.z) || M.regiones[0]; if (!E.ganadas && J.hueco() > 0) return [q0.cx, q0.z1]; const l = M.campos.find((q) => q.llave === 1); if (l) return [l.px, l.pz];
    if (J.hueco() < 1) { const e = C.EMBUDOS.filter((q) => q.abierto).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; return [e.x, e.z]; }
    const p = M.puertas.find((o) => !o.abierta && M.campos[o.llave].llave === 2); if (p) return [p.x, p.z]; if (!q0.hecho) return n && !q0.plantadas && !q0.sueltas ? [jar.x, jar.z] : [q0.cx, q0.z1];
    const em = C.embudoDe(aqui, J.x, J.z); if (em && !em.abierto && aqui.campos.length && E.monedas >= em.precio) return [em.x, em.z]; const util = K.Herramientas.lista.find((h) => !E.tiene[h.id]), rob = K.Robots.lista.find((r) => !r.bien && M.puertas.some((o) => o.abierta && o.a === r.region.id));
    if (util && E.monedas >= util.precio) return [0, -13]; if (rob && E.monedas >= rob.precio) return [rob.x, rob.z];
    const c = M.campos.find((q) => !q.hecho && M.puertas.some((o) => o.abierta && o.a === q.region)) || M.campos.find((q) => !q.hecho); if (!c) return [9.6, -5];
    if (!c.plantadas && !c.sueltas && !n) { const b = C.balas.filter((o) => o.carga.por[c.i]).sort((a, o) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(o.x - J.x, o.z - J.z))[0]; if (b) return [b.x, b.z]; } return [U.lim(J.x, c.x0, c.x1), U.lim(J.z, c.z0, c.z1)];
  }
  UI.objetivo = objetivo;

  /* ---------------------------------------------------------------------- carteles */
  const pool = [], p3 = new THREE.Vector3(); let flecha;
  UI.carteles = function (cam) {
    const caja = $('letreros'), l = []; if (!flecha) { flecha = crea('div', 'flecha'); flecha.append(crea('b', '', '▼')); caja.append(flecha); }
    for (const c of C.lista) { const d = Math.hypot(c.x - J.x, c.z - J.z); if (d > c.lejos) continue; const t = c.cartel(); if (t) l.push([d, c, t]); } l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, 9);
    while (pool.length < l.length) { const d = crea('div', 'cartel'); d.append(crea('strong'), crea('span')); caja.append(d); pool.push(d); }
    pool.forEach((e, i) => { const q = l[i]; if (!q) { e.hidden = true; return; } const [d, c, t] = q; p3.set(c.x, M.alto(c.x, c.z) + c.y, c.z).project(cam); const px = (p3.x + 1) / 2 * innerWidth, py = (1 - p3.y) / 2 * innerHeight, si = p3.z < 1 && Math.abs(p3.x) < 1.15 && Math.abs(p3.y) < 1.1 && !(px < 190 && py < 110); e.hidden = !si; if (!si) return; texto(e.children[0], t[0]); texto(e.children[1], t[1]); e.children[1].hidden = !t[1]; const cl = 'cartel ' + (t[2] || ''); if (e.className !== cl) e.className = cl; const s = U.lim(9 / Math.max(d, 1), 0.62, 1); e.style.transform = `translate(${((p3.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - p3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(3)})`; e.style.opacity = U.lim((c.lejos - d) / 4, 0, 1).toFixed(2); e.style.zIndex = 20 - i; });
    const m = UI.meta; flecha.hidden = !m; if (m) { const d = Math.hypot(m[0] - J.x, m[1] - J.z); flecha.hidden = d < 7; if (!flecha.hidden) { p3.set(m[0], M.alto(m[0], m[1]) + 4.2, m[1]).project(cam); let x = p3.x, y = p3.y; if (p3.z > 1) { x = -x; y = -1; } if (p3.z > 1 && Math.abs(x) < 0.9) x = x < 0 ? -0.9 : 0.9; x = U.lim(x, -0.9, 0.9); y = U.lim(y, -0.55, 0.7); flecha.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;  } }
  };

  /** "+123" que sube desde un sitio del mundo. */
  UI.numero = (t, x, y, clase = '') => { const e = crea('span', clase, t); e.style.left = x + 'px'; e.style.top = y + 'px'; e.addEventListener('animationend', () => e.remove()); const c = $('numeros'); if (c.childElementCount > 12) c.firstChild.remove(); c.append(e); };
  /** La mochila tiembla cuando ya no cabe nada. */
  UI.sacude = () => { const b = $('bolsa'); b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude'); };
  UI.gana = (g) => { monedero.g += g; };
  UI.anda = function (dt) {
    visto = Math.abs(E.monedas - visto) < 0.6 ? E.monedas : U.sigue(visto, E.monedas, 14, dt); late = Math.max(0, late - dt * 5); texto($('banco').lastElementChild, num(visto)); $('banco').style.transform = `scale(${(1 + late * 0.1).toFixed(3)})`; if (UI.panel) texto($('saldo'), num(E.monedas));
    monedero.t += dt; if (monedero.g > 0 && monedero.t > 0.28) { late = 1; const e = crea('span', '', '+' + (monedero.g < 100 ? monedero.g.toLocaleString(K.Idioma.id, { maximumFractionDigits: 1 }) : num(monedero.g))); e.addEventListener('animationend', () => e.remove()); const c = $('porque'); while (c.childElementCount > 3) c.firstChild.remove(); c.append(e); monedero = { g: 0, t: 0 }; }
    const n = J.carga.n, cabe = J.cabe(), b = $('bolsa'); texto(b.querySelector('small'), U.puntos(cabe)); texto(b.querySelector('span'), U.puntos(n)); b.style.setProperty('--k', Math.min(1, n / cabe).toFixed(3)); b.classList.toggle('llena', n >= cabe);
    if (aviso > 0 && (aviso -= dt) <= 0) $('aviso').classList.remove('ver');
    const u = $('usar'), c = C.cercana(J.x, J.z), bala = J.bala(), a = c ? c.accion() : bala ? tr('Coger') : null; u.hidden = !a || !!J.echa; if (a) { const t = c && c.cartel(); u.classList.toggle('pobre', !!t && t[2] === 'no'); texto(u.firstElementChild, TECLA('usar')); u.firstElementChild.hidden = I.modo === 'tactil'; texto(u.lastElementChild, a); }
    reloj -= dt; if (reloj > 0) return; reloj = 0.2; UI.meta = objetivo(); const q = M.campoEn(J.x, J.z, 2), r = M.regionEn(J.x, J.z), z = q ? [q.nombre, q.vendidas, q.total] : r && r.campos.length ? [r.nombre, r.campos.reduce((a, c) => a + c.vendidas, 0), r.campos.reduce((a, c) => a + c.total, 0)] : null, h = $('campo'); h.hidden = !z; if (z) { texto(h.querySelector('b'), String(M.regiones.indexOf(q ? q.r : r))); texto(h.querySelector('header span'), tr(z[0])); texto(h.querySelector('p'), `${U.puntos(z[1])} / ${U.puntos(z[2])}`); h.querySelector('i').style.width = z[1] / z[2] * 100 + '%'; }
    const hay = E.lista.filter((m) => E.visible(m) && E.precio(m.id) <= E.monedas).length, s = $('abrir').querySelector('b'); s.hidden = !hay; texto(s, String(hay)); texto($('abrir').firstElementChild, TECLA('mejoras') || '+'); const ll = E.llaves(); $('llaves').hidden = !ll; texto($('llaves'), ll === 1 ? tr('1 llave') : tr('{0} llaves', ll)); $('doble').hidden = E.fuente <= 0; texto($('doble'), tr('Monedas ×2 · {0} s', Math.ceil(E.fuente)));
    for (const d of $('cinto').children) { d.hidden = !E.tiene[d.dataset.id]; d.classList.toggle('esta', J.def.id === d.dataset.id); } $('cinto').hidden = Object.values(E.tiene).length < 2; texto($('datos'), `${V.fps} fps · ${tr({ minima: 'mínima' }[V.ahora()] || V.ahora())}`);
  };
})();
