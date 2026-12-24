/* MATAS — cada mata de césped es una cosa: está plantada, suelta por el suelo o la lleva alguien.
   Nunca se pierde ninguna: plantadas + sueltas + llevadas + vendidas = total del campo.
   Las reglas (arriba) no dibujan. El dibujo (abajo) va por trozos de 8 × 8 m: cada trozo guarda sus
   matas en la tarjeta y solo se rehace cuando cambia algo en él. Los vuelos los calcula la tarjeta. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas = {}, N = M.total;
  const PLANTADA = Q.PLANTADA = 0, SUELTA = Q.SUELTA = 1, FUERA = Q.FUERA = 2;
  const X = Q.x = new Float32Array(N), Y = new Float32Array(N), Z = Q.z = new Float32Array(N), HX = new Float32Array(N), HZ = new Float32Array(N), giro = new Float32Array(N), talla = new Float32Array(N), CX = new Float32Array(N), CY = new Float32Array(N), CZ = new Float32Array(N), T0 = new Float32Array(N).fill(-99);
  const campo = Q.campo = new Uint8Array(N), estado = Q.estado = new Uint8Array(N), dano = Q.dano = new Uint8Array(N);

  /* rejilla de 1 m con listas enlazadas: buscar cerca de un sitio no depende de cuántas matas haya */
  const GX = -106, GZ = -148, GW = 256, GH = 208, TROZO = 8, TW = GW / TROZO, TH = GH / TROZO, cabeza = new Int32Array(GW * GH).fill(-1), sig = new Int32Array(N), ant = new Int32Array(N), celdaDe = new Int32Array(N), trozos = new Array(TW * TH).fill(null);
  const celda = (x, z) => U.lim(Math.floor(z - GZ), 0, GH - 1) * GW + U.lim(Math.floor(x - GX), 0, GW - 1);
  const ensucia = (c) => { const i = Math.floor(Math.floor(c / GW) / TROZO) * TW + Math.floor((c % GW) / TROZO); (trozos[i] = trozos[i] || { i, sucio: true, p: null, s: null }).sucio = true; };
  function mete(i) { const c = celda(X[i], Z[i]); celdaDe[i] = c; ant[i] = -1; sig[i] = cabeza[c]; if (cabeza[c] >= 0) ant[cabeza[c]] = i; cabeza[c] = i; ensucia(c); }
  function saca(i) { const c = celdaDe[i]; if (ant[i] >= 0) sig[ant[i]] = sig[i]; else cabeza[c] = sig[i]; if (sig[i] >= 0) ant[sig[i]] = ant[i]; ensucia(c); }

  { let i = 0; const rnd = U.azar(77);
    for (const q of M.campos) { q.primera = i; q.plantadas = q.total; q.sueltas = 0; q.busca = [0, 0];
      for (let b = 0; b < q.nz; b++) for (let a = 0; a < q.nx; a++, i++) { HX[i] = X[i] = q.x0 + (a + 0.5 + (b % 2 ? 0.2 : -0.2) + (rnd() - 0.5) * 0.3) * M.PASO; HZ[i] = Z[i] = q.z0 + (b + 0.5 + (rnd() - 0.5) * 0.24) * M.PASO; Y[i] = M.alto(X[i], Z[i]); giro[i] = rnd() * 6.283; talla[i] = U.mez(0.84, 1.2, rnd()); campo[i] = q.i; mete(i); } } }

  /** Llama a f(i, distancia²) por cada mata de ese estado a menos de r. No cambies nada dentro: apúntalas y luego. */
  Q.cerca = function (x, z, r, est, f) {
    const a0 = U.lim(Math.floor(x - r - GX), 0, GW - 1), a1 = U.lim(Math.floor(x + r - GX), 0, GW - 1), b0 = U.lim(Math.floor(z - r - GZ), 0, GH - 1), b1 = U.lim(Math.floor(z + r - GZ), 0, GH - 1), rr = r * r;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) if (estado[i] === est) { const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz; if (d <= rr) f(i, d); }
  };
  /** Las n más cercanas, de cerca a lejos. est puede ser -1: cualquiera de las dos. */
  Q.masCercanas = function (x, z, r, est, n) { const l = []; for (const e of est < 0 ? [PLANTADA, SUELTA] : [est]) Q.cerca(x, z, r, e, (i, d) => l.push([d, i])); l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, n); return l.map((q) => q[1]); };
  /** Una mata cualquiera de la región, cerca si la hay. La usan los robots. */
  Q.unaDe = function (region, x, z, est) {
    for (const r of [2, 5, 10]) { let m = -1, md = 1e9; Q.cerca(x, z, r, est, (i, d) => { if (M.campos[campo[i]].r === region && d < md) { md = d; m = i; } }); if (m >= 0) return m; }
    let mejor = null, md = 1e9; for (const q of region.campos) if (est === PLANTADA ? q.plantadas : q.sueltas) { const d = Math.hypot(q.cx - x, q.cz - z); if (d < md) { md = d; mejor = q; } } if (!mejor) return -1;
    // en su campo, la primera que quede desde donde se dejó de buscar
    for (let k = 0; k < mejor.total; k++) { const i = mejor.primera + (mejor.busca[est] + k) % mejor.total; if (estado[i] === est) { mejor.busca[est] = i - mejor.primera; return i; } } return -1;
  };

  /** Tira de una mata con esa fuerza. true si sale. */
  Q.tiron = function (i, fuerza) { if (estado[i] !== PLANTADA) return false; dano[i] = Math.min(255, dano[i] + fuerza); if (dano[i] >= M.campos[campo[i]].dura) return true; ensucia(celdaDe[i]); return false; };
  /** Quita la mata del suelo: ahora la lleva quien la ha cogido. Devuelve su campo. */
  Q.coge = function (i) { const q = M.campos[campo[i]]; if (estado[i] === PLANTADA) q.plantadas--; else if (estado[i] === SUELTA) q.sueltas--; saca(i); estado[i] = FUERA; q.llevan = (q.llevan || 0) + 1; return q.i; };
  /** La deja suelta en (x, z), con un salto desde donde estaba. No sale de su región. */
  Q.suelta = function (i, x, z, salto = 1) {
    const q = M.campos[campo[i]], r = q.r, de = estado[i]; if (de === PLANTADA) q.plantadas--; if (de !== SUELTA) q.sueltas++; if (de !== FUERA) saca(i);
    CX[i] = X[i]; CY[i] = Y[i]; CZ[i] = Z[i]; X[i] = U.lim(x, r.x0 + 0.8, r.x1 - 0.8); Z[i] = U.lim(z, r.z0 + 0.8, r.z1 - 0.8); Y[i] = M.alto(X[i], Z[i]); T0[i] = salto ? U.comun.uT.value : -99; estado[i] = SUELTA; if (de === PLANTADA) giro[i] += 1.7; mete(i);
  };
  /** Se han vendido n matas del campo c. */
  Q.vende = (c, n) => { const q = M.campos[c]; q.llevan -= n; q.vendidas += n; };
  /** Vuelve a plantar un campo entero. */
  Q.replanta = function (q) { for (let i = q.primera; i < q.primera + q.total; i++) { if (estado[i] !== FUERA) saca(i); X[i] = HX[i]; Z[i] = HZ[i]; Y[i] = M.alto(X[i], Z[i]); T0[i] = -99; estado[i] = PLANTADA; dano[i] = 0; mete(i); } q.plantadas = q.total; q.sueltas = q.llevan = q.vendidas = 0; q.hecho = false; };

  /* guardado: un bit por mata plantada y la posición de las sueltas en decímetros */
  Q.lee = function () { const b = new Uint8Array(N + 7 >> 3), s = []; for (let i = 0; i < N; i++) if (estado[i] === PLANTADA) b[i >> 3] |= 1 << (i & 7); else if (estado[i] === SUELTA) s.push(i, Math.round(X[i] * 10), Math.round(Z[i] * 10)); return { b, s: new Uint8Array(new Int32Array(s).buffer) }; };
  /** Las que no estén plantadas ni sueltas quedan fuera: quien carga dice cuántas de ellas se vendieron. */
  Q.pone = function (b, s) { for (let i = 0; i < N; i++) if (!(b[i >> 3] & 1 << (i & 7))) Q.coge(i); const d = new Int32Array(s.buffer, 0, s.length >> 2); for (let k = 0; k < d.length; k += 3) { const i = d[k]; M.campos[campo[i]].llevan--; Q.suelta(i, d[k + 1] / 10, d[k + 2] / 10, 0); } };

  /* =================================================================== dibujo */
  const ALTO = 0.56; let esc, matP, matS, formas, vuelos, vi = 0; const VUELOS = 700, cono = new THREE.Frustum(), m4 = new THREE.Matrix4();
  /** Una mata: hojas gordas y dobladas, con la mitad de cada hoja más clara. tramos 0 = un triángulo. */
  function mata(hojas, tramos, ancho, atada) {
    const p = [], n = [], d = [], idx = [], rnd = U.azar(9);
    for (let j = 0; j < hojas; j++) {
      const a = j * 2.39996, k = j / hojas, cae = atada ? 0.02 + 0.12 * k : U.mez(0.05, 0.36, k) * U.mez(0.8, 1.1, rnd()), h = ALTO * (atada ? U.mez(1, 0.82, k) : U.mez(1.08, 0.62, k)), r0 = (atada ? 0.03 : 0.075) * Math.sqrt(k), ox = Math.cos(a), oz = Math.sin(a), w = ancho * U.mez(0.85, 1.15, rnd());
      const fila = (t) => { const s = r0 + cae * t * t, y = h * (t - 0.16 * t * t * t * (atada ? 0 : 1) * (0.4 + k)), l = w * (tramos ? Math.pow(Math.sin(Math.PI * U.lim(0.2 + t * 0.8, 0, 1)), 0.75) : 1 - t); return [ox * s, y, oz * s, l]; }, pon = (q, lado, t) => { const v = p.length / 3, f = lado ? 0 : 0.028 * (1 - t); p.push(q[0] - oz * q[3] * lado - ox * f, q[1], q[2] + ox * q[3] * lado - oz * f); const nx = ox * 0.75 - oz * lado * 0.6, nz = oz * 0.75 + ox * lado * 0.6, l = Math.hypot(nx, 0.7, nz); n.push(nx / l, 0.7 / l, nz / l); d.push(t, lado); return v; };
      if (!tramos) { const q = fila(0), a0 = pon(q, -1, 0), b0 = pon(q, 1, 0), c0 = pon(fila(1), 0, 1); idx.push(a0, b0, c0); continue; }
      let v = null; for (let i = 0; i < tramos; i++) { const t = i / tramos, q = fila(t), w3 = [pon(q, -1, t), pon(q, 0, t), pon(q, 1, t)]; if (v) idx.push(v[0], v[1], w3[1], v[0], w3[1], w3[0], v[1], v[2], w3[2], v[1], w3[2], w3[1]); v = w3; } const u = pon(fila(1), 0, 1); idx.push(v[0], v[1], u, v[1], v[2], u);
    }
    if (atada) { // la base blanca y la cinta que la ata: así se distingue la suelta de la plantada
      const anillo = (y0, r1, y1, r2, tono, lados) => { const v = p.length / 3; for (let i = 0; i <= lados; i++) { const a = i / lados * 6.2832, c = Math.cos(a), s = Math.sin(a); p.push(c * r1, y0, s * r1, c * r2, y1, s * r2); n.push(c * 0.9, 0.3, s * 0.9, c * 0.9, 0.3, s * 0.9); d.push(tono, 0, tono, 0); if (i) idx.push(v + i * 2 - 2, v + i * 2 - 1, v + i * 2 + 1, v + i * 2 - 2, v + i * 2 + 1, v + i * 2); } };
      const l = tramos > 1 ? 9 : 5; anillo(-0.13, 0.012, -0.05, 0.05, -1, l); anillo(-0.05, 0.05, 0.05, 0.062, -1, l); if (tramos) anillo(0.13, 0.078, 0.2, 0.08, -2, l);
    }
    const at = (v, k) => new THREE.BufferAttribute(new Float32Array(v), k); return { p: at(p, 3), n: at(n, 3), d: at(d, 2), i: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
  }
  const LUZ = `
    uniform vec3 uBase[12], uPunta[12];
    vec3 tono(int c, vec2 d, vec3 n, float azar){
      if (d.x < -1.5) return vec3(0.93, 0.20, 0.13) * (0.72 + 0.4 * max(dot(n, uSol), 0.0));
      if (d.x < -0.5) return vec3(0.96, 0.93, 0.78) * (0.7 + 0.4 * max(dot(n, uSol), 0.0));
      vec3 q = mix(uBase[c], uPunta[c], smoothstep(0.0, 0.95, d.x)); q *= 0.90 + 0.2 * azar;
      return q * (0.66 + 0.46 * max(dot(n, uSol), 0.0)) * (d.y < -0.5 ? 0.92 : d.y > 0.5 ? 1.06 : 1.0);
    }
    vec2 gira(vec2 p, float a){ float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`;
  const FRAG = `varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);
        #include <colorspace_fragment>
    }`;
  const CAB = `attribute vec2 aDato; attribute vec4 iA, iB; varying vec3 vC; varying float vD; ${U.GLSL} ${LUZ}`; // iA: x, y, z, giro; iB: talla, azar, campo, daño
  const material = (v) => new THREE.ShaderMaterial({ uniforms: U.comun, side: THREE.DoubleSide, vertexShader: v, fragmentShader: FRAG });
  const VPLANTADA = `${CAB}
    void main(){
      vec3 p = position * iB.x, n = normal; p.xz = gira(p.xz, iA.w); n.xz = gira(n.xz, iA.w); float h = aDato.x, b = h * h; vec2 r = iA.xz;
      float v = racha(r), onda = sin(uT * 2.2 + r.x * 0.9 + r.y * 0.6); p.xz += (vec2(0.8, 0.35) * v * 0.13 + vec2(0.7, 0.3) * onda * 0.03) * b;
      vec2 l = r - uJug.xy; float d = max(length(l), 0.001), e = smoothstep(0.75, 0.2, d) * uJug.z; p.xz += l / d * e * 0.3 * b; p.y *= 1.0 - e * 0.35;
      float t = distance(r, uTira.xy) < 0.02 ? uTira.z : 0.0; p.y *= 1.0 + 0.5 * t; p.xz *= 1.0 - 0.45 * t * (0.4 + h); p.xz += gira(vec2(sin(uT * 60.0) * 0.015 * t, 0.0), iA.w);
      p.xz += vec2(0.10, -0.06) * iB.w * b; p.y *= 1.0 - 0.15 * iB.w; // a medio arrancar queda torcida
      vec3 w = iA.xyz + p; vD = distance(cameraPosition, w); vC = tono(int(iB.z + 0.5), aDato, n, iB.y);
      float m = uMira.w < 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(r, uMira.xy)) : 0.0; vC *= 1.0 + 0.45 * m * (0.35 + h) + 0.4 * t; vC = mix(vC, vC * 0.62, (1.0 - h) * 0.45);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
  const VSUELTA = `${CAB} attribute vec4 iC; /* de dónde salta y cuándo */
    void main(){
      float t = clamp((uT - iC.w) / 0.55, 0.0, 1.0), aire = 4.0 * t * (1.0 - t); vec3 p = position * iB.x * 0.92, n = normal; p.y -= 0.12;
      float a = 1.42 + aire * 1.2 + (1.0 - t) * 5.0; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, iA.w); n.xz = gira(n.xz, iA.w);
      vec3 w = mix(iC.xyz, iA.xyz, t) + p; w.y += 0.075 + 0.05 * fract(iB.y * 7.0) + aire * 0.75; vD = distance(cameraPosition, w); vC = tono(int(iB.z + 0.5), aDato, n, iB.y) * 1.06;
      float m = uMira.w > 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(iA.xz, uMira.xy)) : 0.0; vC *= 1.0 + 0.4 * m; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
  const VVUELO = `attribute vec2 aDato; attribute vec4 iDe, iA, iB; varying vec3 vC; varying float vD; ${U.GLSL} ${LUZ} /* iDe: desde, cuándo; iA: hasta, cuánto dura; iB: arco, campo, azar, talla final */
    void main(){
      float t = (uT - iDe.w) / iA.w; if (t < 0.0 || t > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 p = position * mix(0.95, iB.w, t), n = normal; float a = iB.z * 6.0 + t * 9.0; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, iB.z * 40.0);
      vec3 w = mix(iDe.xyz, iA.xyz, t * t * (3.0 - 2.0 * t)) + p; w.y += 4.0 * t * (1.0 - t) * iB.x; vD = distance(cameraPosition, w); vC = tono(int(iB.y + 0.5), aDato, n, iB.z) * 1.08; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;

  const inst = (v, k) => { const a = new THREE.InstancedBufferAttribute(v, k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const viste = (geo, f) => { geo.setAttribute('position', f.p); geo.setAttribute('normal', f.n); geo.setAttribute('aDato', f.d); geo.setIndex(f.i); return geo; };
  Q.monta = function (escena) {
    esc = escena; U.comun.uBase.value = M.campos.map((q) => q.base); U.comun.uPunta.value = M.campos.map((q) => q.punta); matP = material(VPLANTADA); matS = material(VSUELTA);
    formas = { p: [mata(19, 3, 0.036), mata(11, 2, 0.05), mata(7, 0, 0.115)], s: [mata(9, 4, 0.035, true), mata(6, 2, 0.05, true), mata(4, 0, 0.085, true)] };
    const g = viste(new THREE.InstancedBufferGeometry(), formas.s[1]); vuelos = ['iDe', 'iA', 'iB'].map((n) => { const a = inst(new Float32Array(VUELOS * 4), 4); g.setAttribute(n, a); return a; }); for (let i = 0; i < VUELOS; i++) vuelos[0].array[i * 4 + 3] = -99; g.instanceCount = VUELOS; const m = new THREE.Mesh(g, material(VVUELO)); m.frustumCulled = false; esc.add(m);
  };
  /** Una mata que vuela de a → b en `dura` segundos. Solo es dibujo. */
  Q.vuela = function (ax, ay, az, bx, by, bz, dura, arco, c, fin = 0.35) { const i = vi * 4; vi = (vi + 1) % VUELOS; vuelos[0].array.set([ax, ay, az, U.comun.uT.value], i); vuelos[1].array.set([bx, by, bz, dura], i); vuelos[2].array.set([arco, c, Math.random(), fin], i); for (const v of vuelos) v.needsUpdate = true; };
  Q.alturaDe = (i) => Y[i];

  function capa(t, cual, n) { // hace sitio para n matas y devuelve la capa
    let c = t[cual]; if (c && c.cabe >= n) return c; if (c) for (const g of c.geos) g.dispose(); const cabe = Math.max(cual === 'p' ? 96 : 48, Math.ceil(n * 1.4)), at = (cual === 'p' ? ['iA', 'iB'] : ['iA', 'iB', 'iC']).map((k) => [k, inst(new Float32Array(cabe * 4), 4)]);
    const geos = formas[cual].map((f) => { const g = viste(new THREE.InstancedBufferGeometry(), f); for (const [k, a] of at) g.setAttribute(k, a); g.instanceCount = 0; return g; });
    if (c) { c.geos = geos; c.at = at; c.cabe = cabe; c.malla.geometry = geos[0]; } else { const malla = new THREE.Mesh(geos[0], cual === 'p' ? matP : matS); malla.frustumCulled = false; malla.matrixAutoUpdate = false; esc.add(malla); c = t[cual] = { geos, at, cabe, malla }; } return c;
  }
  function rehace(t) {
    t.sucio = false; const a0 = (t.i % TW) * TROZO, b0 = Math.floor(t.i / TW) * TROZO; let np = 0, ns = 0;
    for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) if (estado[i]) ns++; else np++;
    t.np = np; t.ns = ns; const P = np || t.p ? capa(t, 'p', np) : null, S = ns || t.s ? capa(t, 's', ns) : null, pa = P && P.at[0][1].array, pb = P && P.at[1][1].array, sa = S && S.at[0][1].array, sb = S && S.at[1][1].array, sc = S && S.at[2][1].array; np = ns = 0;
    for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) {
      const s = estado[i], A = s ? sa : pa, B = s ? sb : pb, o = (s ? ns++ : np++) * 4; A[o] = X[i]; A[o + 1] = Y[i]; A[o + 2] = Z[i]; A[o + 3] = giro[i]; B[o] = talla[i]; B[o + 1] = (i * 0.6180339) % 1; B[o + 2] = campo[i]; B[o + 3] = s ? 0 : dano[i] / M.campos[campo[i]].dura; if (s) { sc[o] = CX[i]; sc[o + 1] = CY[i]; sc[o + 2] = CZ[i]; sc[o + 3] = T0[i]; }
    }
    for (const [c, n] of [[P, np], [S, ns]]) if (c) { for (const [, a] of c.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } for (const g of c.geos) g.instanceCount = n; }
  }
  const bola = new THREE.Sphere(new THREE.Vector3(), 7);
  Q.dibuja = function (cam, cal) {
    cono.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = cam.position;
    for (const t of trozos) {
      if (!t) continue; const x = GX + ((t.i % TW) + 0.5) * TROZO, z = GZ + (Math.floor(t.i / TW) + 0.5) * TROZO; if (t.y === undefined) t.y = M.alto(x, z) + 0.4; bola.center.set(x, t.y, z); const ver = cono.intersectsSphere(bola); if (ver && t.sucio) rehace(t);
      const d = Math.max(0, bola.center.distanceTo(c) - 5), l = d < cal.cerca ? 0 : d < cal.medio ? 1 : 2; for (const [k, n] of [['p', t.np], ['s', t.ns]]) if (t[k]) { t[k].malla.visible = ver && n > 0; t[k].malla.geometry = t[k].geos[l]; }
    }
  };
})();
