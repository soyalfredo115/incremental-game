/* Lo que cambia en el programa de escritorio respecto al navegador: ver js/plataforma.js. */
'use strict';
const { contextBridge, ipcRenderer: ipc } = require('electron');
const ini = ipc.sendSync('datos'), datos = ini.datos;
// el programa va a cerrarse: el juego guarda en `pagehide`, y se avisa cuando ha acabado
ipc.on('cierra', () => { window.dispatchEvent(new Event('pagehide')); ipc.send('guardado'); });
contextBridge.exposeInMainWorld('PLATAFORMA', {
  nombre: 'steam',
  lee: (c) => (c in datos ? datos[c] : null),
  escribe: (c, t, ya) => { datos[c] = t; if (ya) return ipc.sendSync('escribe-ya', c, t); ipc.send('escribe', c, t); return true; },
  borra: (c) => { delete datos[c]; ipc.sendSync('escribe-ya', c, null); },
  logro: (id) => ipc.send('logro', id),
  idioma: () => ini.idioma,
  demo: ini.demo,
  tienda: ini.tienda ? () => ipc.send('tienda') : null,
  sale: () => ipc.send('salir'),
  pantalla: (si) => ipc.send('pantalla', si),
  alPantalla: (f) => { ipc.on('pantalla', (e, si) => f(si)); },
  evento: (que) => ipc.send('evento', String(que)),
});
