/* MATAS — cada mata de césped es una cosa: está plantada, suelta por el suelo o la lleva alguien.
   Nunca se pierde ninguna: plantadas + sueltas + llevadas + vendidas = total del campo.
   Las reglas (arriba) no dibujan. El dibujo (abajo) va por trozos de 12 × 12 m: cada trozo guarda sus
   matas en la tarjeta y solo se rehace cuando cambia algo en él. Los vuelos los calcula la tarjeta. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas = {}, N = M.total, cuenta = Q.cuenta = { cortadas: 0 }; // cuenta: matas que ha dejado de haber en pie (la usa economia.js)
  const PLANTADA = Q.PLANTADA = 0, SUELTA = Q.SUELTA = 1, FUERA = Q.FUERA = 2;
  const X = Q.x = new Float32Array(N), Y = new Float32Array(N), Z = Q.z = new Float32Array(N), HX = new Float32Array(N), HZ = new Float32Array(N), giro = new Float32Array(N), talla = new Float32Array(N), CX = new Float32Array(N), CY = new Float32Array(N), CZ = new Float32Array(N), T0 = new Float32Array(N).fill(-99);
  const campo = Q.campo = new Uint8Array(N), estado = Q.estado = new Uint8Array(N), dano = Q.dano = new Uint8Array(N);

  /* rejilla de 1 m con listas enlazadas: buscar cerca de un sitio no depende de cuántas matas haya */
  const GX = M.LIM.x0, GZ = M.LIM.z0, GW = M.LIM.ancho, GH = M.LIM.fondo, TROZO = 12, TW = GW / TROZO, TH = GH / TROZO, cabeza = new Int32Array(GW * GH).fill(-1), sig = new Int32Array(N), ant = new Int32Array(N), celdaDe = new Int32Array(N), trozos = new Array(TW * TH).fill(null), nuevos = [];
  const celda = (x, z) => U.lim(Math.floor(z - GZ), 0, GH - 1) * GW + U.lim(Math.floor(x - GX), 0, GW - 1);
  const ensucia = (c) => { const i = Math.floor(Math.floor(c / GW) / TROZO) * TW + Math.floor((c % GW) / TROZO); let t = trozos[i]; if (!t) { t = trozos[i] = { i, sucio: true, p: null, s: null, cuadro: null, np: 0, ns: 0 }; nuevos.push(t); } t.sucio = true; if (t.cuadro) t.cuadro.sucio = true; };
  /* cuántas matas quedan en pie en cada metro: el terreno lo mira para enseñar el mosaico solo donde está segado */
  const pies = new Uint8Array(GW * GH); let piesCambian = 0; Q.pies = null;
  const pisa = (i, n) => { pies[celda(HX[i], HZ[i])] += n; piesCambian++; };
  function mete(i) { const c = celda(X[i], Z[i]); celdaDe[i] = c; ant[i] = -1; sig[i] = cabeza[c]; if (cabeza[c] >= 0) ant[cabeza[c]] = i; cabeza[c] = i; ensucia(c); }
  function saca(i) { const c = celdaDe[i]; if (ant[i] >= 0) sig[ant[i]] = sig[i]; else cabeza[c] = sig[i]; if (sig[i] >= 0) ant[sig[i]] = ant[i]; ensucia(c); }

  /* alturas apuntadas cada metro: preguntar al mapa por cada mata tardaría segundos */
  const AW = GW + 1, altos = new Float32Array(AW * (GH + 1)); for (let b = 0; b <= GH; b++) for (let a = 0; a < AW; a++) altos[b * AW + a] = M.alto(GX + a, GZ + b);
  const alto = (x, z) => { const u = U.lim(x - GX, 0, GW - 0.001), v = U.lim(z - GZ, 0, GH - 0.001), a = u | 0, b = v | 0, s = u - a, t = v - b, i = b * AW + a; return (altos[i] * (1 - s) + altos[i + 1] * s) * (1 - t) + (altos[i + AW] * (1 - s) + altos[i + AW + 1] * s) * t; };
  /* de lejos se dibuja una mata de cada 4, y de muy lejos una de cada 16, más gordas: clase 0, las que salen siempre */
  const clase = (i) => { const h = Math.imul(i + 1, 0x9e3779b1) >>> 28; return h === 0 ? 0 : h < 4 ? 1 : 2; };
  /** Radio del corro que ocupan n matas juntas. */
  Q.radio = (n) => 0.2 + 0.155 * Math.sqrt(n);

  { let i = 0; const rnd = U.azar(77);
    for (const q of M.campos) { q.primera = i; q.plantadas = q.total; q.sueltas = 0; q.busca = [0, 0];
      for (let b = 0; b < q.nz; b++) for (let a = 0; a < q.nx; a++) { if (!M.lleva(q, a, b)) continue; HX[i] = X[i] = q.x0 + (a + 0.5 + (b % 2 ? 0.2 : -0.2) + (rnd() - 0.5) * 0.3) * M.PASO; HZ[i] = Z[i] = q.z0 + (b + 0.5 + (rnd() - 0.5) * 0.24) * M.PASO; Y[i] = alto(X[i], Z[i]); giro[i] = rnd() * 6.283; talla[i] = U.mez(0.84, 1.2, rnd()); campo[i] = q.i; mete(i); pisa(i, 1); i++; } } }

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
  Q.coge = function (i) { const q = M.campos[campo[i]]; if (estado[i] === PLANTADA) { q.plantadas--; cuenta.cortadas++; pisa(i, -1); } else if (estado[i] === SUELTA) q.sueltas--; saca(i); estado[i] = FUERA; q.llevan = (q.llevan || 0) + 1; return q.i; };
  /** La deja suelta en (x, z), con un salto desde donde estaba. No sale de su región. */
  Q.suelta = function (i, x, z, salto = 1) {
    const q = M.campos[campo[i]], r = q.r, de = estado[i]; if (de === PLANTADA) { q.plantadas--; cuenta.cortadas++; pisa(i, -1); } if (de !== SUELTA) q.sueltas++; if (de !== FUERA) saca(i);
    if (r.id === 'laberinto') [x, z] = M.despega(x, z); CX[i] = X[i]; CY[i] = Y[i]; CZ[i] = Z[i]; X[i] = U.lim(x, r.x0 + 0.8, r.x1 - 0.8); Z[i] = U.lim(z, r.z0 + 0.8, r.z1 - 0.8); Y[i] = alto(X[i], Z[i]); T0[i] = salto ? U.comun.uT.value : -99; estado[i] = SUELTA; if (de === PLANTADA) giro[i] += 1.7; mete(i);
  };
  /** Se han vendido n matas del campo c. */
  Q.vende = (c, n) => { const q = M.campos[c]; q.llevan -= n; q.vendidas += n; };
  /** Vuelve a plantar un campo entero. */
  Q.replanta = function (q) { for (let i = q.primera; i < q.primera + q.total; i++) { if (estado[i] !== FUERA) saca(i); if (estado[i] !== PLANTADA) pisa(i, 1); X[i] = HX[i]; Z[i] = HZ[i]; Y[i] = alto(X[i], Z[i]); T0[i] = -99; estado[i] = PLANTADA; dano[i] = 0; mete(i); } q.plantadas = q.total; q.sueltas = q.llevan = q.vendidas = 0; q.hecho = false; };

  /* guardado: un bit por mata plantada, otro por suelta, y dónde está cada suelta: dos bytes con lo que se ha
     movido de su sitio, en decímetros; si no cabe, un 0 y su posición en centímetros en cuatro */
  Q.lee = function () { const b = new Uint8Array(N + 7 >> 3), f = new Uint8Array(N + 7 >> 3), s = []; for (let i = 0; i < N; i++) if (estado[i] === PLANTADA) b[i >> 3] |= 1 << (i & 7); else if (estado[i] === SUELTA) { f[i >> 3] |= 1 << (i & 7); const dx = Math.round((X[i] - HX[i]) * 10), dz = Math.round((Z[i] - HZ[i]) * 10); if (Math.abs(dx) < 128 && Math.abs(dz) < 128) s.push(dx + 128, dz + 128); else { const x = Math.round((X[i] - GX) * 100), z = Math.round((Z[i] - GZ) * 100); s.push(0, x & 255, x >> 8, z & 255, z >> 8); } } return { b, f, s: Uint8Array.from(s) }; };
  /** Las que no estén plantadas ni sueltas quedan fuera: quien carga dice cuántas de ellas se vendieron. */
  Q.pone = function (b, f, s, v3) { const d = v3 ? new Uint16Array(s.buffer, 0, s.length >> 1) : null; let k = 0; for (let i = 0; i < N; i++) if (!(b[i >> 3] & 1 << (i & 7))) { Q.coge(i); if (f[i >> 3] & 1 << (i & 7)) { M.campos[campo[i]].llevan--; if (v3) { Q.suelta(i, GX + d[k] / 100, GZ + d[k + 1] / 100, 0); k += 2; } else if (s[k]) { Q.suelta(i, HX[i] + (s[k] - 128) / 10, HZ[i] + (s[k + 1] - 128) / 10, 0); k += 2; } else { Q.suelta(i, GX + (s[k + 1] | s[k + 2] << 8) / 100, GZ + (s[k + 3] | s[k + 4] << 8) / 100, 0); k += 5; } } } };

  /* =================================================================== dibujo */
  const ALTO = 0.56; let esc, matP, matS, formas, vuelos, vi = 0; const VUELOS = 700, cono = new THREE.Frustum(), m4 = new THREE.Matrix4();
  /** Un puñado de briznas finas. De pie nacen repartidas por su hueco, para que las matas vecinas se junten en
      un césped continuo. `cortada`: las mismas briznas tumbadas y revueltas, sin raíz ni atadura. tramos 0 = un triángulo. */
  function mata(hojas, tramos, ancho, cortada, corro = 0.23) {
    const p = [], n = [], d = [], idx = [], rnd = U.azar(cortada ? 4 : 9);
    for (let j = 0; j < hojas; j++) {
      const a = j * 2.39996, ox = Math.cos(a), oz = Math.sin(a), k = (j + 0.5) / hojas, r0 = (cortada ? 0.07 : corro) * Math.sqrt(k), w = ancho * U.mez(0.8, 1.2, rnd()), h = ALTO * (cortada ? U.mez(0.7, 1, rnd()) : U.mez(0.62, 1.12, rnd())), cae = cortada ? U.mez(-0.13, 0.13, rnd()) : U.mez(0.03, 0.2, rnd()), y0 = cortada ? -h * U.mez(0.4, 0.6, rnd()) : 0, g = rnd() * 6.283, vx = Math.cos(g), vz = Math.sin(g), seca = rnd();
      const pon = (t, lado) => { const s = cortada ? cae * (t - 0.5) * 2 : cae * t * t, l = w * Math.pow(1 - t, 0.6) * lado; p.push(ox * r0 + vx * s - vz * l, y0 + h * (t - (cortada ? 0 : 0.1 * t * t * t)), oz * r0 + vz * s + vx * l); const nx = vx * 0.5 - vz * lado * 0.35, nz = vz * 0.5 + vx * lado * 0.35, q = Math.hypot(nx, 0.85, nz); n.push(nx / q, 0.85 / q, nz / q); d.push(cortada ? 0.45 + 0.55 * t : t, lado, seca); return p.length / 3 - 1; };
      const m = Math.max(1, tramos); let v = null; for (let i = 0; i < m; i++) { const q = [pon(i / m, -1), pon(i / m, 1)]; if (v) idx.push(v[0], v[1], q[1], v[0], q[1], q[0]); v = q; } idx.push(v[0], v[1], pon(1, 0));
    }
    const at = (v, k) => new THREE.BufferAttribute(new Float32Array(v), k); return { p: at(p, 3), n: at(n, 3), d: at(d, 3), i: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
  }
  Q.mata = mata;
  const LUCE = M.campos.filter((q) => q.luce).map((q) => q.i); // estos campos brillan solos
  const LUZ = `
    uniform vec3 uBase[${M.campos.length}], uPunta[${M.campos.length}];
    /* color de la brizna con su luz: oscura en el pie, clara en la punta, alguna seca, y se enciende a contraluz */
    vec3 tono(int c, vec3 d, vec3 n, float azar, vec3 raiz, vec3 v){
      vec3 q = mix(uBase[c], uPunta[c], smoothstep(0.05, 1.0, d.x)); q = mix(q, vec3(0.62, 0.62, 0.10), step(0.88, d.z) * (0.25 + 0.5 * d.x)); q *= (0.80 + 0.4 * fract(d.z * 7.0)) * (0.85 + 0.3 * azar) * (d.y < 0.0 ? 0.88 : 1.0);
      float s = solDa(raiz + vec3(0.0, 0.35, 0.0)); vec3 l = ilumina(q, normalize(n + vec3(0.0, 0.7, 0.0)), s) * mix(0.32, 1.12, d.x)${LUCE.map((i) => ` + (c == ${i} ? q * d.x * d.x * (1.05 + 0.6 * sin(uT * 0.9 + raiz.x * 0.35 + raiz.z * 0.22)) : vec3(0.0))`).join('')}; return l + q * uLuzSol * s * d.x * pow(max(dot(normalize(v), uSol), 0.0), 5.0) * 0.9;
    }
    vec2 gira(vec2 p, float a){ float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`;
  const FRAG = `varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }`;
  const CAB = `attribute vec3 aDato; attribute vec4 iA, iB; varying vec3 vC; varying float vD; ${U.GLSL} ${LUZ}`; // iA: x, y, z, giro; iB: talla, azar, campo, daño
  const material = (v) => new THREE.ShaderMaterial({ uniforms: U.comun, side: THREE.DoubleSide, vertexShader: v, fragmentShader: FRAG });
  const VPLANTADA = `${CAB}
    void main(){
      vec3 p = position * iB.x, n = normal; p.xz = gira(p.xz, iA.w); n.xz = gira(n.xz, iA.w); float h = aDato.x, b = h * h; vec2 r = iA.xz;
      float v = racha(r), onda = sin(uT * 2.2 + r.x * 0.9 + r.y * 0.6); p.xz += (vec2(0.8, 0.35) * v * 0.13 + vec2(0.7, 0.3) * onda * 0.03) * b;
      vec2 l = r - uJug.xy; float d = max(length(l), 0.001), e = smoothstep(0.75, 0.2, d) * uJug.z; p.xz += l / d * e * 0.3 * b; p.y *= 1.0 - e * 0.35;
      vec2 lt = r - uTopo.xy; float et = smoothstep(0.95, 0.1, length(lt)) * uTopo.z; p.xz += (normalize(lt + 0.001) * 0.22 + vec2(sin(uT * 43.0 + r.x * 9.0), cos(uT * 37.0 + r.y * 9.0)) * 0.09) * et * b; p.y *= 1.0 + et * 0.12 * sin(uT * 31.0 + r.x * 7.0);
      float t = distance(r, uTira.xy) < uTira.w ? uTira.z : 0.0; p.y *= 1.0 + 0.5 * t; p.xz *= 1.0 - 0.45 * t * (0.4 + h); p.xz += gira(vec2(sin(uT * 60.0) * 0.015 * t, 0.0), iA.w);
      p.xz += vec2(0.10, -0.06) * iB.w * b; p.y *= 1.0 - 0.15 * iB.w; // a medio arrancar queda torcida
      vec3 w = iA.xyz + p; vD = distance(cameraPosition, w); vC = tono(int(iB.z + 0.5), aDato, n, iB.y, iA.xyz, w - cameraPosition);
      float m = uMira.w < 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(r, uMira.xy)) : 0.0; vC *= 1.0 + 0.45 * m * (0.35 + h) + 0.4 * t;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
  const VSUELTA = `${CAB} attribute vec4 iC; /* de dónde salta y cuándo */
    void main(){
      float t = clamp((uT - iC.w) / 0.55, 0.0, 1.0), aire = 4.0 * t * (1.0 - t); vec3 p = position * iB.x * 0.92, n = normal; 
      float a = 1.42 + aire * 1.2 + (1.0 - t) * 5.0; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, iA.w); n.xz = gira(n.xz, iA.w);
      vec3 w = mix(iC.xyz, iA.xyz, t) + p; w.y += 0.05 + 0.05 * fract(iB.y * 7.0) + aire * 0.75; vD = distance(cameraPosition, w); vC = tono(int(iB.z + 0.5), aDato, n, iB.y, iA.xyz, w - cameraPosition) * 1.06;
      float m = uMira.w > 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(iA.xz, uMira.xy)) : 0.0; vC *= 1.0 + 0.4 * m; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
  const VVUELO = `attribute vec3 aDato; attribute vec4 iDe, iA, iB; varying vec3 vC; varying float vD; ${U.GLSL} ${LUZ} /* iDe: desde, cuándo; iA: hasta, cuánto dura; iB: arco, campo, azar, talla final */
    void main(){
      float t = (uT - iDe.w) / iA.w; if (t < 0.0 || t > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 p = position * mix(0.95, iB.w, t), n = normal; float a = iB.z * 6.0 + t * 9.0; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, iB.z * 40.0);
      vec3 w = mix(iDe.xyz, iA.xyz, t * t * (3.0 - 2.0 * t)) + p; w.y += 4.0 * t * (1.0 - t) * iB.x; vD = distance(cameraPosition, w); vC = tono(int(iB.y + 0.5), aDato, n, iB.z, w, w - cameraPosition) * 1.08; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;

  const inst = (v, k) => { const a = new THREE.InstancedBufferAttribute(v, k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const viste = (geo, f) => { geo.setAttribute('position', f.p); geo.setAttribute('normal', f.n); geo.setAttribute('aDato', f.d); geo.setIndex(f.i); return geo; };
  Q.monta = function (escena) {
    esc = escena; Q.pies = new THREE.DataTexture(pies, GW, GH, 1028); /* RedFormat */ Q.pies.magFilter = Q.pies.minFilter = THREE.LinearFilter; Q.pies.needsUpdate = true; { const h = {}, natural = (c, s, l) => { c.getHSL(h); return c.clone().setHSL(h.h, h.s * s, h.l * l); }; for (const q of M.campos) { q.base = natural(q.base, 1.1, 0.78); q.punta = natural(q.punta, 1.05, 0.86); } } U.comun.uBase.value = M.campos.map((q) => q.base); U.comun.uPunta.value = M.campos.map((q) => q.punta); matP = material(VPLANTADA); matS = material(VSUELTA);
    formas = { p: [mata(11, 3, 0.0125, false, 0.13), mata(6, 1, 0.021, false, 0.13), mata(9, 0, 0.055, false, 0.24), mata(6, 0, 0.23, false, 0.5)], s: [mata(8, 2, 0.012, true), mata(5, 1, 0.021, true), mata(6, 0, 0.045, true), mata(5, 0, 0.12, true)] };
    const v = [mata(24, 2, 0.012, true)];
    const g = viste(new THREE.InstancedBufferGeometry(), v[0]); vuelos = ['iDe', 'iA', 'iB'].map((n) => { const a = inst(new Float32Array(VUELOS * 4), 4); g.setAttribute(n, a); return a; }); for (let i = 0; i < VUELOS; i++) vuelos[0].array[i * 4 + 3] = -99; g.instanceCount = VUELOS; const m = new THREE.Mesh(g, material(VVUELO)); m.frustumCulled = false; esc.add(m);
  };
  /** Una mata que vuela de a → b en `dura` segundos. Solo es dibujo. */
  Q.vuela = function (ax, ay, az, bx, by, bz, dura, arco, c, fin = 0.35) { const i = vi * 4; vi = (vi + 1) % VUELOS; vuelos[0].array.set([ax, ay, az, U.comun.uT.value], i); vuelos[1].array.set([bx, by, bz, dura], i); vuelos[2].array.set([arco, c, Math.random(), fin], i); for (const v of vuelos) v.needsUpdate = true; };
  Q.alturaDe = (i) => Y[i];

  function capa(t, cual, n) { // hace sitio para n matas y devuelve la capa
    let c = t[cual]; if (c && c.cabe >= n) return c; if (c) for (const g of c.geos) g.dispose(); const cabe = Math.max(cual === 'p' ? 96 : 48, Math.ceil(n * 1.4)), at = (cual === 'p' ? ['iA', 'iB'] : ['iA', 'iB', 'iC']).map((k) => [k, inst(new Float32Array(cabe * 4), 4)]);
    const geos = formas[cual].map((f) => { const g = viste(new THREE.InstancedBufferGeometry(), f); for (const [k, a] of at) g.setAttribute(k, a); g.instanceCount = 0; return g; });
    if (c) { c.geos = geos; c.at = at; c.cabe = cabe; c.malla.geometry = geos[0]; } else { const malla = new THREE.Mesh(geos[0], cual === 'p' ? matP : matS); malla.frustumCulled = false; malla.matrixAutoUpdate = false; esc.add(malla); c = t[cual] = { geos, at, cabe, malla }; } return c;
  }
  /** Escribe la mata i en el hueco o de una capa. */
  function apunta(c, o, i, s) { const A = c.at[0][1].array, B = c.at[1][1].array; A[o] = X[i]; A[o + 1] = Y[i]; A[o + 2] = Z[i]; A[o + 3] = giro[i]; B[o] = talla[i]; B[o + 1] = (i * 0.6180339) % 1; B[o + 2] = campo[i]; B[o + 3] = s ? 0 : dano[i] / M.campos[campo[i]].dura; if (s) { const C = c.at[2][1].array; C[o] = CX[i]; C[o + 1] = CY[i]; C[o + 2] = CZ[i]; C[o + 3] = T0[i]; } }
  const sube = (c, n) => { for (const [, a] of c.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } };
  function rehace(t) {
    t.sucio = false; const a0 = (t.i % TW) * TROZO, b0 = Math.floor(t.i / TW) * TROZO; let np = 0, ns = 0;
    for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) if (estado[i]) ns++; else np++;
    t.np = np; t.ns = ns; const cuenta = [[0, 0, 0], [0, 0, 0]];
    for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) cuenta[estado[i]][clase(i)]++;
    const va = cuenta.map((q) => [0, q[0], q[0] + q[1]]); t.hasta = cuenta.map((q) => [q[0] + q[1] + q[2], q[0] + q[1] + q[2], q[0] + q[1], q[0]]); const P = np || t.p ? capa(t, 'p', np) : null, S = ns || t.s ? capa(t, 's', ns) : null;
    for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) {
      const s = estado[i]; apunta(s ? S : P, va[s][clase(i)]++ * 4, i, s === SUELTA);
    }
    for (const [c, n, h] of [[P, np, t.hasta[0]], [S, ns, t.hasta[1]]]) if (c) { sube(c, n); c.geos.forEach((g, k) => { g.instanceCount = h[k]; }); }
  }
  /* Más allá de cal.lejos se juntan 4 × 4 trozos en un cuadro que solo lleva las matas de clase 0:
     el horizonte entero sale en unas pocas llamadas. Un cuadro cambiado se rehace, como mucho, una vez por segundo. */
  const LADO = 4, CW = Math.ceil(TW / LADO), CH = Math.ceil(TH / LADO), cuadros = []; for (let i = 0; i < CW * CH; i++) cuadros.push({ i, trozos: [], sucio: true, rehecho: -9, p: null, s: null, np: 0, ns: 0, ve: false });
  const cuadroDe = (i) => cuadros[Math.floor(Math.floor(i / TW) / LADO) * CW + Math.floor((i % TW) / LADO)];
  function rehaceCuadro(q) {
    q.sucio = false; q.rehecho = performance.now(); let np = 0, ns = 0; const l = [];
    for (const t of q.trozos) { const a0 = (t.i % TW) * TROZO, b0 = Math.floor(t.i / TW) * TROZO; for (let b = b0; b < b0 + TROZO; b++) for (let a = a0; a < a0 + TROZO; a++) for (let i = cabeza[b * GW + a]; i >= 0; i = sig[i]) if (!clase(i)) { l.push(i); if (estado[i]) ns++; else np++; } }
    q.np = np; q.ns = ns; const P = np || q.p ? capa(q, 'p', np) : null, S = ns || q.s ? capa(q, 's', ns) : null; let p = 0, s = 0; for (const i of l) { if (estado[i]) apunta(S, s++ * 4, i, true); else apunta(P, p++ * 4, i, false); }
    if (P) sube(P, np); if (S) sube(S, ns); for (const c of [P, S]) if (c) c.geos[3].instanceCount = c === P ? np : ns;
  }
  const bola = new THREE.Sphere(new THREE.Vector3(), 10), bolon = new THREE.Sphere(new THREE.Vector3(), LADO * TROZO * 0.71 + 5), pendientes = [], porLejos = (a, b) => a.d - b.d;
  const ensena = (t, ver, l) => { for (let k = 0; k < 2; k++) { const c = k ? t.s : t.p; if (c) { c.malla.visible = ver && (k ? t.ns : t.np) > 0; c.malla.geometry = c.geos[l]; } } };
  /** Milisegundos por fotograma para rehacer trozos; lo que no quepa espera al siguiente, de cerca a lejos. */
  Q.plazo = 4;
  let piesT = 0;
  Q.dibuja = function (cam, cal) {
    if (piesCambian && Q.pies && performance.now() - piesT > 120) { piesT = performance.now(); piesCambian = 0; Q.pies.needsUpdate = true; }
    cono.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = cam.position, t0 = performance.now(); pendientes.length = 0;
    if (nuevos.length) { for (const t of nuevos) { const q = cuadroDe(t.i); q.trozos.push(t); t.cuadro = q; t.x = GX + ((t.i % TW) + 0.5) * TROZO; t.z = GZ + (Math.floor(t.i / TW) + 0.5) * TROZO; t.y = M.alto(t.x, t.z) + 0.4; q.sucio = true; } nuevos.length = 0; }
    for (const q of cuadros) {
      if (!q.trozos.length) continue; const x = GX + ((q.i % CW) + 0.5) * LADO * TROZO, z = GZ + (Math.floor(q.i / CW) + 0.5) * LADO * TROZO, lado = LADO * TROZO / 2; if (q.y === undefined) q.y = M.alto(x, z); bolon.center.set(x, q.y, z);
      const dist = Math.hypot(Math.max(0, Math.abs(x - c.x) - lado), Math.max(0, Math.abs(z - c.z) - lado)), lejos = dist > cal.lejos, ver = dist < cal.horizonte && cono.intersectsSphere(bolon);
      if (ver && lejos) { if (q.sucio && (q.rehecho < 0 || (t0 - q.rehecho > 1000 && performance.now() - t0 < Q.plazo))) rehaceCuadro(q); ensena(q, true, 3); q.ve = true; } else if (q.ve) { ensena(q, false, 3); q.ve = false; }
      for (const t of q.trozos) {
        bola.center.set(t.x, t.y, t.z); const si = ver && !lejos && cono.intersectsSphere(bola), d = Math.max(0, bola.center.distanceTo(c) - 8); if (si && t.sucio) { t.d = d; pendientes.push(t); }
        ensena(t, si, d < cal.cerca ? 0 : d < cal.medio ? 1 : d < cal.lejos ? 2 : 3); t.nivel = d < cal.cerca ? 0 : d < cal.medio ? 1 : d < cal.lejos ? 2 : 3;
      }
    }
    pendientes.sort(porLejos); for (const t of pendientes) { rehace(t); ensena(t, true, t.nivel); if (performance.now() - t0 > Q.plazo) break; }
  };
})();
