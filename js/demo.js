/* DEMO — la versión gratis: el patio, el Jardín y el Huerto Viejo enteros. Termina en la puerta que lleva fuera de ahí.
   La enciende el programa (window.PLATAFORMA.demo, ver tools/empaquetar.js --demo) o index.html?demo=1.
   Es el mismo mapa y la misma partida: al comprar el juego se sigue donde se dejó. Los logros se dan allí, como pide Steam.
   Para mover el corte basta con cambiar D.regiones y D.utiles. */
'use strict';
(function () {
  const D = K.Demo = { si: !!K.Plat.demo || /[?&]demo=1/.test(location.search), regiones: ['patio', 'jardin', 'huerto'], utiles: ['mano', 'guadana', 'rastrillo'], vista: false }, $ = (id) => document.getElementById(id); let t = 0;
  /** ¿Eso solo está en el juego completo? */
  D.cierra = (puerta) => D.si && !D.regiones.includes(puerta.a);
  D.falta = (util) => D.si && !D.utiles.includes(util);
  D.dentro = (campo) => !D.si || D.regiones.includes(campo.region);
  D.acabada = () => D.si && K.Mapa.campos.every((q) => !D.dentro(q) || q.hecho);
  if (D.si) document.documentElement.classList.add('demo');

  /** La tarjeta del final, con la Gran Pradera detrás. */
  D.final = function () {
    const c = $('final'), M = K.Mapa, U = K.U, fuera = M.campos.filter((q) => !D.dentro(q)), crea = (tag, clase, x) => { const e = document.createElement(tag); if (clase) e.className = clase; if (x !== undefined) e.textContent = x; return e; }, caja = crea('div', 'fin');
    K.Entrada.limpia(); K.Tactil.suelta(); K.Entrada.captura(false); K.UI.panel = true; $('panel').hidden = $('tactil').hidden = true; D.vista = true; t = 0; K.Guardado.guarda();
    caja.append(crea('h2', '', K.tr('Queda mucho césped'))); const d = crea('dl'); for (const [q, x] of [['Matas', fuera.reduce((s, q) => s + q.total, 0)], ['Campos', fuera.length], ['Bichos', K.Robots.lista.filter((r) => !D.regiones.includes(r.region.id)).length]]) { const f = crea('div'); f.append(crea('dt', '', K.tr(q)), crea('dd', '', '+' + U.puntos(x))); d.append(f); }
    caja.append(d, crea('p', 'premio', K.tr('Tu partida sigue en el juego completo'))); const boton = (x, clase, f) => { const b = crea('button', clase, K.tr(x)); b.type = 'button'; b.addEventListener('click', f); caja.append(b); return b; };
    const tienda = K.Plat.tienda && boton('Añadir a deseados', '', () => K.Plat.tienda()), sigue = boton(D.acabada() ? 'Volver' : 'Seguir segando', tienda ? 'otro' : '', () => K.UI.mejoras(false)); c.replaceChildren(caja); c.hidden = false; (tienda || sigue).focus({ preventScroll: true });
  };
  D.viendo = () => D.si && !$('final').hidden;
  /** Mientras se ve la tarjeta, la cámara mira la Gran Pradera desde su entrada. false: que siga la del jugador. */
  D.camara = function (cam, dt) {
    if (!D.viendo()) return false; t += dt; const a = 0.16 * Math.sin(t * 0.09), x = 34 + t * 0.12, z = -62, M = K.Mapa; cam.position.set(x, M.alto(x, z) + 6.5, z); cam.lookAt(136 + a * 60, 3, -150); return true;
  };
})();
