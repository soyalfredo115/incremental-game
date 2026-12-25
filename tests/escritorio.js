/* Prueba el programa de escritorio ya empaquetado: guarda en archivos, recupera la copia, recuerda la pantalla.
   Si también está la demo en dist/paquetes/, prueba su final y que la partida pase al juego completo.
   Uso: node tests/escritorio.js [ruta del ejecutable]   (por defecto, el que haya en dist/paquetes/)
   En Linux sin pantalla: xvfb-run -a node tests/escritorio.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { _electron } = require('playwright');
const hecho = (c) => { const d = fs.readdirSync(DIST).find((q) => q.startsWith(c.nombre + '-' + process.platform + '-')); return d ? path.join(DIST, d, c.ejecutable + (process.platform === 'win32' ? '.exe' : '')) : null; };
const DIST = path.join(__dirname, '..', 'dist', 'paquetes'), CONF = require('../desktop/juego.json'), exe = process.argv[2] || (() => { return hecho(CONF); })();
const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'cesped-')), datosDemo = fs.mkdtempSync(path.join(os.tmpdir(), 'cesped-demo-')), nuevos = fs.mkdtempSync(path.join(os.tmpdir(), 'cesped-nuevo-')), F = (n) => path.join(datos, 'partida', n), err = []; let fallos = 0; const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fallos++; };
async function abre(cual = exe, donde = datos) {
  const t = Date.now(), args = process.platform === 'linux' ? ['--no-sandbox'] : [], app = await _electron.launch({ executablePath: path.resolve(cual), args, env: Object.assign({}, process.env, { CESPED_DATOS: donde, CESPED_DEMO: path.join(datosDemo, 'partida') }), timeout: 60000 }), p = await app.firstWindow(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.waitForFunction('window.K && K.listo', null, { timeout: 60000 }); p.tardo = Date.now() - t; return [app, p];
}
(async () => {
  fs.writeFileSync(path.join(datos, 'ventana.json'), '{"completa":false}'); fs.mkdirSync(path.join(datos, 'partida')); fs.writeFileSync(F('cesped_ajustes.json'), '{"calidad":"minima"}');
  let [app, p] = await abre(); ok(true, `abre en ${(p.tardo / 1000).toFixed(1)} s`); ok(await p.evaluate("K.Plat.nombre === 'steam' && !document.getElementById('salir').hidden && K.UI.ajustes.calidad === 'minima'"), 'lee los ajustes de su archivo y tiene botón de salir'); ok(await p.evaluate("document.images.length > 0 && Promise.all([...document.images].map((i) => i.decode())).then(() => true, () => false)"), 'están todas las imágenes');
  await p.evaluate("K.UI.juega(); K.Eco.monedas = 1234; K.Guardado.guarda();"); await p.waitForTimeout(700); ok(JSON.parse(fs.readFileSync(F('cesped_partida2.json'))).monedas === 1234, 'guarda la partida en un archivo');
  await p.evaluate('K.UI.pausa(); K.Eco.monedas = 2222; K.UI.juega();'); p.evaluate('{ const t = performance.now(); while (performance.now() - t < 8000); }').catch(() => {}); await p.waitForTimeout(500); // la página, 8 segundos sin responder
  await app.close(); ok(JSON.parse(fs.readFileSync(F('cesped_partida2.json'))).monedas === 2222, 'al cerrar la ventana guarda lo último, también en un equipo lento');
  [app, p] = await abre(); ok(await p.evaluate("K.Eco.monedas === 2222 && K.UI.sigue"), 'al volver sigue donde estaba'); await p.evaluate("K.UI.juega(); K.Eco.monedas = 3333; K.Guardado.guarda();"); await p.waitForTimeout(700);
  const cierra = new Promise((r) => app.process().once('exit', r)); p.evaluate("K.UI.pausa(); document.getElementById('salir').click()").catch(() => {}); await Promise.race([cierra, new Promise((r) => setTimeout(() => r('no'), 15000))]).then((r) => ok(r === 0, 'el botón de salir cierra el programa: ' + r)); ok(JSON.parse(fs.readFileSync(F('cesped_partida2.json'))).monedas === 3333 && JSON.parse(fs.readFileSync(F('cesped_partida2.bak'))).monedas === 2222, 'y queda copia de la sesión anterior');
  fs.writeFileSync(F('cesped_partida2.json'), '{"v":4,"mone'); [app, p] = await abre(); ok(await p.evaluate('K.Eco.monedas === 2222'), 'con el archivo roto se recupera la copia');
  await p.evaluate('K.Plat.pantalla(true)'); const llena = await p.waitForFunction("document.getElementById('pantalla').checked", null, { timeout: 5000 }).then(() => true, () => false); await p.waitForTimeout(300); if (process.platform !== 'linux') ok(llena && JSON.parse(fs.readFileSync(path.join(datos, 'ventana.json'))).completa, 'la pantalla completa se recuerda');
  await p.evaluate('K.Plat.pantalla(false)'); await p.waitForTimeout(500); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); await app.close();
  const demo = hecho(CONF.demo); if (demo) {
    for (const d of [datosDemo, nuevos]) fs.writeFileSync(path.join(d, 'ventana.json'), '{"completa":false}'); [app, p] = await abre(demo, datosDemo); ok(await p.evaluate("K.Demo.si && document.getElementById('verlogros').getClientRects().length === 0 && document.getElementById('jugar').textContent.length > 0"), `la demo abre en ${(p.tardo / 1000).toFixed(1)} s y no da logros`);
    ok(await p.evaluate("(() => { K.UI.juega(); K.Eco.monedas = 77; K.Mapa.campos[2].llave = 2; const c = K.Cosas.lista.find((q) => q.puerta === K.Mapa.puertas[2]); return c.usa() && !K.Mapa.puertas[2].abierta && !document.getElementById('final').hidden; })()"), 'la puerta del Claro enseña el final y no se abre'); await app.close();
    [app, p] = await abre(exe, nuevos); ok(await p.evaluate('!K.Demo.si && K.UI.sigue && K.Eco.monedas === 77'), 'el juego completo sigue la partida de la demo'); ok(await p.evaluate("(() => { K.UI.juega(); return K.Cosas.lista.find((q) => q.puerta === K.Mapa.puertas[2]).usa() && K.Mapa.puertas[2].abierta; })()"), 'y allí la misma llave abre la puerta');
    await p.evaluate("K.UI.borrando = true; K.Guardado.borra()"); await app.close(); [app, p] = await abre(exe, nuevos); ok(await p.evaluate('!K.UI.sigue'), 'si se borra, la de la demo no vuelve'); await app.close();
  }
  ok(!err.length, 'sin errores en la consola' + (err.length ? ': ' + err.slice(0, 3).join(' | ').slice(0, 500) : '')); for (const d of [datos, datosDemo, nuevos]) fs.rmSync(d, { recursive: true, force: true }); process.exit(fallos ? 1 : 0);
})().catch((e) => { console.log('  ✗ ' + e.message); process.exit(1); });
