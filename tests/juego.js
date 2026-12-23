/* Prueba el juego de principio a fin: cortar, vallas, abrir zonas, rematar, volver a crecer,
   los cuatro niveles de calidad y el bucle de verdad con teclado.
   Uso: node tests/juego.js [reglas] [dibujo] [bucle]   Necesita Playwright con Chromium. */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const PAGINA = 'file://' + path.join(__dirname, '..', 'index.html');
const pide = process.argv.slice(2), toca = (n) => !pide.length || pide.includes(n);
let fallos = 0; const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fallos++; };

(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), err = [];
  const abre = async (q, ancho = 320, alto = 180) => { const p = await nav.newPage({ viewport: { width: ancho, height: alto } }); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); }); await p.goto(PAGINA + q); await p.waitForFunction('window.K && K.listo', null, { timeout: 40000 }); return p; };

  if (toca('reglas')) {
    const p = await abre('?prueba=1&calidad=minima'), r = await p.evaluate(() => {
      document.getElementById('jugar').click(); const C = K.Campo, P = K.Podadora, I = K.Entrada, z = C.zonas[4], o = {}; let mz = 1, tecla = '';
      I.lee = () => { I.mz = mz; I.mx = I.gx = I.gy = 0; }; I.pulsa = (a) => { const si = a === tecla; if (si) tecla = ''; return si; }; const va = (s) => { for (let i = 0; i < s * 60; i++) K.paso(1 / 60); };
      va(2); o.corta = C.banco; o.iguales = z.cortadas === C.banco; const antes = C.banco; P.z = 44; va(1); o.repite = C.banco - antes;
      va(14); o.valla = P.z; tecla = 'usar'; C.banco = 99999; va(0.1); o.sinDinero = C.zonas[1].abierta; C.banco = 100000; tecla = 'usar'; va(0.1); o.abre = C.zonas[1].abierta; o.gasta = C.banco < 100000; va(2); o.pasa = P.z; o.precio = C.precio();
      P.x = 0; P.z = 24; mz = 0; let n = 0; const t = performance.now(); for (let q = z.z0 + 2; q < z.z1 && !z.restos; q += 3.9) { C.corta(z.x0, q, z.x1, q, 2); n++; } o.ms = Math.round(performance.now() - t); o.remate = !!z.restos; va(4); o.total = z.cortadas === z.total;
      const banco = C.banco; tecla = 'crece'; va(0.05); o.crece = z.cortadas === 0 && C.banco === banco; va(3); o.listo = z.frente === 1000; mz = 1; va(1); o.otra = z.cortadas > 0;
      P.tam = 8; P.x = 0; P.z = 20; const t2 = performance.now(); va(2); o.paso = (performance.now() - t2) / 120; return o;
    });
    ok(r.corta > 5000 && r.iguales, 'avanzar corta y suma: ' + r.corta); ok(r.repite < r.corta * 0.05, 'pasar otra vez por lo cortado no suma: ' + r.repite); ok(r.valla > 0.5 && r.valla < 0.8, 'la valla cerrada detiene: z = ' + r.valla.toFixed(2));
    ok(!r.sinDinero, 'sin césped bastante no se abre'); ok(r.abre && r.gasta && r.pasa < -2, 'con 100.000 se abre y se puede pasar'); ok(r.precio === 400000, 'la siguiente cuesta más');
    ok(r.remate && r.total, 'al 97 % lo demás cae solo y la zona queda entera'); ok(r.crece && r.listo && r.otra, 'vuelve a crecer y se corta otra vez'); ok(r.paso < 8, 'con la podadora más grande, un paso tarda ' + r.paso.toFixed(2) + ' ms'); await p.close();
  }
  if (toca('dibujo')) {
    const p = await abre('?prueba=1'), n = await p.evaluate(() => {
      document.getElementById('jugar').click(); K.paso(0.1); const cv = document.getElementById('mundo'), q = document.createElement('canvas'), g = q.getContext('2d', { willReadFrequently: true }), o = {}; q.width = 32; q.height = 18;
      const luz = () => { g.drawImage(cv, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += d[i] + d[i + 1] + d[i + 2]; return l / d.length; };
      for (const c of K.Rend.ORDEN) { K.ajusta(c); const i = K.pinta(), t = i.triangles; o[c] = [luz(), t, i.calls]; } return o;
    });
    const v = Object.values(n), m = v[3][0]; ok(v.every((x) => x[0] > 40 && Math.abs(x[0] - m) < m * 0.15), 'los cuatro niveles dibujan y se parecen: ' + v.map((x) => x[0].toFixed(0)).join(', ')); ok(v.every((x, i) => !i || x[1] > v[i - 1][1]), 'triángulos de menos a más: ' + v.map((x) => (x[1] / 1e6).toFixed(2) + ' M').join(', ')); ok(v[3][2] < 120, 'llamadas de dibujo: ' + v[3][2]); await p.close();
  }
  if (toca('bucle')) {
    const p = await abre('?calidad=minima', 240, 135); await p.click('#jugar'); await p.keyboard.down('KeyW'); await p.waitForFunction('K.Campo.banco > 1500', null, { timeout: 25000 }); await p.keyboard.up('KeyW'); ok(true, 'con W se corta en el bucle de verdad');
    await p.keyboard.press('KeyP'); await p.waitForFunction('!K.jugando', null, { timeout: 8000 }); ok(await p.isVisible('#menu') && (await p.textContent('#jugar')) === 'Seguir', 'P abre la pausa'); await p.click('#jugar'); ok(await p.evaluate('K.jugando'), 'y se sigue jugando'); await p.close();
  }
  ok(!err.length, 'sin errores en la consola' + (err.length ? ': ' + err.slice(0, 3).join(' | ').slice(0, 600) : '')); await nav.close(); process.exit(fallos ? 1 : 0);
})().catch((e) => { console.log('  ✗ ' + e.message); process.exit(1); });
