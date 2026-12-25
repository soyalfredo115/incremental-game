/* PROGRAMA DE ESCRITORIO (Electron) — abre el juego, la misma web de siempre (carpeta juego/), en su ventana.
   · La partida, los logros y los ajustes son archivos en la carpeta de datos del sistema (guardado.js).
   · El juego se sirve desde cesped://juego/, así su origen no cambia aunque se mueva la carpeta.
   · Steam es opcional (steam.js): sin él se juega igual.
   · F11 o Alt+Intro: pantalla completa. Se recuerda.
   juego.json trae lo propio de cada versión (la demo lleva el suyo, ver tools/empaquetar.js): el nombre, la carpeta de datos y el número de aplicación de Steam. */
'use strict';
const { app, BrowserWindow, Menu, shell, ipcMain, net, protocol, powerSaveBlocker } = require('electron');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const CONF = require('./juego.json'), JUEGO = path.join(__dirname, 'juego');

// CESPED_DATOS: otra carpeta de datos, para las pruebas
app.setPath('userData', process.env.CESPED_DATOS || path.join(app.getPath('appData'), CONF.carpeta));
const datos = require('./guardado')(path.join(app.getPath('userData'), 'partida')), steam = require('./steam')(CONF.steamAppId, app);
if (steam.reinicia) app.exit(0); // se abrió fuera de Steam: Steam lo vuelve a abrir

if (CONF.demo) datos.hereda(process.env.CESPED_DEMO || path.join(app.getPath('appData'), CONF.demo.carpeta, 'partida')); // quien viene de la demo sigue donde estaba

const GPU = app.commandLine;
GPU.appendSwitch('autoplay-policy', 'no-user-gesture-required');
GPU.appendSwitch('force_high_performance_gpu'); // portátiles con dos tarjetas: la buena
GPU.appendSwitch('ignore-gpu-blocklist');
GPU.appendSwitch('disable-component-update'); // el juego no se conecta a nada por su cuenta
if (steam.activo) { GPU.appendSwitch('in-process-gpu'); GPU.appendSwitch('disable-direct-composition'); } // las pide la capa de Steam (Mayús+Tab)
protocol.registerSchemesAsPrivileged([{ scheme: 'cesped', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const PREFS = path.join(app.getPath('userData'), 'ventana.json');
const leePrefs = () => { try { return JSON.parse(fs.readFileSync(PREFS, 'utf8')); } catch (e) { return { completa: true }; } };
const guardaPrefs = (p) => { try { fs.mkdirSync(path.dirname(PREFS), { recursive: true }); fs.writeFileSync(PREFS, JSON.stringify(p)); } catch (e) { /* sin disco: se abrirá como la primera vez */ } };
let win = null, despierta = 0, cerrando = false, vuelve = false; // vuelve: lo han abierto otra vez mientras se cerraba

function abre() {
  win = new BrowserWindow({
    title: CONF.nombre, width: 1280, height: 720, minWidth: 800, minHeight: 450, fullscreen: leePrefs().completa !== false, backgroundColor: '#bfe6f7', icon: path.join(__dirname, 'icono.png'), autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false, devTools: !app.isPackaged },
  });
  win.once('ready-to-show', () => win.show());
  for (const [ev, si] of [['enter-full-screen', true], ['leave-full-screen', false]]) win.on(ev, () => { guardaPrefs({ completa: si }); win.webContents.send('pantalla', si); });
  win.webContents.on('did-finish-load', () => win.webContents.send('pantalla', win.isFullScreen()));
  win.webContents.on('before-input-event', (e, q) => { if (q.type === 'keyDown' && !q.isAutoRepeat && (q.key === 'F11' || (q.alt && q.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  // los enlaces, al navegador del sistema; el juego no sale de su página
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('cesped://juego/')) e.preventDefault(); });
  win.webContents.on('render-process-gone', (e, d) => { if (cerrando) cierra(); else if (d.reason !== 'clean-exit' && win) win.reload(); }); // si la tarjeta tira el juego, vuelve a la última partida guardada
  // al cerrar, el sistema solo espera medio segundo a la página: en un equipo lento se perdería lo último. La ventana se
  // esconde ya, la página guarda sin prisa y luego se cierra. Los 30 segundos son por si se ha quedado colgada del todo
  win.on('close', (e) => { e.preventDefault(); if (cerrando) return; cerrando = true; win.webContents.send('cierra'); win.hide(); setTimeout(cierra, 30000); });
  win.on('closed', () => { win = null; }); win.loadURL('cesped://juego/index.html');
}

const cierra = () => { if (win) win.destroy(); };
ipcMain.on('guardado', cierra);
ipcMain.on('datos', (e) => { e.returnValue = { datos: datos.lee(), idioma: steam.idioma() || app.getLocale(), steam: steam.activo, demo: !!CONF.esDemo, tienda: CONF.tienda > 0 }; });
ipcMain.on('escribe', (e, clave, texto) => { datos.escribe(clave, texto); });
ipcMain.on('escribe-ya', (e, clave, texto) => { e.returnValue = datos.escribeYa(clave, texto); });
ipcMain.on('logro', (e, id) => steam.logro(id));
ipcMain.on('pantalla', (e, si) => { if (win) win.setFullScreen(!!si); });
ipcMain.on('tienda', () => { if (CONF.tienda > 0) shell.openExternal(steam.activo ? `steam://store/${CONF.tienda}` : `https://store.steampowered.com/app/${CONF.tienda}`); });
ipcMain.on('salir', () => { if (win) win.close(); });
// jugando con mando nadie toca el ratón: que no se apague la pantalla
ipcMain.on('evento', (e, que) => { if (que === 'juega' && !despierta) despierta = powerSaveBlocker.start('prevent-display-sleep') + 1; else if (que === 'pausa' && despierta) { powerSaveBlocker.stop(despierta - 1); despierta = 0; } });

app.on('second-instance', () => { if (cerrando) { if (!vuelve) app.relaunch(); vuelve = true; return; } if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }]) : null);
  protocol.handle('cesped', (req) => { const f = path.resolve(JUEGO, decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html'); return f.startsWith(JUEGO + path.sep) ? net.fetch(pathToFileURL(f).toString()) : new Response('', { status: 403 }); });
  abre();
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { datos.acaba(); steam.cierra(); });
