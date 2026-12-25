/* SORPRESAS — lo que pasa entre la hierba sin avisar:
     dientes de león   gigantes; al tocarlos con cualquier herramienta revientan, arrancan un corro entero y prenden a los
                       de al lado, en cadena. Vuelven a brotar al rato mientras quede hierba a su alrededor
     topo              corre bajo la hierba, que se agita por donde pasa, y se asoma. Si le das antes de que se vaya, paga
   Lo que hacen (arriba) y cómo se ven (abajo). jugador.js avisa de cada golpe con S.toca(x, z, r). */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, J = K.Jugador, S = K.Sorpresas = { oye: { revienta() {}, topo() {} } }, pon = U.pon, TAU = 6.283; let esc;

  /* -------------------------------------------------------- dientes de león */
  S.RADIO = 3.1; const REBROTE = 150; S.dientes = [];
  { const rnd = U.azar(909); for (const q of M.campos) { const w = q.x1 - q.x0, h = q.z1 - q.z0, grupos = q.hay ? 9 : Math.max(q.i && w * h > 150 ? 1 : 0, Math.round(w * h / 1300)); for (let k = 0, n = 0; k < grupos && n < 300; n++) { const cx = U.mez(q.x0 + 3, q.x1 - 3, rnd()), cz = U.mez(q.z0 + 3, q.z1 - 3, rnd()), l = [], cuantos = q.hay ? 2 : 2 + (rnd() * 4 | 0); let a = rnd() * TAU, x = cx, z = cz; for (let j = 0; j < cuantos; j++) { if (x > q.x0 + 1.5 && x < q.x1 - 1.5 && z > q.z0 + 1.5 && z < q.z1 - 1.5 && (!q.hay || (q.hay(x, z) && q.hay(x + 0.6, z) && q.hay(x - 0.6, z) && q.hay(x, z + 0.6) && q.hay(x, z - 0.6)))) l.push([x, z]); a += (rnd() - 0.5) * 1.6; x += Math.cos(a) * 4.2; z += Math.sin(a) * 4.2; } if (!l.length) continue; k++; for (const [px, pz] of l) S.dientes.push({ campo: q, x: px, z: pz, y: M.alto(px, pz), alto: U.mez(1.25, 1.75, rnd()), gira: rnd() * TAU, crece: 1, espera: 0, mecha: 0 }); } } }
  let cadena = 0, sinCadena = 0;
  const quedan = (d) => { let n = 0; Q.cerca(d.x, d.z, 2, Q.PLANTADA, () => n++); return n; };
  function revienta(d) {
    d.crece = 0; d.espera = REBROTE; d.mecha = 0; cadena++; sinCadena = 0.8; E.cuenta.dientes++; E.cuenta.cadena = Math.max(E.cuenta.cadena, cadena); J.explota(d.x, d.z, S.RADIO, 250, true); vilanos(d);
    for (const o of S.dientes) if (o !== d && o.crece >= 1 && !o.mecha && Math.hypot(o.x - d.x, o.z - d.z) < 5.4) o.mecha = 0.16 + Math.random() * 0.1; S.oye.revienta(d, cadena);
  }

  /* ------------------------------------------------------------------ topo */
  const T = S.topo = { vivo: false, x: 0, z: 0, y: 0, a: 0, t: 0, asoma: 0, gira: 0, vida: 0, sale: 0, cogido: 0, espera: 75, campo: null };
  S.sueltaTopo = function () { // cerca del jugador, en un trozo con hierba por delante
    const reg = M.regionEn(J.x, J.z); if (!reg) return false; for (let k = 0; k < 14; k++) { const a = J.giro + (Math.random() - 0.5) * 2.4, d = U.mez(5, 11, Math.random()), x = J.x - Math.sin(a) * d, z = J.z - Math.cos(a) * d, q = M.campoEn(x, z, -1); if (!q || q.hay || q.r !== reg) continue; let n = 0; Q.cerca(x, z, 1, Q.PLANTADA, () => n++); if (n < 25) continue; Object.assign(T, { vivo: true, x, z, y: M.alto(x, z), a: Math.random() * TAU, t: 0, vida: 15, asoma: 0, sale: 1.6, cogido: 0, campo: q }); S.oye.topo('corre', T); return true; } return false;
  };
  function andaTopo(dt) {
    if (T.cogido > 0) { T.cogido -= dt; if (T.cogido <= 0) T.vivo = false; return; } if (!T.vivo) { T.espera -= dt; if (T.espera <= 0) T.espera = S.sueltaTopo() ? U.mez(80, 150, Math.random()) : 6; return; }
    T.t += dt; T.vida -= dt; T.sale -= dt; if (T.sale <= 0) { if (T.arriba) { T.arriba = false; T.sale = U.mez(1.4, 2.4, Math.random()); } else { T.arriba = true; T.sale = 1.15; } } T.asoma = U.hacia(T.asoma, T.arriba ? 1 : 0, dt / 0.16); if (T.vida <= 0 && !T.arriba) { T.vivo = false; S.oye.topo('escapa', T); return; }
    if (T.arriba) { T.gira = Math.atan2(J.x - T.x, J.z - T.z); return; } const q = T.campo, dx = T.x - J.x, dz = T.z - J.z, d = Math.hypot(dx, dz); let a = T.a + Math.sin(T.t * 1.9) * dt * 2.2; if (d < 4) a += Math.sin(Math.atan2(dz, dx) - a) * dt * 3; let x = T.x + Math.cos(a) * 2.7 * dt, z = T.z + Math.sin(a) * 2.7 * dt; if (x < q.x0 + 0.6 || x > q.x1 - 0.6 || z < q.z0 + 0.6 || z > q.z1 - 0.6) { a = Math.atan2(q.cz - T.z, q.cx - T.x); x = T.x; z = T.z; } T.a = a; T.x = x; T.z = z; T.y = M.alto(x, z); T.gira = Math.PI / 2 - a;
  }

  /** Un golpe del jugador en ese corro. */
  S.toca = function (x, z, r) {
    for (const d of S.dientes) if (d.crece >= 1 && !d.mecha && Math.abs(d.x - x) < 6 && Math.hypot(d.x - x, d.z - z) < r + 0.35) d.mecha = 0.02;
    if (T.vivo && T.cogido <= 0 && Math.hypot(T.x - x, T.z - z) < r + (T.arriba ? 0.75 : 0.45)) { T.cogido = 1.5; T.y0 = T.y; E.cuenta.topos++; const g = Math.round(Math.max(40, J.cabe() * 1.2) * T.campo.vale * E.porMata() * E.don('olfato')); E.monedas += g; E.ganadas += g; T.dio = g; S.oye.topo('pillado', T); }
  };
  J.toca = S.toca;
  S.anda = function (dt) { sinCadena -= dt; if (sinCadena <= 0) cadena = 0; for (const d of S.dientes) { if (d.mecha > 0 && (d.mecha -= dt) <= 0) revienta(d); if (d.crece < 1) { d.espera -= dt; if (d.espera <= 0) { if (d.crece === 0 && (Math.hypot(d.x - J.x, d.z - J.z) < 5 || quedan(d) < 60)) { d.espera = 20; continue; } d.crece = Math.min(1, d.crece + dt / 6); } } } andaTopo(dt); };

  /* =================================================================== dibujo */
  let tallos, bolas, semillas, sDe, sVa, sn = 0, topo, tierra; const NS = 420, o = new THREE.Object3D(), LUZ = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  /** Un vilano: el palito y su sombrilla de pelos, desde el centro hacia +y. */
  const vilano = (l, w, n, f = 0.012) => { const p = []; p.push(-0.004, 0, 0, 0.004, 0, 0, 0, l, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); p.push(-s * f, l * 0.97, c * f, s * f, l * 0.97, -c * f, c * w, l * 1.12, s * w); } return p; };
  function hazBolas() {
    const base = vilano(0.36, 0.15, 9, 0.0065), pos = [], luz = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), n = 120; for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, k = Math.sqrt(1 - u * u); d.set(Math.cos(a) * k, u, Math.sin(a) * k); q.setFromUnitVectors(up, d); for (let j = 0; j < base.length; j += 3) { v.set(base[j], base[j + 1], base[j + 2]).applyQuaternion(q); pos.push(v.x, v.y, v.z); luz.push((0.5 + 0.5 * d.y) * 0.6 + 0.4 * (Math.hypot(base[j], base[j + 1], base[j + 2]) / 0.4)); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(luz), 1)); return g;
  }
  const PUNTA = `vec3 punta(vec4 a, float h){ float t = uT * 1.3 + a.x * 0.7 + a.z * 0.5; vec2 v = vec2(0.8, 0.35) * (racha(a.xz) * 0.30 + 0.09 * sin(t)) + 0.05 * vec2(cos(t * 1.7), sin(t * 1.4)); return vec3(v.x, -0.35 * dot(v, v), v.y) * h; }`;
  S.monta = function (escena) {
    esc = escena; const N = S.dientes.length, it = new Float32Array(N * 4); S.dientes.forEach((d, i) => it.set([d.x, d.y, d.z, d.alto], i * 4)); const iA = new THREE.InstancedBufferAttribute(it, 4), iK = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(1), 1); iK.setUsage(THREE.DynamicDrawUsage); S.iK = iK;
    const malla = (g, vs, fs, op) => { g.setAttribute('iA', iA); g.setAttribute('iK', iK); g.instanceCount = N; const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: U.comun, side: THREE.DoubleSide, vertexShader: `attribute vec4 iA; attribute float iK; varying vec3 vC; varying float vD; ${U.GLSL} ${PUNTA} ${vs}`, fragmentShader: `varying vec3 vC; varying float vD; ${U.GLSL} void main(){ gl_FragColor = vec4(lejania(vC, vD), 1.0);${LUZ}` }, op))); m.frustumCulled = false; esc.add(m); return m; };
    { const c = U.cil(0.035, 1, 0.05, 7); c.translate(0, 0.5, 0); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', c.attributes.position); g.setAttribute('normal', c.attributes.normal); g.setIndex(c.index); tallos = malla(g, 'void main(){ if (iK < 0.01) { gl_Position = vec4(2.0); return; } float h = position.y; vec3 w = iA.xyz + vec3(position.x, h * iA.w * iK, position.z) + punta(iA, iA.w) * h * h * iK; vC = ilumina(mix(vec3(0.10, 0.26, 0.03), vec3(0.42, 0.52, 0.10), h), normal, solDa(w)); vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }'); }
    bolas = malla(hazBolas(), 'attribute float aL; void main(){ if (iK < 0.3) { gl_Position = vec4(2.0); return; } float k = smoothstep(0.3, 1.0, iK); vec3 w = iA.xyz + vec3(0.0, iA.w * iK, 0.0) + punta(iA, iA.w) * iK + position * (0.3 + 0.7 * k) * 1.15; float s = solDa(iA.xyz + vec3(0.0, iA.w, 0.0)); vC = mix(vec3(0.50, 0.52, 0.42), vec3(1.0, 0.99, 0.93), aL) * (uLuzCielo * 0.95 + uLuzSol * 0.5 * (0.35 + 0.65 * s)); vD = distance(w, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }');
    { // los vilanos que salen volando
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vilano(0.22, 0.09, 6)), 3)); const at = (v) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4).fill(v), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }; sDe = at(-99); sVa = at(0); g.setAttribute('iDe', sDe); g.setAttribute('iVa', sVa); g.instanceCount = NS;
      semillas = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U.comun, side: THREE.DoubleSide, vertexShader: `attribute vec4 iDe, iVa; varying vec3 vC; ${U.GLSL} void main(){ float t = uT - iDe.w; if (t < 0.0 || t > 5.0) { gl_Position = vec4(2.0); return; } float f = 1.0 - exp(-t * 2.2); vec3 w = iDe.xyz + iVa.xyz * f + vec3(t * 0.75, sin(t * 1.4 + iVa.w * 20.0) * 0.18 - t * 0.1 * iVa.w, t * 0.3); float a = sin(t * 1.7 + iVa.w * 30.0) * 0.5, b = iVa.w * 40.0; vec3 p = position * smoothstep(5.0, 4.0, t) * 1.3; p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; p.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xz; w += p; vC = vec3(1.0, 0.99, 0.93) * (uLuzCielo * 0.8 + uLuzSol * 0.4); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);${LUZ}` })); semillas.frustumCulled = false; esc.add(semillas); }
    hazTopo();
  };
  function vilanos(d) { const t = U.comun.uT.value; for (let i = 0; i < 60; i++) { const u = 1 - 2 * Math.random(), a = Math.random() * TAU, k = Math.sqrt(1 - u * u), v = U.mez(1.6, 4.2, Math.random()); sDe.array.set([d.x + Math.cos(a) * k * 0.3, d.y + d.alto + u * 0.3, d.z + Math.sin(a) * k * 0.3, t], sn * 4); sVa.array.set([Math.cos(a) * k * v, Math.abs(u) * v * 0.9 + 0.5, Math.sin(a) * k * v, Math.random()], sn * 4); sn = (sn + 1) % NS; } sDe.needsUpdate = sVa.needsUpdate = true; }
  function hazTopo() { // un topo con gafas de aviador y casco de latón
    topo = new THREE.Group(); const pelo = U.mate(0x4a3a4c), claro = U.mate(0x7a6478), rosa = U.mate(0xe58f86), laton = U.mate(0xd9a441, { shininess: 60, specular: 0x776633 }), cris = U.mate(0x8fdcf0, { shininess: 90, specular: 0xffffff, emissive: 0x1c4a5a }), osc = U.mate(0x2b2226), b = (m, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = pon(topo, U.bola(r, 20), m, x, y, z); q.scale.set(sx, sy, sz); return q; };
    b(pelo, 0.3, 0, 0.1, 0, 1, 1.35, 0.95); b(claro, 0.2, 0, 0.05, 0.14, 1, 1.4, 0.8); b(pelo, 0.12, 0, 0.3, 0.24, 1, 0.8, 1.1); b(rosa, 0.055, 0, 0.32, 0.38, 1.1, 0.85, 0.9); for (const s of [-1, 1]) { pon(topo, new THREE.TorusGeometry(0.075, 0.022, 8, 22), laton, s * 0.095, 0.43, 0.225, -0.15, s * 0.3, 0); b(cris, 0.068, s * 0.095, 0.43, 0.215, 1, 1, 0.55); b(rosa, 0.09, s * 0.27, 0.14, 0.2, 1, 0.5, 1.25); for (let i = -1; i < 2; i++) pon(topo, new THREE.ConeGeometry(0.016, 0.08, 6), U.mate(0xf3ead2), s * 0.27 + i * 0.05, 0.14, 0.33, Math.PI / 2); for (const k of [-1, 1]) pon(topo, U.cil(0.004, 0.16, 0.004, 5), osc, s * 0.13, 0.3 + k * 0.02, 0.32, 0, 0, Math.PI / 2 + k * 0.2 * s); b(U.mate(0xfdfaf0), 0.022, s * 0.018, 0.235, 0.34, 0.8, 1.3, 0.6); }
    const c = pon(topo, new THREE.SphereGeometry(0.3, 24, 12, 0, TAU, 0, 1.25), laton, 0, 0.29, -0.01); c.scale.set(0.98, 0.98, 0.95); pon(topo, new THREE.TorusGeometry(0.285, 0.025, 8, 30), U.mate(0x8a5a2e), 0, 0.385, -0.01, Math.PI / 2); pon(topo, U.cil(0.06, 0.05, 0.07, 16), U.mate(0xfff2b0, { emissive: 0x806020 }), 0, 0.53, 0.2, 1.1); U.sombrea(topo); U.funde(topo); topo.visible = false; esc.add(topo);
    tierra = new THREE.Group(); const ti = [0x5a3018, 0x6e3e20, 0x4a2712].map((k) => U.mate(k)), r = U.azar(12); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = 0.34 + r() * 0.12; const q = pon(tierra, K.Escenario.pena(i + 60, 7, 9), ti[i % 3], Math.cos(a) * d, 0.02, Math.sin(a) * d, r() * 3, r() * 3, 0); q.scale.setScalar(0.1 + r() * 0.09); } U.sombrea(tierra); U.funde(tierra); tierra.visible = false; esc.add(tierra);
  }
  S.dibuja = function () {
    const a = S.iK.array; let cambia = false; S.dientes.forEach((d, i) => { const k = d.crece + (d.mecha > 0 ? 0.12 : 0); if (a[i] !== k) { a[i] = k; cambia = true; } }); if (cambia) S.iK.needsUpdate = true;
    const u = U.comun.uTopo.value, t = U.comun.uT.value; if (!T.vivo) { topo.visible = tierra.visible = false; u.z = 0; return; } const co = T.cogido > 0 ? 1 - T.cogido / 1.5 : 0; topo.visible = T.asoma > 0.02 || co > 0; tierra.visible = true; tierra.position.set(T.x, T.y, T.z); tierra.scale.setScalar(0.5 + 0.6 * Math.max(T.asoma, co ? 1 : 0)); topo.position.set(T.x, T.y - 0.62 + 0.66 * T.asoma, T.z); topo.rotation.set(0, T.gira, 0); topo.scale.setScalar(1);
    if (co) { topo.position.y = T.y + 0.05 + Math.sin(Math.min(1, co * 1.15) * 3.1416) * 1.25 - U.suave(0.86, 1, co) * 0.9; topo.rotation.set(co * 12.6, T.gira, 0); tierra.scale.setScalar(1.1 * (1 - U.suave(0.8, 1, co))); } else if (T.asoma > 0.5) topo.rotation.z = Math.sin(t * 13) * 0.06; u.set(T.x, T.z, co ? 0 : 1 - T.asoma * 0.7);
  };
})();
