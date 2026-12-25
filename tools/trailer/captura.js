/* Graba tomas del juego fotograma a fotograma, con su sonido. No importa lo lento que sea el equipo:
   el reloj del juego avanza a mano, así que el vídeo siempre sale fluido y siempre sale igual.
   Uso: node tools/trailer/captura.js [toma …] [--formato h|v] [--fps 30|60] [--ancho 1920] [--calidad alta]
        [--idioma es] [--salida dist/trailer] [--foto s]
   Sin tomas, las graba todas. manos:0.8-4.8 graba solo ese trozo. --foto 2.5 saca solo la imagen de ese segundo.
   Necesita Playwright con Chromium y ffmpeg. */
'use strict';
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..', '..'), PAGINA = 'file://' + path.join(RAIZ, 'index.html');
const op = { formato: 'h', fps: '30', ancho: '', calidad: 'alta', idioma: 'es', salida: path.join(RAIZ, 'dist', 'trailer'), foto: '' }, pide = [];
for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) op[a[i].slice(2)] = a[++i]; else pide.push(a[i]);
const fps = +op.fps, vertical = op.formato === 'v', lado = +op.ancho || (vertical ? 1080 : 1920), ventana = vertical ? { width: 540, height: 960 } : { width: 1280, height: 720 }, escala = lado / ventana.width;
const ff = (args) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'inherit', 'inherit'] }); if (r.status) throw new Error('ffmpeg ha fallado'); };
// mismo azar en cada grabación
const AZAR = `(() => { let s = 20270614; Math.random = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;

async function pagina(nav) {
  const p = await nav.newPage({ viewport: ventana, deviceScaleFactor: escala, locale: op.idioma }); p.on('pageerror', (e) => console.log('  error en la página: ' + e.message));
  await p.addInitScript(AZAR); await p.addInitScript((i) => { try { localStorage.setItem('cesped_ajustes', JSON.stringify({ idioma: i })); } catch (e) { /* sale en el idioma del navegador */ } }, op.idioma); await p.goto(`${PAGINA}?prueba=1&calidad=${op.calidad}`); await p.waitForFunction('window.K && K.listo', null, { timeout: 120000 }); return p;
}
const imagen = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');

async function graba(nav, pedida) {
  const [id, trozo] = pedida.split(':'), [desde, hasta] = trozo ? trozo.split('-').map(Number) : [0, 0];
  const p = await pagina(nav), t0 = Date.now(); await p.addScriptTag({ path: path.join(__dirname, 'tomas.js') });
  fs.writeFileSync(path.join(op.salida, 'datos.json'), JSON.stringify({ matas: await p.evaluate('K.Mapa.total') }));
  const dura = await p.evaluate((q) => T.empieza(q), id), hud = await p.evaluate((q) => !!T.lista[q].hud, id), nombre = `${id}-${op.formato}-${op.idioma}`, tmp = path.join(op.salida, 'tmp-' + nombre); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  // el mundo sale del lienzo y el marcador de una captura aparte con fondo transparente
  await p.addStyleTag({ content: '#mundo { visibility: hidden !important; } html, body { background: transparent !important; } #datos, #mira { display: none !important; }' + (hud ? '' : '#hud, #letreros { display: none !important; }') + (vertical ? '#abrir, #campo { display: none !important; }' : '') });
  const total = Math.round((hasta || dura) * fps), primero = Math.round(desde * fps), foto = op.foto === '' ? -1 : Math.min(total - 1, Math.round(+op.foto * fps));
  for (let i = 0; i < total; i++) {
    if (i < (foto >= 0 ? foto : primero)) { await p.evaluate(([dt]) => { const g = K.pinta; K.pinta = () => {}; const u = HTMLCanvasElement.prototype.toDataURL; HTMLCanvasElement.prototype.toDataURL = () => ''; T.fotograma(dt, 0.5); T.anima(dt); K.pinta = g; HTMLCanvasElement.prototype.toDataURL = u; }, [1 / fps]); continue; }
    const n = String(foto >= 0 ? 0 : i - primero).padStart(5, '0'); fs.writeFileSync(path.join(tmp, `m${n}.jpg`), imagen(await p.evaluate(([dt, q]) => T.fotograma(dt, q), [1 / fps, 0.95])));
    if (hud) { await p.evaluate((dt) => T.anima(dt), 1 / fps); await p.screenshot({ path: path.join(tmp, `h${n}.png`), omitBackground: true }); }
    if (foto >= 0) break;
  }
  const sonidos = await p.evaluate('T.sonidos'); await p.close(); const capas = (r) => [...r, '-i', path.join(tmp, 'm%05d.jpg'), ...(hud ? [...r, '-i', path.join(tmp, 'h%05d.png'), '-filter_complex', '[0][1]overlay=format=auto'] : [])];
  if (foto >= 0) ff([...capas([]), '-frames:v', '1', '-q:v', '2', path.join(op.salida, `${nombre}-${op.foto}.jpg`)]);
  else {
    const wav = path.join(op.salida, nombre + '.wav'); await suena(nav, sonidos, total / fps, wav, desde); fs.writeFileSync(path.join(op.salida, nombre + '.json'), JSON.stringify({ desde, hasta: total / fps }));
    ff([...capas(['-framerate', String(fps)]), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', path.join(op.salida, nombre + '.mp4')]);
  }
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(`${nombre}: ${(total / fps - desde).toFixed(1)} s de vídeo en ${Math.round((Date.now() - t0) / 1000)} s`);
}

/** Vuelve a tocar los efectos de una toma con el sonido del propio juego, sin prisa, y los guarda en un WAV.
    Con sonidos = null toca solo la música del juego. */
async function suena(nav, sonidos, dura, archivo, desde = 0) {
  const p = await nav.newPage(); await p.addInitScript(AZAR); await p.addInitScript(`{ const Fuera = OfflineAudioContext; window.monta = (s) => { const c = new Fuera(2, Math.ceil(s * 48000), 48000); Object.defineProperty(c, 'state', { get: () => 'running' }); c.sigue = c.resume.bind(c); c.resume = () => Promise.resolve(); window.AudioContext = window.webkitAudioContext = function () { return c; }; return c; }; }`);
  await p.goto(PAGINA + '?prueba=1&calidad=minima'); await p.waitForFunction('window.K && K.listo', null, { timeout: 120000 });
  const b64 = await p.evaluate(async ([l, s]) => {
    const c = window.monta(s), S = K.Sonido, J = K.Jugador; S.volumen = l ? 0.8 : 0; S.musica = l ? 0 : 0.9; S.arranca(); if (S.prepara) await S.prepara(); if (S.ponAmbiente) S.ponAmbiente(0); let k = 0, viva = false; l = l || [];
    const paso = (t) => { for (; k < l.length && l[k][0] <= t; k++) { const [, n, a] = l[k]; if (n) S[n](...a); else { J.def = K.Herramientas.de(a[0]); J.usando = !!a[1]; viva = true; } } S.anda(1 / 60, viva); };
    paso(0); for (let i = 1; i / 60 < s - 0.01; i++) c.suspend(i / 60).then(() => { paso(i / 60); c.sigue(); }); const b = await c.startRendering(), I = b.getChannelData(0), D = b.getChannelData(1), o = new Int16Array(b.length * 2); for (let i = 0; i < b.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, I[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, D[i])) * 32767; }
    const u = new Uint8Array(o.buffer); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(t);
  }, [sonidos, dura]);
  await p.close(); const pcm = archivo + '.pcm'; fs.writeFileSync(pcm, Buffer.from(b64, 'base64')); ff(['-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm, '-ss', String(desde), archivo]); fs.unlinkSync(pcm);
}

(async () => {
  fs.mkdirSync(op.salida, { recursive: true }); const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let l = pide; if (!l.length) { const p = await pagina(nav); await p.addScriptTag({ path: path.join(__dirname, 'tomas.js') }); l = await p.evaluate('Object.keys(T.lista)'); await p.close(); }
  for (const id of l) if (id === 'musica') await suena(nav, null, 60, path.join(op.salida, 'musica.wav')); else await graba(nav, id);
  await nav.close();
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
