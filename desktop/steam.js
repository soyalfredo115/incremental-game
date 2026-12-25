/* Steam: logros, idioma y arranque desde el cliente. Hace falta el número de aplicación (juego.json) y los
   archivos de Valve en steamworks_sdk/ (LEEME.md dice de dónde salen). Si falta algo o Steam está cerrado, no hace nada. */
'use strict';
const path = require('path'), fs = require('fs');
const IDIOMAS = { spanish: 'es', latam: 'es', english: 'en' };
module.exports = function (appId, app) {
  const S = { activo: false, reinicia: false, logro() {}, idioma: () => '', cierra() {} }, raiz = app.isPackaged ? path.join(process.resourcesPath, 'steam') : __dirname, sdk = path.join(raiz, 'steamworks_sdk');
  if (!appId || !fs.existsSync(sdk)) return S;
  try {
    const api = (() => { const m = require('steamworks-ffi-node'); return (m.default || m).getInstance(); })(); api.setSdkPath(sdk);
    if (app.isPackaged && api.restartAppIfNecessary(appId)) { S.reinicia = true; return S; }
    if (!api.init({ appId })) return S; S.activo = true; const reloj = setInterval(() => api.runCallbacks(), 100);
    S.logro = (id) => { if (/^\w{1,64}$/.test(id)) Promise.resolve(api.achievements.unlockAchievement(id)).catch((e) => console.error('Logro ' + id + ':', e.message)); };
    S.idioma = () => { const l = api.getCurrentGameLanguage(); return IDIOMAS[l] || (l ? 'en' : ''); };
    S.cierra = () => { clearInterval(reloj); api.shutdown(); };
  } catch (e) { console.error('Steam no disponible:', e.message); }
  return S;
};
