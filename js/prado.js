/* PRADO — la hierba corta que cubre el suelo alrededor del jugador. No se corta: es paisaje.
   Va por baldosas de 6 m que se siembran la primera vez que hacen falta y se guardan. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, P = K.Prado = {}, L = 6, PASO = 0.3, baldosas = new Map(), cono = new THREE.Frustum(), m4 = new THREE.Matrix4(), bola = new THREE.Sphere(new THREE.Vector3(), 4.6), uRadio = { value: 20 }; let formas, mat, esc;
  P.monta = function (escena) {
    esc = escena; const viste = (f) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', f.p); g.setAttribute('normal', f.n); g.setAttribute('aDato', f.d); g.setIndex(f.i); return g; }; formas = [K.Matas.mata(20, 1, 0.0125), K.Matas.mata(11, 0, 0.028)].map((f) => () => viste(f));
    mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({ uRadio }, U.comun), vertexShader: `attribute vec3 aDato; attribute vec4 iA; uniform float uRadio; varying vec3 vC; varying float vD; ${U.GLSL}
      void main(){
        float d0 = distance(iA.xyz, cameraPosition), k = smoothstep(uRadio, uRadio * 0.72, d0), a = fract(iA.w) * 6.283, t = floor(iA.w) * 0.01; vec3 p = position * vec3(0.95, t * k, 0.95), n = normal; float s = sin(a), c = cos(a); p.xz = mat2(c, s, -s, c) * p.xz; n.xz = mat2(c, s, -s, c) * n.xz;
        float h = aDato.x, v = racha(iA.xz); p.xz += (vec2(0.8, 0.35) * v * 0.07 + 0.015 * sin(uT * 2.1 + iA.x + iA.z)) * h * h * k; vec2 l = iA.xz - uJug.xy; float e = smoothstep(0.7, 0.15, length(l)) * uJug.z; p.y *= 1.0 - 0.6 * e;
        vec3 w = iA.xyz + p; vec3 q = cesped(w.xz) * mix(0.55, 1.45, h) * (0.85 + 0.3 * fract(aDato.z * 7.0)); q = mix(q, vec3(0.42, 0.50, 0.03), step(0.9, aDato.z) * h * 0.6); float so = solDa(iA.xyz + vec3(0.0, 0.1, 0.0));
        vC = ilumina(q, normalize(n * 0.5 + vec3(0.0, 1.0, 0.0)), so) + q * uLuzSol * so * h * pow(max(dot(normalize(w - cameraPosition), uSol), 0.0), 5.0) * 0.8; vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`, fragmentShader: `varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  };
  function siembra(a, b) {
    const x0 = a * L, z0 = b * L, rnd = U.azar(a * 7919 + b * 104729), d = [], E = K.Escenario; for (let i = 0; i < L / PASO; i++) for (let j = 0; j < L / PASO; j++) { const x = x0 + (i + rnd()) * PASO, z = z0 + (j + rnd()) * PASO, alta = rnd(), mancha = Math.sin(x * 0.7 + 1.3) * Math.sin(z * 0.8) > 0.55; if (M.campoEn(x, z, 0.35) || M.enCueva(x, z, 3) || E.cercaCamino(x, z, 0.05) || (Math.abs(x) < 8.2 && z > -17.2 && z < -7.8) || Math.hypot(x * 0.8, z + 2) < 7.2) continue; d.push(x, M.alto(x, z) - 0.015, z, Math.floor(U.mez(22, mancha ? 62 : 40, alta)) + rnd() * 0.99); }
    const n = d.length / 4, at = new THREE.InstancedBufferAttribute(new Float32Array(d), 4), geos = formas.map((f) => { const g = f(); g.setAttribute('iA', at); g.instanceCount = n; return g; }), m = new THREE.Mesh(geos[0], mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; if (n) esc.add(m); return { m, geos, n, x: x0 + L / 2, z: z0 + L / 2, y: M.alto(x0 + L / 2, z0 + L / 2) };
  }
  P.dibuja = function (cam, cal) {
    uRadio.value = cal.prado; const c = cam.position, R = cal.prado + 4, a0 = Math.floor((c.x - R) / L), a1 = Math.floor((c.x + R) / L), b0 = Math.floor((c.z - R) / L), b1 = Math.floor((c.z + R) / L); cono.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const q of baldosas.values()) q.m.visible = false; let nuevas = baldosas.size ? 6 : 1e9;
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = a + ',' + b; let q = baldosas.get(k); bola.center.set((a + 0.5) * L, q ? q.y : c.y - 1.5, (b + 0.5) * L); const d = bola.center.distanceTo(c); if (d > R + 1 || !cono.intersectsSphere(bola)) continue; if (!q) { if (nuevas-- <= 0) continue; baldosas.set(k, q = siembra(a, b)); } if (q.n) { q.m.visible = true; q.m.geometry = q.geos[d < 11 ? 0 : 1]; } }
    if (baldosas.size > 500) for (const [k, q] of baldosas) { if (q.m.visible) continue; esc.remove(q.m); for (const g of q.geos) g.dispose(); baldosas.delete(k); if (baldosas.size < 350) break; }
  };
})();
