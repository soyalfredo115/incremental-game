/* SONIDO — todo fabricado por código: motor, siega y notas que suben mientras no paras de cortar. */
'use strict';
(function () {
  const U = K.U, S = K.Sonido = { volumen: 0.7 }, ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], POR_NOTA = 2600; let A, sale, motor, gm, siega, filtro, pend = 0, paso = 0, calla = 0;
  /** Solo se puede arrancar desde un clic o una tecla. */
  S.arranca = function () {
    if (A) { A.resume(); return; } const T = window.AudioContext || window.webkitAudioContext; if (!T) return; A = new T(); sale = A.createGain(); const comp = A.createDynamicsCompressor(); sale.connect(comp).connect(A.destination); S.pon(S.volumen);
    const re = new Float32Array(12), im = new Float32Array(12); for (let i = 1; i < 12; i++) im[i] = (i % 2 ? 1 : 0.55) / i; motor = A.createOscillator(); motor.setPeriodicWave(A.createPeriodicWave(re, im)); motor.frequency.value = 40; const bajo = A.createBiquadFilter(); bajo.type = 'lowpass'; bajo.frequency.value = 620; gm = A.createGain(); gm.gain.value = 0;
    const tr = A.createOscillator(), gt = A.createGain(); tr.frequency.value = 21; gt.gain.value = 0.035; S.tiembla = tr; tr.connect(gt).connect(gm.gain); motor.connect(bajo).connect(gm).connect(sale); motor.start(); tr.start(); S.gt = gt;
    const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const r = A.createBufferSource(); r.buffer = b; r.loop = true; filtro = A.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 3200; filtro.Q.value = 0.7; siega = A.createGain(); siega.gain.value = 0; r.connect(filtro).connect(siega).connect(sale); r.start();
  };
  S.pon = (v) => { S.volumen = v; if (sale) sale.gain.setTargetAtTime(v, A.currentTime, 0.02); };
  function nota(n, cuando = 0, fuerza = 0.2) { if (!A) return; const t = A.currentTime + cuando, f = 523.25 * Math.pow(2, n / 12); for (const [m, g, l] of [[1, fuerza, 0.4], [3, fuerza * 0.3, 0.12]]) { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + 0.005); q.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(q).connect(sale); o.start(t); o.stop(t + l + 0.02); } }
  S.corta = (n) => { calla = 0; pend += n; if (pend >= POR_NOTA * K.Podadora.tam) { pend = 0; nota(ESCALA[paso], 0, 0.13); paso = Math.min(paso + 1, ESCALA.length - 1); } };
  S.fiesta = () => [7, 12, 16, 19, 24].forEach((n, i) => nota(n, i * 0.11, 0.24));
  S.niega = () => { nota(-9, 0, 0.12); nota(-13, 0.1, 0.12); };
  S.anda = function (dt, viva) {
    calla += dt; if (calla > 0.9) { paso = 0; pend = 0; } if (!A) return; const P = K.Podadora, r = Math.abs(P.vel) / P.VEL, t = A.currentTime, p = (0.78 + 0.45 * r - 0.14 * P.carga) / Math.sqrt(P.tam);
    motor.frequency.setTargetAtTime(52 * p, t, 0.08); S.tiembla.frequency.setTargetAtTime(26 * p, t, 0.08); gm.gain.setTargetAtTime(viva ? 0.085 + 0.045 * r : 0, t, 0.1); S.gt.gain.setTargetAtTime(viva ? 0.035 : 0, t, 0.1); siega.gain.setTargetAtTime(viva ? P.carga * 0.17 : 0, t, 0.04); filtro.frequency.setTargetAtTime(2400 + 1600 * P.carga, t, 0.05);
  };
})();
