/* MÚSICA — las canciones están escritas aquí, nota a nota, y las tocan los instrumentos de sonido_banco.js.
   Cada zona tiene la suya. arma(id, pasada, estación) devuelve la partitura ya repartida entre instrumentos:
   { dura, notas: [{ t, ins, n (nota MIDI), d (segundos), v (fuerza), p (-1 a 1), g (grupo) }] }. Cada pasada sale distinta
   (quién lleva la melodía, los adornos), así que repetir no cansa. No suena nada desde aquí: eso es de sonido.js.

   Cómo se escribe: `a` y `b` son las dos partes, de ocho compases. ac: acordes, por grado de la escala ('5/7' = quinto grado
   con el séptimo en el bajo). m: melodía, 'grado:tiempos' (1 si no se pone), con ' para subir una octava, , para bajarla y - para callar. */
'use strict';
(function () {
  const MAYOR = [0, 2, 4, 5, 7, 9, 11], DORICO = [0, 2, 3, 5, 7, 9, 10], ARMONICO = [0, 2, 3, 5, 7, 8, 11], Z = K.Musica = {};
  Z.canciones = {
    patio: { tono: 67, modo: MAYOR, bpm: 96, pulso: 4, vaiven: 0.12, toque: 'arpegio', leva: ['silbido', 'guitarra', 'acordeon'], doble: 'campanas', ritmo: 'suave',
      a: { ac: '1 5/7 6 4 1 5 4 1', m: "5,:.5 1:.5 2:.5 3:1.5 2:.5 1:.5 | 2 7,:.5 5,:1.5 - | 6,:.5 1:.5 2:.5 3 5:.5 3:.5 2:.5 | 1 6,:.5 1:1.5 - | 5,:.5 1:.5 2:.5 3:1.5 5:.5 3:.5 | 6 5:.5 2:1.5 - | 4:.5 3:.5 2:.5 1 6,:.5 1:.5 2:.5 | 1:3 -" },
      b: { ac: '6 4 1 5 6 4 2 5', m: "6 5:.5 3:1.5 5 | 6 1':.5 6:1.5 5 | 3 5:.5 3:.5 2 1 | 2:3 - | 6 5:.5 3:1.5 5:.5 6:.5 | 1' 2':.5 1':1.5 6 | 6 5:.5 4:.5 2 4 | 5:2 2 -" } },
    jardin: { tono: 72, modo: MAYOR, bpm: 84, pulso: 4, vaiven: 0, toque: 'cajita', leva: ['kalimba', 'flauta'], doble: 'campanas', ritmo: 'nada',
      a: { ac: '1 6 4 5 1 6 2 5', m: "3 5 1':1.5 7:.5 | 6:2 5 3 | 4 6 1':1.5 6:.5 | 5:3 - | 3 5 1':1.5 2':.5 | 3':1.5 2':.5 1' 6 | 4 6:.5 5:.5 4 2 | 5 7, 2:2" },
      b: { ac: '4 5 3 6 4 5 1 1', m: "6:1.5 5:.5 4 6 | 5:1.5 4:.5 2:2 | 3 5 7 5 | 6:3 - | 6 1' 6 4 | 5 7 2':1.5 1':.5 | 1':3 - | -:4" } },
    huerto: { tono: 62, modo: MAYOR, bpm: 132, pulso: 3, vaiven: 0, toque: 'vals', leva: ['acordeon', 'silbido', 'guitarra'], doble: 'marimba', ritmo: 'vals',
      a: { ac: '1 1 4 1 5 5 1 5', m: "5, 1 3 | 5:2 3 | 6 5 4 | 3:2 - | 2 3 4 | 5 4 2 | 3 2 1 | 2:2 5," , fin: { ac: '1 1 4 1 2 5 1 1', m: "5, 1 3 | 5:2 3 | 6 5 6 | 1':2 5 | 4 3 2 | 5 4 7, | 1:3 | -:3" } },
      b: { ac: '4 4 1 1 2 2 5 5', m: "6:1.5 5:.5 4 | 6:2 1' | 5:1.5 4:.5 3 | 5:3 | 4:1.5 3:.5 2 | 4:2 6 | 5 6 7 | 2':2 -" } },
    claro: { tono: 69, modo: DORICO, bpm: 72, pulso: 4, vaiven: 0, toque: 'arpa', leva: ['flauta', 'kalimba'], doble: 'cuerdas', ritmo: 'nada', fondo: true,
      a: { ac: '1 7 4 1 3 7 4 1', m: "5:1.5 4:.5 3 1 | 2:1.5 3:.5 7,:2 | 4 6 5 4 | 5:3 - | 5 7 1':1.5 7:.5 | 7 5:.5 4:.5 2:2 | 4 3:.5 4:.5 6 4 | 1:3 -" },
      b: { ac: '3 7 1 1 3 7 4 4', m: "3' 2':.5 1':.5 7:2 | 2' 7 4:2 | 1':1.5 7:.5 5:2 | -:4 | 5 7 3':2 | 2':1.5 1':.5 7:2 | 6 1' 4':2 | 3':.5 2':.5 1' 6:2" } },
    cantera: { tono: 64, modo: DORICO, bpm: 104, pulso: 4, vaiven: 0.14, toque: 'marcha', leva: ['marimba', 'guitarra'], doble: 'silbido', ritmo: 'palmas',
      a: { ac: '1 1 4 1 7 4 1 1', m: "1:.5 3:.5 4:.5 5 7:.5 5:.5 4:.5 | 3:.5 4:.5 3:.5 1:1.5 - | 4:.5 6:.5 1':.5 6 4:.5 3:.5 4:.5 | 5:1.5 3:.5 1 - | 7:.5 7:.5 1':.5 7 4:.5 2 | 4:.5 4:.5 5:.5 4 3:.5 4 | 1:.5 3:.5 4:.5 5 4:.5 3 | 1:2 -:2" },
      b: { ac: '3 7 4 1 3 7 4 1', m: "3 5:.5 7:1.5 5 | 4 7:.5 2':1.5 7 | 1' 6:.5 4:1.5 6 | 5:3 - | 3 5:.5 7:1.5 5 | 4 7:.5 2':1.5 7 | 4' 3':.5 1':1.5 6 | 1':3 -" } },
    pradera: { tono: 70, modo: MAYOR, bpm: 100, pulso: 4, vaiven: 0, toque: 'rasgueo', leva: ['flauta', 'silbido', 'cuerdas'], doble: 'cuerdas', ritmo: 'paseo', fondo: true,
      a: { ac: '1 5 6 4 1 5 4 5', m: "1:1.5 2:.5 3 5 | 5 4:.5 2:2.5 | 3:1.5 2:.5 1 6, | 1:3 - | 1:1.5 2:.5 3 5 | 7 6:.5 5:2.5 | 6:1.5 5:.5 4 6 | 5:3 -" },
      b: { ac: '6 4 1 5 6 4 5 1', m: "1':1.5 7:.5 6 3 | 6:1.5 5:.5 4:2 | 5:1.5 4:.5 3 1 | 2:3 - | 1':1.5 2':.5 3' 1' | 1':1.5 6:.5 4:2 | 5 6 7 2' | 1':3 -" } },
    laberinto: { tono: 62, modo: ARMONICO, bpm: 112, pulso: 4, vaiven: 0.1, toque: 'puntillas', leva: ['marimba', 'flauta'], doble: 'guitarra', ritmo: 'puntillas',
      a: { ac: '1 1 4 5 1 6 5 1', m: "1:.5 -:.5 3:.5 -:.5 5:.5 4:.5 3:.5 2:.5 | 1:.5 -:.5 5,:.5 -:.5 1 - | 4:.5 -:.5 6:.5 -:.5 1':.5 7:.5 6:.5 5:.5 | 5:.5 -:.5 7:.5 -:.5 5 - | 3:.5 2:.5 1:.5 -:.5 3:.5 4:.5 5:.5 -:.5 | 6:.5 5:.5 6:.5 -:.5 1':.5 -:.5 6 | 5:.5 4:.5 3:.5 2:.5 7, 2 | 1 5,:.5 1:1.5 -" },
      b: { ac: '4 1 5 1 4 1 5 5', m: "6:2 4 6 | 5:2 3 1 | 2 4 7, 2 | 1:3 - | 1':2 6 4 | 5 3 1 3 | 2:1.5 3:.5 4 5 | 7:2 5 -" } },
    cueva: { tono: 62, modo: DORICO, bpm: 63, pulso: 4, vaiven: 0, toque: 'arpa', leva: ['kalimba', 'flauta', 'campanas'], doble: 'cuerdas', ritmo: 'nada', fondo: true,
      a: { ac: '1 4 1 7 3 4 7 1', m: "1 3 5:2 | 6:1.5 5:.5 4:2 | 5 3 1:2 | 2:3 - | 3 5 7:2 | 1':1.5 7:.5 6:2 | 4 2 7,:2 | 1:3 -" },
      b: { ac: '3 3 7 7 4 4 1 1', m: "7:2 5:2 | 7 1' 7 5 | 4:2 2:2 | 4:3 - | 6:2 4:2 | 6 1' 6 4 | 5:2 3:2 | 1:3 -" } },
  };
  /* el menú toca la canción del granero, sola y despacio: es la que se recuerda */
  Z.canciones.menu = Object.assign({}, Z.canciones.patio, { bpm: 84, toque: 'arpegio', leva: ['guitarra', 'silbido', 'kalimba'], ritmo: 'nada', fondo: true });

  const azar = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /** Nota MIDI del grado g (1 es la tónica; puede pasar de 7 o bajar de 1). */
  const grado = (c, g) => c.tono + 12 * Math.floor((g - 1) / 7) + c.modo[((g - 1) % 7 + 7) % 7];
  /** '5,:.5' → [grado, tiempos]; null es silencio. */
  const lee = (m) => m.replace(/\|/g, ' ').trim().split(/\s+/).map((q) => { const [n, d] = q.split(':'), o = (n.match(/'/g) || []).length - (n.match(/,/g) || []).length; return [n[0] === '-' ? null : parseInt(n, 10) + 7 * o, d === undefined ? 1 : +d]; });
  /** Las notas del acorde de grado g que caben a partir de `suelo`, de grave a agudo. */
  const voces = (c, g, suelo, cuantas) => { const l = []; for (let k = -4; l.length < cuantas; k++) for (const e of [0, 2, 4]) { const n = grado(c, g + e + 7 * k); if (n >= suelo) l.push(n); } return l.sort((a, b) => a - b).slice(0, cuantas); };
  const cerca = (n, suelo) => { while (n < suelo) n += 12; while (n >= suelo + 12) n -= 12; return n; };
  Z.fuerza = { guitarra: 0.5, contrabajo: 0.62, kalimba: 0.5, marimba: 0.52, campanas: 0.2, flauta: 0.24, silbido: 0.2, cuerdas: 0.13, acordeon: 0.15, semillas: 0.13, bombo: 0.5, escobilla: 0.17, palmas: 0.2, clave: 0.13 };
  Z.sostiene = { flauta: 1, silbido: 1, cuerdas: 1, acordeon: 1 }; // las que callan al soltar la nota
  const SUELO = { guitarra: 60, kalimba: 67, marimba: 60, flauta: 67, silbido: 74, cuerdas: 62, acordeon: 62, campanas: 84 };

  Z.arma = function (id, pasada = 0, estacion = 0) {
    const c = Z.canciones[id], r = azar(pasada * 131 + id.length * 7 + id.charCodeAt(0)), notas = [], T = 60 / c.bpm, P = c.pulso; let compas = 0;
    // en otoño manda el acordeón y en invierno las campanas; con nieve no hay palmas
    const leva = estacion === 3 ? ['kalimba', 'flauta', 'campanas'] : estacion === 2 && !c.leva.includes('acordeon') ? ['acordeon', ...c.leva] : c.leva, lider = (k) => leva[(k + pasada) % leva.length], ritmo = estacion === 3 ? 'nada' : c.ritmo;
    const tiempo = (b) => { const e = Math.floor(b), f = b - e; return (e + (Math.abs(f - 0.5) < 0.01 ? f + c.vaiven : f)) * T; };
    /** Apunta una nota en el tiempo b del compás k. */
    const pon = (ins, k, b, n, d, v, g, p = 0) => notas.push({ t: Math.max(0, tiempo(k * P + b) + (g === 'ritmo' ? 0.004 : 0.012) * (r() - 0.5)), ins, n, d: d * T, v: v * (0.88 + 0.24 * r()) * Z.fuerza[ins], g, p });
    const acordes = (parte) => parte.ac.split(' ').map((q) => { const [a, b] = q.split('/'); return { g: +a, bajo: +(b || a) }; });

    /** La melodía de una parte. por: octavas que sube; eco: rellena los silencios largos con notas del acorde. */
    function canta(parte, ins, v, { eco = null, tercera = null, doble = null } = {}) {
      const l = lee(parte.m), ac = acordes(parte), media = l.reduce((s, q) => s + (q[0] === null ? 0 : grado(c, q[0])), 0) / l.filter((q) => q[0] !== null).length, sube = (i) => 12 * Math.round((SUELO[i] + 7 - media) / 12); let b = 0;
      for (const [g, d] of l) {
        const k = compas + Math.floor(b / P + 1e-6), x = b - Math.floor(b / P + 1e-6) * P, fuerte = x === 0 ? 1.12 : x % 1 ? 0.86 : 1;
        if (g !== null) { pon(ins, k, x, grado(c, g) + sube(ins), d * (Z.sostiene[ins] ? 0.94 : 1), v * fuerte, 'canto', 0.08); if (doble) pon(doble, k, x, grado(c, g) + sube(doble), d * 0.92, v * 0.6, 'canto', -0.35); if (tercera && d >= 1) { const a = ac[Math.floor(b / P + 1e-6)].g, abajo = [g - 2, g - 3, g - 4].find((q) => [0, 2, 4].includes(((q - a) % 7 + 7) % 7)); if (abajo !== undefined) pon(tercera, k, x, grado(c, abajo) + sube(tercera), d * 0.92, v * 0.6, 'canto', 0.3); } }
        else if (eco && d >= 1 && r() < 0.8) { const q = voces(c, ac[Math.min(7, Math.floor(b / P + 1e-6))].g, 76, 4), z = r() * 3 | 0; [0, 1, 2].forEach((i) => pon(eco, k, x + i * 0.5, q[(z + (r() < 0.5 ? i : 2 - i)) % 4], 1, v * 0.5, 'canto', -0.4)); }
        b += d;
      }
    }
    /** El acompañamiento de los compases de una parte. llena: 0 a 1, cuánta gente toca. */
    function acompana(parte, llena, cuantos = 8, desde = 0) {
      const ac = acordes(parte);
      for (let i = 0; i < cuantos; i++) {
        const { g, bajo } = ac[(desde + i) % 8], k = compas + i, B = cerca(grado(c, bajo), 33), v5 = cerca(grado(c, g + 4), B > 40 ? 33 : 38);
        if (c.toque === 'arpegio') { const q = voces(c, g, 52, 5); [0, 2, 3, 4, 3, 2, 3, 1].forEach((j, e) => pon('guitarra', k, e * 0.5, q[j], 1.2, e ? 0.5 + 0.12 * (e % 4 === 0) : 0.75, 'fondo', -0.22)); }
        else if (c.toque === 'arpa') { const q = [cerca(grado(c, g), 45), ...voces(c, g, 57, 6)]; [0, 1, 2, 3, 4, 5, 4, 2].forEach((j, e) => pon('guitarra', k, e * 0.5, q[j], 1.6, e ? 0.42 : 0.7, 'fondo', -0.25)); }
        else if (c.toque === 'cajita') { const q = voces(c, g, 60, 4); [0, 2, 1, 2, 3, 2, 1, 2].forEach((j, e) => { if (e % 2 === 0 || llena > 0.4) pon(e % 2 ? 'kalimba' : 'guitarra', k, e * 0.5, q[j] + (e % 2 ? 12 : 0), 1.4, e % 2 ? 0.26 : 0.52, 'fondo', e % 2 ? 0.35 : -0.25); }); }
        else if (c.toque === 'vals') { const q = voces(c, g, 57, 3); pon('guitarra', k, 0, cerca(grado(c, bajo), 45), 1, 0.7, 'fondo', -0.2); for (const b of [1, 2]) q.forEach((n, j) => pon('guitarra', k, b + j * 0.02, n, 0.6, 0.36, 'fondo', -0.2)); if (llena > 0.6) for (const b of [1, 2]) q.forEach((n) => pon('acordeon', k, b, n, 0.35, 0.4, 'fondo', 0.3)); }
        else if (c.toque === 'rasgueo') { const q = voces(c, g, 52, 5); [[0, 0.8], [1, 0.5], [1.5, 0.4], [2.5, 0.5], [3, 0.55], [3.5, 0.35]].forEach(([b, v], e) => { const u = e === 2 || e === 5 ? q.slice(2).reverse() : q; u.forEach((n, j) => pon('guitarra', k, b + j * 0.022, n, 0.9, v * 0.62, 'fondo', -0.3)); }); }
        else if (c.toque === 'marcha') { const q = voces(c, g, 52, 3); pon('guitarra', k, 0, cerca(grado(c, g), 40), 0.8, 0.8, 'fondo', -0.2); [1, 2.5, 3].forEach((b) => q.forEach((n, j) => pon('guitarra', k, b + j * 0.015, n, 0.35, 0.42, 'fondo', -0.25))); if (llena > 0.5) [0.5, 1.5, 2, 3.5].forEach((b, e) => pon('marimba', k, b, q[e % 3], 0.5, 0.4, 'fondo', 0.35)); }
        else { const q = voces(c, g, 57, 3); [1, 3].forEach((b) => q.forEach((n) => pon('guitarra', k, b, n, 0.25, 0.4, 'fondo', -0.3))); if (llena > 0.5) [0.5, 1.5, 2.5, 3.5].forEach((b, e) => pon('marimba', k, b, q[(e + i) % 3] + 12, 0.3, 0.26, 'fondo', 0.4)); }
        if (llena > (c.toque === 'cajita' ? 0.6 : 0.25)) { if (P === 3) pon('contrabajo', k, 0, i % 2 ? v5 : B, 2, 0.85, 'bajo'); else if (c.toque === 'marcha' || c.toque === 'puntillas') { [0, 1, 2, 3].forEach((b) => pon('contrabajo', k, b, b % 2 ? v5 : B, 0.8, b ? 0.66 : 0.9, 'bajo')); } else { pon('contrabajo', k, 0, B, 1.8, 0.9, 'bajo'); pon('contrabajo', k, 2, llena > 0.6 && i % 2 ? v5 : B, 1.4, 0.65, 'bajo'); if (llena > 0.7) pon('contrabajo', k, 3.5, v5, 0.4, 0.45, 'bajo'); } }
        if (c.fondo && llena > 0.35) for (const [j, n] of voces(c, g, 55, 3).entries()) pon('cuerdas', k, 0, n, P * 0.98, 0.7 + 0.5 * llena, 'fondo', (j - 1) * 0.5);
        if (llena > 0.45) percute(k, llena, i);
      }
    }
    function percute(k, llena, i) {
      const s = (b, v) => pon('semillas', k, b, 0, 0.1, v, 'ritmo', 0.4);
      if (ritmo === 'suave' || ritmo === 'paseo') { for (let b = 0; b < 4; b += 0.5) s(b, b % 1 ? 0.55 : 0.9); pon('bombo', k, 0, 0, 1, 0.62, 'ritmo'); if (llena > 0.65) { pon('bombo', k, 2.5, 0, 1, 0.42, 'ritmo'); for (const b of [1, 3]) pon('escobilla', k, b, 0, 1, 0.8, 'ritmo', -0.1); } if (ritmo === 'paseo' && llena > 0.8) for (const b of [0.75, 1.75, 2.75, 3.75]) s(b, 0.4); if (llena > 0.65 && i === 7) for (const b of [2, 2.5, 3.25, 3.5]) pon('escobilla', k, b, 0, 1, 0.6, 'ritmo', -0.1); }
      else if (ritmo === 'vals') { pon('bombo', k, 0, 0, 1, 0.5, 'ritmo'); s(1, 0.9); s(2, 0.7); if (llena > 0.65) { pon('escobilla', k, 1, 0, 1, 0.45, 'ritmo', -0.1); pon('escobilla', k, 2, 0, 1, 0.35, 'ritmo', -0.1); } }
      else if (ritmo === 'palmas') { pon('bombo', k, 0, 0, 1, 0.95, 'ritmo'); pon('bombo', k, 2, 0, 1, 0.7, 'ritmo'); if (i % 2) pon('bombo', k, 2.5, 0, 1, 0.5, 'ritmo'); for (const b of [1, 3]) pon('palmas', k, b, 0, 1, 0.9, 'ritmo', 0.15); for (let b = 0.5; b < 4; b++) s(b, 0.8); if (llena > 0.7) for (const b of [0, 0.5, 1.5, 2.5, 3]) pon('clave', k, b, 1, 1, 0.5, 'ritmo', -0.4); }
      else if (ritmo === 'puntillas') { pon('bombo', k, 0, 0, 1, 0.4, 'ritmo'); [0, 1, 2, 3].forEach((b) => pon('clave', k, b + 0.5, b % 2, 1, 0.6, 'ritmo', -0.35)); if (llena > 0.6) for (const b of [1, 3]) s(b, 0.9); }
    }

    // la forma: entrada, A, A, B, A, puente, B, A y despedida
    const A = c.a, A2 = c.a.fin || c.a, B = c.b, parte = (p, llena, f) => { acompana(p, llena); f && f(); compas += 8; };
    acompana(A, 0.2, 4); compas += 4;
    parte(A, 0.4, () => canta(A, lider(0), 0.95)); parte(A2, 0.7, () => canta(A2, lider(0), 1, { eco: 'kalimba' }));
    parte(B, 0.75, () => canta(B, lider(1), 1, { tercera: c.doble === 'campanas' ? null : 'cuerdas' })); parte(A2, 0.9, () => canta(A2, lider(0), 1, { doble: c.doble }));
    for (let i = 0; i < 8; i++) { const q = voces(c, acordes(B)[i].g, 72, 5), z = [0, 2, 1, 3, 2, 4]; for (let b = 0; b < P * 2; b++) if (r() < 0.62) pon('kalimba', compas + i, b / 2, q[z[(b + (r() * 2 | 0)) % 6]], 1, 0.6, 'canto', 0.25); } parte(B, 0.5);
    parte(B, 0.85, () => canta(B, lider(2), 1, { eco: 'kalimba' })); parte(A2, 1, () => canta(A2, lider(0), 1.05, { doble: c.doble, eco: 'kalimba' }));
    acompana(A, 0.2, 2); compas += 2; const fin = voces(c, 1, 48, 6); fin.forEach((n, i) => { pon('guitarra', compas, i * 0.12, n, 4, 0.7, 'fondo', -0.2 + i * 0.08); }); pon('contrabajo', compas, 0, cerca(c.tono, 33), 4, 0.8, 'bajo'); pon('campanas', compas, 1, cerca(c.tono, 84), 4, 0.8, 'canto');
    return { dura: (compas * P + P) * T + 2.5, notas: notas.sort((a, b) => a.t - b.t) };
  };

  Object.assign(Z, { grado, lee, voces, cerca });
  /** Tónica y escala alegre de la canción: con ellas se afinan los tirones, las compras y las fanfarrias. */
  Z.escala = (id) => { const c = Z.canciones[id] || Z.canciones.patio, menor = c.modo[2] === 3; return { base: cerca(c.tono, 60), notas: menor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], menor }; };
})();
