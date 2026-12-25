/* Saca a archivos de audio lo que el juego fabrica al vuelo: para el tráiler, la banda sonora o escucharlo suelto.
     node tools/sonido/exporta.js <carpeta> [qué…]
   qué: el nombre de una canción (menu, patio, jardin…), `canciones`, `trailer` o `efectos`. Sin nada, todo.
   Necesita Playwright con Chromium y ffmpeg. Todo queda en WAV estéreo de 48 kHz y 16 bits. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const [carpeta, ...pide] = process.argv.slice(2); if (!carpeta) { console.error('Falta la carpeta'); process.exit(1); } fs.mkdirSync(carpeta, { recursive: true });
const PAGINA = 'file://' + path.join(__dirname, '..', '..', 'index.html') + '?prueba=1&calidad=baja', SR = 48000;

/** Escribe el WAV con la sonoridad pedida (LUFS) sin pasar de -1 dB de pico. */
function escribe(nombre, b64, lufs) {
  const crudo = path.join(carpeta, nombre + '.f32'), wav = path.join(carpeta, nombre + '.wav'), entra = ['-hide_banner', '-nostdin', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', crudo]; fs.writeFileSync(crudo, Buffer.from(b64, 'base64')); let filtro = 'anull';
  if (lufs) { const { spawnSync } = require('child_process'), m = spawnSync('ffmpeg', [...entra, '-af', 'ebur128', '-f', 'null', '-']).stderr.toString().match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0]; filtro = `volume=${(lufs - m).toFixed(2)}dB,alimiter=limit=0.88:attack=2:release=80:level=false`; }
  console.log(`${nombre}: ${filtro.split(",")[0]} para llegar a ${lufs} LUFS`); execFileSync('ffmpeg', ['-v', 'error', ...entra.slice(1), '-af', filtro, '-ar', String(SR), '-c:a', 'pcm_s16le', wav]); fs.unlinkSync(crudo); console.log(wav);
}

(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  /** Abre el juego con un reloj de audio de mentira y toca lo que devuelva `codigo`: { notas, efectos }. Va apuntando las notas de dos
      en dos segundos, como en el juego: con miles de golpe, el navegador tarda minutos. */
  const graba = async (dura, codigo, dato) => {
    const p = await nav.newPage({ viewport: { width: 160, height: 90 } }); await p.addInitScript(`window.AudioContext = function () { return window.CTX = new OfflineAudioContext(2, ${Math.ceil(dura * SR)}, ${SR}); };`); await p.goto(PAGINA); await p.waitForFunction('window.K && K.listo', null, { timeout: 60000 });
    const b = await p.evaluate(async ([c, d]) => { K.Sonido.prepara(); K.Sonido.arranca(); const { notas, efectos = [] } = (0, eval)(c)(d); const P = 2, pon = (t) => { K.Sonido.partitura(notas.filter((n) => n.t >= t && n.t < t + P), 0); for (const [s, id, o] of efectos) if (s >= t && s < t + P) { const q = K.Sonido.toca(id, { ...o, en: s - CTX.currentTime }); if (o.para) q.stop(o.para); } }; pon(0); for (let t = P; t < CTX.length / CTX.sampleRate; t += P) CTX.suspend(t - 0.2).then(() => { pon(t); CTX.resume(); }); const r = await CTX.startRendering(), l = r.getChannelData(0), q = r.getChannelData(1), o = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = l[i]; o[i * 2 + 1] = q[i]; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, [codigo, dato]); await p.close(); return b;
  };
  global.K = {}; require('../../js/sonido_musica.js'); const Z = global.K.Musica, toca = (n) => !pide.length || pide.includes(n), tareas = [];
  for (const id in Z.canciones) if (toca(id) || pide.includes('canciones')) tareas.push(async () => escribe('cancion-' + id, await graba(Z.arma(id, 0).dura, '(id) => K.Musica.arma(id, 0)', id), -16));
  if (toca('trailer')) tareas.push(async () => escribe('trailer-48s', await graba(48, '(c) => (0, eval)(c)', fs.readFileSync(path.join(__dirname, 'trailer.js'), 'utf8')), -15));
  if (toca('efectos')) { const B = require('../../js/sonido_banco.js'), sueltos = B.lista.filter((q) => !Z.fuerza[q.id]); fs.mkdirSync(path.join(carpeta, 'efectos'), { recursive: true }); for (const q of sueltos) { const x = B.fabrica(q), n = x.canales[0].length, o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = x.canales[0][i]; o[i * 2 + 1] = (x.canales[1] || x.canales[0])[i]; } const f = path.join(carpeta, 'efectos', `${q.id}-${q.i + 1}`); fs.writeFileSync(f + '.f32', Buffer.from(o.buffer)); execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-f', 'f32le', '-ar', String(x.sr), '-ac', '2', '-i', f + '.f32', '-ar', String(SR), '-c:a', 'pcm_s16le', f + '.wav']); fs.unlinkSync(f + '.f32'); } console.log(sueltos.length + ' efectos'); }
  await Promise.all([0, 1, 2].map(async () => { while (tareas.length) await tareas.shift()(); })); await nav.close();
})();
