/* MÚSICA DEL TRÁILER — la melodía del granero en 48 s justos a 120 (cada compás dura 2 s). Corre dentro de la página:
     0-8 s   una nota de madera y aire      8-24 s  entra gente cada 4 s      24-40 s  todos y la melodía
     40-44 s tres golpes y corte            44-48 s la cola, con las tres primeras notas de la melodía
   Devuelve { dura, notas, efectos }: notas como Musica.arma; efectos: [segundo, sonido, opciones de S.toca]. */
'use strict';
(function () {
  const Z = K.Musica, c = Object.assign({}, Z.canciones.patio, { vaiven: 0 }), notas = [], efectos = [], ac = c.a.ac.split(' ').map((q) => q.split('/').map(Number)), F = Z.fuerza;
  const pon = (ins, k, b, n, d, v, g, p = 0) => notas.push({ t: k * 2 + b / 2, ins, n, d: d / 2, v: v * F[ins], g, p }), voz = (g, suelo, n) => Z.voces(c, g, suelo, n), raiz = (g) => Z.cerca(Z.grado(c, g), 33);
  // madera sola: tónica y quinta, con sitio entre medias para que se oigan los tirones
  [[0, 0, 67], [1, 0, 67], [2, 0, 74], [3, 0, 67], [3, 2, 71], [3, 3, 74]].forEach(([k, b, n]) => { pon('marimba', k, b, n, 2, 0.6, 'canto'); if (k > 1) pon('kalimba', k, b, n + 12, 2, 0.35, 'canto', 0.3); }); efectos.push([0, 'viento', { v: 0.16, para: 26 }], [7, 'brillo', { v: 0.12, eco: 0.4 }]);
  for (let k = 4; k < 20; k++) {
    const i = k % 8, [g, bajo = g] = ac[i], nivel = (k - 4) >> 1, todo = k >= 12;
    for (let b = 0; b < 4; b += 0.5) pon('semillas', k, b, 0, 0.1, (b % 1 ? 0.6 : 1) * (todo ? 1.1 : 0.8), 'ritmo', 0.4); pon('contrabajo', k, 0, raiz(bajo), 1.8, 0.95, 'bajo'); pon('contrabajo', k, 2, raiz(g), 1, 0.75, 'bajo'); pon('contrabajo', k, 3, Z.cerca(Z.grado(c, g + 4), 33), 0.9, 0.65, 'bajo');
    const q = voz(g, 55, 5); [0, 2, 3, 4, 3, 2, 3, 1].forEach((j, e) => pon('marimba', k, e * 0.5, q[j], 0.6, e % 2 ? 0.34 : 0.5, 'fondo', 0.35));
    if (nivel >= 1) { [0, 2].forEach((b) => pon('bombo', k, b, 0, 1, b ? 0.75 : 1, 'ritmo')); if (i % 2) pon('bombo', k, 2.5, 0, 1, 0.5, 'ritmo'); [0, 2, 3, 4, 3, 2, 3, 1].forEach((j, e) => pon('guitarra', k, e * 0.5, q[j], 1, e % 2 ? 0.45 : 0.7, 'fondo', -0.3)); }
    if (nivel >= 2) [1, 3].forEach((b) => { pon('palmas', k, b, 0, 1, 1, 'ritmo', 0.12); if (todo) pon('escobilla', k, b, 0, 1, 1, 'ritmo', -0.1); });
    if (nivel >= 3) { voz(g, 55, 4).forEach((n, j) => pon('cuerdas', k, 0, n, 3.9, todo ? 1.15 : 0.8, 'fondo', (j - 1.5) * 0.4)); if (!todo) [0, 1, 2, 3].forEach((e) => pon('kalimba', k, e, voz(g, 79, 4)[e], 1, 0.6, 'canto', 0.2)); }
    if (todo) { [0.5, 1.5, 2.5, 3.5].forEach((b) => voz(g, 62, 3).forEach((n) => pon('acordeon', k, b, n, 0.35, 0.6, 'fondo', 0.3))); [1, 1.5, 3, 3.5].forEach((b, e) => voz(g, 64, 4).forEach((n, j) => pon('guitarra', k, b + j * 0.02, n, 0.6, e % 2 ? 0.3 : 0.45, 'fondo', -0.4))); }
  }
  [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((b, e) => pon('escobilla', 11, b, 0, 1, 0.5 + e * 0.12, 'ritmo')); efectos.push([22.9, 'brillo', { v: 0.2, eco: 0.4 }], [24, 'bombo', { v: 0.6, eco: 0.4 }]);
  let b = 0; for (const [g, d] of Z.lee(c.a.m)) { if (g !== null) { const k = 12 + Math.floor(b / 4), x = b % 4, n = Z.grado(c, g); pon('silbido', k, x, n + 12, d * 0.95, 1.25, 'canto'); pon('flauta', k, x, n + 12, d * 0.95, 0.8, 'canto', -0.2); pon('campanas', k, x, n + 24, d, 0.7, 'canto', 0.25); pon('kalimba', k, x, n + 12, d, 0.75, 'canto', 0.15); } b += d; }
  // tres golpes: do, re y sol, y ahí se corta
  [[20, 0, 4, 0.8], [20, 2, 5, 0.9], [21, 0, 1, 1.25]].forEach(([k, x, g, v], i) => { const d = i < 2 ? 0.7 : 2.6; voz(g, 50, 6).forEach((n, j) => { pon('guitarra', k, x + j * 0.02, n, d, v, 'fondo', -0.3); pon('acordeon', k, x, n + 12, d, v * 0.6, 'fondo', 0.3); pon('marimba', k, x, n + 12, d, v * 0.6, 'fondo', 0.2); }); pon('contrabajo', k, x, raiz(g), d, 1.2, 'bajo'); pon('campanas', k, x, Z.cerca(Z.grado(c, g), 84), 3, v, 'canto'); pon('bombo', k, x, 0, 1, 1.4, 'ritmo'); pon('palmas', k, x, 0, 1, 1.4, 'ritmo'); }); efectos.push([42, 'bum', { v: 0.28, tono: 0.8, eco: 0.4 }], [42, 'brillo', { v: 0.24, eco: 0.5 }]);
  [[22, 0, 5 - 7], [22, 1, 1], [22, 2, 2], [22, 3, 3]].forEach(([k, x, g]) => pon('kalimba', k, x, Z.grado(c, g) + 12, 3, 0.55, 'canto')); pon('campanas', 22, 3, Z.grado(c, 3) + 24, 3, 0.4, 'canto');
  return { dura: 48, notas, efectos };
})()
