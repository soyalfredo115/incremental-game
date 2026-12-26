/* AMBIENTE — lo menudo que da vida: polen que flota, mariposas y las briznas que saltan al cortar.
   Todo se mueve en la tarjeta a partir del reloj; aquí solo se apuntan los datos. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, A = K.Ambiente = {}, N = 360; let de, va, n = 0;
  const LUZ = `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, inst = (v, k) => new THREE.InstancedBufferAttribute(new Float32Array(v), k);
  const malla = (esc, g, op) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: U.comun, side: THREE.DoubleSide }, op))); m.frustumCulled = false; esc.add(m); return m; };
  const forma = (p) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); return g; };

  A.monta = function (esc) {
    const rnd = U.azar(5), azar = (k, f) => { const l = []; for (let i = 0; i < k; i++) l.push(...f()); return l; };
    { // polen: siempre los mismos puntos, repetidos en un cubo de 26 m alrededor de la cámara
      const g = forma([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]); g.setAttribute('iA', inst(azar(220, () => [rnd() * 26, rnd() * 9, rnd() * 26, rnd()]), 4)); g.instanceCount = 220;
      malla(esc, g, { transparent: true, depthWrite: false, vertexShader: `attribute vec4 iA; varying vec2 q; varying float a; ${U.GLSL} void main(){ q = position.xy; vec3 p = iA.xyz + vec3(uT * 0.35 + sin(uT * 0.5 + iA.w * 30.0), sin(uT * 0.7 + iA.w * 50.0) * 0.5, uT * 0.15 + cos(uT * 0.4 + iA.w * 20.0)); p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz, 26.0) - 13.0; p.y = cameraPosition.y + mod(p.y - cameraPosition.y, 9.0) - 3.0; vec4 v = viewMatrix * vec4(p, 1.0); float d = -v.z; a = smoothstep(13.0, 8.0, d) * smoothstep(0.8, 2.2, d) * (0.5 + 0.5 * sin(uT * 1.3 + iA.w * 60.0)); v.xy += position.xy * (0.012 + 0.016 * iA.w); gl_Position = projectionMatrix * v; }`, fragmentShader: 'varying vec2 q; varying float a; void main(){ float k = smoothstep(1.0, 0.2, length(q)) * a; if (k < 0.02) discard; gl_FragColor = vec4(1.0, 0.95, 0.72, k * 0.75);' + LUZ });
    }
    { // mariposas: dan vueltas sobre las flores de cada región
      const g = forma([0, 0, -0.5, 1, 0, -0.75, 0.75, 0, 0.55, 0, 0, -0.5, 0.75, 0, 0.55, 0, 0, 0.35, 0, 0, -0.5, -1, 0, -0.75, -0.75, 0, 0.55, 0, 0, -0.5, -0.75, 0, 0.55, 0, 0, 0.35]), s = azar(70, () => { const r = M.regiones[rnd() * 6 | 0], x = U.mez(r.x0 + 2, r.x1 - 2, rnd()), z = U.mez(r.z0 + 2, r.z1 - 2, rnd()); return [x, M.alto(x, z) + 1, z, rnd()]; }); g.setAttribute('iA', inst(s, 4)); g.instanceCount = 70;
      malla(esc, g, { vertexShader: `attribute vec4 iA; varying vec3 vC; varying float vD; varying vec2 q; ${U.GLSL} void main(){ float t = uT * (0.35 + 0.2 * iA.w) + iA.w * 60.0; vec3 c = iA.xyz + vec3(sin(t) * 2.4 + sin(t * 2.7) * 0.7, sin(t * 3.1) * 0.35 + sin(uT * 7.0 + iA.w * 9.0) * 0.06, cos(t * 0.8) * 2.4), e = vec3(cos(t) * 2.4 + cos(t * 2.7) * 1.9, 0.0, -sin(t * 0.8) * 1.9); float a = atan(e.x, e.z), b = sin(uT * 17.0 + iA.w * 40.0) * 1.05 + 0.25; q = position.xz; vec3 p = vec3(position.x * cos(b), abs(position.x) * sin(b), -position.z) * 0.05; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; vec3 w = c + p; float k = fract(iA.w * 7.0); vC = k < 0.4 ? vec3(0.95, 0.42, 0.06) : k < 0.7 ? vec3(0.95, 0.88, 0.55) : vec3(0.25, 0.55, 0.95); vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, fragmentShader: `varying vec3 vC; varying float vD; varying vec2 q; ${U.GLSL} void main(){ float o = max(smoothstep(0.62, 0.8, length(q * vec2(0.85, 1.0))), smoothstep(0.1, 0.04, abs(q.x))); gl_FragColor = vec4(lejania(mix(vC, vec3(0.05, 0.03, 0.03), o), vD), 1.0);` + LUZ });
    }
    { // briznas que saltan
      const g = forma([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]); de = inst(new Array(N * 4).fill(-99), 4); va = inst(new Array(N * 4).fill(0), 4); for (const a of [de, va]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iDe', de); g.setAttribute('iVa', va); g.instanceCount = N;
      malla(esc, g, { vertexShader: `attribute vec4 iDe, iVa; varying vec3 vC; uniform vec3 uPunta[${M.campos.length}]; ${U.GLSL} void main(){ float t = uT - iDe.w; if (t < 0.0 || t > 0.95) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float z = fract(iVa.w), a = t * (6.0 + 9.0 * z) + z * 40.0; vec3 p = position * vec3(0.017, 0.15, 1.0) * smoothstep(0.95, 0.6, t); p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; p.xz = mat2(cos(z * 20.0), sin(z * 20.0), -sin(z * 20.0), cos(z * 20.0)) * p.xz; vec3 w = iDe.xyz + iVa.xyz * t * (1.0 - 0.3 * t) + vec3(0.0, -4.6 * t * t, 0.0) + p; vC = uPunta[int(iVa.w)] * (0.9 + 0.7 * z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);' + LUZ });
    }
  };
  /** Salta un puñado de briznas del color del campo c, según cuántas matas se han cortado. */
  A.trozos = function (x, z, matas, c) {
    const k = Math.min(36, 3 + Math.round(2 * Math.sqrt(matas))), R = 0.1 + 0.1 * Math.sqrt(matas), y = M.alto(x, z) + 0.42, t = U.comun.uT.value;
    for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R, v = 0.5 + Math.random() * 1.3; de.array.set([x + Math.cos(a) * d, y, z + Math.sin(a) * d, t + Math.random() * 0.06], n * 4); va.array.set([Math.cos(a) * v, 1.7 + Math.random() * 1.9, Math.sin(a) * v, c + Math.random() * 0.98], n * 4); n = (n + 1) % N; } de.needsUpdate = va.needsUpdate = true;
  };
})();
