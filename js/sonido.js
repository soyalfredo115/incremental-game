/* SONIDO — todo fabricado por código: tirones, monedas, máquinas y una música tranquila que no se repite igual. */
'use strict';
(function () {
  const S = K.Sonido = { volumen: 0.7, musica: 0.5 }, ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; let A, sale, canta, motor, gm, siega, filtro, paso = 0, calla = 0, ruido, cuanto = 0, compas = 0, moneda = 0;
  /** Solo se puede arrancar desde un clic o una tecla. */
  S.arranca = function () {
    if (A) { A.resume(); return; } const T = window.AudioContext || window.webkitAudioContext; if (!T) return; A = new T(); sale = A.createGain(); const comp = A.createDynamicsCompressor(); sale.connect(comp).connect(A.destination);
    canta = A.createGain(); const eco = A.createDelay(1), ge = A.createGain(), lp = A.createBiquadFilter(); eco.delayTime.value = 0.42; ge.gain.value = 0.35; lp.type = 'lowpass'; lp.frequency.value = 1800; canta.connect(comp); canta.connect(eco); eco.connect(lp).connect(ge).connect(eco); ge.connect(comp); S.pon(S.volumen); S.ponMusica(S.musica);
    motor = A.createOscillator(); motor.type = 'sawtooth'; motor.frequency.value = 60; const bajo = A.createBiquadFilter(); bajo.type = 'lowpass'; bajo.frequency.value = 520; gm = A.createGain(); gm.gain.value = 0; motor.connect(bajo).connect(gm).connect(sale); motor.start();
    const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = b; const r = A.createBufferSource(); r.buffer = b; r.loop = true; filtro = A.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 1400; filtro.Q.value = 0.6; siega = A.createGain(); siega.gain.value = 0; r.connect(filtro).connect(siega).connect(sale); r.start(); cuanto = A.currentTime + 0.6;
  };
  S.pon = (v) => { S.volumen = v; if (sale) sale.gain.setTargetAtTime(v, A.currentTime, 0.02); };
  S.ponMusica = (v) => { S.musica = v; if (canta) canta.gain.setTargetAtTime(v * 0.55, A.currentTime, 0.05); };
  function nota(n, cuando = 0, fuerza = 0.2) { if (!A) return; const t = A.currentTime + cuando, f = 523.25 * Math.pow(2, n / 12); for (const [m, g, l] of [[1, fuerza, 0.4], [3, fuerza * 0.3, 0.12]]) { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + 0.005); q.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(q).connect(sale); o.start(t); o.stop(t + l + 0.02); } }
  /** Soplo de ruido: arrancar, segar en el aire. */
  function soplo(f0, f1, dura, fuerza, q) { const t = A.currentTime, r = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); r.buffer = ruido; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + dura * 0.25); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); r.connect(b).connect(g).connect(sale); r.start(t, Math.random()); r.stop(t + dura); }
  /** Tapón que salta: lo que suena al salir una mata. Sube de tono mientras no paras. */
  function plop(f, fuerza) { const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerza, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.13); o.connect(g).connect(sale); o.start(t); o.stop(t + 0.15); }
  S.mata = () => { if (!A) return; calla = 0; plop(300 * Math.pow(2, ESCALA[paso] / 12), 0.42); soplo(1100, 2600, 0.12, 0.28, 1.1); paso = (paso + 1) % ESCALA.length; };
  S.resiste = () => { if (A) { soplo(420, 700, 0.12, 0.45, 2); plop(150, 0.18); } };
  const GOLPES = { guadana: () => soplo(420, 2100, 0.36, 0.8, 1), rastrillo: () => soplo(900, 2400, 0.26, 0.55, 1.4), petardos: () => { plop(170, 0.7); soplo(500, 160, 0.2, 0.7, 0.8); } };
  S.golpe = (id) => { if (A && GOLPES[id]) GOLPES[id](); };
  S.bum = () => { if (!A) return; soplo(900, 60, 0.55, 1.4, 0.5); plop(70, 0.9); };
  S.moneda = () => { if (!A || A.currentTime - moneda < 0.045) return; moneda = A.currentTime; nota(12 + ESCALA[paso], 0, 0.09); paso = (paso + 1) % ESCALA.length; calla = 0; };
  S.compra = () => [0, 7, 12].forEach((n, i) => nota(n, i * 0.06, 0.2));
  S.fiesta = () => [7, 12, 16, 19, 24].forEach((n, i) => nota(n, i * 0.11, 0.24));
  S.niega = () => { nota(-9, 0, 0.12); nota(-13, 0.1, 0.12); };
  S.lleno = () => { nota(-5, 0, 0.12); nota(-5, 0.12, 0.12); };

  /* música: acordes largos y una melodía de madera al azar sobre la escala pentatónica */
  const ACORDES = [[0, 7, 16], [-3, 4, 12], [5, 12, 21], [-5, 2, 11]];
  function madera(n, t, fuerza, largo, tipo) { const o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.value = 261.6 * Math.pow(2, n / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerza, t + (largo > 1 ? 0.7 : 0.008)); g.gain.exponentialRampToValueAtTime(0.0004, t + largo); o.connect(g).connect(canta); o.start(t); o.stop(t + largo + 0.05); }
  function toca() { while (cuanto < A.currentTime + 0.3) { const p = compas % 32, c = ACORDES[(compas >> 3) % 4]; if (p % 8 === 0) for (const n of c) madera(n - 12, cuanto, 0.05, 3.6, 'triangle'); if (Math.random() < (p % 2 ? 0.28 : 0.55)) madera(ESCALA[(Math.random() * 8) | 0] + (p % 8 === 0 ? 0 : 12), cuanto, 0.1, 0.7, 'sine'); cuanto += 0.42; compas++; } }
  S.anda = function (dt, viva) {
    calla += dt; if (calla > 0.9) paso = 0; if (!A || A.state !== 'running') return; if (S.musica > 0) { if (cuanto < A.currentTime - 1) cuanto = A.currentTime + 0.1; toca(); }
    const J = K.Jugador, id = J.def.id, m = viva && (id === 'aspiradora' || id === 'cortacesped'), si = J.usando ? 1 : 0.25, t = A.currentTime; motor.frequency.setTargetAtTime(id === 'aspiradora' ? 90 + 60 * si : 55 + 35 * si, t, 0.12); gm.gain.setTargetAtTime(m ? 0.05 + 0.06 * si : 0, t, 0.08); siega.gain.setTargetAtTime(m && J.usando ? 0.22 : 0, t, 0.06);
  };
})();
