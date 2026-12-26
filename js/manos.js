/* MANOS — los guantes de cuero y la manga de franela. El guante es una sola piel: se esculpe al cargar con una
   función de distancia (palma, dedos y puño unidos con suavidad) y los dedos se doblan moviendo sus vértices. */
'use strict';
(function () {
  const U = K.U, N = K.Manos = {}, lim = U.lim, suave = U.suave, hyp = Math.hypot;
  /* medidas en metros: palma hacia abajo, dedos hacia -z y el puño hacia +z */
  const DEDOS = [0, 1, 2, 3].map((i) => ({ x: -0.0375 + i * 0.0248, y: 0.003 - (i === 3 ? 0.002 : 0), z: -0.045 + Math.abs(i - 1.3) * 0.004, l: [0.036, 0.041, 0.038, 0.029][i], r: i === 3 ? 0.0126 : 0.0142 })), PULGAR = { x: -0.037, y: -0.007, z: 0.022, l: 0.036, r: 0.0165, giro: 0.75 }, dp = [-Math.sin(PULGAR.giro), 0, -Math.cos(PULGAR.giro)];
  const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const caps = (x, y, z, a, d, l, r0, r1) => { const px = x - a.x, py = y - a.y, pz = z - a.z, t = lim(px * d[0] + py * d[1] + pz * d[2], 0, l), k = t / l; return hyp(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (r0 + (r1 - r0) * k); };
  const arruga = (s, en) => 0.0016 * Math.exp(-(((s - en) / 0.0024) ** 2));
  const recto = [0, 0, -1];
  function dedo(q, x, y, z) { const s = q.z - z; return caps(x, y, z, q, recto, q.l * 1.85, q.r, q.r * 0.86) - 0.0012 * Math.exp(-(((s - q.l) / 0.007) ** 2)) + arruga(s, q.l - 0.004) + arruga(s, q.l + 0.004) + arruga(s, q.l * 1.5) * 0.7; }
  const pulgar = (x, y, z) => { const s = (x - PULGAR.x) * dp[0] + (z - PULGAR.z) * dp[2]; return caps(x, y, z, PULGAR, dp, PULGAR.l * 1.75, PULGAR.r, PULGAR.r * 0.84) + arruga(s, PULGAR.l); };
  function palma(x, y, z) {
    const dx = Math.max(Math.abs(x) - 0.030, 0), dy = Math.max(Math.abs(y - 0.001) - 0.005, 0), dz = Math.max(Math.abs(z - 0.003) - 0.034, 0); let d = hyp(dx, dy, dz) - 0.0175; d = une(d, hyp(x + 0.026, y + 0.009, z - 0.016) - 0.021, 0.016); d = une(d, hyp(x - 0.024, y + 0.006, z - 0.022) - 0.019, 0.016);
    if (y > 0) for (let i = 0; i < 3; i++) d += 0.0016 * Math.exp(-(((x - (DEDOS[i].x + 0.0124) * (1 - (z + 0.04) * 3)) / 0.0017) ** 2)) * suave(0.042, 0.02, z) * suave(-0.05, -0.036, z); // las tres costuras del dorso
    const t = lim((z - 0.04) / 0.05, 0, 1), m = hyp(x, y * 1.18) - (0.0335 - 0.002 * t); d = une(d, Math.max(m, z - 0.1, 0.03 - z), 0.02); const p = lim((z - 0.088) / 0.056, 0, 1), pu = Math.max(hyp(x, y * 1.12) - (0.0385 + 0.0145 * p + 0.0018 * Math.exp(-(((z - 0.139) / 0.0035) ** 2))), z - 0.146, 0.088 - z); return une(d, pu, 0.004);
  }
  const forma = (x, y, z) => { let d = palma(x, y, z), f = 9; if (z < 0.0) { for (const q of DEDOS) f = une(f, dedo(q, x, y, z), 0.0035); d = une(d, f, 0.014); } return x < 0.02 && z < 0.06 ? une(d, pulgar(x, y, z), 0.013) : d; };

  let piel; // {p, n, c, idx, w}: se hace una vez y la comparten las dos manos
  function esculpe() {
    if (piel) return piel; const H = U.movil ? 0.0046 : 0.0031, a = [-0.108, -0.066, -0.142], n = [Math.ceil(0.172 / H), Math.ceil(0.124 / H), Math.ceil(0.294 / H)], [X, Y, Z] = n, v = new Float32Array(X * Y * Z), at = (i, j, k) => i + X * (j + Y * k); for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) v[at(i, j, k)] = forma(a[0] + i * H, a[1] + j * H, a[2] + k * H);
    const de = new Int32Array(v.length).fill(-1), P = [], idx = []; // un vértice por celda cortada, en la media de sus cruces
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      let s = [0, 0, 0], c = 0; for (let e = 0; e < 3; e++) for (let q = 0; q < 4; q++) { const o = [0, 0, 0]; o[(e + 1) % 3] = q & 1; o[(e + 2) % 3] = q >> 1; const f = v[at(i + o[0], j + o[1], k + o[2])], r = o.slice(); r[e] = 1; const g = v[at(i + r[0], j + r[1], k + r[2])]; if (f < 0 === g < 0) continue; o[e] = f / (f - g); s = s.map((w, m) => w + o[m]); c++; }
      if (c) { de[at(i, j, k)] = P.length / 3; P.push(a[0] + (i + s[0] / c) * H, a[1] + (j + s[1] / c) * H, a[2] + (k + s[2] / c) * H); }
    }
    const paso = [1, X, X * Y]; for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const o = at(i, j, k); for (let e = 0; e < 3; e++) { const f = v[o] < 0; if (f === v[o + paso[e]] < 0) continue; const u = paso[(e + 1) % 3], w = paso[(e + 2) % 3], q = [de[o - u - w], de[o - w], de[o], de[o - u]]; if (f) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
    const T = P.length / 3, p = new Float32Array(P), no = new Float32Array(T * 3), c = new Float32Array(T * 3), w = new Float32Array(T * 3), h = 0.0008; // w: qué dedo (4 es el pulgar) y cuánto sigue a cada falange
    for (let i = 0; i < T; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], gx = forma(x + h, y, z) - forma(x - h, y, z), gy = forma(x, y + h, z) - forma(x, y - h, z), gz = forma(x, y, z + h) - forma(x, y, z - h), l = hyp(gx, gy, gz) || 1; no.set([gx / l, gy / l, gz / l], i * 3);
      let b = 0, bd = 9; for (let k = 0; k < 4; k++) { const d = Math.abs(x - DEDOS[k].x); if (d < bd) { bd = d; b = k; } } const pd = pulgar(x, y, z), otro = Math.min(palma(x, y, z), z < 0 ? dedo(DEDOS[b], x, y, z) : 9), sp = (x - PULGAR.x) * dp[0] + (z - PULGAR.z) * dp[2];
      const esP = suave(-0.001, 0.006, otro - pd) * suave(-0.004, 0.014, sp); if (esP > 0) w.set([4, esP, esP * suave(PULGAR.l - 0.008, PULGAR.l + 0.008, sp)], i * 3); else { const s = DEDOS[b].z - z; w.set([b, suave(-0.009, 0.009, s), suave(DEDOS[b].l - 0.008, DEDOS[b].l + 0.008, s)], i * 3); }
      /* hundido: lo que queda por debajo de la piel de alrededor es más oscuro; lo que sobresale, más gastado */
      const e = 0.005, hun = (forma(x + gx / l * e, y + gy / l * e, z + gz / l * e) - e) / e, os = lim(1 + hun * 1.7, 0.42, 1), nud = y > 0 ? Math.exp(-(((DEDOS[b].z - z - DEDOS[b].l) / 0.009) ** 2)) + 0.7 * Math.exp(-(((DEDOS[b].z - z) / 0.012) ** 2)) : 0; let k = os * (0.93 + 0.2 * nud + 0.07 * Math.sin(x * 190 + z * 120) * Math.sin(y * 170 + z * 90)); if (y > 0) for (let q = 0; q < 3; q++) if (Math.abs(x - (DEDOS[q].x + 0.0124) * (1 - (z + 0.04) * 3)) < 0.0022 && z > -0.04 && z < 0.032) k *= 0.6; const cinta = z > 0.081 && z < 0.09 ? 0.5 : z > 0.135 ? 0.72 : 1; k *= cinta; c.set([0.50 * k, 0.225 * k, 0.075 * k * (cinta < 1 ? 0.8 : 1)], i * 3);
    }
    return (piel = { p, n: no, c, idx, w });
  }

  /** Manga de camisa de cuadros: puño doblado y pliegues en diagonal, sin aros. */
  const manga = () => { const l = [[0.040, 0], [0.050, 0.001], [0.0525, 0.006], [0.0525, 0.044], [0.050, 0.05], [0.0445, 0.052]]; for (let i = 1; i <= 34; i++) l.push([0.0455 + 0.024 * (i / 34), 0.052 + 1.5 * i / 34]); const g = new THREE.LatheGeometry(l.map((p) => new THREE.Vector2(...p)), U.movil ? 14 : 24), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), f = suave(0.05, 0.1, y), k = 1 + f * (0.05 * Math.sin(a * 2 + y * 31) + 0.035 * Math.sin(a * 3 - y * 47 + 1.3) + 0.03 * Math.sin(a + y * 13)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 4, y * 12); } g.computeVertexNormals(); return g; };
  let tela, cuero; const franela = () => { if (tela) return tela; const n = 256, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = n; const r = (c, ...q) => { x.fillStyle = c; x.fillRect(...q); }; r('#b23a2c', 0, 0, n, n); for (const v of [0, 1]) { const b = (c, a, l) => (v ? r(c, a, 0, l, n) : r(c, 0, a, n, l)); b('rgba(58,26,40,.42)', 20, 78); b('rgba(30,14,28,.35)', 52, 14); b('rgba(255,226,170,.55)', 164, 7); b('rgba(255,226,170,.22)', 190, 4); } for (let i = 0; i < n * 2; i += 6) { x.strokeStyle = i % 12 ? 'rgba(255,220,190,.10)' : 'rgba(30,0,0,.12)'; x.lineWidth = 2; x.beginPath(); x.moveTo(i, 0); x.lineTo(i - n, n); x.stroke(); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = 1000; /* RepeatWrapping */ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (tela = new THREE.MeshPhongMaterial({ map: t, shininess: 4, specular: 0x080808, side: THREE.DoubleSide })); };

  const e1 = new THREE.Euler(), I = () => new THREE.Matrix4(), quita = I(), A = [], B = [], m1 = I(), m2 = I(), V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(); for (let i = 0; i < 5; i++) { A.push(I()); B.push(I()); }
  /** Un guante con su manga. cierra(0 a 1) dobla los dedos. */
  N.guante = function (izquierda) {
    const q = esculpe(), g = new THREE.Group(), m = new THREE.Group(), ge = new THREE.BufferGeometry(), p = q.p.slice(), n = q.n.slice(); ge.setIndex(q.idx); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(n, 3)); ge.setAttribute('color', new THREE.BufferAttribute(q.c, 3)); cuero = cuero || U.metal(0xffffff, 12, { vertexColors: true });
    g.add(m); const piel = U.pon(m, ge, cuero); piel.frustumCulled = false; U.pon(m, manga(), franela(), 0, 0, 0.122, Math.PI / 2).frustumCulled = false; if (izquierda) m.scale.x = -1;
    let antes = -1; const cierra = (k) => {
      k = Math.round(k * 60) / 60; if (k === antes) return; antes = k;
      const pon = (i, o, ax, ay, az, bx, by, l, r0) => { // gira la falange y, dentro de ella, la siguiente
        m1.makeRotationFromEuler(e1.set(ax, ay, az, 'YXZ')); if (r0) m1.multiply(quita.makeRotationY(-r0)); A[i].makeTranslation(o.x, o.y, o.z).multiply(m1).multiply(m2.makeTranslation(-o.x, -o.y, -o.z)); const d = r0 ? dp : recto, x = o.x + d[0] * l, y = o.y + d[1] * l, z = o.z + d[2] * l; B[i].copy(A[i]).multiply(m2.makeTranslation(x, y, z)).multiply(m1.makeRotationFromEuler(e1.set(bx, by, 0))).multiply(m2.makeTranslation(-x, -y, -z)); };
      DEDOS.forEach((f, i) => pon(i, f, -0.12 - 1.3 * k, (1.5 - i) * 0.07 * (1 - k), 0, -0.18 - 1.55 * k, 0, f.l)); pon(4, PULGAR, -0.3 - 0.55 * k, 0.75 - 0.95 * k, 0, 0, -0.12 - 0.75 * k, PULGAR.l, PULGAR.giro);
      for (let i = 0; i < p.length; i += 3) { const b = q.w[i], u = q.w[i + 1], w = q.w[i + 2]; if (u <= 0) continue; for (const [s, d, dir] of [[q.p, p], [q.n, n, 1]]) { O.fromArray(s, i); V.copy(O); if (dir) V.transformDirection(A[b]); else V.applyMatrix4(A[b]); if (w > 0) { W.copy(O); if (dir) W.transformDirection(B[b]); else W.applyMatrix4(B[b]); V.lerp(W, w); } O.lerp(V, u); if (dir) O.normalize(); O.toArray(d, i); } }
      ge.attributes.position.needsUpdate = ge.attributes.normal.needsUpdate = true;
    }; cierra(0); return { g, m, cierra };
  };
  /** Puñado de hierba que se queda en el puño: cruza la palma, con las raíces por un lado y las puntas por el otro. */
  N.punado = function () {
    const r = U.azar(77), P = [], C = [], nB = 22; for (let i = 0; i < nB; i++) { const y = -0.026 + (r() - 0.5) * 0.02, z = -0.05 + (r() - 0.5) * 0.022, l = 0.17 + r() * 0.13, a = (r() - 0.5) * 0.9, b = (r() - 0.4) * 0.9, an = 0.0028 + r() * 0.0022, giro = r() * 3.1, S = 5, pt = (t) => [0.055 - (0.055 + l) * t, y + a * 0.16 * t * t - 0.10 * t * t * t, z + b * 0.16 * t * t]; for (let s = 0; s < S; s++) { const t0 = s / S, t1 = (s + 1) / S, p0 = pt(t0), p1 = pt(t1), w0 = an * (1 - t0 * t0), w1 = an * (1 - t1 * t1), cy = Math.cos(giro), cz = Math.sin(giro), v = (p, w, t) => { P.push(p[0], p[1] + cy * w, p[2] + cz * w); const q = (0.22 + 0.85 * t) * (0.8 + 0.4 * (i % 5) / 4); C.push(q, q, q); }; v(p0, -w0, t0); v(p0, w0, t0); v(p1, w1, t1); v(p0, -w0, t0); v(p1, w1, t1); v(p1, -w1, t1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; return m;
  };
})();
