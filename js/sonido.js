/* SONIDO — todo fabricado por código: motor, siega y notas que suben mientras no paras de cortar. */
'use strict';
(function () {
  const S = K.Sonido = { volumen: 0.7 }, ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; let A, sale, motor, gm, siega, filtro, pend = 0, paso = 0, calla = 0, ruido;
  /** Solo se puede arrancar desde un clic o una tecla. */
  S.arranca = function () {
    if (A) { A.resume(); return; } const T = window.AudioContext || window.webkitAudioContext; if (!T) return; A = new T(); sale = A.createGain(); const comp = A.createDynamicsCompressor(); sale.connect(comp).connect(A.destination); S.pon(S.volumen);
    const re = new Float32Array(12), im = new Float32Array(12); for (let i = 1; i < 12; i++) im[i] = (i % 2 ? 1 : 0.55) / i; motor = A.createOscillator(); motor.setPeriodicWave(A.createPeriodicWave(re, im)); motor.frequency.value = 40; const bajo = A.createBiquadFilter(); bajo.type = 'lowpass'; bajo.frequency.value = 620; gm = A.createGain(); gm.gain.value = 0;
    const tr = A.createOscillator(), gt = A.createGain(); tr.frequency.value = 21; gt.gain.value = 0.035; S.tiembla = tr; tr.connect(gt).connect(gm.gain); motor.connect(bajo).connect(gm).connect(sale); motor.start(); tr.start(); S.gt = gt;
    const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = b; const r = A.createBufferSource(); r.buffer = b; r.loop = true; filtro = A.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 3200; filtro.Q.value = 0.7; siega = A.createGain(); siega.gain.value = 0; r.connect(filtro).connect(siega).connect(sale); r.start();
  };
  S.pon = (v) => { S.volumen = v; if (sale) sale.gain.setTargetAtTime(v, A.currentTime, 0.02); };
  function nota(n, cuando = 0, fuerza = 0.2) { if (!A) return; const t = A.currentTime + cuando, f = 523.25 * Math.pow(2, n / 12); for (const [m, g, l] of [[1, fuerza, 0.4], [3, fuerza * 0.3, 0.12]]) { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + 0.005); q.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(q).connect(sale); o.start(t); o.stop(t + l + 0.02); } }
  S.corta = (n) => { calla = 0; pend += n; if (pend >= K.Jugador.def.nota) { pend = 0; nota(ESCALA[paso], 0, 0.13); paso = Math.min(paso + 1, ESCALA.length - 1); } };
  /** Soplo de ruido: arrancar, segar en el aire. */
  function soplo(f0, f1, dura, fuerza, q) { const t = A.currentTime, r = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); r.buffer = ruido; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + dura * 0.25); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); r.connect(b).connect(g).connect(sale); r.start(t, Math.random()); r.stop(t + dura); }
  const GOLPES = { mano: () => { soplo(900 + Math.random() * 300, 2600, 0.16, 0.5, 1.1); soplo(260, 140, 0.09, 0.5, 1); }, tijeras: () => { soplo(3800, 6800, 0.06, 0.55, 3); setTimeout(() => A && soplo(5200, 2600, 0.05, 0.45, 3), 45); }, hoz: () => soplo(700, 3000, 0.24, 0.55, 1.2), guadana: () => soplo(420, 2100, 0.38, 0.8, 1) };
  S.golpe = (id) => { if (A && GOLPES[id]) GOLPES[id](); };
  S.compra = () => [0, 7, 12].forEach((n, i) => nota(n, i * 0.06, 0.2));
  S.fiesta = () => [7, 12, 16, 19, 24].forEach((n, i) => nota(n, i * 0.11, 0.24));
  S.niega = () => { nota(-9, 0, 0.12); nota(-13, 0.1, 0.12); };
  S.anda = function (dt, viva) {
    calla += dt; if (calla > 0.9) { paso = 0; pend = 0; } if (!A) return; const J = K.Jugador, disco = J.def.tipo === 'disco', motorizado = viva && (disco || J.def.tipo === 'vehiculo'), r = disco ? (J.usando ? 1 : 0.1) : Math.abs(J.vel) / J.velocidad(), t = A.currentTime, p = (0.78 + 0.45 * r - 0.14 * J.carga) * (disco ? 2.3 : J.def.id === 'tractor' ? 0.72 : 1);
    motor.frequency.setTargetAtTime(52 * p, t, 0.08); S.tiembla.frequency.setTargetAtTime(26 * p, t, 0.08); gm.gain.setTargetAtTime(motorizado ? 0.085 + 0.045 * r : 0, t, 0.1); S.gt.gain.setTargetAtTime(motorizado ? 0.035 : 0, t, 0.1); siega.gain.setTargetAtTime(motorizado ? J.carga * 0.17 : 0, t, 0.04); filtro.frequency.setTargetAtTime(2400 + 1600 * J.carga, t, 0.05);
  };
})();
