/* EFECTOS — los recortes que salen volando. Cada uno se lanza una vez y la tarjeta
   calcula su vuelo, así que no cuestan nada por fotograma. */
'use strict';
(function () {
  const U = K.U, X = K.Efectos = {}, N = 700; let geo, sig = 0, a, b, c;
  X.monta = function (esc) {
    geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.026, -0.1, 0, 0.026, -0.1, 0, 0.009, 0.1, 0.03]), 3));
    const at = (k) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); q.setUsage(THREE.DynamicDrawUsage); return q; }; a = at(4); b = at(4); c = at(3); for (let i = 0; i < N; i++) a.array[i * 4 + 3] = -99;
    geo.setAttribute('iSale', a); geo.setAttribute('iVel', b); geo.setAttribute('iTono', c); geo.instanceCount = N;
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U.comun, vertexShader: `attribute vec4 iSale, iVel; attribute vec3 iTono; varying vec3 vC; ${U.GLSL}
      void main(){ float t = uT - iSale.w, v = 1.15; if (t < 0.0 || t > v) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float f = (1.0 - exp(-1.6 * t)) / 1.6; vec3 p = iSale.xyz + iVel.xyz * f; p.y = max(p.y - 4.6 * t * t, altura(p.xz) + 0.05);
        float g = iVel.w * 9.0 + t * (iVel.w - 0.5) * 34.0, s = sin(g), k = cos(g); vec3 q = position * sqrt(max(uPod.z, 0.42) / 0.55) * (1.0 - smoothstep(0.75, v, t)); q.xy = vec2(k * q.x - s * q.y, s * q.x + k * q.y); q.yz = vec2(k * q.y - s * q.z, s * q.y + k * q.z); vC = iTono; gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`,
      fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 20; esc.add(m);
  };
  /** Suelta n recortes del color de la zona desde (x, y, z) hacia (vx, vy, vz). */
  X.recortes = function (n, x, y, z, vx, vy, vz, zona, tam) {
    const r = Math.random;
    for (; n > 0; n--) { const i = sig, t = r(), p = zona.punta, q = zona.segada, l = 1 + r() * 0.6; sig = (sig + 1) % N; a.array.set([x + (r() - 0.5) * 0.4 * tam, y + r() * 0.12, z + (r() - 0.5) * 0.4 * tam, U.comun.uT.value], i * 4); b.array.set([vx + (r() - 0.5) * 2.4, vy + r() * 2, vz + (r() - 0.5) * 2.4, r()], i * 4); c.array.set([U.mez(p.r, q.r, t) * l, U.mez(p.g, q.g, t) * l, U.mez(p.b, q.b, t) * l], i * 3); }
    a.needsUpdate = b.needsUpdate = c.needsUpdate = true;
  };
})();
