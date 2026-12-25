/* BANCO DE SONIDOS — cada sonido del juego se calcula aquí, muestra a muestra: no hay ni un archivo de audio
   ni nada grabado por otros. Solo hace cuentas (no toca Web Audio), así que también corre en Node.
   Añadir un sonido es añadir un pon(nombre, variantes, haz). Se oyen todos sueltos con tools/sonido/exporta.js. */
'use strict';
function bancoDeSonidos() {
  const B = { hechos: {}, lista: [] }, TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- piezas */
  const azar = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), mez = (a, b, t) => a + (b - a) * t, nuevo = (s, sr) => new Float32Array(Math.ceil(s * sr));
  const suma = (d, o, k = 1, desde = 0) => { const n = Math.min(o.length, d.length - desde); for (let i = 0; i < n; i++) d[desde + i] += o[i] * k; return d; };
  /** Ruido blanco. */
  const ruido = (s, sr, r) => { const d = nuevo(s, sr); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return d; };
  /** Filtro de estado variable; f puede ser un número o una función del tiempo. tipo: 'baja' | 'alta' | 'banda'. */
  function filtra(d, sr, tipo, f, q = 0.707) {
    let a = 0, b = 0, g = 0, k = 1 / q, a1 = 0; const fija = typeof f === 'number', pon = (v) => { g = Math.tan(Math.PI * Math.min(v, sr * 0.46) / sr); a1 = 1 / (1 + g * (g + k)); }; if (fija) pon(f);
    for (let i = 0; i < d.length; i++) { if (!fija && (i & 15) === 0) pon(f(i / sr)); const x = d[i], v3 = x - b, v1 = a1 * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; d[i] = tipo === 'baja' ? v2 : tipo === 'banda' ? v1 * k : x - k * v1 - v2; }
    return d;
  }
  /** Volumen por puntos [[segundo, valor], ...], con tramos curvos. */
  function forma(d, sr, p) { let j = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; while (j < p.length - 2 && t > p[j + 1][0]) j++; const [t0, v0] = p[j], [t1, v1] = p[j + 1], x = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); d[i] *= v1 > v0 ? mez(v0, v1, x * (2 - x)) : v1 + (v0 - v1) * (1 - x) * (1 - x); } return d; }
  /** Cuerpo que vibra al golpearlo: suma de modos [frecuencia, fuerza, segundos hasta -60 dB]. */
  function modos(d, sr, l, k = 1, desde = 0, r) {
    const i0 = Math.round(desde * sr);
    for (const [f, a, t60] of l) { if (f > sr * 0.45) continue; const w = TAU * f / sr, m = Math.exp(-6.9 / (t60 * sr)), c = 2 * m * Math.cos(w), m2 = m * m, fa = r ? r() * TAU : 0; let y1 = Math.sin(fa - w) / m, y2 = Math.sin(fa - 2 * w) / m2; const n = Math.min(d.length, i0 + Math.ceil(t60 * sr * 1.2)); for (let i = i0; i < n; i++) { const y = c * y1 - m2 * y2; y2 = y1; y1 = y; d[i] += y * a * k * Math.min(1, (i - i0) / 24); } }
    return d;
  }
  /** Tono que cambia: f(t) en Hz y v(t) de volumen; arm: fuerza de cada armónico. */
  function tono(d, sr, desde, dura, f, v, arm = [1]) { let fa = 0; const i0 = Math.round(desde * sr), n = Math.min(d.length - i0, Math.round(dura * sr)); for (let i = 0; i < n; i++) { const t = i / sr; fa += TAU * f(t) / sr; let s = 0; for (let h = 0; h < arm.length; h++) s += arm[h] * Math.sin(fa * (h + 1)); d[i0 + i] += s * v(t); } return d; }
  /** Fibras que se rompen: granos cortísimos de ruido, repartidos con `cuando()` (0 a 1). `da` los hace pasar del final al principio. */
  function fibras(d, sr, r, n, cuando, f0, f1, k, da = false) {
    for (let j = 0; j < n; j++) { const i0 = Math.floor(cuando(r) * d.length), l = Math.floor(sr * (0.0008 + 0.005 * r() * r())), f = f0 * Math.pow(f1 / f0, r()), w = TAU * f / sr, a = k * (0.25 + 0.75 * r() * r()), fa = r() * TAU; let lp = 0; for (let i = 0; i < l * 5; i++) { let p = i0 + i; if (p >= d.length) { if (!da) break; p -= d.length; } lp += ((r() * 2 - 1) - lp) * 0.6; d[p] += (Math.sin(fa + w * i) * 0.55 + lp * 0.8) * a * Math.exp(-i / l) * Math.min(1, i / 5); } } return d;
  }
  /** Cuerda pulsada (Karplus-Strong afinada). brillo 0 a 1; pua: por dónde se pulsa. */
  function cuerda(m, s, sr, r, { brillo = 0.5, t60 = 3, pua = 0.18 } = {}) {
    const f = hz(m), P = sr / f, N = Math.floor(P - 0.5 - 0.1), frac = P - 0.5 - N, c = (1 - frac) / (1 + frac), l = new Float32Array(N), d = nuevo(s, sr), g = Math.pow(10, -3 / (f * t60)), S = 0.5 + 0.0 * brillo; let lp = 0;
    for (let i = 0; i < N; i++) { lp += ((r() * 2 - 1) - lp) * (0.12 + 0.8 * brillo); l[i] = lp; } const e = Float32Array.from(l), q = Math.max(1, Math.round(N * pua)); let me = 0; for (let i = 0; i < N; i++) { l[i] = e[i] - e[(i - q + N) % N] * 0.9; me += l[i] / N; } for (let i = 0; i < N; i++) l[i] -= me;
    let ant = 0, x1 = 0, y1 = 0, p = 0; for (let i = 0; i < d.length; i++) { const x = l[p]; d[i] = x; const pr = (x * S + ant * (1 - S)) * g; ant = x; const y = c * pr + x1 - c * y1; x1 = pr; y1 = y; l[p] = y; p = (p + 1) % N; } return d;
  }
  const satura = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); return d; };
  /** Iguala el pico, quita el aire de abajo y evita chasquidos al final. */
  function acaba(d, sr, pico = 0.9, cola = 0.012, graves = 35) { if (graves) filtra(d, sr, 'alta', graves); let m = 1e-9; for (const v of d) m = Math.max(m, Math.abs(v)); const k = pico / m, n = Math.max(1, Math.min(d.length, Math.ceil(cola * sr))); for (let i = 0; i < d.length; i++) d[i] *= k * (cola ? Math.min(1, (d.length - 1 - i) / n) : 1); return d; }
  /** Convierte un trozo en bucle: funde los últimos `s` segundos con el principio. */
  function bucle(d, sr, s, pico = 0.8) { filtra(d, sr, 'alta', 30); const c = Math.round(s * sr), n = d.length - c, o = d.slice(0, n); for (let i = 0; i < c; i++) { const t = i / c; o[i] = d[i] * Math.sqrt(t) + d[n + i] * Math.sqrt(1 - t); } let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] *= pico / m; return o; }

  /* --------------------------------------------------------------- registro */
  /** haz(sr, r, v) → Float32Array, o [izquierda, derecha]. v: número de variante, o la nota si es un instrumento. */
  const pon = (id, variantes, haz, sr = 44100) => { const l = typeof variantes === 'number' ? Array.from({ length: variantes }, (_, i) => i) : variantes; B.hechos[id] = {}; l.forEach((v, i) => B.lista.push({ id, v, i, sr, haz, sem: id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) + v * 977 })); };
  B.fabrica = (q) => { const d = q.haz(q.sr, azar(q.sem), q.v); return { sr: q.sr, canales: Array.isArray(d) ? d : [d], v: q.v }; };
  B.van = 0; let voy = 0; B.listo = () => B.van >= B.lista.length;
  /** Fabrica aquí mismo lo que falte y quepa en `ms` milisegundos (al menos uno). */
  B.adelanta = function (ms) { const t = performance.now(); while (voy < B.lista.length) { const q = B.lista[voy++]; if (B.hechos[q.id][q.v]) continue; B.hechos[q.id][q.v] = B.fabrica(q); B.van++; if (performance.now() - t > ms) break; } return B.listo(); };

  /* ------------------------------------------------------------ cortar césped */
  pon('mata', 8, (sr, r) => { // roce, fibras que ceden y el «pop» de la raíz al salir de la tierra
    const d = nuevo(0.24, sr), roce = forma(filtra(filtra(ruido(0.17, sr, r), sr, 'banda', (t) => 2600 + 9000 * t + 900 * Math.sin(t * 190), 0.9), sr, 'alta', 900), sr, [[0, 0], [0.012, 1], [0.05, 0.6], [0.17, 0]]);
    suma(d, roce, 0.55); fibras(d, sr, r, 26 + r() * 14 | 0, (q) => 0.02 + 0.22 * Math.pow(q(), 1.4), 1400, 7200, 0.5); const f = 190 + 50 * r(); tono(d, sr, 0.006, 0.09, (t) => f * (1.5 - 6 * t), (t) => 0.75 * Math.min(1, t / 0.003) * Math.exp(-t / 0.018));
    const tierra = forma(filtra(ruido(0.2, sr, r), sr, 'baja', 700, 0.8), sr, [[0, 0], [0.01, 1], [0.2, 0]]); suma(d, tierra, 0.55); fibras(d, sr, r, 9, (q) => 0.35 + 0.55 * q(), 2500, 6000, 0.1); return acaba(d, sr, 0.85);
  });
  pon('pop', 1, (sr, r) => { // parte con nota (do5): acompaña al tirón y sube mientras no se para
    const d = nuevo(0.32, sr); tono(d, sr, 0, 0.3, (t) => 523.25 * (1 - 0.35 * Math.exp(-t / 0.007)), (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.055), [1, 0.18, 0.06]); modos(d, sr, [[523.25 * 3.93, 0.16, 0.09], [523.25 * 9.2, 0.05, 0.04]]); fibras(d, sr, r, 2, () => 0, 1800, 3000, 0.25); return acaba(d, sr, 0.8, 0.03);
  });
  pon('resiste', 4, (sr, r) => { // se estira, cruje y no sale
    const d = nuevo(0.26, sr); fibras(d, sr, r, 34, (q) => 0.05 + 0.6 * q(), 500, 2200, 0.5); const c = filtra(ruido(0.2, sr, r), sr, 'banda', (t) => 500 + 1500 * t, 4); suma(d, forma(c, sr, [[0, 0], [0.09, 1], [0.13, 0.7], [0.2, 0]]), 0.8); tono(d, sr, 0.1, 0.12, (t) => 130 - 260 * t, (t) => 0.8 * Math.min(1, t / 0.004) * Math.exp(-t / 0.03)); return acaba(d, sr, 0.7);
  });
  pon('guadana', 4, (sr, r) => { // silbido de la hoja, siega larga y un hilo de acero
    const d = nuevo(0.75, sr), aire = filtra(ruido(0.46, sr, r), sr, 'banda', (t) => 380 + 2500 * Math.exp(-Math.pow((t - 0.17) / 0.09, 2)), 1.3); suma(d, forma(aire, sr, [[0, 0], [0.16, 1], [0.24, 0.5], [0.46, 0]]), 1.1);
    const corte = filtra(ruido(0.3, sr, r), sr, 'banda', (t) => 5200 - 7000 * t, 0.8); suma(d, forma(corte, sr, [[0, 0], [0.03, 1], [0.12, 0.45], [0.3, 0]]), 0.6, 0.11 * sr | 0); fibras(d, sr, r, 120, (q) => 0.15 + 0.3 * Math.pow(q(), 1.3), 1500, 8000, 0.34); const f = 2350 * (1 + 0.05 * (r() - 0.5)); modos(d, sr, [[f, 0.05, 0.55], [f * 1.51, 0.04, 0.5], [f * 2.33, 0.03, 0.35], [f * 3.07, 0.016, 0.25]], 1, 0.12, r); return acaba(d, sr, 0.85, 0.05);
  });
  pon('rastrillo', 4, (sr, r) => { // las púas peinan el suelo y arrastran hojas secas
    const d = nuevo(0.5, sr); for (let i = 0; i < 9; i++) modos(d, sr, [[1500 + 420 * i + 200 * r(), 0.12, 0.07], [3900 + 300 * r(), 0.05, 0.05]], 1, 0.01 + 0.012 * i + 0.012 * r(), r); const a = filtra(ruido(0.42, sr, r), sr, 'banda', (t) => 1700 + 3800 * t, 0.9); suma(d, forma(a, sr, [[0, 0], [0.07, 1], [0.25, 0.7], [0.42, 0]]), 0.65); fibras(d, sr, r, 110, (q) => 0.04 + 0.75 * q(), 1100, 5200, 0.3); return acaba(d, sr, 0.8);
  });
  pon('lanza', 2, (sr, r) => { const d = nuevo(0.35, sr); tono(d, sr, 0, 0.2, (t) => 330 * Math.exp(-t * 11) + 70, (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.05), [1, 0.3, 0.12]); suma(d, forma(filtra(ruido(0.3, sr, r), sr, 'banda', (t) => 1500 * Math.exp(-t * 7) + 260, 0.8), sr, [[0, 1], [0.05, 0.6], [0.3, 0]]), 0.9); return acaba(satura(d, 1.5), sr, 0.8, 0.03); });
  pon('bum', 3, (sr, r) => { // chasquido, cuerpo, aire que se va y terrones que caen
    const s = 1.7, d = nuevo(s, sr); suma(d, forma(filtra(ruido(s, sr, r), sr, 'baja', (t) => 260 + 6500 * Math.exp(-t * 9), 0.7), sr, [[0, 1], [0.18, 0.55], [0.7, 0.14], [s, 0]]), 1.5); tono(d, sr, 0, 0.7, (t) => 42 + 120 * Math.exp(-t * 14), (t) => 1.5 * Math.min(1, t / 0.003) * Math.exp(-t / 0.16)); satura(d, 1.6); fibras(d, sr, r, 220, (q) => 0.08 + 0.75 * Math.pow(q(), 1.5), 500, 5000, 0.22); for (let i = 0; i < 9; i++) { const t0 = 0.35 + 0.9 * r(), f = 120 + 160 * r(); tono(d, sr, t0, 0.08, () => f, (t) => 0.13 * Math.exp(-t / 0.015)); } return acaba(d, sr, 0.95, 0.2, 28);
  });

  /* ----------------------------------------------------------- monedas y tienda */
  const TIN = [[1, 1, 0.42], [1.483, 0.7, 0.34], [2.09, 0.55, 0.28], [2.56, 0.4, 0.2], [3.39, 0.3, 0.13], [4.2, 0.18, 0.08]], tin = (d, sr, f, k, t, r) => modos(d, sr, TIN.map(([m, a, l]) => [f * m * (1 + 0.012 * (r() - 0.5)), a * 0.3, l]), k, t, r);
  pon('moneda', 6, (sr, r) => { const d = nuevo(0.42, sr), f = 2093 * (1 + 0.012 * (r() - 0.5)); tin(d, sr, f, 1, 0, r); tin(d, sr, f * 1.335, 0.55, 0.028 + 0.03 * r(), r); fibras(d, sr, r, 2, () => 0, 4000, 8000, 0.3); return acaba(d, sr, 0.75, 0.03); });
  pon('tesoro', 1, (sr, r) => { const d = nuevo(1.9, sr); for (let i = 0; i < 46; i++) tin(d, sr, 1700 + 1900 * r(), 0.25 + 0.5 * r(), 0.03 + 1.2 * Math.pow(r(), 1.7), r); return acaba(d, sr, 0.8, 0.1); });
  pon('caja', 1, (sr, r) => { // caja registradora: resorte, cajón y campanilla
    const d = nuevo(1.25, sr); modos(d, sr, [[190, 0.8, 0.1], [410, 0.5, 0.07], [1250, 0.3, 0.04]], 0.8, 0, r); fibras(d, sr, r, 26, (q) => 0.09 * q(), 1500, 6000, 0.4); modos(d, sr, [[150, 0.8, 0.12], [330, 0.5, 0.08]], 0.7, 0.1, r); for (const [t, k] of [[0.075, 1], [0.15, 0.7]]) modos(d, sr, [[2637, 0.5, 1.1], [2637 * 2.02, 0.25, 0.7], [2637 * 2.76, 0.18, 0.45], [2637 * 3.8, 0.08, 0.25]], k, t, r); tin(d, sr, 2300, 0.5, 0.19, r); tin(d, sr, 2750, 0.4, 0.25, r); return acaba(d, sr, 0.75, 0.15);
  });
  pon('tolva', 3, (sr, r) => { // un puñado de hierba cae en la tolva de tablas
    const d = nuevo(0.32, sr); suma(d, forma(filtra(ruido(0.26, sr, r), sr, 'banda', (t) => 3400 - 7000 * t, 0.8), sr, [[0, 0], [0.04, 1], [0.26, 0]]), 0.8); fibras(d, sr, r, 34, (q) => 0.05 + 0.6 * q(), 1300, 5200, 0.28); const f = 210 + 60 * r(); modos(d, sr, [[f, 0.8, 0.12], [f * 2.4, 0.4, 0.07], [f * 4.3, 0.15, 0.04]], 0.8, 0.07, r); return acaba(d, sr, 0.7);
  });

  /* ------------------------------------------------------------------- botones */
  const MADERA = (f) => [[f, 1, 0.09], [f * 2.57, 0.5, 0.05], [f * 4.9, 0.22, 0.03]];
  pon('tic', 2, (sr, r, v) => { const d = nuevo(0.12, sr); modos(d, sr, MADERA(v ? 640 : 920), 0.9); fibras(d, sr, r, 1, () => 0, 3000, 4000, 0.2); return acaba(d, sr, 0.6); });
  pon('niega', 1, (sr, r) => { const d = nuevo(0.32, sr); modos(d, sr, MADERA(233), 1, 0, r); modos(d, sr, MADERA(185), 1, 0.1, r); return acaba(d, sr, 0.75); });
  pon('papel', 2, (sr, r, v) => { const d = nuevo(0.26, sr); suma(d, forma(filtra(ruido(0.24, sr, r), sr, 'banda', (t) => (v ? 3600 - 9000 * t : 1300 + 11000 * t), 1), sr, [[0, 0], [0.06, 1], [0.24, 0]]), 1); fibras(d, sr, r, 26, (q) => 0.7 * q(), 1500, 5000, 0.25); modos(d, sr, MADERA(v ? 300 : 420), 0.35, v ? 0.13 : 0.02, r); return acaba(d, sr, 0.6); });
  pon('lleno', 1, (sr, r) => { const d = nuevo(0.36, sr); for (const [t, k] of [[0, 1], [0.12, 0.8]]) { tono(d, sr, t, 0.14, (x) => 175 - 400 * x, (x) => k * Math.min(1, x / 0.003) * Math.exp(-x / 0.032), [1, 0.35, 0.12]); fibras(d, sr, r, 12, (q) => t / 0.36 + 0.1 * q(), 900, 3200, 0.25 * k); } return acaba(d, sr, 0.8); });
  pon('coge', 2, (sr, r) => { const d = nuevo(0.26, sr); suma(d, forma(filtra(ruido(0.18, sr, r), sr, 'banda', (t) => 900 + 3500 * t, 0.8), sr, [[0, 0], [0.04, 1], [0.18, 0]]), 0.8); modos(d, sr, [[310, 0.6, 0.08], [1180, 0.25, 0.09], [2750, 0.12, 0.12]], 0.8, 0.07, r); return acaba(d, sr, 0.6); });

  /* --------------------------------------------------------- cosas del granero */
  const chirrido = (d, sr, r, desde, dura, f0, f1, k) => { let fa = 0; const i0 = desde * sr | 0, n = dura * sr | 0; for (let i = 0; i < n && i0 + i < d.length; i++) { const t = i / n, f = mez(f0, f1, t) * (1 + 0.12 * Math.sin(t * 17) + 0.02 * (r() - 0.5)); fa += f / sr; if (fa > 1) { fa -= 1; const a = k * Math.sin(Math.PI * t) * (0.5 + 0.5 * r()); for (let j = 0; j < 130 && i0 + i + j < d.length; j++) d[i0 + i + j] += a * Math.exp(-j / 26) * Math.sin(j * TAU * 1150 / sr); } } return d; };
  pon('puerta', 1, (sr, r) => { // el candado salta, cae la cadena y las hojas giran
    const d = nuevo(2.1, sr); modos(d, sr, [[1900, 0.6, 0.12], [3150, 0.4, 0.09], [820, 0.6, 0.06]], 1, 0, r); for (let i = 0; i < 26; i++) { const f = 1700 + 2400 * r(); modos(d, sr, [[f, 0.3, 0.07], [f * 1.6, 0.2, 0.05], [f * 2.7, 0.1, 0.03]], 0.6 * (1 - i / 34), 0.1 + 0.5 * Math.pow(i / 26, 1.4) + 0.012 * r(), r); } modos(d, sr, [[120, 1, 0.15], [260, 0.6, 0.1]], 0.7, 0.6, r); chirrido(d, sr, r, 0.55, 0.95, 42, 105, 0.5); modos(d, sr, [[88, 1.2, 0.28], [171, 0.8, 0.18], [390, 0.3, 0.09]], 1, 1.5, r); return acaba(d, sr, 0.85, 0.15);
  });
  pon('madera', 2, (sr, r, v) => { const d = nuevo(0.9, sr); chirrido(d, sr, r, 0, 0.42, v ? 95 : 60, v ? 150 : 90, 0.45); modos(d, sr, [[140, 1, 0.16], [305, 0.7, 0.11], [720, 0.3, 0.06]], 1, 0.4, r); modos(d, sr, [[170, 0.6, 0.12], [360, 0.4, 0.08]], 0.5, 0.52, r); return acaba(d, sr, 0.75, 0.06); });
  pon('llave', 1, (sr, r) => { const d = nuevo(0.8, sr); for (let i = 0; i < 7; i++) { const f = 2600 + 1900 * r(); modos(d, sr, [[f, 0.4, 0.28], [f * 1.7, 0.25, 0.18], [f * 2.4, 0.15, 0.1]], 0.4 + 0.5 * r(), 0.34 * Math.pow(i / 7, 0.8) + 0.02 * r(), r); } return acaba(d, sr, 0.65, 0.08); });
  pon('chapuzon', 1, (sr, r) => { const d = nuevo(1.1, sr); suma(d, forma(filtra(ruido(0.7, sr, r), sr, 'banda', (t) => 2600 * Math.exp(-t * 3) + 500, 0.8), sr, [[0, 0], [0.02, 1], [0.7, 0]]), 0.5); for (let i = 0; i < 30; i++) { const f = 350 + 1300 * r(), t0 = 0.9 * Math.pow(r(), 1.4); tono(d, sr, t0, 0.09, (t) => f * (1 + 6 * t), (t) => 0.3 * Math.min(1, t / 0.002) * Math.exp(-t / 0.02)); } return acaba(d, sr, 0.7, 0.1); });
  pon('taller', 1, (sr, r) => { // la llave da cuerda, el muelle se suelta y el bicho despierta
    const d = nuevo(1.75, sr); for (let g = 0; g < 3; g++) for (let i = 0; i < 6; i++) modos(d, sr, [[1700 + 90 * i + 120 * g, 0.5, 0.045], [3300 + 90 * i, 0.3, 0.03], [820, 0.4, 0.03]], 0.6, 0.3 * g + 0.034 * i, r); modos(d, sr, [[1240, 0.6, 0.3], [2790, 0.4, 0.25], [4350, 0.2, 0.12]], 0.7, 0.92, r); for (let i = 0; i < 12; i++) modos(d, sr, [[1500 + 40 * i, 0.3, 0.03], [3100, 0.15, 0.02]], 0.6, 0.98 + 0.3 * Math.sqrt(i / 12), r); [[1.28, 1046.5], [1.39, 1318.5], [1.5, 1568]].forEach(([t, f]) => modos(d, sr, [[f, 0.7, 0.4], [f * 2.76, 0.25, 0.2], [f * 5.4, 0.1, 0.08]], 0.7, t, r)); return acaba(d, sr, 0.75, 0.08);
  });
  pon('robot', 6, (sr, r) => { // lo que «dicen» los bichos de cuerda: un trino de latón
    const d = nuevo(0.6, sr), n = 3 + (r() * 4 | 0); let f = 1400 + 900 * r(); const g = r() < 0.5 ? 1.09 : 0.93; for (let i = 0; i < n; i++) { modos(d, sr, [[f, 0.5, 0.09], [f * 1.72, 0.25, 0.06], [f * 2.9, 0.12, 0.04]], 0.7, 0.062 * i, r); f *= g; } return acaba(d, sr, 0.5, 0.03);
  });
  pon('crece', 1, (sr, r) => { // nueva temporada: todo el mapa brota
    const s = 3.6, d = nuevo(s, sr); suma(d, forma(filtra(ruido(s, sr, r), sr, 'banda', (t) => 300 + 1300 * t, 0.8), sr, [[0, 0], [2.4, 1], [s, 0]]), 0.5); fibras(d, sr, r, 900, (q) => 0.05 + 0.85 * Math.sqrt(q()), 1200, 6500, 0.22); return acaba(d, sr, 0.7, 0.3);
  });

  /* -------------------------------------------------------------------- andar */
  pon('paso', 8, (sr, r, v) => { const d = nuevo(0.2, sr), pasto = v < 4; suma(d, forma(filtra(ruido(0.17, sr, r), sr, 'banda', pasto ? 1900 + 900 * r() : 950 + 350 * r(), 0.8), sr, [[0, 0], [0.025, 1], [0.07, 0.35], [0.17, 0]]), pasto ? 0.7 : 0.45); tono(d, sr, 0, 0.1, (t) => 95 - 250 * t, (t) => 0.75 * Math.min(1, t / 0.005) * Math.exp(-t / 0.022)); fibras(d, sr, r, pasto ? 24 : 34, (q) => 0.02 + 0.6 * q() * q(), pasto ? 1500 : 700, pasto ? 5200 : 3000, 0.3); return acaba(d, sr, 0.6); });
  pon('cae', 2, (sr, r) => { const d = nuevo(0.3, sr); tono(d, sr, 0, 0.18, (t) => 110 - 250 * t, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.04), [1, 0.3]); suma(d, forma(filtra(ruido(0.25, sr, r), sr, 'banda', 1100, 0.7), sr, [[0, 0], [0.012, 1], [0.25, 0]]), 0.6); fibras(d, sr, r, 40, (q) => 0.7 * q() * q(), 900, 4500, 0.25); return acaba(d, sr, 0.7); });

  /* ------------------------------------------------- máquinas (bucles sin costura) */
  /** Suma en círculo golpes de motor: `n` explosiones repartidas por el bucle. */
  const motor = (d, sr, r, n, res, bufa) => { for (let k = 0; k < n; k++) { const i0 = Math.floor((k + 0.05 * (r() - 0.5)) / n * d.length), a = (k % 2 ? 0.8 : 1) * (0.88 + 0.24 * r()); let lp = 0; for (let i = 0; i < sr * 0.09; i++) { const t = i / sr; let s = 0; for (const [f, g, l] of res) s += g * Math.sin(TAU * f * t) * Math.exp(-t / l); lp += ((r() * 2 - 1) - lp) * 0.22; s += lp * bufa * Math.exp(-t / 0.012); d[(i0 + i + d.length) % d.length] += s * a * Math.min(1, i / 30); } } return d; };
  /** Tono con un número entero de vueltas, para que el bucle cierre. */
  const giro = (d, sr, f, arm, tiembla = 0, ft = 0) => { const w = TAU * Math.round(f * d.length / sr) / d.length, w2 = TAU * Math.round(ft * d.length / sr) / d.length; for (let i = 0; i < d.length; i++) { let s = 0; for (let h = 0; h < arm.length; h++) s += arm[h] * Math.sin(w * (h + 1) * i + h * 1.3); d[i] += s * (1 + tiembla * Math.sin(w2 * i)); } return d; };
  pon('cortacesped', 1, (sr, r) => { const d = nuevo(2, sr), n = bucle(filtra(ruido(2.4, sr, r), sr, 'banda', 1500, 0.6), sr, 0.4, 1); motor(d, sr, r, 58, [[86, 1, 0.022], [172, 0.7, 0.016], [345, 0.45, 0.011], [690, 0.22, 0.006]], 1.5); suma(d, n, 0.13); giro(d, sr, 232, [0.07, 0.05, 0.03, 0.02], 0.4, 29); return acaba(satura(d, 0.9), sr, 0.75, 0, 0); }, 32000);
  pon('aspiradora', 1, (sr, r) => { const d = nuevo(2, sr); suma(d, bucle(filtra(ruido(2.4, sr, r), sr, 'banda', 1250, 0.75), sr, 0.4, 1), 0.5); suma(d, bucle(filtra(ruido(2.4, sr, r), sr, 'banda', 3600, 1.2), sr, 0.4, 1), 0.16); giro(d, sr, 155, [0.12, 0.07, 0.05, 0.03, 0.02], 0.15, 24); giro(d, sr, 742, [0.045, 0.025], 0.3, 11); return acaba(d, sr, 0.7, 0, 0); }, 32000);
  pon('siega', 1, (sr, r) => { const d = bucle(filtra(ruido(1.7, sr, r), sr, 'banda', 3300, 0.8), sr, 0.2, 0.3); fibras(d, sr, r, 900, (q) => q(), 1300, 7500, 0.4, true); return acaba(d, sr, 0.75, 0, 0); }, 32000);
  pon('molino', 1, (sr, r) => { // aspas de madera que pasan, y el engranaje por dentro
    const d = nuevo(2, sr), n = bucle(filtra(ruido(2.4, sr, r), sr, 'banda', 620, 0.8), sr, 0.4, 1); for (let i = 0; i < d.length; i++) d[i] += n[i] * (0.12 + 0.6 * Math.pow(0.5 - 0.5 * Math.cos(TAU * 6 * i / d.length), 2)); for (let k = 0; k < 24; k++) { const f = 480 + 260 * (k % 3), t0 = Math.floor(k / 24 * d.length), l = nuevo(0.06, sr); modos(l, sr, MADERA(f), k % 2 ? 0.1 : 0.16, 0, r); for (let i = 0; i < l.length; i++) d[(t0 + i) % d.length] += l[i]; } return acaba(d, sr, 0.7, 0, 0);
  }, 32000);
  /** Tictac de latón: `n` golpecitos por bucle, uno de cada dos más grave. */
  const reloj = (d, sr, r, n, f, k) => { for (let j = 0; j < n; j++) { const l = nuevo(0.05, sr), g = f * (j % 2 ? 1 : 0.84) * (1 + 0.01 * r()), t0 = Math.floor(j / n * d.length); modos(l, sr, [[g, 1, 0.045], [g * 1.71, 0.6, 0.035], [g * 2.93, 0.35, 0.02]], k * (0.8 + 0.4 * r()), 0, r); for (let i = 0; i < l.length; i++) d[(t0 + i) % d.length] += l[i]; } return d; };
  pon('rSegador', 1, (sr, r) => { const d = nuevo(1.5, sr); reloj(d, sr, r, 24, 1900, 0.3); for (let k = 0; k < 6; k++) { const l = nuevo(0.12, sr), t0 = Math.floor((k + 0.5) / 6 * d.length); suma(l, forma(filtra(ruido(0.1, sr, r), sr, 'banda', (t) => 3000 + 26000 * t, 2), sr, [[0, 0], [0.06, 1], [0.1, 0]]), 0.6); modos(l, sr, [[3900, 0.3, 0.06], [5900, 0.2, 0.05]], 1, 0.065, r); for (let i = 0; i < l.length; i++) d[(t0 + i) % d.length] += l[i]; } return acaba(d, sr, 0.6, 0, 0); }, 32000);
  pon('rRecogedor', 1, (sr, r) => { const d = nuevo(1.5, sr), n = bucle(filtra(ruido(1.9, sr, r), sr, 'banda', 1500, 1.1), sr, 0.4, 0.5); for (let i = 0; i < d.length; i++) d[i] += n[i] * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * 3 * i / d.length), 2)); giro(d, sr, 180, [0.06, 0.05, 0.03], 0.5, 2); reloj(d, sr, r, 12, 1250, 0.14); return acaba(d, sr, 0.55, 0, 0); }, 32000);
  pon('rCargador', 1, (sr, r) => { const d = nuevo(1.5, sr); reloj(d, sr, r, 30, 1050, 0.26); motor(d, sr, r, 10, [[230, 0.4, 0.012], [540, 0.25, 0.008]], 0.3); return acaba(d, sr, 0.6, 0, 0); }, 32000);

  /* ------------------------------------------------- matas gigantes, tiempo de cada estación y cueva */
  pon('raiz', 3, (sr, r) => { // una raíz gorda que se tensa y cruje
    const d = nuevo(0.75, sr); let fa = 0; for (let i = 0; i < sr * 0.6; i++) { const t = i / sr / 0.6; fa += (38 + 46 * t + 8 * Math.sin(t * 13)) / sr; if (fa > 1) { fa -= 1; const a = 0.5 * Math.sin(Math.PI * t) * (0.5 + 0.5 * r()), f = 330 + 260 * t; for (let j = 0; j < 500 && i + j < d.length; j++) d[i + j] += a * Math.exp(-j / 90) * (Math.sin(TAU * f * j / sr) + 0.5 * Math.sin(TAU * f * 2.63 * j / sr)); } } fibras(d, sr, r, 60, (q) => 0.05 + 0.75 * q(), 450, 3200, 0.4); for (let i = 0; i < 3; i++) modos(d, sr, [[260 + 120 * r(), 0.7, 0.07], [900 + 300 * r(), 0.4, 0.04]], 0.7, 0.12 + 0.4 * r(), r); return acaba(d, sr, 0.8, 0.05);
  });
  pon('desgarro', 1, (sr, r) => { // sale entera: chasquido, tapón enorme y tierra que llueve
    const d = nuevo(1.9, sr); fibras(d, sr, r, 130, (q) => 0.12 * q(), 500, 5000, 0.5); tono(d, sr, 0.09, 0.5, (t) => 62 + 260 * t, (t) => 1.6 * Math.min(1, t / 0.005) * Math.exp(-t / 0.09), [1, 0.4, 0.15]); suma(d, forma(filtra(ruido(1, sr, r), sr, 'baja', (t) => 300 + 2600 * Math.exp(-t * 7), 0.7), sr, [[0, 0], [0.02, 1], [0.25, 0.4], [1, 0]]), 1.2, 0.09 * sr | 0); satura(d, 1.3); fibras(d, sr, r, 260, (q) => 0.2 + 0.72 * Math.pow(q(), 1.3), 500, 3600, 0.22); for (let i = 0; i < 12; i++) { const f = 110 + 170 * r(); tono(d, sr, 0.5 + 1.1 * r(), 0.08, () => f, (t) => 0.2 * Math.exp(-t / 0.014)); } return acaba(d, sr, 0.92, 0.2, 30);
  });
  pon('remolino', 1, (sr, r) => { // aire que da vueltas y hojas secas dentro
    const d = bucle(filtra(ruido(3.4, sr, r), sr, 'banda', (t) => 520 + 260 * Math.sin(TAU * t), 1.5), sr, 0.4, 0.6); for (let i = 0; i < d.length; i++) d[i] *= 0.6 + 0.4 * Math.sin(TAU * 3 * i / d.length); fibras(d, sr, r, 420, (q) => q(), 1500, 6500, 0.3, true); return acaba(d, sr, 0.7, 0, 0);
  }, 32000);
  const vidrio = (d, sr, r, n, desde, hasta, k) => { for (let i = 0; i < n; i++) { const f = 2300 + 4200 * r(); modos(d, sr, [[f, 0.5, 0.16], [f * 1.63, 0.3, 0.1], [f * 2.31, 0.16, 0.06]], k * (0.3 + 0.7 * r()), desde + (hasta - desde) * Math.pow(r(), 1.6), r); } };
  pon('hielo', 3, (sr, r) => { const d = nuevo(1.1, sr); fibras(d, sr, r, 70, (q) => 0.07 * q(), 1800, 9000, 0.6); modos(d, sr, [[620 + 160 * r(), 0.7, 0.06], [1480, 0.4, 0.05]], 1, 0, r); vidrio(d, sr, r, 30, 0.01, 0.85, 0.5); return acaba(d, sr, 0.8, 0.1); });
  pon('escarcha', 1, (sr, r) => { const d = nuevo(1.6, sr); fibras(d, sr, r, 240, (q) => 0.85 * Math.sqrt(q()), 3000, 9500, 0.3); vidrio(d, sr, r, 16, 0.2, 1.3, 0.16); return acaba(d, sr, 0.5, 0.2); });
  pon('gota', 5, (sr, r) => { const d = nuevo(0.5, sr), f = 620 + 900 * r(); tono(d, sr, 0, 0.3, (t) => f * (1 + 2.4 * Math.min(t, 0.05) / 0.05 * 0.35), (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.035), [1, 0.15]); if (r() < 0.6) tono(d, sr, 0.11, 0.2, (t) => f * 1.5 * (1 + 5 * t), (t) => 0.35 * Math.min(1, t / 0.002) * Math.exp(-t / 0.02)); return acaba(d, sr, 0.6, 0.1); });
  pon('cueva', 1, (sr, r) => [0, 1].map(() => { const d = filtra(ruido(13, sr, r), sr, 'banda', (t) => 125 + 35 * Math.sin(TAU * t / 11), 2.2); suma(d, filtra(ruido(13, sr, r), sr, 'banda', 410, 5), 0.25); return bucle(d, sr, 2, 0.6); }), 16000);

  /* ------------------------------------------------- dientes de león, topo, hallazgos */
  pon('estallido', 3, (sr, r) => { // un soplido blando y las semillas que se van volando
    const d = nuevo(1.3, sr); suma(d, forma(filtra(ruido(0.8, sr, r), sr, 'banda', (t) => 700 + 3800 * Math.exp(-t * 6), 0.7), sr, [[0, 0], [0.012, 1], [0.16, 0.35], [0.8, 0]]), 1); tono(d, sr, 0, 0.25, (t) => 210 * Math.exp(-t * 9) + 80, (t) => 0.8 * Math.min(1, t / 0.004) * Math.exp(-t / 0.05), [1, 0.3]); for (let i = 0; i < 26; i++) { const f = 2100 * Math.pow(2, (r() * 20 | 0) / 12); modos(d, sr, [[f, 0.1, 0.18], [f * 2.7, 0.04, 0.08]], 0.5, 0.05 + 1 * Math.pow(r(), 1.5), r); } return acaba(d, sr, 0.8, 0.15);
  });
  pon('topoCorre', 3, (sr, r) => { const d = nuevo(0.9, sr); for (let i = 0; i < 14; i++) { const t0 = 0.058 * i + 0.01 * r(), k = Math.sin(Math.PI * (i + 1) / 15), l = forma(filtra(ruido(0.07, sr, r), sr, 'banda', 480 + 500 * r(), 0.9), sr, [[0, 0], [0.012, 1], [0.07, 0]]); suma(d, l, k, t0 * sr | 0); tono(d, sr, t0, 0.05, () => 110 + 40 * r(), (t) => 0.5 * k * Math.exp(-t / 0.014)); } fibras(d, sr, r, 90, (q) => 0.9 * q(), 1200, 5000, 0.2); return acaba(d, sr, 0.65, 0.05); });
  const chillido = (d, sr, t0, l, a, b, k) => tono(d, sr, t0, l, (t) => mez(a, b, t / l) * (1 + 0.03 * Math.sin(t * 190)), (t) => k * Math.pow(Math.sin(Math.PI * Math.min(1, t / l)), 0.6), [1, 0.5, 0.3, 0.12]);
  pon('topoPillado', 2, (sr, r) => { const d = nuevo(0.6, sr), f = 900 + 120 * r(); tono(d, sr, 0, 0.12, (t) => 180 + 2200 * t, (t) => 0.8 * Math.min(1, t / 0.003) * Math.exp(-t / 0.03)); chillido(d, sr, 0.07, 0.13, f, f * 1.7, 0.6); chillido(d, sr, 0.24, 0.16, f * 1.3, f * 2, 0.6); return acaba(d, sr, 0.7, 0.03); });
  pon('topoEscapa', 2, (sr, r) => { const d = nuevo(0.7, sr), f = 1500 + 150 * r(); chillido(d, sr, 0, 0.12, f, f * 0.75, 0.5); chillido(d, sr, 0.15, 0.2, f * 0.85, f * 0.5, 0.5); fibras(d, sr, r, 70, (q) => 0.35 + 0.5 * q(), 600, 3000, 0.3); return acaba(d, sr, 0.6, 0.05); });

  /* ------------------------------------------------------------------ ambiente */
  const par = (f) => (sr, r, v) => [f(sr, r, v), f(sr, r, v)]; // dos canales distintos: suena ancho
  const racha = (r, s) => { const a = [r() * TAU, r() * TAU, r() * TAU]; return (t) => 0.5 + 0.28 * Math.sin(TAU * t / s + a[0]) + 0.16 * Math.sin(TAU * 2 * t / s + a[1]) + 0.1 * Math.sin(TAU * 5 * t / s + a[2]); };
  pon('viento', 1, par((sr, r) => { const s = 19, g = racha(r, 16), d = filtra(ruido(s, sr, r), sr, 'banda', (t) => 170 + 420 * g(t), 0.75); for (let i = 0; i < d.length; i++) d[i] *= 0.15 + 0.85 * g(i / sr); return bucle(d, sr, 3, 0.7); }), 16000);
  pon('hojas', 1, par((sr, r) => { const s = 15, g = racha(r, 12), d = filtra(filtra(ruido(s, sr, r), sr, 'alta', 1700), sr, 'baja', 5600); let lp = 0; for (let i = 0; i < d.length; i++) { lp += (r() - lp) * 0.012; d[i] *= Math.pow(g(i / sr), 2) * (0.4 + 6 * Math.abs(lp - 0.5)); } return bucle(d, sr, 3, 0.7); }), 22050);
  pon('agua', 1, par((sr, r) => { const d = nuevo(7, sr); suma(d, filtra(ruido(7, sr, r), sr, 'banda', 1500, 0.5), 0.09); for (let i = 0; i < 520; i++) { const f = 380 + 1700 * r() * r(), t0 = 6.9 * r(), a = 0.05 + 0.22 * r() * r(), l = 0.008 + 0.025 * r(); tono(d, sr, t0, l * 5, (t) => f * (1 + 5 * t), (t) => a * Math.min(1, t / 0.002) * Math.exp(-t / l)); } return bucle(d, sr, 1, 0.7); }), 22050);
  pon('cascada', 1, par((sr, r) => { const d = filtra(ruido(9, sr, r), sr, 'baja', 620, 0.6); suma(d, filtra(ruido(9, sr, r), sr, 'banda', 1800, 0.5), 0.14); return bucle(d, sr, 2, 0.6); }), 16000);
  pon('grillos', 1, par((sr, r) => { const s = 8, d = nuevo(s, sr); for (let c = 0; c < 3; c++) { const f = 3900 + 900 * r(), k = 0.25 + 0.5 * r(), n = 9 + c * 2, t1 = r() * 0.8; for (let i = 0; i < n; i++) { const t0 = (t1 + i * s / n) % s; for (let p = 0; p < 3; p++) if (t0 + p * 0.045 < s - 0.04) tono(d, sr, t0 + p * 0.045, 0.034, () => f, (t) => k * Math.sin(Math.PI * t / 0.034)); } } return acaba(d, sr, 0.5, 0.01); }), 22050);
  pon('chicharras', 1, par((sr, r) => { const s = 12, g = racha(r, 10), d = filtra(ruido(s, sr, r), sr, 'banda', 5200, 5), f = 170 + 20 * r(); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] *= (0.25 + 0.75 * g(t)) * Math.pow(0.5 + 0.5 * Math.sin(TAU * f * t), 3); } return bucle(d, sr, 2, 0.5); }), 22050);

  /* aves y bichos sueltos: silbo(d, sr, inicio, dura, frecuencia(0 a 1), fuerza) */
  const silbo = (d, sr, t0, l, f, k = 1, arm = [1, 0.12, 0.04]) => tono(d, sr, t0, l, (t) => f(t / l), (t) => k * Math.pow(Math.sin(Math.PI * Math.min(1, t / l)), 0.7), arm);
  pon('gorrion', 4, (sr, r) => { const d = nuevo(1, sr), n = 2 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const a = 4600 + 900 * r(), b = 3100 + 500 * r(); silbo(d, sr, i * 0.17 + 0.03 * r(), 0.07, (x) => mez(a, b, x) + 500 * Math.sin(x * 19), 0.6 + 0.4 * r()); } return acaba(d, sr, 0.6); }, 32000);
  pon('carbonero', 3, (sr, r) => { const d = nuevo(1.5, sr), a = 5200 + 500 * r(), b = a * 0.76, n = 3 + (r() * 2 | 0); for (let i = 0; i < n; i++) { silbo(d, sr, i * 0.29, 0.1, () => a, 0.8); silbo(d, sr, i * 0.29 + 0.13, 0.13, (x) => b * (1 - 0.03 * x), 1); } return acaba(d, sr, 0.55); }, 32000);
  pon('mirlo', 5, (sr, r) => { const d = nuevo(2.3, sr); let t = 0; for (let i = 0; i < 4 + (r() * 3 | 0); i++) { const a = 1700 + 900 * r(), b = a * (0.8 + 0.45 * r()), l = 0.12 + 0.18 * r(), w = 3 + 9 * r(); silbo(d, sr, t, l, (x) => mez(a, b, x * x) * (1 + 0.025 * Math.sin(x * TAU * w)), 0.9); t += l + 0.03 + 0.05 * r(); } for (let i = 0; i < 6; i++) { const a = 4200 + 2200 * r(); silbo(d, sr, t + i * 0.045, 0.035, (x) => a * (1 - 0.25 * x), 0.3); } return acaba(d, sr, 0.6, 0.05); }, 32000);
  pon('alondra', 3, (sr, r) => { const d = nuevo(3.2, sr); let t = 0; while (t < 2.8) { const a = 2700 + 2300 * r(), g = 0.75 + 0.55 * r(), l = 0.03 + 0.05 * r(), n = 2 + (r() * 6 | 0); for (let i = 0; i < n && t < 2.9; i++) { silbo(d, sr, t, l, (x) => a * mez(1, g, x), 0.45 + 0.5 * Math.sin(Math.PI * t / 3)); t += l + 0.018; } } return acaba(d, sr, 0.5, 0.1); }, 32000);
  pon('paloma', 3, (sr, r) => { const d = nuevo(2, sr), f = 455 + 50 * r(); for (const [t, l, m, k] of [[0, 0.26, 0.98, 0.6], [0.36, 0.6, 1.12, 1], [1.05, 0.3, 0.96, 0.7], [1.45, 0.3, 0.95, 0.55]]) silbo(d, sr, t, l, (x) => f * m * (1 + 0.05 * Math.sin(Math.PI * x)) * (1 + 0.006 * Math.sin(x * l * TAU * 24)), k, [1, 0.22, 0.05]); return acaba(d, sr, 0.6, 0.05); }, 22050);
  pon('cuco', 2, (sr, r) => { const d = nuevo(2.8, sr), f = 640 + 30 * r(); for (let i = 0; i < 2; i++) { silbo(d, sr, i * 1.35, 0.2, () => f, 0.9, [1, 0.1, 0.05]); silbo(d, sr, i * 1.35 + 0.36, 0.34, (x) => f * 0.8 * (1 - 0.015 * x), 1, [1, 0.12, 0.05]); } return acaba(d, sr, 0.6, 0.05); }, 22050);
  pon('carpintero', 2, (sr, r) => { const d = nuevo(1.1, sr), f = 700 + 200 * r(); let t = 0; for (let i = 0; i < 15; i++) { modos(d, sr, [[f, 1, 0.05], [f * 1.9, 0.6, 0.035], [f * 3.3, 0.3, 0.02]], (0.6 + 0.4 * Math.sin(i / 15 * 3)) * (1 - i / 22), t, r); t += 0.056 - i * 0.0012; } return acaba(d, sr, 0.6); }, 32000);
  pon('aguila', 2, (sr, r) => { const d = nuevo(1.3, sr), f = 2900 + 250 * r(); tono(d, sr, 0, 1.15, (t) => f * (1 - 0.42 * Math.pow(t / 1.15, 1.6)) * (1 + 0.05 * Math.min(1, t / 0.05)) * (1 + 0.012 * (r() - 0.5)), (t) => Math.min(1, t / 0.04) * Math.pow(1 - t / 1.15, 0.8), [1, 0.45, 0.25]); const n = filtra(ruido(1.1, sr, r), sr, 'banda', (t) => f * (1 - 0.35 * t), 5); suma(d, forma(n, sr, [[0, 0], [0.05, 1], [1.1, 0]]), 0.5); return acaba(d, sr, 0.5, 0.05); }, 32000);
  pon('abeja', 3, (sr, r) => { const s = 2.6, d = nuevo(s, sr), f = 205 + 40 * r(); tono(d, sr, 0, s, (t) => f * (1.05 - 0.05 * t) * (1 + 0.03 * Math.sin(t * 11) + 0.02 * Math.sin(t * 27)), (t) => Math.pow(Math.sin(Math.PI * t / s), 2), [0.6, 0.8, 0.5, 0.4, 0.3, 0.2, 0.12]); return acaba(d, sr, 0.45); }, 22050);
  pon('veleta', 3, (sr, r) => { const d = nuevo(1.1, sr); chirrido(d, sr, r, 0, 0.45, 210 + 60 * r(), 300, 0.4); chirrido(d, sr, r, 0.55, 0.4, 280, 190, 0.3); return acaba(filtra(d, sr, 'baja', 2600), sr, 0.4, 0.05); }, 22050);

  /* -------------------------------------------------------------- instrumentos
     v es la nota MIDI de cada muestra; las notas de en medio salen de la más cercana, un poco más rápida o lenta */
  const cada = (a, b, p) => { const l = []; for (let n = a; n <= b; n += p) l.push(n); return l; }, CAJON = [[104, 0.9, 5], [208, 0.8, 6], [396, 0.45, 7], [780, 0.25, 5]];
  const cuerpo = (d, sr, l) => { const s = Float32Array.from(d); for (const [f, k, q] of l) suma(d, filtra(Float32Array.from(s), sr, 'banda', f, q), k); return d; };
  pon('guitarra', cada(40, 80, 4), (sr, r, m) => { const d = cuerda(m, 2.8, sr, r, { brillo: 0.34, t60: mez(5, 1.9, (m - 40) / 40), pua: 0.21 }); cuerpo(d, sr, CAJON); filtra(d, sr, 'baja', 4200 + 30 * (m - 40), 0.6); fibras(d, sr, r, 3, () => 0, 900, 2200, 0.05); return acaba(d, sr, 0.8, 0.4); }, 32000);
  pon('contrabajo', cada(28, 52, 4), (sr, r, m) => { const d = cuerda(m, 1.9, sr, r, { brillo: 0.12, t60: 2.4, pua: 0.3 }); cuerpo(d, sr, [[98, 0.7, 3], [180, 0.6, 4], [420, 0.3, 4]]); filtra(d, sr, 'baja', 1500, 0.7); tono(d, sr, 0, 0.5, () => hz(m), (t) => 0.35 * Math.min(1, t / 0.006) * Math.exp(-t / 0.16), [1, 0.4]); return acaba(d, sr, 0.85, 0.3, 30); }, 32000);
  pon('kalimba', cada(60, 95, 5), (sr, r, m) => { const d = nuevo(1.9, sr), f = hz(m); modos(d, sr, [[f, 1, 1.7], [f * 2, 0.08, 0.9], [f * 5.42, 0.16, 0.22], [f * 8.9, 0.05, 0.09]]); modos(d, sr, [[230, 0.22, 0.09], [510, 0.12, 0.06]]); fibras(d, sr, r, 2, () => 0, 2000, 3500, 0.08); return acaba(d, sr, 0.8, 0.2); });
  pon('marimba', cada(48, 88, 5), (sr, r, m) => { const d = nuevo(1.3, sr), f = hz(m), l = mez(1.3, 0.45, (m - 48) / 40); modos(d, sr, [[f, 1, l], [f * 3.98, 0.24, l * 0.28], [f * 9.9, 0.08, 0.06]]); modos(d, sr, [[f * 0.5 + 180, 0.14, 0.03]]); return acaba(d, sr, 0.8, 0.1); });
  pon('campanas', cada(79, 103, 6), (sr, r, m) => { const d = nuevo(2.4, sr), f = hz(m); modos(d, sr, [[f, 1, 2.2], [f * 2.756, 0.3, 1.1], [f * 5.404, 0.12, 0.45], [f * 8.93, 0.05, 0.2]]); return acaba(d, sr, 0.7, 0.3); });
  pon('flauta', cada(60, 88, 4), (sr, r, m) => { // aire al entrar y un vibrato que llega tarde
    const s = 3, d = nuevo(s, sr), f = hz(m), vib = (t) => Math.min(1, Math.max(0, (t - 0.25) / 0.5)), k = mez(1, 0.5, (m - 60) / 28); tono(d, sr, 0, s, (t) => f * (1 - 0.012 * Math.exp(-t / 0.03)) * (1 + 0.0045 * vib(t) * Math.sin(TAU * 5.1 * t)), (t) => Math.min(1, t / 0.055) * (1 + 0.1 * vib(t) * Math.sin(TAU * 5.1 * t + 0.6)), [1, 0.42 * k, 0.2 * k, 0.07 * k, 0.03 * k]); const a = filtra(ruido(s, sr, r), sr, 'banda', f * 2, 1.6); suma(d, forma(a, sr, [[0, 0], [0.02, 1], [0.1, 0.35], [s, 0.3]]), 0.16); return acaba(d, sr, 0.7, 0.3);
  }, 32000);
  pon('silbido', cada(69, 93, 4), (sr, r, m) => { const s = 2.7, d = nuevo(s, sr), f = hz(m), vib = (t) => Math.min(1, Math.max(0, (t - 0.18) / 0.4)); tono(d, sr, 0, s, (t) => f * (1 - 0.04 * Math.exp(-t / 0.025)) * (1 + 0.007 * vib(t) * Math.sin(TAU * 5.6 * t)), (t) => Math.min(1, t / 0.04), [1, 0.05, 0.02]); suma(d, forma(filtra(ruido(s, sr, r), sr, 'banda', f, 3), sr, [[0, 0], [0.03, 1], [s, 0.8]]), 0.1); return acaba(d, sr, 0.65, 0.3); }, 32000);
  /** Varias sierras algo desafinadas entre sí, ya sin armónicos que se plieguen. */
  const sierras = (s, sr, r, f, cuantas, abre, corte) => { const d = nuevo(s, sr); for (let q = 0; q < cuantas; q++) { const w = f * Math.pow(2, abre * (q / (cuantas - 1) - 0.5) / 1200) / sr; let p = r(); const v = 4.5 + 1.5 * r(), fv = r() * TAU; for (let i = 0; i < d.length; i++) { const dw = w * (1 + 0.0022 * Math.sin(TAU * v * i / sr + fv)); p += dw; if (p > 1) p -= 1; let x = 2 * p - 1; if (p < dw) { const u = p / dw; x -= u + u - u * u - 1; } else if (p > 1 - dw) { const u = (p - 1) / dw; x -= u * u + u + u + 1; } d[i] += x; } } return filtra(filtra(d, sr, 'baja', corte, 0.6), sr, 'baja', corte * 1.7, 0.6); };
  pon('cuerdas', cada(43, 79, 6), (sr, r, m) => acaba(forma(sierras(4.4, sr, r, hz(m), 6, 26, 900 + hz(m) * 2.2), sr, [[0, 0], [0.4, 1], [4.4, 0.9]]), sr, 0.6, 0.5), 32000);
  pon('acordeon', cada(55, 85, 5), (sr, r, m) => { const f = hz(m), d = sierras(3.6, sr, r, f, 3, 17, 1500 + f * 2.5); cuerpo(d, sr, [[1050, 0.5, 2], [2300, 0.25, 2.5]]); return acaba(forma(d, sr, [[0, 0], [0.05, 1], [3.6, 0.85]]), sr, 0.6, 0.3); }, 32000);

  /* percusión de cocina: nada de batería */
  pon('semillas', 4, (sr, r, v) => { const l = v % 2 ? 0.07 : 0.12, d = nuevo(l, sr); suma(d, forma(filtra(ruido(l, sr, r), sr, 'alta', 5200), sr, [[0, 0], [l * 0.35, 1], [l, 0]]), 1); return acaba(d, sr, 0.5); });
  pon('bombo', 2, (sr, r) => { const d = nuevo(0.4, sr); tono(d, sr, 0, 0.38, (t) => 58 + 75 * Math.exp(-t * 38), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.085), [1, 0.25, 0.1]); suma(d, forma(filtra(ruido(0.05, sr, r), sr, 'baja', 1400), sr, [[0, 1], [0.05, 0]]), 0.3); return acaba(d, sr, 0.9, 0.05, 30); });
  pon('escobilla', 3, (sr, r) => { const d = nuevo(0.26, sr); suma(d, forma(filtra(ruido(0.24, sr, r), sr, 'banda', 2900, 0.5), sr, [[0, 0], [0.008, 1], [0.06, 0.35], [0.24, 0]]), 1); modos(d, sr, [[195, 0.35, 0.07], [330, 0.2, 0.05]]); return acaba(d, sr, 0.6); });
  pon('palmas', 3, (sr, r) => { const d = nuevo(0.24, sr); for (let i = 0; i < 4; i++) suma(d, forma(filtra(ruido(0.16, sr, r), sr, 'banda', 1150 + 500 * r(), 1.3), sr, [[0, 1], [0.02, 0.35], [0.16, 0]]), 0.6, (0.022 * r()) * sr | 0); return acaba(d, sr, 0.65); });
  pon('clave', 2, (sr, r, v) => { const d = nuevo(0.2, sr); modos(d, sr, MADERA(v ? 830 : 1110), 1); return acaba(d, sr, 0.6); });
  pon('brillo', 1, (sr, r) => { const d = nuevo(2.6, sr); for (let i = 0; i < 22; i++) { const f = 2600 * Math.pow(2, i / 14); modos(d, sr, [[f, 0.4, 0.9], [f * 1.52, 0.2, 0.5]], 0.3 + 0.03 * i, 0.028 * i + 0.012 * r(), r); } return acaba(d, sr, 0.5, 0.3); });
  /** Eco de campo abierto: la respuesta de la reverberación. */
  B.eco = (sr) => { const r = azar(99), s = 1.9, uno = () => { const d = ruido(s, sr, r); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (d[i] - lp) * mez(0.55, 0.12, Math.min(1, t / 1.2)); d[i] = lp * Math.pow(10, -3 * t / 1.7) * Math.min(1, t / 0.012); } return filtra(d, sr, 'alta', 220); }; return [uno(), uno()]; };
  return B;
}
if (typeof module !== 'undefined') module.exports = bancoDeSonidos(); else {
  const B = K.Banco = bancoDeSonidos();
  /** Lo fabrica todo en otro hilo, para que el juego no dé tirones. Si el navegador no deja, S.anda lo va haciendo a ratos. */
  B.enSegundoPlano = function () {
    try {
      const url = URL.createObjectURL(new Blob([`${bancoDeSonidos}; const B = bancoDeSonidos(); for (const q of B.lista) { const x = B.fabrica(q); postMessage([q.id, q.v, x], x.canales.map((c) => c.buffer)); } postMessage(null);`], { type: 'text/javascript' })), w = new Worker(url);
      B.hilo = true; w.onerror = () => { B.hilo = false; }; w.onmessage = (e) => { if (e.data) { const [id, v, x] = e.data; if (!B.hechos[id][v]) { B.hechos[id][v] = x; B.van++; } } else { B.hilo = false; w.terminate(); URL.revokeObjectURL(url); } };
    } catch (e) { B.hilo = false; }
  };
}
