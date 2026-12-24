/* INTERFAZ — marcador, avisos y el menú (portada y pausa son el mismo). */
'use strict';
(function () {
  const U = K.U, C = K.Campo, J = K.Jugador, I = K.Entrada, V = K.Rend, UI = K.UI = {}, $ = (id) => document.getElementById(id); let visto = 0, late = 1, aviso = 0, reloj = 0;
  const A = { calidad: 'auto', volumen: 0.7, sens: 1 }; try { Object.assign(A, JSON.parse(localStorage.getItem('cesped_ajustes'))); } catch (e) { /* sin guardado: los de fábrica */ }
  const guarda = () => { try { localStorage.setItem('cesped_ajustes', JSON.stringify(A)); } catch (e) { /* no pasa nada */ } };
  UI.ajustes = A;
  UI.monta = function (cambia) {
    $('calidad').value = A.calidad; $('volumen').value = A.volumen; $('sens').value = A.sens; K.Sonido.volumen = A.volumen; I.sens = A.sens;
    $('calidad').addEventListener('change', (e) => { A.calidad = e.target.value; V.elige(A.calidad); cambia(); guarda(); }); $('volumen').addEventListener('input', (e) => { A.volumen = +e.target.value; K.Sonido.pon(A.volumen); guarda(); }); $('sens').addEventListener('input', (e) => { A.sens = I.sens = +e.target.value; guarda(); });
    $('jugar').addEventListener('click', () => UI.juega());
    for (const b of $('tienda').children) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); I.pide(b.dataset.q); });
    const nueva = $('nueva'); nueva.addEventListener('click', () => { if (!nueva.dataset.segura) { nueva.dataset.segura = '1'; nueva.textContent = 'Se borra todo. Pulsa otra vez para confirmar'; return; } UI.borrando = true; K.Guardado.borra(); location.reload(); }); nueva.addEventListener('blur', () => { delete nueva.dataset.segura; nueva.textContent = 'Empezar de nuevo'; });
    $('consejo').textContent = V.consejo(); $('lema').textContent = `${U.puntos(C.total)} briznas te esperan.`;
  };
  UI.listo = (sigue) => { $('jugar').disabled = false; $('jugar').textContent = sigue ? 'Seguir' : 'Jugar'; $('nueva').hidden = !sigue; if (sigue) visto = C.banco; };
  UI.juega = () => { K.Sonido.arranca(); I.limpia(); K.jugando = true; $('menu').hidden = true; $('hud').hidden = false; $('tactil').hidden = I.modo !== 'tactil' && !matchMedia('(pointer: coarse)').matches; if (!$('tactil').hidden) I.modo = 'tactil'; document.body.classList.toggle('tactil', !$('tactil').hidden); I.captura(true); $('mundo').focus(); };
  UI.pausa = () => { if (!K.jugando) return; K.jugando = false; I.limpia(); I.captura(false); $('menu').hidden = false; $('hud').hidden = $('tactil').hidden = true; $('jugar').textContent = 'Seguir'; $('nueva').hidden = false; K.Guardado.guarda(); };
  UI.di = (t) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); aviso = 3.5; };
  const texto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const PIE = { teclado: 'W A S D andar · Clic o espacio cortar (mantén) · Rueda cambiar de herramienta · E abrir zona · R volver a crecer', mando: 'Palancas andar y mirar · RT cortar · Cruceta comprar · LB y RB cambiar de herramienta · A abrir zona · X volver a crecer', tactil: '' };
  const VEH = { teclado: 'W y S avanzar · Ratón o A y D girar · C cámara · Rueda cambiar de herramienta · E abrir zona · R volver a crecer', mando: 'RT avanzar · Palancas girar · Y cámara · Cruceta comprar · LB y RB cambiar de herramienta · A abrir zona', tactil: '' };
  /** Las tres compras, siempre a la vista: no hace falta abrir ningún menú. */
  function tienda() {
    for (const b of $('tienda').children) { const q = b.dataset.q, p = J.precio(q), s = J.siguiente(), m = J.MEJORAS[q]; b.classList.toggle('puede', C.banco >= p); texto(b.children[1], m ? `${m.nombre} · nivel ${J[q]}` : s ? s.nombre : 'Tienes todas las herramientas'); texto(b.children[2], p === Infinity ? (m ? 'Máximo' : '') : U.puntos(p)); texto(b.children[0], I.modo === 'mando' ? { herramienta: '↑', alcance: '←', ritmo: '→' }[q] : { herramienta: '1', alcance: '2', ritmo: '3' }[q]); }
  }
  UI.compra = (q) => { const b = $('tienda').querySelector(`[data-q=${q}]`); b.classList.remove('compra'); void b.offsetWidth; b.classList.add('compra'); if (q === 'herramienta') UI.di(J.def.nombre); };
  /** "+123" que sube desde donde se ha cortado. */
  UI.numero = (n, x, y) => { const e = document.createElement('span'); e.textContent = '+' + U.puntos(n); e.style.left = x + 'px'; e.style.top = y + 'px'; e.addEventListener('animationend', () => e.remove()); const c = $('numeros'); if (c.childElementCount > 9) c.firstChild.remove(); c.append(e); };
  UI.anda = function (dt) {
    visto = Math.abs(C.banco - visto) < 1 ? C.banco : U.sigue(visto, C.banco, 14, dt); late = U.sigue(late, 1 + 0.12 * J.carga, 18, dt); texto($('banco').lastElementChild, U.puntos(visto)); $('banco').style.transform = `scale(${late.toFixed(3)})`;
    const z = C.zonaEn(J.x, J.z); if (z) { const p = C.progreso(z) * 100; $('barra').firstElementChild.style.width = p + '%'; texto($('zona'), `${z.nombre} · ${p.toFixed(1).replace('.', ',')} %`); }
    const v = C.vecina(J.x, J.z, 3), u = $('usar'); u.hidden = !v; if (v) { const q = C.precio(), si = C.banco >= q; u.classList.toggle('puede', si); texto(u, si ? `${{ teclado: 'E', mando: 'A', tactil: 'Abrir' }[I.modo]}: abrir ${v.nombre} por ${U.puntos(q)}` : `${v.nombre}: te faltan ${U.puntos(q - C.banco)}`); }
    if (aviso > 0 && (aviso -= dt) <= 0) $('aviso').classList.remove('ver'); texto($('guia'), (J.def.tipo === 'vehiculo' ? VEH : PIE)[I.modo]); tienda(); reloj -= dt; if (reloj < 0) { reloj = 0.5; texto($('datos'), `${V.fps} fps · calidad ${{ minima: 'mínima' }[V.ahora()] || V.ahora()}`); }
  };
})();
