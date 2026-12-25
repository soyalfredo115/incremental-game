/* NATIVO — solo va dentro de la aplicación de Android y iPhone (lo mete prepara.js).
   Lee la partida guardada en el teléfono, pone window.PLATAFORMA (ver js/plataforma.js) y después carga el juego.
   La partida va a un archivo de la aplicación: iPhone puede borrar localStorage si le falta sitio. */
'use strict';
(async function () {
  const C = window.Capacitor, F = C.registerPlugin('Filesystem'), H = C.registerPlugin('Haptics'), A = C.registerPlugin('App');
  const CLAVES = ['cesped_partida2', 'cesped_ajustes', 'cesped_logros'], DATOS = 'DATA', cola = {}; let turno = Promise.resolve(); const datos = {};
  const lee = async (n) => { try { return (await F.readFile({ path: n, directory: DATOS, encoding: 'utf8' })).data || null; } catch (e) { return null; } };
  await Promise.all(CLAVES.map(async (k) => { const v = (await lee(k + '.json')) || (await lee(k + '.nuevo')) || localStorage.getItem(k); if (v) datos[k] = v; }));

  /** Primero se escribe aparte y luego se cambia por la buena: si se corta a medias, queda la anterior. */
  async function vuelca(k) {
    const v = cola[k]; if (v === undefined) return; delete cola[k];
    if (v === null) { for (const f of ['.json', '.nuevo']) await F.deleteFile({ path: k + f, directory: DATOS }).catch(() => {}); return; }
    await F.writeFile({ path: k + '.nuevo', data: v, directory: DATOS, encoding: 'utf8' });
    await F.deleteFile({ path: k + '.json', directory: DATOS }).catch(() => {});
    await F.rename({ from: k + '.nuevo', to: k + '.json', directory: DATOS, toDirectory: DATOS });
  }

  const guarda = (k, v) => { cola[k] = v; if (v === null) { delete datos[k]; localStorage.removeItem(k); } else datos[k] = v; turno = turno.then(() => vuelca(k)).catch((e) => console.error('No se pudo guardar', e)); };
  const P = window.PLATAFORMA = {
    nombre: C.getPlatform(), sale: null,
    lee: (k) => datos[k] ?? null, escribe: (k, t) => { guarda(k, t); return true; }, borra: (k) => guarda(k, null), espera: () => turno,
    vibra(fuerza, ms) { if (ms > 60) H.vibrate({ duration: Math.min(400, ms) }).catch(() => {}); else H.impact({ style: fuerza > 0.6 ? 'HEAVY' : fuerza > 0.3 ? 'MEDIUM' : 'LIGHT' }).catch(() => {}); },
  };
  if (P.nombre === 'android') {
    // el gesto o botón de atrás: cierra el panel, luego pausa, y desde el menú deja la aplicación en segundo plano
    A.addListener('backButton', () => { const o = document.getElementById('opciones'); if (K.UI && K.UI.panel) K.UI.mejoras(false); else if (K.jugando) K.UI.pausa(); else if (o && !o.hidden) document.getElementById('ajustes').click(); else A.minimizeApp(); });
  }
  for (const q of window.GUIONES) await new Promise((bien, mal) => { const s = document.createElement('script'); s.src = q; s.onload = bien; s.onerror = () => mal(new Error('Falta ' + q)); document.body.append(s); });
})().catch((e) => { const b = document.getElementById('jugar'); if (b) b.textContent = 'No se pudo cargar: ' + e.message; console.error(e); });
