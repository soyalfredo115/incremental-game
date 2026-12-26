/* FAROS — cuando a un campo le queda muy poco, un rayo de luz marca cada mata que falta y cada bala por vender. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, C = K.Cosas, F = K.Faros = { POCAS: 60, TOPE: 72, lista: [] }; let at, g, reloj = 0;
  F.monta = function (esc) {
    g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); at = new THREE.InstancedBufferAttribute(new Float32Array(F.TOPE * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', at); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U.comun, transparent: true, depthWrite: false, blending: 2, side: THREE.DoubleSide, vertexShader: 'attribute vec4 iA; uniform float uT; varying vec2 q; varying float a; void main(){ q = position.xy; vec2 d = cameraPosition.xz - iA.xz; float l = max(length(d), 0.01); vec3 w = iA.xyz; w.xz += vec2(d.y, -d.x) / l * position.x * iA.w * (1.0 + l * 0.012); w.y += position.y * (3.2 + l * 0.05); a = smoothstep(0.6, 2.4, l) * (0.8 + 0.2 * sin(uT * 2.6 + iA.x * 3.0)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }', fragmentShader: `varying vec2 q; varying float a; void main(){ float c = 1.0 - abs(q.x), k = a * pow(1.0 - q.y, 1.6) * (0.35 * c * c + 0.65 * smoothstep(0.72, 1.0, c)); gl_FragColor = vec4(vec3(1.0, 0.80, 0.34) * k * 0.75, k);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; F.malla = m; esc.add(m);
  };
  /** Las matas que faltan en ese campo, si son pocas. Se buscan una vez y luego solo se van tachando. */
  F.faltan = function (q) {
    const n = q.plantadas + q.sueltas; if (q.hecho || !n || n > F.POCAS) { q.faros = null; return []; }
    if (!q.faros) { q.faros = []; for (let i = q.primera; i < q.primera + q.total; i++) if (Q.estado[i] !== Q.FUERA) q.faros.push(i); } return (q.faros = q.faros.filter((i) => Q.estado[i] !== Q.FUERA));
  };
  F.anda = function (dt) {
    reloj -= dt; if (reloj > 0) return; reloj = 0.25; const l = F.lista; l.length = 0; for (const q of M.campos) for (const i of F.faltan(q)) if (l.length < F.TOPE) l.push([Q.x[i], M.alto(Q.x[i], Q.z[i]), Q.z[i], 0.16]);
    for (const b of C.balas) if (l.length < F.TOPE && b.carga.por.some((k, c) => k && K.Robots.ultima(c))) l.push([b.x, M.alto(b.x, b.z) + 0.3, b.z, 0.4]);
    l.forEach((p, i) => at.array.set(p, i * 4)); at.needsUpdate = true; g.instanceCount = l.length; F.malla.visible = l.length > 0;
  };
})();
