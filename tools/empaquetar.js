#!/usr/bin/env node
/* EMPAQUETAR — hace el programa de escritorio que se sube a Steam.
     node tools/empaquetar.js <versión | dev> [--plataforma=win32|linux] [--arch=x64] [--demo]
   --demo hace la versión gratis (js/demo.js), con su nombre, su carpeta de datos y su número de aplicación.
   Siempre crea dist/app/ (Electron con el juego dentro). Con una versión (1.0.0) hace además el ejecutable en
   dist/paquetes/<Nombre>-<plataforma>-<arch>/: esa carpeta es la que se sube (steam/subir.vdf).
   Antes: `npm install` en desktop/. La parte de Steam solo entra si están desktop/steamworks_sdk/ y el número
   de aplicación en desktop/juego.json, y hay que empaquetar en el mismo sistema para el que se hace. */
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), DE = path.join(RAIZ, 'desktop'), DIST = path.join(RAIZ, 'dist'), args = process.argv.slice(2), op = (n, x) => { const a = args.find((q) => q.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : x; };
const version = (args.find((a) => !a.startsWith('--')) || '').replace(/^v/, ''), plataforma = op('plataforma', process.platform), arch = op('arch', process.arch), falla = (m) => { console.error('✗ ' + m); process.exit(1); };
if (version !== 'dev' && !/^\d+\.\d+\.\d+$/.test(version)) falla(`versión no válida: «${version}» (1.0.0, 1.2.3… o dev)`);
const todo = JSON.parse(fs.readFileSync(path.join(DE, 'juego.json'), 'utf8')), conf = args.includes('--demo') ? Object.assign({}, todo.demo, { esDemo: true, tienda: todo.steamAppId }) : todo, app = path.join(DIST, 'app'), copia = (a, b) => fs.cpSync(a, b, { recursive: true, dereference: true });

fs.rmSync(app, { recursive: true, force: true }); fs.mkdirSync(path.join(app, 'juego'), { recursive: true });
for (const f of ['main.js', 'preload.js', 'guardado.js', 'steam.js', 'icono.png']) copia(path.join(DE, f), path.join(app, f)); fs.writeFileSync(path.join(app, 'juego.json'), JSON.stringify(conf, null, 2));
for (const f of ['index.html', 'css', 'js', 'fuentes', 'sonidos', 'imagenes']) if (fs.existsSync(path.join(RAIZ, f))) copia(path.join(RAIZ, f), path.join(app, 'juego', f));
for (const [, f] of fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').matchAll(/(?:src|href)="([^"#:?]+)/g)) if (!fs.existsSync(path.join(app, 'juego', f))) falla(`index.html usa ${f} y no está en el programa: añade su carpeta a la lista de arriba`);
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name: conf.esDemo ? 'cortar-cesped-demo' : 'cortar-cesped', productName: conf.nombre, version: version === 'dev' ? '0.0.0' : version, main: 'main.js', private: true }, null, 2));

const sdk = path.join(DE, 'steamworks_sdk'), conSteam = conf.steamAppId > 0 && fs.existsSync(sdk), recursos = path.join(DIST, 'recursos', 'steam'); fs.rmSync(path.join(DIST, 'recursos'), { recursive: true, force: true });
if (conSteam) { if (plataforma !== process.platform) falla(`con Steam hay que empaquetar en ${plataforma}, no en ${process.platform}`); for (const m of ['steamworks-ffi-node', 'koffi', '@koromix']) copia(path.join(DE, 'node_modules', m), path.join(app, 'node_modules', m)); const b = path.join('redistributable_bin', { win32: 'win64', linux: 'linux64' }[plataforma] || 'osx'); copia(path.join(sdk, b), path.join(recursos, 'steamworks_sdk', b)); if (version === 'dev') copia(sdk, path.join(app, 'steamworks_sdk')); } else console.log('! Sin Steam: falta ' + (conf.steamAppId > 0 ? 'desktop/steamworks_sdk/' : 'steamAppId en desktop/juego.json') + '. El juego funciona, pero sin logros de Steam.');
console.log('✓ dist/app'); if (version === 'dev') process.exit(0);

(async () => {
  const pide = (m) => require(require.resolve(m, { paths: [DE] })), m = await import(require('url').pathToFileURL(require.resolve('@electron/packager', { paths: [DE] })).href), rutas = await m.packager({
    dir: app, out: path.join(DIST, 'paquetes'), name: conf.nombre, executableName: conf.ejecutable, platform: plataforma, arch, electronVersion: pide('electron/package.json').version, appVersion: version, buildVersion: version, asar: conSteam ? { unpackDir: 'node_modules' } : true, overwrite: true, prune: false,
    icon: path.join(DE, 'icono'), extraResource: conSteam ? [recursos] : undefined, win32metadata: { CompanyName: conf.nombre, FileDescription: conf.nombre, ProductName: conf.nombre }, appCopyright: conf.nombre,
  });
  for (const r of rutas) { copia(path.join(RAIZ, 'js', 'lib', 'LICENCIA-three.txt'), path.join(r, 'LICENCIA-three.txt')); for (const l of fs.readdirSync(path.join(RAIZ, 'fuentes')).filter((f) => f.endsWith('.txt'))) copia(path.join(RAIZ, 'fuentes', l), path.join(r, l)); console.log('✓ ' + path.relative(RAIZ, r)); }
})().catch((e) => falla(e.stack || e));
