/* Saca a archivos .ogg lo que el juego web fabrica al vuelo: los efectos, las notas que usan las fanfarrias y las canciones.
     node godot/herramientas/sonido.js [carpeta con cancion-*.wav]
   Las canciones se graban antes con: node tools/sonido/exporta.js <carpeta> canciones. Sin carpeta, solo los efectos.
   Escribe en godot/sonido/. Todo es nuestro: no hay sonidos ni música de otros autores. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), RAIZ = path.join(__dirname, '..', '..'), SALE = path.join(__dirname, '..', 'sonido');
global.K = {}; require(path.join(RAIZ, 'js/sonido_musica.js')); const B = require(path.join(RAIZ, 'js/sonido_banco.js')), Z = K.Musica;
const INSTRUMENTOS = ['guitarra', 'marimba', 'campanas', 'acordeon', 'contrabajo', 'kalimba', 'bombo', 'palmas'];
fs.mkdirSync(path.join(SALE, 'canciones'), { recursive: true });

const banco = {};
for (const q of B.lista) {
  if (Z.fuerza[q.id] && !INSTRUMENTOS.includes(q.id)) continue;
  const x = B.fabrica(q), c = x.canales, n = c[0].length, o = new Float32Array(n * c.length); for (let i = 0; i < n; i++) for (let k = 0; k < c.length; k++) o[i * c.length + k] = c[k][i];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(x.sr), '-ac', String(c.length), '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', path.join(SALE, `${q.id}-${q.v}.ogg`)], { input: Buffer.from(o.buffer) });
  (banco[q.id] = banco[q.id] || []).push(q.v);
}
const canciones = {};
for (const id in Z.canciones) { canciones[id] = Z.escala(id); const w = process.argv[2] && path.join(process.argv[2], `cancion-${id}.wav`); if (w && fs.existsSync(w)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', w, '-c:a', 'libvorbis', '-q:a', '2.5', path.join(SALE, 'canciones', id + '.ogg')]); }
fs.writeFileSync(path.join(SALE, 'banco.json'), JSON.stringify({ banco, canciones }));
console.log(Object.keys(banco).length, 'sonidos,', Object.keys(canciones).length, 'canciones');
