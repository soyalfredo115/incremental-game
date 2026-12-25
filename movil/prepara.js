/* Copia el juego a www/, que es lo que va dentro de la aplicación. Uso: node prepara.js */
'use strict';
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
for (const q of ['index.html', 'css', 'fuentes', 'js', 'sonidos', 'imagenes']) {
  const de = path.join(raiz, q);
  if (fs.existsSync(de)) fs.cpSync(de, path.join(www, q), { recursive: true });
}
console.log('www/ listo');
