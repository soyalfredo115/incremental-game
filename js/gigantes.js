/* GIGANTES — una mata descomunal por región. No va a la mochila: se le da tirón tras tirón, con lo que se lleve en la
   mano, y si se deja a medias vuelve a hundirse. Al salir da monedas y dos semillas, y rebrota con la estación. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, J = K.Jugador, G = K.Gigantes = { oye: { tiron() {}, sale() {} } }; let esc, mat;
  /* x, z; vida: tirones de fuerza 1 que aguanta; paga: matas que vale; talla */
  G.lista = [['patio', 13.5, 14.5, 16, 300, 0.75], ['huerto', 61.6, 29, 60, 2500, 0.95], ['claro', 20, -54, 170, 9000, 1.05], ['cantera', -92, -14, 240, 16000, 1.05], ['laberinto', -83.7, -73.8, 320, 40000, 0.9], ['pradera', 212, -145, 620, 120000, 1.5], ['cueva', -40, 56, 520, 70000, 1.1]]
    .map(([region, x, z, vida, paga, talla], i) => ({ i, region: M.region(region), x, z, vida, paga, talla, dano: 0, sube: 0, golpe: 0, quieta: 9, fuera: 0 }));
  G.falta = (g) => !(E.cuenta.gigantes || []).includes(g.i);
  G.vida = (g) => g.vida * (1 + 0.9 * E.vuelta());
  /** Un golpe en (x, z) con alcance r. */
  G.toca = function (x, z, r) {
    for (const g of G.lista) { if (g.fuera || !G.falta(g) || Math.hypot(g.x - x, g.z - z) > r + 1.5 * g.talla + 0.35) continue; if (K.Jugador.def.id === 'cortacesped' && g.golpe > 0.55) continue; g.dano += J.fuerza() || 2; g.golpe = 1; g.quieta = 0; G.oye.tiron(g, Math.min(1, g.dano / G.vida(g)));
      if (g.dano >= G.vida(g)) { g.fuera = 0.001; (E.cuenta.gigantes = E.cuenta.gigantes || []).push(g.i); E.cuenta.arrancadas = (E.cuenta.arrancadas || 0) + 1; g.dio = Math.round(g.paga * E.porMata()); E.monedas += g.dio; E.ganadas += g.dio; E.semillas += 2; G.oye.sale(g); } }
  };
  G.replanta = () => { E.cuenta.gigantes = []; for (const g of G.lista) Object.assign(g, { dano: 0, sube: 0, fuera: 0, golpe: 0 }); };
  G.anda = function (dt) { for (const g of G.lista) { g.quieta += dt; g.golpe = Math.max(0, g.golpe - dt * 3.2); if (g.fuera) { if (g.fuera < 4) g.fuera += dt; continue; } if (g.quieta > 3 && g.dano) g.dano = Math.max(0, g.dano - G.vida(g) * 0.12 * dt); g.sube = U.sigue(g.sube, g.dano / G.vida(g), 9, dt); } };

  /* ------------------------------------------------------------------ dibujo */
  function hojas() { // briznas anchas que se abren en fuente, con un nervio en medio
    const p = [], d = [], n = [], idx = [], rnd = U.azar(5), T = 7; for (let b = 0; b < 130; b++) { const a = b * 2.39996, r0 = 0.1 + 0.4 * Math.sqrt(b / 130), h = U.mez(2.1, 3.5, rnd()) * (1 - 0.35 * b / 130), abre = U.mez(0.35, 1.7, b / 130) * U.mez(0.75, 1.2, rnd()), w = U.mez(0.06, 0.12, rnd()), az = rnd(), ca = Math.cos(a), sa = Math.sin(a), v0 = p.length / 3;
      for (let t = 0; t <= T; t++) { const k = t / T, x = r0 * 0.55 + abre * k * k * 1.35, y = h * (k - 0.32 * k * k * abre * 0.75), an = w * Math.pow(1 - k, 0.7) * (0.55 + 0.45 * Math.min(1, k * 5)) + 0.004; for (const s of [-1, 0, 1]) { p.push(ca * x - sa * s * an, y - (s ? 0 : an * 0.35), sa * x + ca * s * an); n.push(ca * -0.35 - sa * s * 0.6, 0.75, sa * -0.35 + ca * s * 0.6); d.push(k, s, az); } if (t < T) for (const s of [0, 1]) { const q = v0 + t * 3 + s; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } } }
    const g = new THREE.BufferGeometry(), at = (v) => new THREE.BufferAttribute(new Float32Array(v), 3); g.setAttribute('position', at(p)); g.setAttribute('normal', at(n)); g.setAttribute('aD', at(d)); g.setIndex(idx); return g;
  }
  function cepellon() { // la bola de tierra con sus raíces y, dentro, las semillas que brillan
    const g = new THREE.Group(), r = U.azar(8), ti = U.mate(0x5f3a20), ra = U.mate(0xd9b98a), se = new THREE.MeshPhongMaterial({ color: 0xffd25a, emissive: 0xc07a10, shininess: 90 }); const b = U.pon(g, K.Escenario.pena(70, 11, 14), ti, 0, -0.55, 0); b.scale.set(0.85, 0.75, 0.85); for (let i = 0; i < 16; i++) { const a = i * 2.4, l = U.mez(0.5, 1.15, r()), x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55; U.pon(g, U.tubo([[x, -0.75, z], [x * 1.5, -1 - l * 0.4, z * 1.5], [x * (1.3 + r() * 0.6), -1 - l, z * (1.3 + r() * 0.6)]], 0.035 + 0.03 * r(), 9), ra); } for (const s of [-1, 1]) { const q = U.pon(g, U.bola(0.16, 14), se, s * 0.3, -0.55, 0.62); q.scale.y = 1.35; } return U.funde(U.sombrea(g));
  }
  G.monta = function (escena) {
    esc = escena; const geo = hojas(); mat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({ uK: { value: new THREE.Vector4() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uLuce: { value: 0 } }, U.comun), vertexShader: `attribute vec3 aD; uniform vec4 uK; uniform vec3 uA, uB; uniform float uLuce; varying vec3 vC; varying float vD; ${U.GLSL} void main(){ float h = aD.x; vec3 p = position; p.y *= 1.0 + 0.30 * uK.x; p.xz *= 1.0 - 0.45 * uK.x * (1.0 - h * 0.4); p.xz += (vec2(sin(uT * 1.1 + aD.z * 20.0), cos(uT * 0.9 + aD.z * 31.0)) * 0.07 + vec2(sin(uT * 47.0), cos(uT * 41.0)) * 0.10 * uK.x) * h * h * 2.0; vec4 w4 = modelMatrix * vec4(p, 1.0); vec3 w = w4.xyz, n = normalize(mat3(modelMatrix) * normal); vec3 q = mix(uA, uB, pow(h, 0.8)) * (0.72 + 0.5 * aD.z) * (abs(aD.y) < 0.5 ? 1.22 : 0.92); q = mix(estacion(q, aD.z), q, step(0.01, uLuce)); vC = ilumina(q, n, solDa(w)) * mix(0.42, 1.1, h) + q * uLuzSol * h * pow(max(dot(normalize(w - cameraPosition), uSol), 0.0), 4.0) * 0.8 + q * uLuce * h; vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w4; }`, fragmentShader: `varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const tierra = U.mate(0x6a4124), r = U.azar(3); for (const g of G.lista) { const c = (g.region.campos && g.region.campos[0]) || M.campos[0], q = new THREE.Group(), m = new THREE.Mesh(geo, mat()); m.material.uniforms.uA.value.copy(g.region.id === 'cueva' ? c.base : U.color(0.03, 0.30, 0.10)); m.material.uniforms.uB.value.copy(g.region.id === 'cueva' ? c.punta : g.region.id === 'laberinto' ? U.color(1, 0.8, 0.2) : U.color(0.56, 0.90, 0.16)); m.material.uniforms.uLuce.value = g.region.id === 'cueva' ? 0.7 : 0; m.castShadow = true; g.hojas = m; g.cepa = cepellon(); q.add(m, g.cepa); g.g = q; esc.add(q);
      const o = new THREE.Group(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, d = U.mez(0.75, 1.15, r()), p = U.pon(o, K.Escenario.pena(i + 30, 7, 9), tierra, Math.cos(a) * d, 0.02, Math.sin(a) * d, r() * 3, r() * 3, 0); p.scale.setScalar(U.mez(0.2, 0.36, r())); } const h = U.pon(o, new THREE.CircleGeometry(0.95, 24), U.mate(0x2a170c), 0, 0.045, 0, -Math.PI / 2); h.receiveShadow = true; U.sombrea(o); U.funde(o); o.position.set(g.x, M.alto(g.x, g.z), g.z); o.scale.setScalar(g.talla); esc.add(o); g.hoyo = o; M.redondos.push(g.choque = { x: g.x, z: g.z, r: 0.85 * g.talla }); }
  };
  G.dibuja = function (cam) {
    for (const g of G.lista) {
      const d = Math.hypot(g.x - cam.position.x, g.z - cam.position.z), hay = G.falta(g) || (g.fuera > 0 && g.fuera < 2.2), y = M.alto(g.x, g.z), q = g.g; q.visible = hay && d < 160; g.hoyo.visible = d < 60; if (!q.visible) continue; const u = g.hojas.material.uniforms.uK.value, t = U.comun.uT.value;
      if (g.fuera) { const k = g.fuera / 2.2, s = g.talla * (1 - U.suave(0.72, 1, k)); q.position.set(g.x, y + (6.2 * k * (1.35 - k)) * 1.6 + 0.8, g.z); q.rotation.set(Math.sin(k * 5) * 0.35, k * k * 26, 0); q.scale.setScalar(Math.max(0.001, s)); u.set(0, 0, 0, 0); continue; }
      const p = g.golpe * g.golpe; u.x = p; q.position.set(g.x + Math.sin(t * 60) * 0.03 * p, y + g.talla * (g.sube * 0.85 + p * 0.16), g.z); q.rotation.set(Math.sin(t * 38) * 0.05 * p, g.i * 1.7, Math.cos(t * 33) * 0.05 * p); q.scale.setScalar(g.talla);
    }
  };
})();
