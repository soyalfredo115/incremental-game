/* Saca de arte/ el icono y las pantallas de carga de Android y iPhone. Uso: node icono.js (necesita Playwright) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = __dirname + path.sep, A = R + 'android/app/src/main/res/', I = R + 'ios/App/App/Assets.xcassets/';
const dato = (f) => 'data:image/png;base64,' + fs.readFileSync(R + 'arte/' + f).toString('base64');
const icono = dato('icono.png'), logo = dato('logo.png');
const lleno = `<img src="${icono}" style="display:block;width:100%;height:100%">`;
// icono adaptable: Android recorta a 72 de 108, así que el dibujo ocupa 78 y alrededor sigue borroso
const borroso = `<img src="${icono}" style="position:absolute;inset:-6%;width:112%;height:112%;filter:blur(4vw)">`;
const adaptable = borroso + `<img src="${icono}" style="position:absolute;left:14%;top:14%;width:72%;height:72%">`;
const carga = `<div style="width:100%;height:100%;background:#bfe6f7;display:grid;place-items:center"><img src="${logo}" style="width:30%"></div>`;
const forma = (radio) => `<div style="width:100%;height:100%;border-radius:${radio};overflow:hidden">${lleno}</div>`;

(async () => {
  const nav = await chromium.launch(), p = await nav.newPage();
  const foto = async (f, n, html, tr = false) => {
    await p.setViewportSize({ width: n, height: n });
    await p.setContent(`<body style="margin:0;width:${n}px;height:${n}px;overflow:hidden;position:relative;background:transparent">${html}</body>`);
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await p.screenshot({ path: f, omitBackground: tr });
  };
  await foto(I + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024, lleno);
  await foto(R + 'icono-tienda-512.png', 512, lleno);
  for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    await foto(A + `mipmap-${d}/ic_launcher.png`, 48 * k, forma('22%'), true);
    await foto(A + `mipmap-${d}/ic_launcher_round.png`, 48 * k, forma('50%'), true);
    await foto(A + `mipmap-${d}/ic_launcher_foreground.png`, 108 * k, adaptable);
    await foto(A + `mipmap-${d}/ic_launcher_fondo.png`, 108 * k, borroso);
  }
  for (const f of ['splash-2732x2732', 'splash-2732x2732-1', 'splash-2732x2732-2']) await foto(I + `Splash.imageset/${f}.png`, 2732, carga);
  await nav.close();
})();
