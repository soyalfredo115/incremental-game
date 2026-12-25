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
// el juego espera a que nativo.js lea la partida: sus guiones se cargan desde ahí, en el mismo orden
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
const guiones = [];
html = html.replace(/^\s*<script src="(js\/[^"]+)"><\/script>\n/gm, (_, q) => { guiones.push(q); return ''; });
if (guiones.length < 10 || /<script src=/.test(html)) throw new Error('No reconozco los <script> de index.html');
html = html.replace('</body>', `  <script>window.GUIONES = ${JSON.stringify(guiones)};</script>\n  <script src="capacitor.js"></script>\n  <script src="nativo.js"></script>\n</body>`);
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.copyFileSync(path.join(__dirname, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(www, 'capacitor.js'));
fs.copyFileSync(path.join(__dirname, 'nativo.js'), path.join(www, 'nativo.js'));
console.log(`www/ listo: ${guiones.length} guiones`);
