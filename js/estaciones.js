/* ESTACIONES — cada vuelta al mapa lo viste de otra estación: primavera, verano, otoño e invierno, y otra vez.
   Todo sale de unos pocos números compartidos con los dibujos (U.comun): el tinte de lo verde, el cielo y las luces.
   Al cambiar de estación se pasa de unos a otros en unos segundos. Aquí van también las hojas y la nieve que caen. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, q = U.comun, T = K.Estaciones = {}, c = (r, g, b) => new THREE.Color(r, g, b), hex = (h) => new THREE.Color(h);
  /* tinte, tinte2: a qué color va lo verde (por su claridad) y cuánto; base, punta: lo mismo para las matas; cae: 1 hojas, 2 nieve */
  const L = [
    { nombre: 'Primavera', tinte: c(1, 1, 1), tinte2: c(1, 1, 1), k: 0, mata: [c(1, 1, 1), c(1, 1, 1), 0], sol: hex(0xffe3a8), fuerza: 4.6, cielo: hex(0xbfe4ff), suelo: hex(0x8a8f3a), luz: 1.7, cenit: c(0.004, 0.30, 0.66), raso: c(0.26, 0.72, 0.90), nubes: 1, cae: 0 },
    { nombre: 'Verano', tinte: c(1.5, 1.32, 0.16), tinte2: c(1.2, 1.36, 0.14), k: 0.62, mata: [c(0.9, 1.1, 0.1), c(1.75, 1.32, 0.22), 0.55], sol: hex(0xffd48a), fuerza: 5.1, cielo: hex(0xc4e2ff), suelo: hex(0xa88f3a), luz: 1.6, cenit: c(0.002, 0.23, 0.62), raso: c(0.42, 0.70, 0.82), nubes: 0.75, cae: 0 },
    { nombre: 'Otoño', tinte: c(2.5, 0.80, 0.07), tinte2: c(2.1, 1.25, 0.09), k: 0.86, mata: [c(1.25, 0.95, 0.12), c(2.25, 1.02, 0.16), 0.72], sol: hex(0xffc37a), fuerza: 4.5, cielo: hex(0xd6d8f2), suelo: hex(0x9a6a34), luz: 1.75, cenit: c(0.05, 0.24, 0.52), raso: c(0.62, 0.62, 0.66), nubes: 1.15, cae: 1 },
    { nombre: 'Invierno', tinte: c(2.0, 2.25, 2.55), tinte2: c(1.7, 2.05, 2.45), k: 0.88, mata: [c(0.55, 1.15, 1.05), c(1.75, 2.0, 2.2), 0.80], sol: hex(0xffe9cf), fuerza: 3.7, cielo: hex(0xc9dcff), suelo: hex(0x8794b0), luz: 1.9, cenit: c(0.07, 0.30, 0.60), raso: c(0.60, 0.76, 0.88), nubes: 1.25, cae: 2 },
  ];
  T.lista = L; T.cual = () => E.vuelta() % 4; T.nombre = (n = E.vuelta()) => L[n % 4].nombre;
  let es = null, de = null, va = 1, meta = -1, matas; const niebla0 = q.uNiebla.value.clone();
  const copia = (s) => ({ tinte: s.tinte.clone(), tinte2: s.tinte2.clone(), k: s.k, mata: [s.mata[0].clone(), s.mata[1].clone(), s.mata[2]], sol: s.sol.clone(), fuerza: s.fuerza, cielo: s.cielo.clone(), suelo: s.suelo.clone(), luz: s.luz, cenit: s.cenit.clone(), raso: s.raso.clone(), nubes: s.nubes });
  const entre = (a, b, k) => { for (const n in a) { if (typeof a[n] === 'number') es[n] = U.mez(a[n], b[n], k); else if (n === 'mata') { es.mata[0].lerpColors(a.mata[0], b.mata[0], k); es.mata[1].lerpColors(a.mata[1], b.mata[1], k); es.mata[2] = U.mez(a.mata[2], b.mata[2], k); } else es[n].lerpColors(a[n], b[n], k); } };
  const tine = (o, a, t, k) => { const l = a.r * 0.35 + a.g * 0.55 + a.b * 0.1; o.setRGB(U.mez(a.r, t.r * l, k), U.mez(a.g, t.g * l, k), U.mez(a.b, t.b * l, k)); };
  function aplica() {
    q.uEst.value.copy(es.tinte); q.uEst2.value.copy(es.tinte2); q.uEstK.value = es.k; q.uCenit.value.copy(es.cenit); q.uRaso.value.copy(es.raso); q.uNubes.value = es.nubes; q.uNiebla.value.copy(niebla0).lerp(es.raso, es.k * 0.45);
    const { sol, cielito } = K.Escenario.luces(); sol.color.copy(es.sol); sol.intensity = es.fuerza; cielito.color.copy(es.cielo); cielito.groundColor.copy(es.suelo); cielito.intensity = es.luz; q.uLuzSol.value.copy(es.sol).multiplyScalar(es.fuerza / Math.PI); q.uLuzCielo.value.copy(es.cielo).multiplyScalar(es.luz / Math.PI); q.uLuzSuelo.value.copy(es.suelo).multiplyScalar(es.luz / Math.PI);
    if (oscuro) { const a = 1 - oscuro * 0.97, m = new THREE.Color(0.24, 0.36, 0.74), n = new THREE.Color(0.05, 0.24, 0.30); sol.intensity *= a; q.uLuzSol.value.multiplyScalar(a); q.uLuzCielo.value.lerp(m.clone().multiplyScalar(0.42), oscuro); q.uLuzSuelo.value.lerp(n, oscuro); cielito.color.lerp(m, oscuro); cielito.groundColor.lerp(n, oscuro); cielito.intensity = U.mez(es.luz, 1.45, oscuro); q.uNiebla.value.lerp(new THREE.Color(0.012, 0.03, 0.085), oscuro); }
    M.campos.forEach((f, i) => { const k = es.mata[2] * (f.fijo || f.luce ? 0 : 1); tine(q.uBase.value[i], matas[i][0], es.mata[0], k); tine(q.uPunta.value[i], matas[i][1], es.mata[1], k); }); // el corazón del laberinto es siempre de oro
  }
  /** Dentro de la cueva casi no entra luz: k de 0 a 1. */
  let oscuro = 0; T.dentro = () => oscuro; T.oscurece = (k) => { if (Math.abs(k - oscuro) < 0.004) return; oscuro = k; if (T.caen) T.caen.visible = k < 0.3; aplica(); };
  T.monta = function (esc) {
    matas = M.campos.map((f) => [f.base.clone(), f.punta.clone()]); q.uBase.value = matas.map((m) => m[0].clone()); q.uPunta.value = matas.map((m) => m[1].clone()); es = copia(L[0]); T.pon(true);
    const N = 520, g = new THREE.InstancedBufferGeometry(), r = U.azar(77), a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 0.55, 0.25, 0, -0.55, 0.25, 1, 0, 0, 0, -0.55, 0.25, 0, 0.55, 0.25]), 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const fin = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: q, side: THREE.DoubleSide, vertexShader: `attribute vec4 iA; varying vec3 vC; varying vec2 vP; uniform float uCae; ${U.GLSL} void main(){
      if (uCae < 0.5 || (uCae < 1.5 && iA.w > 0.28)) { gl_Position = vec4(2.0); return; } float nieve = step(1.5, uCae), v = mix(0.55, 0.95, nieve) * (0.7 + 0.6 * iA.w * (1.0 + nieve)); vec3 L = vec3(30.0, 14.0, 30.0), p = iA.xyz * L + vec3(uT * 0.7 + sin(uT * 0.9 + iA.w * 80.0) * 0.8, -uT * v, uT * 0.3 + cos(uT * 0.7 + iA.w * 50.0) * 0.8);
      p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz, L.xz) - L.xz * 0.5; p.y = cameraPosition.y - 3.0 + mod(p.y - cameraPosition.y + 3.0, L.y); float d = distance(p, cameraPosition), k = smoothstep(0.7, 1.6, d) * smoothstep(15.0, 12.0, d); vP = position.xy;
      if (nieve > 0.5) { vec4 w = viewMatrix * vec4(p, 1.0); w.xy += vec2(position.x + position.z * 0.0, position.y * 1.6) * (0.016 + 0.016 * iA.x) * k; gl_Position = projectionMatrix * w; vC = vec3(1.0); }
      else { float a = uT * (1.4 + iA.w * 3.0) + iA.x * 40.0, b = sin(uT * 1.7 + iA.y * 30.0) * 0.9; vec3 o = position * 0.085 * k; o.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * o.yz; o.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * o.xz; vec3 n = vec3(0.0, 1.0, 0.0); vC = ilumina(mix(vec3(0.85, 0.20, 0.03), vec3(0.95, 0.55, 0.05), fract(iA.w * 31.0)), n, 0.8); gl_Position = projectionMatrix * viewMatrix * vec4(p + o, 1.0); } }`, fragmentShader: `varying vec3 vC; varying vec2 vP; uniform float uCae; void main(){ if (uCae > 1.5 && length(vP * vec2(1.0, 1.7)) > 0.62) discard; gl_FragColor = vec4(vC, 1.0);${fin}` })); m.frustumCulled = false; esc.add(m); T.caen = m;
  };
  /** Pone la estación que toca. `ya` = sin transición. */
  T.pon = function (ya) { const n = T.cual(); if (n === meta && !ya) return; meta = n; if (ya) { es = copia(L[n]); va = 1; aplica(); q.uCae.value = L[n].cae; } else { de = copia(es); va = 0; } if (K.Sonido.estacion) K.Sonido.estacion(n); };
  T.anda = function (dt) { T.pon(); if (va < 1) { va = Math.min(1, va + dt / 5); entre(de, L[meta], U.suave(0, 1, va)); q.uCae.value = va > 0.4 ? L[meta].cae : 0; aplica(); } };
})();
