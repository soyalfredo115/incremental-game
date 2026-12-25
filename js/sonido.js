/* SONIDO — la mesa de mezclas: qué suena, cuándo, desde dónde y a qué volumen. Los sonidos salen de sonido_banco.js y las
   canciones de sonido_musica.js; no hay archivos de audio ni nada de otros autores.
   Tres volúmenes: S.pon (efectos), S.ponMusica y S.ponAmbiente, de 0 a 1. El juego avisa llamando a S.mata(), S.compra()…;
   lo que se puede ver mirando el estado (pasos, motores, bichos, zona, panel abierto) lo mira S.anda por su cuenta.
   Todo se programa con A.currentTime. Para grabar en un OfflineAudioContext: S.prepara() antes de empezar. */
'use strict';
(function () {
  const U = K.U, B = K.Banco, Z = K.Musica, S = K.Sonido = { volumen: 0.7, musica: 0.5, ambiente: 0.6 }, az = Math.random, lim = U.lim;
  let A = null, efectos, natura, canta, tapa, baja, eco, grupos = {}, tono = Z.escala('menu'), calla = 9, paso = 0, voces = 0; const ultimo = {}, bucles = {};

  /* ------------------------------------------------------------------ montaje */
  const curva = (v, justo) => Math.pow(v / justo, 1.6), gana = (v, a) => { const g = A.createGain(); g.gain.value = v; g.connect(a); return g; };
  function monta() {
    const T = window.AudioContext || window.webkitAudioContext; if (!T) return false; A = new T({ latencyHint: 'interactive' });
    const tope = A.createDynamicsCompressor(); tope.threshold.value = -7; tope.knee.value = 5; tope.ratio.value = 14; tope.attack.value = 0.002; tope.release.value = 0.16; tope.connect(gana(0.9, A.destination));
    efectos = gana(1, tope); natura = gana(1, tope); canta = gana(1, tope); baja = gana(1, canta); tapa = A.createBiquadFilter(); tapa.type = 'lowpass'; tapa.frequency.value = 18000; const claro = A.createBiquadFilter(); claro.type = 'highshelf'; claro.frequency.value = 2600; claro.gain.value = 3.5; tapa.connect(claro).connect(baja);
    // la reverberación: una para lo que pasa en el campo y otra para la música, con la misma respuesta. En equipos flojos, ninguna
    if (!(K.Rend && K.Rend.ahora && K.Rend.ahora() === 'minima')) { const sr = A.sampleRate, d = B.eco(sr), b = A.createBuffer(2, d[0].length, sr); d.forEach((c, i) => b.getChannelData(i).set(c)); const sala = (a, v) => { const c = A.createConvolver(); c.buffer = b; c.connect(gana(v, a)); return c; }; eco = { campo: sala(efectos, 0.9), musica: sala(tapa, 0.8) }; }
    grupos = {}; for (const [g, v, e] of [['canto', 1, 0.42], ['fondo', 0.8, 0.32], ['bajo', 0.85, 0.03], ['ritmo', 0.9, 0.1]]) { grupos[g] = gana(v, tapa); if (eco) grupos[g].connect(gana(e, eco.musica)); }
    S.pon(S.volumen); S.ponMusica(S.musica); S.ponAmbiente(S.ambiente); return true;
  }
  /** Solo se puede arrancar desde un clic o una tecla. Si ya estaba en marcha, lo despierta. */
  S.arranca = function () { if (!A && !monta()) return; despierta(); };
  function despierta() { if (!A || document.hidden || A.state === 'running' || !A.resume) return; try { const p = A.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* todavía no deja: se probará en el próximo toque */ } }
  /** Fabrica ya todo lo que falte, sin esperar. Para grabar y para las pruebas. */
  S.prepara = () => { while (!B.adelanta(1e9)); };
  // al salir de la aplicación o bloquear el teléfono, silencio; al volver sigue, y en iPhone hace falta además un toque
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) { if (A.suspend && A.state === 'running') A.suspend().catch(() => {}); } else despierta(); });
  addEventListener('pagehide', () => { if (A && A.suspend && A.state === 'running') A.suspend().catch(() => {}); }); addEventListener('pageshow', despierta);
  for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, () => S.arranca(), { capture: true, passive: true });
  const sube = (g, v, s = 0.03) => g.gain.setTargetAtTime(v, A.currentTime, s);
  S.pon = (v) => { S.volumen = v; if (A) sube(efectos, 0.85 * curva(v, 0.7)); };
  S.ponMusica = (v) => { S.musica = v; if (A) sube(canta, 0.62 * curva(v, 0.5)); };
  S.ponAmbiente = (v) => { S.ambiente = v; if (A) sube(natura, 0.6 * curva(v, 0.6)); };

  /* -------------------------------------------------------------------- tocar */
  /** El trozo de sonido listo para usar, o null si aún se está fabricando. */
  function trozo(id, v) { const h = B.hechos[id], q = h && h[v]; if (!q) return null; if (!q.b) { q.b = A.createBuffer(q.canales.length, q.canales[0].length, q.sr); q.canales.forEach((c, i) => q.b.getChannelData(i).set(c)); q.canales = null; } return q.b; }
  const cualquiera = (id) => { const l = Object.keys(B.hechos[id]); if (l.length < 2) return l[0]; let v; do v = l[az() * l.length | 0]; while (v === ultimo[id]); return ultimo[id] = v; };
  const ancho = (p, a) => { if (!A.createStereoPanner) return a; const n = A.createStereoPanner(); n.pan.value = lim(p, -1, 1); n.connect(a); return n; };
  /** Suena una vez. v: fuerza; tono: velocidad (2 = una octava más); p: izquierda o derecha; en: dentro de cuántos segundos; eco: 0 a 1; sale: por qué volumen. */
  function toca(id, { v = 1, tono: k = 1, p = 0, en = 0, eco: e = 0, cual, sale = efectos } = {}) {
    if (!A || v < 0.004 || voces > 44) return null; const b = trozo(id, cual ?? cualquiera(id)); if (!b) return null; const s = A.createBufferSource(), g = A.createGain(), t = A.currentTime + en; s.buffer = b; s.playbackRate.value = k; g.gain.value = v; s.connect(g); g.connect(p ? ancho(p, sale) : sale); if (e && eco) g.connect(gana(e, eco.campo)); voces++; s.onended = () => { voces--; g.disconnect(); }; s.start(t); return s;
  }
  /** Un sonido como mucho cada `s` segundos. */
  const cada = (id, s) => { const t = A ? A.currentTime : 0; if (ultimo['·' + id] !== undefined && t - ultimo['·' + id] < s) return false; ultimo['·' + id] = t; return true; };
  const vario = (a = 0.06) => 1 + (az() - 0.5) * 2 * a;
  /** Cómo llega algo que suena en (x, z): [fuerza, lado]. */
  function sitio(x, z, alcance = 8) { const J = K.Jugador, dx = x - J.x, dz = z - J.z, d = Math.hypot(dx, dz), c = dx * Math.cos(J.giro) - dz * Math.sin(J.giro); return [1 / (1 + Math.pow(d / alcance, 2)), d < 0.6 ? 0 : 0.75 * c / d * Math.min(1, d / 3)]; }
  /** Nota de instrumento, con nombre MIDI. d: segundos; a: a dónde va. */
  function nota(ins, n, { t = A.currentTime, d = 1, v = 0.4, a = efectos, p = 0, e = 0 } = {}) {
    const h = B.hechos[ins]; let m = null, md = 99; for (const k in h) { const q = Math.abs(k - n); if (q < md) { md = q; m = +k; } } const percute = Z.fuerza[ins] !== undefined && m !== null && m < 20; const b = m === null ? null : trozo(ins, percute ? (ins === 'clave' ? n : cualquiera(ins)) : m); if (!b) return;
    const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; if (!percute) s.playbackRate.value = Math.pow(2, (n - m) / 12); g.gain.setValueAtTime(v, t); if (!percute) { const fin = t + (Z.sostiene[ins] ? d : d * 1.25 + 0.5); g.gain.setTargetAtTime(0, fin, Z.sostiene[ins] ? 0.07 : 0.16); } s.connect(g); g.connect(p ? ancho(p, a) : a); if (e && eco) g.connect(gana(e, eco.campo)); s.onended = () => g.disconnect(); s.start(t); if (!percute) s.stop(t + (Z.sostiene[ins] ? d : d * 1.25 + 0.5) + 1);
  }
  /** Toca una partitura entera desde t0 (tools/sonido/exporta.js la usa para sacar las canciones a un archivo). */
  S.partitura = (l, t0) => { for (const n of l) nota(n.ins, n.n, { t: t0 + n.t, d: n.d, v: n.v, p: n.p * 1.5, a: grupos[n.g] }); };
  S.toca = toca;
  const alegre = (i) => { const e = tono.notas, n = e.length; return tono.base + 12 * Math.floor(i / n) + e[(i % n + n) % n]; };

  /* ----------------------------------------------------------- lo que avisa el juego */
  /** Sale hierba. n: cuántas matas de una vez. El «pop» sube por la escala de la canción mientras no se pare. */
  S.mata = function (n = 4) {
    if (!A) return; const id = K.Jugador.def.id, seguido = id === 'cortacesped' || id === 'aspiradora', mucho = Math.min(1, Math.log2(1 + n) / 9); calla = 0; hierba = Math.min(1, hierba + 0.25 + mucho * 0.5); if (seguido && !cada('mata', 0.09)) return; const i = paso < 11 ? paso : 8 + [0, 1, 2, 1][(paso - 11) % 4]; paso++;
    toca('mata', { v: seguido ? 0.22 : 0.62 + 0.3 * mucho, tono: vario(0.09) * (1.06 - 0.22 * mucho), p: (az() - 0.5) * 0.3 }); if (n > 12 && !seguido) toca('mata', { v: 0.4, tono: 0.8 * vario(), p: (az() - 0.5) * 0.6, en: 0.03 });
    const k = Math.pow(2, (alegre(i) - 72) / 12); toca('pop', { v: seguido ? 0.1 : 0.3, tono: k, eco: 0.12 }); if (n >= 40 && !seguido) for (const j of [2, 4]) toca('pop', { v: 0.18, tono: Math.pow(2, (alegre(i + j) - 72) / 12), en: j * 0.022, eco: 0.15 });
  };
  S.resiste = () => { if (A) toca('resiste', { v: 0.6, tono: vario(0.1) }); };
  S.golpe = (id) => { if (!A) return; if (id === 'guadana') toca('guadana', { v: 0.72, tono: vario(), p: 0.15 }); else if (id === 'rastrillo') toca('rastrillo', { v: 0.6, tono: vario() }); else if (id === 'petardos') toca('lanza', { v: 0.75, tono: vario(), eco: 0.15 }); else if (id === 'mano') toca('papel', { v: 0.14, tono: vario(0.15), cual: 0 }); };
  S.bum = (x, z) => { if (!A) return; const [k, p] = x === undefined ? [1, 0] : sitio(x, z, 22); toca('bum', { v: 0.95 * k, tono: vario(0.08), p, eco: 0.4 }); agacha(0.55, 0.5); };
  /** Una venta. Sin sitio es la del jugador; con {x, z}, la de un bicho a lo lejos. */
  S.moneda = function (q) {
    if (!A) return; if (q) { const [k, p] = sitio(q.x, q.z, 7); if (cada('monedaLejos', 0.12)) { toca('moneda', { v: 0.4 * k, tono: vario(), p, eco: 0.1 }); toca('moneda', { v: 0.3 * k, tono: 1.2 * vario(), p, en: 0.07 }); } return; }
    vende = 0.25; if (!cada('moneda', 0.062)) return; const i = Math.min(14, venta++); toca('moneda', { v: 0.34, tono: Math.pow(2, (alegre(i) - tono.base) / 12) * 0.72 * vario(0.012), p: (az() - 0.5) * 0.5 }); if (i % 3 === 0) toca('tolva', { v: 0.3, tono: vario(0.15) });
  };
  let compras = 0;
  S.compra = () => { if (!A) return; compras = cada('racha', 4) ? 0 : compras + 1; ultimo['·racha'] = A.currentTime; const i = Math.min(8, compras); toca('tic', { v: 0.4 }); toca('moneda', { v: 0.22 }); [0, 2, 4].forEach((j, n) => nota('kalimba', alegre(i + j) + 12, { t: A.currentTime + n * 0.065, v: 0.42, d: 1.2, e: 0.25 })); };
  S.coge = () => { if (A) toca('coge', { v: 0.55, tono: vario() }); };
  S.niega = () => { if (A) toca('niega', { v: 0.5 }); };
  S.lleno = () => { if (A) toca('lleno', { v: 0.7 }); };

  /** Fanfarria con la tónica de la canción que suena. larga: la de vaciar un campo. */
  function fanfarria(larga, en = 0) {
    const t = A.currentTime + en, T = tono.base + (tono.menor ? 3 : 0), q = larga ? [0, 4, 7, 12, 7, 12, 16, 19, 24] : [0, 4, 7, 12], r = larga ? 0.095 : 0.075; q.forEach((n, i) => { nota('guitarra', T + n, { t: t + i * r, d: 1.2, v: 0.36, e: 0.25, p: -0.2 }); nota('marimba', T + 12 + n, { t: t + i * r, d: 1, v: 0.3, e: 0.2, p: 0.2 }); if (i % 2 === 0 || !larga) nota('campanas', T + 24 + n, { t: t + i * r, d: 2, v: 0.16, e: 0.4 }); });
    const f = t + q.length * r; for (const n of [0, 7, 12, 16, 19]) nota('acordeon', T + n, { t: f - r, d: larga ? 1.5 : 0.5, v: larga ? 0.12 : 0.07, e: 0.3 }); nota('contrabajo', T - 24, { t: f - r, d: 1.6, v: 0.6 }); if (larga) { toca('bombo', { v: 0.8, en: en + q.length * r - r, eco: 0.3 }); toca('brillo', { v: 0.32, en: en + q.length * r - r, eco: 0.4 }); toca('palmas', { v: 0.4, en: en + (q.length + 1) * r, eco: 0.3 }); toca('palmas', { v: 0.45, en: en + (q.length + 3) * r, eco: 0.3 }); } agacha(larga ? 0.25 : 0.5, larga ? 2.4 : 0.9);
  }
  const FIESTAS = {
    campo: () => fanfarria(true), logro: () => { [0, 4, 7, 12].forEach((n, i) => nota('campanas', tono.base + 24 + n, { t: A.currentTime + i * 0.09, d: 2, v: 0.2, e: 0.5 })); agacha(0.6, 1); },
    puerta: () => { toca('puerta', { v: 0.9, eco: 0.3 }); fanfarria(false, 1.45); }, embudo: () => { toca('madera', { v: 0.8, eco: 0.2 }); fanfarria(false, 0.45); }, util: () => { toca('caja', { v: 0.6 }); toca('coge', { v: 0.6, en: 0.2 }); fanfarria(false, 0.35); },
    llave: () => { toca('llave', { v: 0.7, eco: 0.3 }); toca('brillo', { v: 0.35, eco: 0.4 }); fanfarria(false, 0.25); }, cofre: () => { toca('madera', { v: 0.7, tono: 1.25 }); toca('tesoro', { v: 0.7, en: 0.3, eco: 0.2 }); }, fuente: () => { toca('chapuzon', { v: 0.6, eco: 0.25 }); toca('brillo', { v: 0.3, en: 0.25, tono: 0.8, eco: 0.4 }); agacha(0.6, 1); },
    oro: () => { toca('mata', { v: 0.5 }); toca('brillo', { v: 0.26, tono: 1.3, eco: 0.3 }); for (let i = 0; i < 4; i++) toca('moneda', { v: 0.3, tono: 1 + i * 0.12, en: 0.05 * i }); }, repara: () => { toca('taller', { v: 0.75, eco: 0.15 }); agacha(0.5, 1.6); }, temporada: () => { toca('crece', { v: 0.8, eco: 0.3 }); fanfarria(true, 1.6); },
  };
  /** Algo que celebrar. que: campo, puerta, embudo, util, llave, cofre, fuente, oro, repara, temporada o logro. */
  S.fiesta = (que) => { if (A) (FIESTAS[que] || (() => fanfarria(false)))(); };
  /** Diente de león que estalla; `cadena`: el número que hace en la reacción (1, 2, 3…). Cada uno suena más agudo. */
  S.estallido = (cadena = 1, x, z) => { if (!A) return; const [k, p] = x === undefined ? [1, 0] : sitio(x, z, 14), i = Math.min(12, cadena - 1); toca('estallido', { v: 0.75 * k, tono: 0.92 + i * 0.045, p, eco: 0.35 }); nota('kalimba', alegre(i) + 12, { v: 0.4 * k, d: 1.4, e: 0.35, p }); if (cadena > 1) nota('campanas', alegre(i) + 24, { t: A.currentTime + 0.05, v: 0.12 * k, d: 1.5, e: 0.4, p }); };
  /** El topo: 'corre', 'pillado' o 'escapa'. Mientras corre se puede llamar en cada fotograma. */
  S.topo = (que, x, z) => { if (!A) return; const [k, p] = x === undefined ? [1, 0] : sitio(x, z, 7); if (que === 'corre') { if (cada('topo', 0.8)) toca('topoCorre', { v: 0.6 * k, tono: vario(0.1), p }); } else if (que === 'pillado') { toca('topoPillado', { v: 0.6 }); toca('mata', { v: 0.6 }); fanfarria(false, 0.35); } else toca('topoEscapa', { v: 0.55 * k, p, eco: 0.1 }); };
  /** Figurita encontrada. */
  S.hallazgo = () => { if (!A) return; toca('brillo', { v: 0.36, eco: 0.4 }); [0, 2, 4, 7, 9].forEach((j, i) => nota('kalimba', alegre(j) + 12, { t: A.currentTime + 0.05 + i * 0.1, d: 1.6, v: 0.4, e: 0.4 })); agacha(0.45, 1.4); };
  /** Mata gigante: 'tiron' (k: cuánto ha salido ya, de 0 a 1; cada vez más agudo) y 'sale'. */
  S.gigante = (que, n, x, z) => { if (!A) return; const [k, p] = sitio(x, z, 10); if (que === 'tiron') { toca('raiz', { v: 0.8 * k, tono: 0.78 + 0.5 * n, p, eco: 0.15 }); toca('mata', { v: 0.45 * k, tono: 0.6 + 0.35 * n, p }); return; } toca('desgarro', { v: 0.95 * k, p, eco: 0.35 }); toca('tesoro', { v: 0.7, en: 0.35, eco: 0.3 }); fanfarria(true, 0.3); agacha(0.5, 1.5); };
  /** Lo de cada estación. cual: sol, remolino o hielo; que: sale, paga, siega, va o rompe; n: el número de la cadena. */
  S.clima = (cual, que, x, z, n = 1) => { if (!A) return; const [k, p] = sitio(x, z, 10);
    if (cual === 'sol') { if (que === 'sale') { toca('brillo', { v: 0.4 * k, tono: 0.8, p, eco: 0.5 }); [0, 2, 4].forEach((j, i) => nota('campanas', alegre(j) + 12, { t: A.currentTime + i * 0.16, d: 2.4, v: 0.14, e: 0.5 })); } else if (que === 'paga' && cada('solpaga', 0.09)) toca('moneda', { v: 0.32 * k, tono: 1.2 + az() * 0.25, p }); }
    else if (cual === 'remolino') { if (que === 'siega' && cada('remomata', 0.22)) toca('mata', { v: 0.4 * k, tono: vario(0.12), p }); } // el aire que gira lo pone campo()
    else if (que === 'sale') toca('escarcha', { v: 0.45 * k, p, eco: 0.3 });
    else if (que === 'rompe') { toca('hielo', { v: 0.75 * k, tono: 0.9 + n * 0.06, p, eco: 0.3 }); nota('campanas', alegre(n) + 24, { v: 0.16 * k, d: 1.2, e: 0.4, p }); } };
  let fija = -1; const estacion = () => (fija >= 0 ? fija : K.Eco.vuelta ? K.Eco.vuelta() % 4 : 0);
  /** 0 a 3: primavera, verano, otoño, invierno. Si no se llama, se saca de K.Eco.vuelta(). */
  S.estacion = (n) => { fija = n % 4; };

  /* --------------------------------------------------------- sonidos que no paran */
  /** Pone el bucle `id` a esa fuerza, tono y lado; lo enciende y lo apaga solo. */
  function bucle(id, v, k = 1, p = 0, sale = efectos, s = 0.08) {
    let q = bucles[id]; if (!q) { if (v < 0.005) return; const b = trozo(id, 0); if (!b) return; q = bucles[id] = { s: A.createBufferSource(), g: A.createGain(), p: A.createStereoPanner ? A.createStereoPanner() : null, nada: 0 }; q.s.buffer = b; q.s.loop = true; q.s.playbackRate.value = k; q.g.gain.value = 0; q.s.connect(q.g); if (q.p) { q.g.connect(q.p); q.p.connect(sale); } else q.g.connect(sale); q.s.start(A.currentTime, az() * b.duration); }
    const t = A.currentTime; if (v < 0.005) { if (!q.nada) q.nada = t; else if (t - q.nada > 2 + s * 5) { q.s.stop(); q.s.disconnect(); (q.p || q.g).disconnect(); delete bucles[id]; return; } } else q.nada = 0;
    if (Math.abs(v - (q.v ?? -1)) > 0.004) { q.g.gain.setTargetAtTime(v, t, s); q.v = v; } if (Math.abs(k - (q.k ?? -1)) > 0.004) { q.s.playbackRate.setTargetAtTime(k, t, 0.12); q.k = k; } if (q.p && Math.abs(p - (q.l ?? 0)) > 0.02) { q.p.pan.setTargetAtTime(lim(p, -1, 1), t, 0.1); q.l = p; }
  }

  let hierba = 0, vende = 0, venta = 0, vendia = false, andado = 0, aire = 0, util = null, panel = false, jugaba = false, mira = 0, trino = 3, charla = 6;
  function maquinas(dt, viva) {
    const J = K.Jugador, id = J.def.id, si = J.usando ? 1 : 0, cor = viva && id === 'cortacesped', asp = viva && id === 'aspiradora'; hierba = Math.max(0, hierba - dt * 3.2); vende = Math.max(0, vende - dt);
    bucle('cortacesped', cor ? 0.26 + 0.2 * si : 0, 0.72 + 0.4 * si + Math.min(0.2, J.vel * 0.02) - 0.1 * hierba * si, 0, efectos, 0.1); bucle('aspiradora', asp ? 0.1 + 0.26 * si : 0, 0.62 + 0.42 * si + 0.06 * hierba, 0, efectos, 0.1); bucle('siega', (cor || asp) && si ? 0.42 * hierba : 0, cor ? 0.95 : 1.2, 0, efectos, 0.05);
    if (vende > 0) vendia = true; else if (vendia) { vendia = false; if (venta > 3) { toca('caja', { v: 0.5, eco: 0.12 }); nota('kalimba', alegre(5) + 12, { v: 0.35, d: 1, e: 0.2 }); nota('kalimba', alegre(7) + 12, { t: A.currentTime + 0.08, v: 0.35, d: 1.4, e: 0.2 }); } venta = 0; }
  }
  function piernas(dt) {
    const J = K.Jugador; if (J.y > 0.02) { if (!aire) toca('paso', { v: 0.3, tono: 1.25 }); aire += dt; } else { if (aire > 0.12) toca('cae', { v: Math.min(0.55, 0.2 + aire * 0.4), tono: vario() }); aire = 0; andado += J.vel * dt; const zancada = 1.25 + J.vel * 0.1; if (J.vel < 0.4) andado = Math.min(andado, zancada * 0.6); else if (andado > zancada) { andado = 0; const r = K.Mapa.regionEn(J.x, J.z), pasto = !r || (!['patio', 'cantera', 'cueva'].includes(r.id)); mirado = !mirado; toca('paso', { v: 0.2 + 0.05 * az(), tono: vario(0.09), p: mirado ? 0.12 : -0.12, cual: (pasto ? 0 : 4) + (az() * 4 | 0) }); } }
  }
  let mirado = false;
  /** Los bichos cercanos: un bucle por oficio, con la suma de los que haya. */
  function bichos(viva) {
    const J = K.Jugador, o = { segador: [0, 0], recogedor: [0, 0], cargador: [0, 0] }; let cerca = null, md = 13; if (viva) for (const r of K.Robots.lista) { if (!r.bien) continue; const d = Math.hypot(r.x - J.x, r.z - J.z); if (d > 24) continue; const [k, p] = sitio(r.x, r.z, 4.5), v = k * (1 - d / 24) * (r.trabaja > 0 || r.vel > 0.2 ? 1 : 0.25), q = o[r.tipo]; q[0] += v; q[1] += v * p; if (d < md) { md = d; cerca = r; } }
    for (const [t, id, v] of [['segador', 'rSegador', 0.34], ['recogedor', 'rRecogedor', 0.26], ['cargador', 'rCargador', 0.3]]) { const [a, l] = o[t]; bucle(id, v * Math.min(1.3, a), 1, a > 0.001 ? l / a : 0, efectos, 0.12); } return cerca;
  }

  /* ----------------------------------------------------------------- ambiente
     de cada zona: fuerza de cada fondo, qué animales se oyen y cada cuántos segundos */
  const ZONAS = {
    cueva: { cueva: 0.5, cascada: 0.05, aves: ['gota'], cada: [0.7, 3.2] },
    patio: { viento: 0.3, hojas: 0.16, aves: ['gorrion', 'gorrion', 'paloma', 'veleta'], cada: [2.5, 8] }, jardin: { viento: 0.16, hojas: 0.28, aves: ['gorrion', 'carbonero', 'abeja', 'mirlo'], cada: [2, 6] }, huerto: { viento: 0.2, hojas: 0.36, aves: ['carbonero', 'mirlo', 'abeja', 'paloma', 'gorrion'], cada: [2, 6] },
    claro: { viento: 0.2, hojas: 0.5, grillos: 0.1, aves: ['cuco', 'mirlo', 'carpintero', 'carbonero', 'mirlo'], cada: [2.5, 7] }, cantera: { viento: 0.55, chicharras: 0.2, cascada: 0.14, aves: ['aguila', 'gorrion', 'aguila'], cada: [7, 18] }, pradera: { viento: 0.6, hojas: 0.12, grillos: 0.16, cascada: 0.1, aves: ['alondra', 'alondra', 'aguila', 'abeja', 'gorrion'], cada: [3, 9] }, laberinto: { viento: 0.34, hojas: 0.42, aves: ['mirlo', 'cuco', 'paloma'], cada: [6, 15] },
  }, CALMA = [{}, { chicharras: 0.14, viento: 0.7 }, { viento: 1.4, hojas: 1.6, aves: 2 }, { viento: 1.6, hojas: 0.25, grillos: 0, chicharras: 0, aves: 3.5 }], VOZ = { abeja: 0.3, aguila: 0.26, alondra: 0.2, veleta: 0.2, carpintero: 0.4, paloma: 0.32, cuco: 0.3 };
  let zona = 'patio';
  function campo(dt, viva) {
    const J = K.Jugador, r = K.Mapa.regionEn(J.x, J.z), e = estacion(), c = CALMA[e]; if (r && ZONAS[r.id]) zona = r.id; const q = ZONAS[zona], m = viva ? 1 : 0.6; for (const id of ['viento', 'hojas', 'grillos', 'chicharras', 'cascada', 'cueva']) { let v = q[id] || 0; if (id === 'chicharras') v = e === 3 || e === 2 ? 0 : Math.max(v, c.chicharras || 0); else if (c[id] !== undefined) v *= c[id]; bucle(id, v * m, 1, 0, natura, 1.4); }
    let a = 0, l = 0; for (const f of K.Cosas.FUENTES || []) if (!(f.espera > 0)) { const d = Math.hypot(f.x - J.x, f.z - J.z); if (d < 26) { const [k, p] = sitio(f.x, f.z, 4); if (k > a) { a = k; l = p; } } } bucle('agua', viva ? 0.55 * a : 0, 1, l, natura, 0.2);
    const w = K.Clima && K.Clima.remolino; if (w && w.vivo && viva) { const [k, p] = sitio(w.x, w.z, 6); bucle('remolino', 0.5 * k, 0.9 + 0.25 * k, p, efectos, 0.25); } else bucle('remolino', 0, 0.8, 0, efectos, 0.4);
    // el molino más cercano: suena según lo deprisa que giren las aspas, y se va parando con ellas
    let giro = 0, fm = 0, lm = 0; for (const f of K.Cosas.EMBUDOS) if (f.abierto && f.rueda > 0.1 && Math.hypot(f.x - J.x, f.z - J.z) < 30) { const [k, p] = sitio(f.x, f.z, 6); if (k > fm) { fm = k; lm = p; giro = f.rueda; } } bucle('molino', viva ? fm * Math.min(0.38, 0.03 + giro * 0.05) : 0, lim(giro * 0.21, 0.35, 1.7), lm, efectos, 0.15);
  }
  function aves(dt) { trino -= dt; if (trino > 0) return; const q = ZONAS[zona], e = estacion(); trino = (q.cada[0] + az() * (q.cada[1] - q.cada[0])) * (CALMA[e].aves || 1); const id = q.aves[az() * q.aves.length | 0]; if (id === 'gota') { toca('gota', { v: 0.12 + 0.22 * az(), tono: vario(0.2), p: az() * 1.6 - 0.8, eco: 1, sale: natura }); return; } if (id === 'abeja' && e > 1) return; const lejos = 0.35 + 0.65 * az(); toca(id, { v: (VOZ[id] || 0.26) * lejos, tono: vario(0.05), p: az() * 1.6 - 0.8, eco: 0.55 * (1.2 - lejos), sale: natura }); }

  /* ------------------------------------------------------------------- música */
  let suena = null, viejas = [], pasadas = {}, espera = 1.2, otra = 0, animo = 0.4;
  /** Baja la música un momento, para que se oiga lo importante. */
  function agacha(k, s) { const t = A.currentTime; baja.gain.cancelScheduledValues(t); baja.gain.setTargetAtTime(k, t, 0.05); baja.gain.setTargetAtTime(1, t + s, 0.5); }
  const corta = (s) => { const q = suena; if (!q) return; for (const g of Object.values(q.g)) { g.gain.setTargetAtTime(0, A.currentTime, s / 3); viejas.push([A.currentTime + s * 2 + 4, g]); } suena = null; };
  function pide() { if (!K.UI.empezado && !K.jugando) return 'menu'; return Z.canciones[zona] ? zona : 'patio'; }
  function musica(dt) {
    while (viejas.length && viejas[0][0] < A.currentTime) viejas.shift()[1].disconnect();
    if (!(S.musica > 0)) { if (suena) corta(0.5); return; } if (!B.listo()) return; const quiere = pide();
    // al cambiar de zona se espera un poco, por si solo se está de paso, y entonces se funde
    if (suena && suena.id !== quiere) { otra += dt; if (otra > (suena.id === 'menu' ? 0.2 : 5)) { corta(2.4); espera = 2; otra = 0; } } else otra = 0;
    if (!suena) { espera -= dt; if (espera > 0) return; pasadas[quiere] = (pasadas[quiere] ?? -1) + 1; const c = Z.arma(quiere, pasadas[quiere], estacion()), g = {}; for (const k in grupos) g[k] = gana(1, grupos[k]); suena = { id: quiere, c, i: 0, t0: A.currentTime + 0.15, g }; tono = Z.escala(quiere); }
    const t = A.currentTime, q = suena; while (q.i < q.c.notas.length && q.t0 + q.c.notas[q.i].t < t + 0.35) { const n = q.c.notas[q.i++], cuando = q.t0 + n.t; if (cuando > t - 0.05) nota(n.ins, n.n, { t: Math.max(t, cuando), d: n.d, v: n.v, p: n.p * 1.5, a: q.g[n.g] }); }
    if (t > q.t0 + q.c.dura) { corta(0.3); espera = 12 + az() * 14; }
    // cuanto más se trabaja, más se oye el ritmo
    animo = U.mez(animo, calla < 2 || vende > 0 || !K.jugando ? 1 : 0.35, 1 - Math.exp(-dt / 1.5)); if (Math.abs(animo - (musica.v ?? 0)) > 0.02) { musica.v = animo; sube(grupos.ritmo, 0.9 * animo, 0.2); sube(grupos.bajo, 0.5 + 0.35 * animo, 0.2); }
  }

  /** Cada fotograma. viva: se está jugando, sin panel ni pausa. */
  S.anda = function (dt, viva) {
    if (!B.listo() && !B.hilo && (A || !B.pedido)) { if (!B.pedido && !/[?&]prueba=1/.test(location.search)) { B.pedido = true; B.enSegundoPlano(); } if (!B.hilo) B.adelanta(4); } calla += dt; if (calla > 1.1) paso = 0; if (!A) return; if (A.state !== 'running' && !(window.OfflineAudioContext && A instanceof OfflineAudioContext)) return;
    const J = K.Jugador; if (viva) { piernas(dt); if (util && util !== J.def.id) toca('coge', { v: 0.4, tono: vario() }); util = J.def.id; aves(dt); } else if (!K.jugando) aves(dt);
    if (K.UI.panel !== panel) { panel = K.UI.panel; toca('papel', { v: 0.4, cual: panel ? 0 : 1 }); } if (K.jugando !== jugaba) { jugaba = K.jugando; toca('papel', { v: 0.35, cual: jugaba ? 1 : 0 }); tapa.frequency.setTargetAtTime(jugaba || !K.UI.empezado ? 18000 : 900, A.currentTime, 0.12); }
    maquinas(dt, viva); musica(dt); mira -= dt; if (mira > 0) return; mira = 0.1; campo(0.1, viva); const b = bichos(viva); charla -= 0.1; if (b && charla < 0) { charla = 5 + az() * 9; const [k, p] = sitio(b.x, b.z, 6); toca('robot', { v: 0.3 * k, tono: { segador: 1, recogedor: 0.75, cargador: 1.25 }[b.tipo] * vario(), p, eco: 0.1 }); }
  };

  // botones del menú y del panel: un golpecito de madera. Las compras ya suenan por su cuenta
  const boton = (e) => { const b = e.target.closest && e.target.closest('button, select, input'); return b && !b.disabled && !b.closest('#tactil, #cinto') ? b : null; };
  document.addEventListener('click', (e) => { const b = boton(e); if (A && b && !b.closest('#filas')) toca('tic', { v: 0.45, cual: 0 }); });
  document.addEventListener('pointerover', (e) => { const b = e.pointerType === 'mouse' && boton(e); if (A && b && b !== encima) toca('tic', { v: 0.12, cual: 1, tono: 1.3 }); encima = b; }); let encima = null;
  /** Para las pruebas: lo que está sonando ahora. */
  S.estado = () => ({ zona, cancion: suena && suena.id, bucles: Object.keys(bucles).filter((k) => bucles[k].v > 0.005), voces, listo: B.listo(), contexto: A && A.state });
})();
