/* HIERBA — dibuja los millones de briznas en unas pocas llamadas.
   - Hay UNA baldosa de 4 × 4 m con todas sus matas, y se repite por el mapa.
   - Las matas llevan un rango de 0 a 1. Cuanto más lejos está una mata, menos rangos
     sobreviven y más se ensanchan los que quedan. Va mata a mata y de forma continua,
     así que no hay saltos al acercarse.
   - Cada baldosa visible va al nivel que dibuja solo las matas que le hacen falta. */
'use strict';
(function () {
  const U = K.U, C = K.Campo, H = K.Hierba = {};
  const ALTO = 0.5, FRAC = [1, 0.7, 0.48, 0.33, 0.23, 0.16, 0.11, 0.076, 0.052, 0.036, 0.025, 0.017], CURVOS = 3; // los primeros niveles llevan briznas curvas
  const u = { uCerca: { value: 9 }, uDensidad: { value: 1 } };
  let niveles = [], flores, textura, baldosas = [], porBaldosa = [];
  const cono = new THREE.Frustum(), m4 = new THREE.Matrix4(), bola = new THREE.Sphere(new THREE.Vector3(), 3.7);

  const PALETA = 'uniform vec3 uBase[6], uPunta[6], uSeca[6], uSegada[6]; uniform float uAlto[6], uFrente[6];';
  /* lo que hace la mata esté donde esté: cortada, viento, apartarse de la podadora */
  const MATA = `
    vec4 k; float pie, viento;
    void lee(vec2 raiz, int z){
      k = corte(raiz); vec2 centro = uOrigen + (floor((raiz - uOrigen) / uZona) + 0.5) * uZona;
      pie = (1.0 - step(0.5, k.r)) * smoothstep(0.0, 2.5, uFrente[z] - distance(raiz, centro)); viento = racha(raiz);
    }
    vec3 mueve(vec3 p, vec2 raiz, float h){
      float b = h * h, onda = sin(uT * 2.1 + raiz.x * 0.9 + raiz.y * 0.6) + 0.5 * sin(uT * 4.7 + raiz.x * 2.6);
      p.xz += (vec2(0.85, 0.35) * viento * 0.2 + vec2(0.8, 0.4) * onda * 0.035) * b * pie; p.y -= viento * 0.05 * b * pie;
      vec2 lejos = raiz - uPod.xy; float d = max(length(lejos), 0.001), e = smoothstep(uPod.z * 1.9, uPod.z * 0.8, d) * pie;
      p.xz += lejos / d * e * 0.28 * b; p.y -= e * 0.12 * b;
      p.xz += (k.gb * 2.0 - 1.0) * 0.06 * b * k.r; return p;
    }`;
  const FRAG = `precision highp float; varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);
        #include <colorspace_fragment>
    }`;
  const material = (vert) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U.comun, u), side: THREE.DoubleSide, vertexShader: vert, fragmentShader: FRAG });

  const VHIERBA = `
    attribute vec2 aRaiz, aLado; attribute vec3 aDesp; attribute vec2 aDato; attribute vec4 iBald; varying vec3 vC; varying float vD; uniform float uCerca, uDensidad;
    ${U.GLSL} ${PALETA} ${MATA}
    vec2 gira(vec2 p, float r){ return r < 0.5 ? p : r < 1.5 ? vec2(-p.y, p.x) : r < 2.5 ? -p : vec2(p.y, -p.x); }
    void main(){
      vec2 raiz = iBald.xy + gira(aRaiz - 2.0, iBald.z) + 2.0; int z = int(iBald.w + 0.5); lee(raiz, z);
      float suelo = altura(raiz), h = aDato.x, d = distance(cameraPosition, vec3(raiz.x, suelo, raiz.y));
      float f = uDensidad * min(1.0, pow(uCerca / d, 1.5)), viva = clamp((f * 1.25 - aDato.y) / (0.25 * f), 0.0, 1.0), ancho = min(pow(1.0 / f, 0.8), 16.0);
      vec3 p = vec3(gira(aDesp.xz, iBald.z), aDesp.y).xzy; p.xz += gira(aLado, iBald.z) * ancho; p *= viva;
      p.y *= mix(0.24, uAlto[z], pie); p = mueve(p, raiz, h);
      vec3 w = vec3(raiz.x + p.x, suelo + p.y, raiz.y + p.z);
      float tinte = 0.5 + 0.5 * sin(raiz.x * 0.31 + sin(raiz.y * 0.23) * 2.0) * cos(raiz.y * 0.19), lej = smoothstep(8.0, 45.0, d), hh = mix(h, 0.35 + 0.65 * h, lej);
      vec3 punta = mix(uPunta[z], uSeca[z], tinte * 0.5 + viento * 0.35), alta = mix(uBase[z], punta, hh);
      vec3 segada = mix(uBase[z] * 1.6, uSegada[z], 0.4 + 0.6 * hh) * (1.0 + 0.22 * franja(k));
      vec3 v = normalize(w - cameraPosition); float contra = pow(max(dot(v, uSol), 0.0), 3.0);
      vC = mix(segada, alta * (0.94 + 0.12 * fract(aDato.y * 97.0)) + punta * contra * h * 0.45, pie);
      vC *= 1.0 + 0.5 * mira(raiz) * pie * (0.3 + 0.7 * h); vC *= (1.0 - 0.36 * nube(raiz)) * mix(sombra(raiz), 1.0, h * pie * 0.7); vD = d;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;
  const VFLOR = `
    attribute vec3 iFlor; attribute vec3 iTono; attribute vec4 aParte; varying vec3 vC; varying float vD; ${U.GLSL} ${PALETA} ${MATA}
    void main(){
      vec2 raiz = iFlor.xy; int z = int(iFlor.z + 0.5); lee(raiz, z); float s = altura(raiz), h = aParte.x;
      vec3 p = position; p.y *= pie * uAlto[z]; p.xz *= smoothstep(0.0, 0.3, pie); p = mueve(p, raiz, h);
      vec3 w = vec3(raiz.x + p.x, s + p.y, raiz.y + p.z); vD = distance(cameraPosition, w);
      vC = (aParte.y > 1.5 ? vec3(1.0, 0.55, 0.03) : aParte.y > 0.5 ? iTono * aParte.z : uBase[z]) * (1.0 - 0.3 * nube(raiz)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`;

  function baldosa() {
    const rnd = U.azar(21), n = C.MATAS, B = C.POR_MATA, raiz = new Float32Array(n * B * 5 * 2), lado = new Float32Array(n * B * 5 * 2), desp = new Float32Array(n * B * 5 * 3), dato = new Float32Array(n * B * 5 * 2), curva = new Uint16Array(n * B * 9), recta = new Uint16Array(n * B * 3);
    let v = 0, a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const [rx, rz] = C.matas[i], tam = U.mez(0.75, 1.2, rnd()), giro = rnd() * 6.283, rango = i / n;
      for (let j = 0; j < B; j++) {
        const g = giro + 6.283 * j / B + U.mez(-0.4, 0.4, rnd()), ox = Math.cos(g), oz = Math.sin(g), an = U.mez(0.013, 0.021, rnd()) * tam, sep = U.mez(0.01, 0.07, rnd()) * tam, h = ALTO * U.mez(0.65, 1, rnd()) * tam, cae = h * U.mez(0.3, 0.55, rnd()), v0 = v;
        for (const [q, y, l, dd] of [[-1, 0, 1, 0], [1, 0, 1, 0], [1, 0.55, 0.8, 0.26], [-1, 0.55, 0.8, 0.26], [0, 1, 0, 1]]) {
          raiz.set([rx, rz], v * 2); desp.set([ox * (sep + cae * dd), y * h, oz * (sep + cae * dd)], v * 3); lado.set([-oz * an * q * l, ox * an * q * l], v * 2); dato.set([y, rango], v * 2); v++;
        }
        curva.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3, v0 + 3, v0 + 2, v0 + 4], a); a += 9; recta.set([v0, v0 + 1, v0 + 4], b); b += 3;
      }
    }
    const at = (d, k) => new THREE.BufferAttribute(d, k);
    return { raiz: at(raiz, 2), lado: at(lado, 2), desp: at(desp, 3), dato: at(dato, 2), curva: at(curva, 1), recta: at(recta, 1) };
  }

  function flor() {
    const p = [], d = [], y = ALTO * 1.12, tri = (a, b, c, h, q, l) => { p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) d.push(h[i], q, l, 0); };
    tri([-0.012, 0, 0], [0.012, 0, 0], [0, y, 0], [0, 0, 1], 0, 1);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472, r = 0.1, P = (g, s, e) => [Math.cos(g) * r * s, y + e, Math.sin(g) * r * s], l = 0.86 + 0.14 * (i % 2); tri([0, y, 0], P(a - 0.36, 1, 0.025), P(a + 0.36, 1, 0.025), [1, 1, 1], 1, l); tri([0, y + 0.022, 0], P(a - 0.53, 0.38, 0.022), P(a + 0.53, 0.38, 0.022), [1, 1, 1], 2, 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aParte', new THREE.BufferAttribute(new Float32Array(d), 4)); return g;
  }
  const inst = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

  H.monta = function (esc) {
    const q = U.comun, zs = C.zonas; q.uOrigen.value.set(C.x0, C.z0); q.uTam.value.set(C.x1 - C.x0, C.z1 - C.z0); q.uZona.value.set(C.ANCHO, C.LARGO);
    q.uBase.value = zs.map((z) => z.base); q.uPunta.value = zs.map((z) => z.punta); q.uSeca.value = zs.map((z) => z.seca); q.uSegada.value = zs.map((z) => z.segada); q.uAlto.value = zs.map((z) => z.alto); q.uFrente.value = zs.map((z) => z.frente);
    textura = new THREE.DataTexture(C.pix, C.W, C.H, THREE.RGBAFormat, THREE.UnsignedByteType); textura.minFilter = textura.magFilter = THREE.LinearFilter; textura.needsUpdate = true; q.uCorte.value = textura;

    for (let j = 0; j < C.TZ * C.FILAS; j++) for (let i = 0; i < C.TX * C.COLS; i++) { const x = C.x0 + i * 4, z = C.z0 + j * 4; baldosas.push({ x, z, y: U.loma(x + 2, z + 2), r: C.giros[baldosas.length], zona: Math.floor(j / C.TZ) * C.COLS + Math.floor(i / C.TX) }); porBaldosa.push([]); }
    const g = baldosa(), mat = material(VHIERBA);
    niveles = FRAC.map((f, i) => {
      const geo = new THREE.InstancedBufferGeometry(), por = i < CURVOS ? 9 : 3; geo.setAttribute('aRaiz', g.raiz); geo.setAttribute('aLado', g.lado); geo.setAttribute('aDesp', g.desp); geo.setAttribute('aDato', g.dato); geo.setIndex(por === 9 ? g.curva : g.recta); geo.setDrawRange(0, Math.ceil(C.MATAS * f) * C.POR_MATA * por);
      const at = inst(baldosas.length, 4); geo.setAttribute('iBald', at); geo.instanceCount = 0; const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = i; esc.add(m); return { f, geo, at };
    });
    const rnd = U.azar(5), TONOS = [[1, 0.96, 0.9], [1, 0.96, 0.9], [0.98, 0.42, 0.55], [0.95, 0.75, 0.15], [0.55, 0.5, 0.98]].map((t) => U.color(...t)); let nf = 0;
    for (const z of zs) for (let i = 0; i < z.flores; i++) { const x = z.x0 + rnd() * C.ANCHO, zz = z.z0 + rnd() * C.LARGO, t = TONOS[z.i === 3 ? rnd() * 5 | 0 : 0]; porBaldosa[Math.floor((zz - C.z0) / 4) * C.TX * C.COLS + Math.floor((x - C.x0) / 4)].push([x, zz, z.i, t.r, t.g, t.b]); nf++; }
    const fg = flor(); flores = { geo: fg, a: inst(nf, 3), b: inst(nf, 3) }; fg.setAttribute('iFlor', flores.a); fg.setAttribute('iTono', flores.b); fg.instanceCount = 0; const fm = new THREE.Mesh(fg, material(VFLOR)); fm.frustumCulled = false; fm.renderOrder = FRAC.length; esc.add(fm);
  };

  /** Sube a la tarjeta solo el rectángulo que ha cambiado. */
  function sube(R) {
    const s = C.sucio, t = R.properties.get(textura).__webglTexture; if (!s || !t) return; const gl = R.getContext(); C.sucio = null;
    R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, C.W); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, s[0]); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, s[1]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, s[0], s[1], s[2] - s[0] + 1, s[3] - s[1] + 1, gl.RGBA, gl.UNSIGNED_BYTE, C.pix);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }

  /** Reparte las baldosas visibles entre los niveles. */
  H.dibuja = function (R, cam, cal) {
    sube(R); u.uCerca.value = cal.cerca; u.uDensidad.value = cal.densidad; C.zonas.forEach((z, i) => { U.comun.uFrente.value[i] = z.frente; });
    cono.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const n = FRAC.map(() => 0), c = cam.position; let nf = 0;
    for (let i = 0; i < baldosas.length; i++) {
      const b = baldosas[i]; bola.center.set(b.x + 2, b.y + 0.5, b.z + 2); if (!cono.intersectsSphere(bola)) continue;
      const d = Math.max(0.01, bola.center.distanceTo(c) - 3), f = Math.min(1, cal.densidad * 1.25 * Math.min(1, Math.pow(cal.cerca / d, 1.5))); let l = FRAC.length - 1; while (l > 0 && FRAC[l] < f) l--;
      niveles[l].at.array.set([b.x, b.z, b.r, b.zona], n[l]++ * 4);
      if (d < cal.flores) for (const q of porBaldosa[i]) { const o = nf++ * 3, A = flores.a.array, B = flores.b.array; A[o] = q[0]; A[o + 1] = q[1]; A[o + 2] = q[2]; B[o] = q[3]; B[o + 1] = q[4]; B[o + 2] = q[5]; }
    }
    niveles.forEach((q, i) => { q.geo.instanceCount = n[i]; q.at.clearUpdateRanges(); q.at.addUpdateRange(0, n[i] * 4); q.at.needsUpdate = true; });
    flores.geo.instanceCount = nf; for (const a of [flores.a, flores.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, nf * 3); a.needsUpdate = true; }
  };
})();
