/* INTERFAZ — marcador, avisos y el menú (portada y pausa son el mismo). */
'use strict';
(function () {
  const U = K.U, C = K.Campo, P = K.Podadora, I = K.Entrada, V = K.Rend, UI = K.UI = {}, $ = (id) => document.getElementById(id); let visto = 0, late = 1, aviso = 0, reloj = 0;
  const A = { calidad: 'auto', volumen: 0.7, sens: 1 }; try { Object.assign(A, JSON.parse(localStorage.getItem('cesped_ajustes'))); } catch (e) { /* sin guardado: los de fábrica */ }
  const guarda = () => { try { localStorage.setItem('cesped_ajustes', JSON.stringify(A)); } catch (e) { /* no pasa nada */ } };
  UI.ajustes = A;
  UI.monta = function (cambia) {
    $('calidad').value = A.calidad; $('volumen').value = A.volumen; $('sens').value = A.sens; K.Sonido.volumen = A.volumen; I.sens = A.sens;
    $('calidad').addEventListener('change', (e) => { A.calidad = e.target.value; V.elige(A.calidad); cambia(); guarda(); }); $('volumen').addEventListener('input', (e) => { A.volumen = +e.target.value; K.Sonido.pon(A.volumen); guarda(); }); $('sens').addEventListener('input', (e) => { A.sens = I.sens = +e.target.value; guarda(); });
    $('jugar').addEventListener('click', () => UI.juega()); $('consejo').textContent = V.consejo(); $('lema').textContent = `${U.puntos(C.total)} briznas te esperan.`;
  };
  UI.listo = () => { $('jugar').disabled = false; $('jugar').textContent = 'Jugar'; };
  UI.juega = () => { K.Sonido.arranca(); I.limpia(); K.jugando = true; $('menu').hidden = true; $('hud').hidden = false; $('tactil').hidden = I.modo !== 'tactil' && !matchMedia('(pointer: coarse)').matches; if (!$('tactil').hidden) I.modo = 'tactil'; I.captura(true); $('mundo').focus(); };
  UI.pausa = () => { if (!K.jugando) return; K.jugando = false; I.limpia(); I.captura(false); $('menu').hidden = false; $('hud').hidden = $('tactil').hidden = true; $('jugar').textContent = 'Seguir'; };
  UI.di = (t) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); aviso = 3.5; };
  const texto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const GUIA = { teclado: 'W y S avanzar · Ratón o A y D girar · E abrir zona · Rueda: tamaño (prueba) · C cámara · R volver a crecer', mando: 'Palancas: conducir y girar · A abrir zona · LB y RB: tamaño (prueba) · Y cámara · X volver a crecer', tactil: '' };
  UI.anda = function (dt) {
    visto = Math.abs(C.banco - visto) < 1 ? C.banco : U.sigue(visto, C.banco, 14, dt); late = U.sigue(late, 1 + 0.12 * P.carga, 18, dt); texto($('banco').lastElementChild, U.puntos(visto)); $('banco').style.transform = `scale(${late.toFixed(3)})`;
    const z = C.zonaEn(P.x, P.z); if (z) { const p = C.progreso(z) * 100; $('barra').firstElementChild.style.width = p + '%'; texto($('zona'), `${z.nombre} · ${p.toFixed(1).replace('.', ',')} %`); }
    const v = C.vecina(P.x, P.z, 3), u = $('usar'); u.hidden = !v; if (v) { const q = C.precio(), si = C.banco >= q; u.classList.toggle('puede', si); texto(u, si ? `${{ teclado: 'E', mando: 'A', tactil: 'Abrir' }[I.modo]}: abrir ${v.nombre} por ${U.puntos(q)}` : `${v.nombre}: te faltan ${U.puntos(q - C.banco)}`); }
    if (aviso > 0 && (aviso -= dt) <= 0) $('aviso').classList.remove('ver'); texto($('guia'), GUIA[I.modo]); reloj -= dt; if (reloj < 0) { reloj = 0.5; texto($('datos'), `${V.fps} fps · calidad ${{ minima: 'mínima' }[V.ahora()] || V.ahora()}`); }
  };
})();
