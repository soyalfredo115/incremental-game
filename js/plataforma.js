/* PLATAFORMA — lo único que cambia entre el navegador, Steam, los teléfonos y la consola.
   El juego nunca toca localStorage ni sabe dónde corre: todo pasa por K.Plat. Una versión empaquetada define
   window.PLATAFORMA = { ...lo que cambie } en un <script> anterior a este, y sus funciones sustituyen a estas.
     nombre            'web' | 'steam' | 'android' | 'ios' | 'ps5'
     lee(clave)        texto guardado o null. Es síncrona: si el sistema guarda en diferido, cárgalo todo antes de abrir el juego
     escribe(clave, t, ya) true si se ha guardado; ya: el juego se cierra y hay que esperar a que quede escrito       borra(clave)
     logro(id)         se acaba de ganar un logro (los identificadores están en js/logros.js y no cambian)
     vibra(fuerza, ms) mando o teléfono. fuerza de 0 a 1
     idioma()          'es', 'en'…  el del sistema
     sale              función que cierra el juego, o null si no se puede (entonces no hay botón de salir)
     pantalla(si)      pone o quita la pantalla completa; null si no se puede       alPantalla(f)  llama a f(si) cuando cambia
     demo              true en la versión gratis (js/demo.js)       tienda()         abre la página del juego, o null
     evento(que, dato) avisos sueltos: 'listo', 'juega', 'pausa', 'guardado' */
'use strict';
(function () {
  K.Plat = Object.assign({
    nombre: 'web', sale: null, demo: false, tienda: null,
    lee: (c) => { try { return localStorage.getItem(c); } catch (e) { return null; } },
    escribe: (c, t) => { try { localStorage.setItem(c, t); return true; } catch (e) { return false; } },
    borra: (c) => { try { localStorage.removeItem(c); } catch (e) { /* no había */ } },
    pantalla: document.fullscreenEnabled ? (si) => { if (si) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } : null, alPantalla: (f) => document.addEventListener('fullscreenchange', () => f(!!document.fullscreenElement)),
    logro() {}, evento() {}, idioma: () => navigator.language || 'es',
    vibra(fuerza, ms) {
      try { const p = K.Mando.actual(); if (p && K.Entrada.modo === 'mando') { if (p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: fuerza, weakMagnitude: fuerza * 0.6 }).catch(() => {}); } else if (K.Entrada.modo === 'tactil' && navigator.vibrate) navigator.vibrate(Math.round(ms * fuerza)); } catch (e) { /* sin vibración */ }
    },
  }, window.PLATAFORMA);
})();
