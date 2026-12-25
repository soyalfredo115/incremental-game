/* PLANTAS — árboles, arbustos, rocas y flores. Las copas son cientos de naipes con hojitas (una textura que se
   pinta aquí mismo) con la luz de una bola, para que parezcan mullidas: lima arriba y verde hondo abajo. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, P = K.Plantas = {};

  /** Pinta un ramillete de hojas sobre fondo transparente. */
  function hojas(semilla, cuantas, largo, ancho) {
    const cv = document.createElement('canvas'), n = 256, g = cv.getContext('2d'), rnd = U.azar(semilla); cv.width = cv.height = n; g.fillStyle = 'rgba(150,150,150,0)'; g.clearRect(0, 0, n, n);
    for (let i = 0; i < cuantas; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * n * 0.40, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, l = largo * U.mez(0.75, 1.25, rnd()), w = ancho * U.mez(0.8, 1.2, rnd()), v = Math.round(U.mez(190, 255, i / cuantas * 0.65 + rnd() * 0.35)); g.save(); g.translate(x, y); g.rotate(a + (rnd() - 0.5) * 2.2); g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -w * 1.5, l, 0); g.quadraticCurveTo(-l * 0.1, w * 1.5, -l, 0); g.fill(); g.strokeStyle = `rgba(60,70,40,.35)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.8, 0); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  /** Material de copa: se ve por los dos lados con la misma luz, y se mece. */
  function follaje(mapa) {
    const m = new THREE.MeshLambertMaterial({ map: mapa, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (s) => { s.uniforms.uT = U.comun.uT; for (const k of ['uEst', 'uEst2', 'uEstK']) s.uniforms[k] = U.comun[k]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vTr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTr = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21); float fa = position.x * 1.3 + position.z + instanceMatrix[3].x; transformed += vec3(sin(uT * 1.6 + fa), sin(uT * 2.3 + fa * 1.7) * 0.6, cos(uT * 1.3 + fa)) * 0.035 * smoothstep(0.0, 4.0, position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTr; ' + U.ESTACION).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = estacion(diffuseColor.rgb, vTr);').replace('#include <map_fragment>', `vec4 h = texture2D(map, vMapUv); float lod = log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 256.0); h.rgb /= max(h.a, 0.05); h.a *= 1.0 + max(lod, 0.0) * 0.13; diffuseColor *= h; diffuseColor.a *= smoothstep(0.08, 0.38, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition)))); // de canto no se ven: harían rayas`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m;
  }
  const lima = U.color(0.78, 1.0, 0.16), medio = U.color(0.42, 0.86, 0.10), hondo = U.color(0.13, 0.56, 0.09);
  /** bolas: [x, y, z, r]. n naipes por bola, de lado `t`. */
  function copa(bolas, n, t, semilla) {
    const p = [], nn = [], uv = [], c = [], rnd = U.azar(semilla), q = new THREE.Color(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let y0 = 1e9, y1 = -1e9; for (const [, y, , r] of bolas) { y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    for (const [x, y, z, r] of bolas) for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + 0.5) / n, an = i * 2.39996 + rnd(), k = Math.sqrt(1 - u * u), fuera = U.mez(0.62, 1, rnd()); d.set(Math.cos(an) * k, u, Math.sin(an) * k); a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); a.addScaledVector(d, -a.dot(d) * U.mez(0, 0.85, rnd())).normalize(); b.crossVectors(d, a).normalize(); const s = t * U.mez(0.75, 1.2, rnd()) / 2, X = x + d.x * r * fuera, Y = y + d.y * r * 0.85 * fuera, Z = z + d.z * r * fuera;
      const alto = U.lim((Y - y0) / (y1 - y0), 0, 1), l = U.lim(alto * 0.75 + (d.y * 0.5 + 0.5) * 0.35 + (fuera - 0.8) * 0.5 + (rnd() - 0.5) * 0.22, 0, 1); if (l < 0.5) q.copy(hondo).lerp(medio, l * 2); else q.copy(medio).lerp(lima, l * 2 - 1); d.y += 0.45; d.normalize();
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { p.push(X + (a.x * e + b.x * f) * s, Y + (a.y * e + b.y * f) * s, Z + (a.z * e + b.z * f) * s); nn.push(d.x, d.y, d.z); uv.push((e + 1) / 2, (f + 1) / 2); c.push(q.r, q.g, q.b); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', nn, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), m)); return g;
  }
  /** Rama torcida que adelgaza, con la veta a lo largo. */
  function rama(pts, r0, r1, n = 7, lados = 8, lejos = false) {
    if (lejos) { n = Math.max(2, n >> 1); lados = 5; }
    const cu = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(cu, n, 1, lados), p = g.attributes.position, v = new Float32Array(p.count * 3), largo = cu.getLength();
    for (let i = 0; i <= n; i++) { const c = cu.getPointAt(i / n), r = U.mez(r0, r1, Math.pow(i / n, 0.75)); for (let j = 0; j <= lados; j++) { const k = i * (lados + 1) + j, bulto = 1 + 0.16 * Math.sin(j / lados * 6.283 * 3 + i * 0.7); p.setXYZ(k, c.x + (p.getX(k) - c.x) * r * bulto, c.y + (p.getY(k) - c.y) * r * bulto, c.z + (p.getZ(k) - c.z) * r * bulto); v.set([Math.cos(j / lados * 6.283) * 0.4, Math.sin(j / lados * 6.283) * 0.4, i / n * largo], k * 3); } }
    g.computeVertexNormals(); g.setAttribute('aV', new THREE.BufferAttribute(v, 3)); const a = U.color(0.46, 0.32, 0.22), b = U.color(0.76, 0.57, 0.40); return U.tinte(g, (x, y) => a.clone().lerp(b, U.suave(-0.2, 3.2, y)));
  }
  function arbol(k, lejos) { // tres árboles distintos; los de `lejos`, a los que no se llega, con menos piezas
    const rnd = U.azar(100 + k), t = [], bolas = [], tor = (k - 1) * 0.5, alto = 2.1 + k * 0.25, cx = tor, cz = 0.25 - k * 0.2; t.push(rama([[0, -0.35, 0], [tor * 0.1, 0.5, 0.05], [tor * 0.75, 1.3, -0.1], [cx, alto, cz]], 0.72, 0.36, 8, 10, lejos)); if (!lejos) for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(); t.push(rama([[Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2], [Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62], [Math.cos(a) * 1.15, -0.25, Math.sin(a) * 1.15]], 0.27, 0.07, 4, 6)); } else for (let i = 0; i < 5; i++) rnd(); // las mismas ramas en las dos
    const m = 6; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd() * 0.6, d = U.mez(1.5, 2.3, rnd()), y = alto + U.mez(1.2, 2.2, rnd()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; t.push(rama([[cx, alto - 0.35, cz], [cx + Math.cos(a) * d * 0.45, alto + 0.35, cz + Math.sin(a) * d * 0.45], [cx + Math.cos(a + 0.2) * d * 0.7, U.mez(alto, y, 0.6), cz + Math.sin(a + 0.2) * d * 0.7], [x, y, z]], 0.24, 0.05, 6, 6, lejos)); bolas.push([x, y, z, U.mez(1.2, 1.5, rnd())]); }
    bolas.push([cx, alto + 2.9, cz, 1.6], [cx + 0.9, alto + 2.5, cz + 0.7, 1.25], [cx - 0.8, alto + 2.6, cz - 0.7, 1.3]); return [THREE.mergeGeometries(t), lejos ? copa(bolas, 17, 1.5, 40 + k) : copa(bolas, 46, 0.98, 40 + k)];
  }

  /** Un tramo de seto de 2 m: un bloque oscuro forrado de naipes de hojas. */
  function seto() {
    const p = [], nn = [], uv = [], c = [], rnd = U.azar(61), q = new THREE.Color(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), W = 1.05, H = 2.35, D = 0.5;
    for (let i = 0; i < 124; i++) { const cara = i < 100 ? i % 2 : 2, x = (rnd() * 2 - 1) * W, y = cara === 2 ? H : U.mez(0.1, H, rnd()), z = cara === 2 ? (rnd() * 2 - 1) * D * 0.8 : (cara ? 1 : -1) * D * U.mez(0.82, 1.02, rnd()); n.set((rnd() - 0.5) * 0.5, cara === 2 ? 1 : 0.35, cara === 2 ? 0 : cara ? 1 : -1).normalize(); a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); a.addScaledVector(n, -a.dot(n) * U.mez(0.6, 1, rnd())).normalize(); b.crossVectors(n, a).normalize(); const s = U.mez(0.24, 0.35, rnd()), k = U.lim(y / H * 0.8 + (rnd() - 0.5) * 0.35 + (cara === 2 ? 0.25 : 0), 0, 1); if (k < 0.5) q.copy(hondo).lerp(medio, k * 1.6); else q.copy(medio).lerp(lima, (k - 0.5) * 1.3); q.multiplyScalar(0.85);
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { p.push(x + (a.x * e + b.x * f) * s, y + (a.y * e + b.y * f) * s, z + (a.z * e + b.z * f) * s); nn.push(n.x, n.y, n.z); uv.push((e + 1) / 2, (f + 1) / 2); c.push(q.r, q.g, q.b); } }
    const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', nn, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), m)); return g;
  }
  let hoja;
  P.setos = function (esc) {
    const l = []; for (const s of M.setos) { const h = s.x0 === s.x1, n = Math.round((h ? s.z1 - s.z0 : s.x1 - s.x0) / 2); for (let i = 0; i < n; i++) l.push(h ? [s.x0, s.z0 + 1 + i * 2, 1] : [s.x0 + 1 + i * 2, s.z0, 0]); }
    const pon = ([x, z, h], o, c, rnd) => { o.position.set(x, M.alto(x, z) - 0.08, z); o.rotation.set(0, (h ? Math.PI / 2 : 0) + (rnd() < 0.5 ? Math.PI : 0), 0); o.scale.set(1, U.mez(0.96, 1.05, rnd()), 1); const v = U.mez(0.88, 1.08, rnd()); c.setRGB(v, v, v); }, b = U.caja(2.1, 2.2, 0.82, 0.12, 2); b.translate(0, 1.1, 0);
    K.Escenario.esparce(esc, U.veta(b), U.mate(0x37801c), l, pon, true, 0, 26); K.Escenario.esparce(esc, seto(), hoja, l, pon, false, K.U.movil ? 45 : 0, 26);
  };

  P.monta = function (esc) {
    hoja = follaje(hojas(5, 210, 12.5, 4.6)); const E = K.Escenario, rnd = U.azar(31), hojaG = follaje(hojas(8, 90, 19, 7.5)), corteza = U.mate(0xffffff, { vertexColors: true, veta: true }), lisa = U.mate(0xffffff, { vertexColors: true });
    const pon = (geo, mat, sitios, esc0, esc1, sombra, lejos, matiz = 0.1, lado, sencilla) => E.esparce(esc, geo, mat, sitios, ([x, z, k = 1, giro = rnd() * 6.283, s = U.mez(esc0, esc1, rnd())], o, c) => { o.position.set(x, M.alto(x, z) - 0.05, z); o.rotation.set(0, giro, 0); o.scale.setScalar(s * k); const v = 1 + (rnd() - 0.5) * matiz * 2; c.setRGB(v * (1 + (rnd() - 0.5) * matiz), v, v * (1 - rnd() * matiz)); }, sombra, lejos, lado, sencilla);
    const cerca = (l, x, z, m) => l.some((s) => Math.hypot(s[0] - x, s[1] - z) < m), arboles = [];
    for (let i = 0; i < 14000 && arboles.length < 420; i++) { const x = U.mez(-165, 292, rnd()), z = U.mez(-308, 170, rnd()), d = M.lejosDeTodo(x, z); if (d < 3.4 || d > 75 || M.enCueva(x, z, 7) || rnd() < d / 85 || M.puertas.some((p) => Math.hypot(p.x - x, p.z - z) < 7) || cerca(arboles, x, z, 6)) continue; arboles.push([x, z]); }
    const dentro = []; for (let i = 0; i < 4000 && dentro.length < 24; i++) { const r = M.regiones[2 + (rnd() * 4 | 0)], x = U.mez(r.x0 + 3, r.x1 - 3, rnd()), z = U.mez(r.z0 + 3, r.z1 - 3, rnd()); if (E.estorba(x, z, 2.6) || cerca(dentro, x, z, 8)) continue; dentro.push([x, z]); } for (const s of [[-20.5, 15], [20.5, 15.5], [-20, -14.5], [20.5, -15], [-9.6, 23], [-9.8, 41]]) dentro.push(s); for (const [x, z] of dentro) M.redondos.push({ x, z, r: 0.8 });
    // el tronco y la copa van en el mismo sitio, con el mismo giro y tamaño
    const todos = arboles.concat(dentro).map(([x, z]) => [x, z, 1, rnd() * 6.283, U.mez(1.15, 1.85, rnd())]); for (let k = 0; k < 3; k++) { const l = todos.filter((s, i) => i % 3 === k); for (const si of [true, false]) { const [tronco, hojas3] = arbol(k, !si), [t2, h2] = si ? arbol(k, true) : [], m = l.filter((s) => (M.lejosDeTodo(s[0], s[1]) < 9) === si); pon(tronco, corteza, m, 1, 1, si, 0, 0.05, si ? 48 : 110, t2); pon(hojas3, hoja, m, 1, 1, si, 0, 0.12, si ? 48 : 110, h2); } }
    P.corro = (e, x, y, z, k) => { const t = arbol(0); [[t[0], corteza], [t[1], hoja]].forEach(([g, m]) => { const q = new THREE.InstancedMesh(g, m, 1), o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = 2.2; o.scale.setScalar(k * 0.85); o.updateMatrix(); q.setMatrixAt(0, o.matrix); q.castShadow = q.receiveShadow = true; e.add(q); }); };
    // arbustos: pegados a las vallas y a los pies de los árboles
    const mata = copa([[0, 0.42, 0, 0.55], [0.5, 0.34, 0.15, 0.42], [-0.42, 0.32, -0.2, 0.44]], 22, 0.62, 77), arb = []; for (let i = 0; i < 14000 && arb.length < 330; i++) { const x = U.mez(-112, 236, rnd()), z = U.mez(-256, 62, rnd()), d = M.lejosDeTodo(x, z); if (d > 10 || (!d && (E.estorba(x, z, 1.6) || rnd() < 0.8)) || (d > 0 && d < 1) || M.puertas.some((p) => Math.hypot(p.x - x, p.z - z) < 4.5) || cerca(arb, x, z, 2.4)) continue; arb.push([x, z]); } pon(mata, hojaG, arb, 0.8, 1.7, true, 0, 0.14);
    // peñas de caras planas, en grupos
    const g1 = U.color(0.52, 0.48, 0.45), g2 = U.color(0.86, 0.81, 0.72), rocas = [[], [], []]; let nr = 0; for (let i = 0; i < 5000 && nr < 66; i++) { const x = U.mez(-112, 236, rnd()), z = U.mez(-256, 60, rnd()), d = M.lejosDeTodo(x, z), can = M.regionEn(x, z) && M.regionEn(x, z).id === 'cantera'; if (d > 9 || (d > 0 && d < 2) || (!d && E.estorba(x, z, 1.9)) || cerca(dentro, x, z, 3)) continue; nr++; const n = 1 + (rnd() * 3 | 0); for (let j = 0; j < n; j++) { const k = U.mez(0.45, 1.05, rnd()) * (can ? 1.35 : 1) * (j ? 0.6 : 1), a = rnd() * 6.283, px = x + (j ? Math.cos(a) * 1.3 : 0), pz = z + (j ? Math.sin(a) * 1.3 : 0); if (!d && E.estorba(px, pz, k + 0.4)) continue; rocas[(nr + j) % 3].push([px, pz, k]); if (!d && k > 0.4) M.redondos.push({ x: px, z: pz, r: k * 0.95 }); } }
    rocas.forEach((l, i) => { const g = E.pena(i + 3, 13, 26); g.scale(1.25, 0.95, 1); pon(U.tinte(g, (x, y) => g1.clone().lerp(g2, U.suave(-0.2, 0.6, y))), lisa, l, 1, 1, true, 0, 0.05); });
    // flores en corros y hierba alta suelta
    const flor = (col) => { const t = [], ta = new THREE.CylinderGeometry(0.008, 0.01, 0.24, 4); ta.translate(0, 0.12, 0); t.push(U.tinte(ta, U.color(0.25, 0.52, 0.10))); for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(0.036, 5, 3); g.scale(1.25, 0.35, 0.72); g.translate(0.046, 0, 0); g.rotateZ(0.35); g.rotateY(i * 1.047); g.translate(0, 0.24, 0); t.push(U.tinte(g, col)); } const c = new THREE.SphereGeometry(0.022, 6, 4); c.translate(0, 0.252, 0); t.push(U.tinte(c, U.color(0.95, 0.68, 0.10))); return THREE.mergeGeometries(t); };
    const corros = [[], [], []]; for (let i = 0; i < 900; i++) { const r = M.regiones[rnd() * 6 | 0], x = U.mez(r.x0, r.x1, rnd()), z = U.mez(r.z0, r.z1, rnd()), t = rnd() * 3 | 0; if (rnd() > 0.24) continue; for (let j = 0; j < 9; j++) { const px = x + (rnd() + rnd() - 1) * 1.1, pz = z + (rnd() + rnd() - 1) * 1.1; if (!M.campoEn(px, pz, 0.8) && !E.cercaCamino(px, pz, 0.35) && !(Math.abs(px) < 9.5 && pz > -18 && pz < 5)) corros[t].push([px, pz]); } }
    [U.color(0.98, 0.96, 0.90), U.color(0.96, 0.42, 0.26), U.color(0.88, 0.62, 0.92)].forEach((c, i) => pon(flor(c), lisa, corros[i], 0.75, 1.25, false, K.U.movil ? 25 : 55, 0.05));
  };
})();
