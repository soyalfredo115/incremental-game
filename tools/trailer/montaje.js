/* Monta los vídeos de guion.json con las tomas de captura.js: planos, rótulos, efectos y música.
   Uso: node tools/trailer/montaje.js [vídeo …] [--graba si] [--idioma es,en] [--ancho 1280] [--fps 30]
        [--tomas dist/trailer] [--salida dist/trailer/videos]
   Con --graba si, graba antes los trozos de toma que hacen falta (los que no estén ya); con --graba solo, no monta.
   El nombre del juego, el logo y todos los textos están en guion.json. */
'use strict';
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..', '..'), G = JSON.parse(fs.readFileSync(path.join(__dirname, 'guion.json'), 'utf8')), op = { graba: '', idioma: 'es,en', ancho: '', fps: '30', tomas: path.join(RAIZ, 'dist', 'trailer'), salida: '' }, pide = [];
for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) op[a[i].slice(2)] = a[++i]; else pide.push(a[i]);
const salida = op.salida || path.join(op.tomas, 'videos'), nombres = pide.length ? pide : Object.keys(G.videos), corre = (c, args) => { const r = spawnSync(c, args, { stdio: 'inherit' }); if (r.status) throw new Error(path.basename(args[0] || c) + ' ha fallado'); };
const TOMAS = fs.readFileSync(path.join(__dirname, 'tomas.js'), 'utf8'), conTexto = (q) => new RegExp(`L\\.${q} = \\{[^\\n]*?hud: true`).test(TOMAS); // las que enseñan el marcador se graban una vez por idioma
const archivo = (q, f, ext, idioma) => path.join(op.tomas, `${q}-${f}-${conTexto(q) ? idioma : 'es'}.${ext}`), ancho = (f) => (f === 'v' ? Math.round((+op.ancho || 1920) * 9 / 16) : +op.ancho || 1920);

function graba() {
  const falta = {}; for (const n of nombres) for (const i of op.idioma.split(',')) { const v = G.videos[n]; for (const p of v.planos) { const id = conTexto(p.toma) ? i : 'es', k = v.formato + id + p.toma, q = falta[k] = falta[k] || { f: v.formato, toma: p.toma, id, de: 1e9, a: 0 }; q.de = Math.min(q.de, p.desde); q.a = Math.max(q.a, p.desde + p.dura); } }
  for (const q of Object.values(falta)) { let ya = null; try { ya = JSON.parse(fs.readFileSync(archivo(q.toma, q.f, 'json', q.id))); } catch (e) { /* no está */ } if (ya && ya.desde <= q.de + 1e-6 && ya.hasta >= q.a - 0.05) continue; corre('node', [path.join(__dirname, 'captura.js'), `${q.toma}:${q.de}-${q.a}`, '--formato', q.f, '--idioma', q.id, '--fps', op.fps, '--ancho', String(ancho(q.f)), '--salida', op.tomas]); }
  if (!fs.existsSync(G.musica) && !fs.existsSync(path.join(op.tomas, 'musica.wav'))) corre('node', [path.join(__dirname, 'captura.js'), 'musica', '--salida', op.tomas]);
}

/** Un rótulo como imagen transparente del tamaño del vídeo, con la letra del juego. */
async function rotulo(nav, r, idioma, f, png, matas) {
  const v = f === 'v', W = v ? 540 : 1280, H = v ? 960 : 720, p = await nav.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: ancho(f) / W }), fuente = 'data:font/woff2;base64,' + fs.readFileSync(path.join(RAIZ, 'fuentes', 'lato-latin-900-normal.woff2')).toString('base64');
  const texto = (r[idioma] || '').replace('{nombre}', G.nombre).replace('{matas}', matas.toLocaleString(idioma === 'es' ? 'de' : 'en')), hay = fs.existsSync(G.logo), dentro = r.logo ? (hay ? `<img src="data:image/png;base64,${fs.readFileSync(G.logo).toString('base64')}">` : `<b class="n">${G.nombre}</b>`) : `<b>${texto.replace(/\n/g, '<br>')}</b>`;
  await p.setContent(`<style>@font-face { font-family: T; font-weight: 900; src: url(${fuente}); } body { margin: 0; } div { position: absolute; left: 0; right: 0; top: ${r.logo ? (v ? 27 : 38) : r.pie ? 74 : v ? 21 : 30}%; transform: translateY(-50%); text-align: center; } b { font: 900 ${r.pie ? 30 : v ? 46 : 62}px/1.12 T; color: #fffbea; text-shadow: 0 2px 5px rgb(12 34 8 / .65), 0 0 26px rgb(12 34 8 / .55); } b.n { font-size: ${v ? 78 : 130}px; } img { width: ${v ? 440 : 640}px; filter: drop-shadow(0 6px 18px rgb(10 30 8 / .45)); } b { display: inline-block; max-width: ${v ? 460 : 1100}px; text-wrap: balance; }</style><div>${dentro}</div>`);
  await p.evaluate('document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode())))'); await p.screenshot({ path: png, omitBackground: true }); await p.close();
}

async function monta(nav, n, idioma) {
  const v = G.videos[n], fps = +op.fps, W = ancho(v.formato), H = Math.round(v.formato === 'v' ? W * 16 / 9 : W * 9 / 16), args = ['-y', '-loglevel', 'error'], f = [], total = v.planos.reduce((a, p) => a + p.dura, 0), matas = JSON.parse(fs.readFileSync(path.join(op.tomas, 'datos.json'))).matas;
  v.planos.forEach((p, i) => { const s = (p.desde - JSON.parse(fs.readFileSync(archivo(p.toma, v.formato, 'json', idioma))).desde).toFixed(4), d = String(p.dura); args.push('-ss', s, '-t', d, '-i', archivo(p.toma, v.formato, 'mp4', idioma), '-ss', s, '-t', d, '-i', archivo(p.toma, v.formato, 'wav', idioma)); f.push(`[${2 * i}:v]fps=${fps},scale=${W}:${H},setsar=1,setpts=PTS-STARTPTS[v${i}]`, `[${2 * i + 1}:a]apad,atrim=0:${d},afade=t=in:d=0.02,afade=t=out:st=${p.dura - 0.06}:d=0.06,asetpts=PTS-STARTPTS[a${i}]`); });
  f.push(v.planos.map((p, i) => `[v${i}][a${i}]`).join('') + `concat=n=${v.planos.length}:v=1:a=1[r0][ef]`); let k = v.planos.length * 2, ult = 'r0'; const tmp = fs.mkdtempSync(path.join(op.tomas, 'rotulos-'));
  for (const [i, r] of v.rotulos.entries()) { const png = path.join(tmp, i + '.png'), dura = r.a - r.de, en = r.de > 0 ? 0.18 : 0.01; await rotulo(nav, r, idioma, v.formato, png, matas); args.push('-loop', '1', '-framerate', String(fps), '-t', dura.toFixed(3), '-i', png); f.push(`[${k}:v]format=rgba,fade=t=in:d=${en}:alpha=1${r.a < total - 0.01 ? `,fade=t=out:st=${(dura - 0.2).toFixed(3)}:d=0.2:alpha=1` : ''},setpts=PTS+${r.de}/TB[t${i}]`, `[${ult}][t${i}]overlay=eof_action=pass[r${i + 1}]`); ult = 'r' + (i + 1); k++; }
  if (v.sinmusica) f.push(`[ef]volume=1.3,alimiter=limit=0.9[s]`);
  else { args.push('-ss', String(v.musicaDesde || 0), '-i', fs.existsSync(G.musica) ? G.musica : path.join(op.tomas, 'musica.wav')); f.push(`[${k}:a]atrim=0:${total},afade=t=out:st=${total - 1.2}:d=1.2[mu]`, '[ef]volume=0.75[e2]', '[e2][mu]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.9[s]'); }
  f.push(`[${ult}]${n.startsWith('trailer') ? `fade=t=out:st=${total - 0.5}:d=0.5,` : ''}format=yuv420p[fin]`, '[s]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[son]'); fs.mkdirSync(salida, { recursive: true });
  corre('ffmpeg', [...args, '-filter_complex', f.join(';'), '-map', '[fin]', '-map', '[son]', '-t', String(total), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '25M', '-bufsize', '50M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', path.join(salida, `${n}-${idioma}.mp4`)]);
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(`${n}-${idioma}.mp4: ${total} s`);
}

(async () => {
  fs.mkdirSync(op.tomas, { recursive: true }); if (op.graba) graba(); if (op.graba === 'solo') return; const nav = await chromium.launch();
  for (const n of nombres) for (const i of op.idioma.split(',')) await monta(nav, n, i); await nav.close();
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
