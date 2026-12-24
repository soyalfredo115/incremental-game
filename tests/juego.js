/* Prueba el juego: arrancar a mano, mochila, embudo, llave y puerta; herramientas; robots; guardado;
   los cuatro niveles de calidad y el bucle de verdad con ratón y teclado.
   Uso: node tests/juego.js [mano] [utiles] [robots] [guardado] [dibujo] [bucle]   Necesita Playwright con Chromium. */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const PAGINA = 'file://' + path.join(__dirname, '..', 'index.html');
const pide = process.argv.slice(2), toca = (n) => !pide.length || pide.includes(n);
let fallos = 0; const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fallos++; };

/* lo que usan las pruebas dentro de la página: control directo de la entrada y del tiempo */
const AYUDA = `document.getElementById('jugar').click(); var J = K.Jugador, I = K.Entrada, E = K.Eco, Q = K.Matas, M = K.Mapa, C = K.Cosas, R = K.Robots, quiere = {};
  I.lee = () => {}; I.pulsa = (a) => { const v = quiere[a]; quiere[a] = false; return !!v; }; var va = (s) => { for (let i = 0; i < s * 60; i++) K.paso(1 / 60); };
  var pon = (x, z, giro, cabeceo = -0.8) => { J.x = x; J.z = z; J.giro = giro; J.cabeceo = cabeceo; }, cuadra = () => M.campos.every((q) => q.plantadas + q.sueltas + (q.llevan || 0) + q.vendidas === q.total);`;

(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), err = [];
  const abre = async (q, ancho = 320, alto = 180) => { const p = await nav.newPage({ viewport: { width: ancho, height: alto } }); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); }); await p.goto(PAGINA + q); await p.waitForFunction('window.K && K.listo', null, { timeout: 60000 }); return p; };
  const haz = (p, codigo) => p.evaluate(`(() => { ${codigo} })()`), nueva = async () => { const p = await abre('?prueba=1&calidad=minima'); await p.evaluate((a) => (0, eval)(a), AYUDA); return p; };

  if (toca('mano')) {
    const p = await nueva(), r = await haz(p, `const o = {}; pon(0, 34.2, 0); va(1); o.quieto = J.carga.n; I.clic = I.usa = true; va(1.5); o.unClic = J.carga.n; for (let i = 0; i < 12; i++) { I.usa = false; va(0.05); I.clic = I.usa = true; va(0.6); J.x -= 0.4; } o.tope = J.carga.n; o.meta = K.UI.objetivo()[0];
      I.usa = false; pon(9.2, 33.5, 0); va(0.1); o.sinDinero = E.compra('mantener'); quiere.usar = true; va(3); o.vendidas = M.campos[0].vendidas; o.monedas = E.monedas; o.vacia = J.carga.n; o.cuadra = cuadra(); E.monedas = 15; o.compra = E.compra('mantener') && E.monedas === 0; pon(0, 34.2, 0); I.usa = true; va(3); o.mantiene = J.carga.n; I.usa = false;
      o.puerta = (() => { pon(0, 21, 0); I.mz = 1; va(1); return J.z; })(); for (let i = 0; i < 200; i++) if (Q.estado[i] !== Q.FUERA) { Q.coge(i); J.carga.por[0]++; J.carga.n++; } I.mz = 0; pon(9.2, 33.5, 0); va(0.1); quiere.usar = true; va(4); const q = M.campos[0]; o.hecho = q.hecho && q.llave === 1 && E.premio('valor') === 0.1;
      pon(q.px, q.pz + 1, 0); quiere.usar = true; va(0.1); o.llave = q.llave; pon(0, 22, 0); quiere.usar = true; va(1); I.mz = 1; va(1.5); o.pasa = J.z; o.region = M.regionEn(J.x, J.z).id; return o;`);
    ok(r.quieto === 0 && r.unClic === 1, 'un clic arranca una mata y solo una'); ok(r.tope === 5 && /Mochila llena/.test(r.meta), 'la mochila se llena a las 5 y el juego dice que vayas al embudo'); ok(r.vendidas === 5 && r.monedas === 5 && r.vacia === 0 && r.cuadra, 'el embudo paga una moneda por mata'); ok(!r.sinDinero && r.compra && r.mantiene >= 4, 'Mantener pulsado cuesta 15 y luego basta con no soltar: ' + r.mantiene + ' en 3 s');
    ok(r.puerta > 20.3, 'la puerta cerrada no deja pasar: z = ' + r.puerta.toFixed(2)); ok(r.hecho && r.llave === 2, 'vaciar el Jardín da premio y llave'); ok(r.pasa < 19 && r.region === 'patio', 'con la llave se abre y se pasa al granero'); await p.close();
  }
  if (toca('utiles')) {
    const p = await nueva(), r = await haz(p, `const o = {}; M.puertas.forEach((q) => { q.abierta = true; }); pon(-2.8, -12.6, 0); va(0.1); quiere.usar = true; va(0.1); o.pobre = !!E.tiene.rastrillo; E.monedas = 700; quiere.usar = true; va(0.1); o.compra = E.tiene.rastrillo && E.monedas === 0 && J.def.id;
      Object.assign(E.tiene, { guadana: true, aspiradora: true, petardos: true, cortacesped: true }); E.nivel.mochila = 5; const q = M.campos[1]; const uso = (id, x, z, s, cab) => { J.empuna(id); pon(x, z, 0, cab); I.usa = true; va(s); I.usa = false; va(0.6); };
      uso('guadana', 42, 22, 1, -0.6); o.guadana = [q.sueltas, J.carga.n]; const s0 = q.sueltas; uso('rastrillo', 42, 22, 1.4, -0.6); o.rastrillo = [q.sueltas < s0, J.carga.n]; uso('petardos', 36, 25, 0.9, -0.12); va(1); o.petardos = q.sueltas; const c0 = J.carga.n; uso('aspiradora', 36, 17, 2.5, -0.4); o.aspira = J.carga.n - c0; I.mz = 1; J.carga.n && (pon(56.5, 6.5, 0), 0); I.mz = 0;
      const c1 = J.carga.n; E.nivel.mochila = 10; I.mz = 1; uso('cortacesped', 47, 21, 1.5, -0.4); I.mz = 0; o.corta = J.carga.n - c1; o.cuadra = cuadra();
      const d = M.campos[11]; E.nivel.mantener = 1; J.empuna('mano'); pon(92, -100, 0); I.usa = true; va(1); o.dura = d.total - d.plantadas; va(6); o.cede = d.total - d.plantadas; I.usa = false; o.fuente = (() => { const f = C.FUENTES[0], v = E.porMata(); pon(f.x, f.z + 2, 0); va(0.1); quiere.usar = true; va(0.1); return E.porMata() / v; })(); return o;`);
    ok(!r.pobre && r.compra === 'rastrillo', 'las herramientas se compran en el granero y hay que pagarlas'); ok(r.guadana[0] > 8 && r.guadana[1] === 0, 'la guadaña corta y deja sueltas: ' + r.guadana[0]); ok(r.rastrillo[0] && r.rastrillo[1] > 5, 'el rastrillo recoge: ' + r.rastrillo[1]); ok(r.petardos > 40, 'el petardo arranca un corro: ' + r.petardos + ' sueltas'); ok(r.aspira > 10, 'el tragahojas aspira: ' + r.aspira); ok(r.corta > 30, 'el cortacésped corta y recoge: ' + r.corta); ok(r.dura === 0 && r.cede >= 1, 'las matas duras aguantan varios tirones'); ok(r.fuente === 2, 'la fuente dobla las monedas'); ok(r.cuadra, 'no se pierde ni una mata'); await p.close();
  }
  if (toca('robots')) {
    const p = await nueva(), r = await haz(p, `const o = {}; M.puertas.forEach((q) => { q.abierta = true; }); const [s, g, c] = R.lista, h = M.region('huerto'); pon(s.x, s.z + 1.5, 0); va(0.1); quiere.usar = true; va(0.1); o.pobre = s.bien; E.monedas = 450; quiere.usar = true; va(0.1); o.repara = s.bien && E.monedas === 0; pon(0, 10, 0);
      va(30); o.sueltas = h.campos.reduce((a, q) => a + q.sueltas, 0); g.bien = true; va(60); o.balas = C.balas.length; c.bien = true; va(20); o.cerrado = E.ganadas; C.EMBUDOS[2].abierto = true; va(60); o.gana = E.ganadas; o.cuadra = cuadra(); R.lista.forEach((q) => { q.bien = true; }); C.EMBUDOS.forEach((q) => { q.abierto = true; }); const t = performance.now(); for (let i = 0; i < 600; i++) R.anda(1 / 60); o.ms = (performance.now() - t) / 600;
      for (const id in E.nivel) if (/^(seg|rec|car)/.test(id)) E.nivel[id] = E.por[id].tope; let t2 = 0; while (h.campos.some((q) => !q.hecho) && t2 < 900) { for (let i = 0; i < 300; i++) { K.U.comun.uT.value += 1 / 20; R.anda(1 / 20); } t2 += 15; } o.acaban = h.campos.every((q) => q.hecho); o.min = t2 / 60; o.cuadra2 = cuadra(); return o;`);
    ok(!r.pobre && r.repara, 'el robot se repara pagando 450'); ok(r.sueltas > 15, 'el segador deja matas sueltas: ' + r.sueltas); ok(r.balas > 0, 'el recogedor hace balas: ' + r.balas); ok(r.cerrado === 0 && r.gana > 0, 'el cargador espera a que abras el embudo y luego vende: ' + r.gana.toFixed(0)); ok(r.acaban, `con todo mejorado vacían solos el Huerto en ${r.min.toFixed(1)} min`); ok(r.cuadra && r.cuadra2, 'no se pierde ni una mata'); ok(r.ms < 4, 'los 17 robots cuestan ' + r.ms.toFixed(2) + ' ms por paso'); await p.close();
  }
  if (toca('guardado')) {
    const p = await nueva(), foto = `JSON.stringify({ m: E.monedas, n: E.nivel, c: M.campos.map((q) => [q.plantadas, q.sueltas, q.llevan || 0, q.vendidas, q.hecho, q.llave]), p: M.puertas.map((q) => q.abierta), b: C.balas.map((q) => q.carga.n), r: R.lista.map((q) => [q.bien, q.carga.n]), j: J.carga.n, u: J.def.id })`;
    const a = await haz(p, `M.puertas[1].abierta = M.puertas[0].abierta = true; R.lista[0].bien = R.lista[1].bien = R.lista[2].bien = true; C.EMBUDOS[2].abierto = true; E.nivel.mochila = 4; E.nivel.mantener = 1; E.tiene.guadana = true; pon(42, 22, 0, -0.6); J.empuna('guadana'); I.usa = true; va(3); J.empuna('mano'); va(5); I.usa = false; va(50); K.Guardado.guarda(); return ${foto};`);
    await p.reload(); await p.waitForFunction('window.K && K.listo', null, { timeout: 60000 }); const texto = await p.textContent('#jugar'); await p.evaluate((q) => (0, eval)(q), AYUDA); const b = await haz(p, `return ${foto};`); ok(a === b && texto === 'Continuar', 'al recargar todo está igual' + (a === b ? '' : ': ' + a + ' / ' + b)); ok(await haz(p, 'va(20); return cuadra();'), 'y se sigue sin perder matas');
    ok(await haz(p, `for (const q of M.campos) { for (let i = q.primera; i < q.primera + q.total; i++) if (Q.estado[i] !== Q.FUERA) Q.coge(i); q.vendidas = q.total; q.llevan = 0; q.hecho = true; } C.balas.length = 0; J.carga = E.carga(); R.lista.forEach((r) => { r.carga = E.carga(); r.balas = []; r.bien = false; }); const v = E.porMata(); pon(9.6, -3.4, 0); va(0.1); quiere.usar = true; va(0.2); return E.porMata() === v * 2 && M.campos.every((q) => q.plantadas === q.total) && cuadra();`), 'con todo vacío, la palanca empieza otra temporada al doble');
    await haz(p, 'K.UI.pausa();'); await p.click('#nueva'); await p.click('#nueva'); await p.waitForFunction('window.K && K.listo && K.Eco.temporada === 1', null, { timeout: 60000 }); ok(await p.evaluate('K.Eco.monedas === 0 && !K.Eco.nivel.mantener'), 'y se puede empezar de nuevo'); await p.close();
  }
  if (toca('dibujo')) {
    const p = await abre('?prueba=1'); const n = await p.evaluate(() => {
      document.getElementById('jugar').click(); K.Entrada.lee = () => {}; K.Jugador.x = 42; K.Jugador.z = 16; K.paso(0.1); const cv = document.getElementById('mundo'), q = document.createElement('canvas'), g = q.getContext('2d', { willReadFrequently: true }), o = {}; q.width = 32; q.height = 18;
      const luz = () => { g.drawImage(cv, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += d[i] + d[i + 1] + d[i + 2]; return l / d.length; };
      for (const c of K.Rend.ORDEN) { K.ajusta(c); K.pinta(); const i = K.pinta(), t = i.triangles; o[c] = [luz(), t, i.calls]; } return o;
    });
    const v = Object.values(n), m = v[3][0]; ok(v.every((x) => x[0] > 40 && Math.abs(x[0] - m) < m * 0.15), 'los cuatro niveles dibujan y se parecen: ' + v.map((x) => x[0].toFixed(0)).join(', ')); ok(v.every((x, i) => !i || x[1] > v[i - 1][1]), 'triángulos de menos a más: ' + v.map((x) => (x[1] / 1e6).toFixed(2) + ' M').join(', ')); ok(v[3][2] < 900, 'llamadas de dibujo: ' + v.map((x) => x[2]).join(', ')); await p.close();
  }
  if (toca('bucle')) {
    const p = await abre('?calidad=minima', 480, 270); await p.click('#jugar'); await p.evaluate('K.Jugador.z = 34.2; K.Jugador.cabeceo = -0.8'); await p.mouse.move(240, 130); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForFunction('K.Jugador.carga.n === 1', null, { timeout: 25000 }); ok(true, 'un clic de verdad arranca una mata');
    const z = await p.evaluate('K.Jugador.z'); await p.keyboard.down('KeyS'); await p.waitForFunction((a) => K.Jugador.z > a + 0.5, z, { timeout: 25000 }); await p.keyboard.up('KeyS'); ok(true, 'S camina hacia atrás'); await p.evaluate('K.Eco.monedas = 15'); await p.keyboard.press('Tab'); await p.waitForSelector('#panel:not([hidden])', { timeout: 9000 }); await p.click('[data-id=mantener]'); ok(await p.evaluate('K.Eco.nivel.mantener === 1 && K.Eco.monedas === 0'), 'Tab abre el panel y se compra con un clic');
    await p.keyboard.press('Tab'); await p.waitForSelector('#panel', { state: 'hidden', timeout: 9000 }); ok(await p.evaluate('K.jugando'), 'Tab lo cierra y se sigue jugando'); await p.keyboard.press('KeyP'); await p.waitForFunction('!K.jugando', null, { timeout: 9000 }); ok((await p.isVisible('#menu')) && (await p.textContent('#jugar')) === 'Continuar', 'P abre la pausa'); await p.close();
  }
  ok(!err.length, 'sin errores en la consola' + (err.length ? ': ' + err.slice(0, 3).join(' | ').slice(0, 600) : '')); await nav.close(); process.exit(fallos ? 1 : 0);
})().catch((e) => { console.log('  ✗ ' + e.message); process.exit(1); });
