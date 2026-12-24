/* ESCENARIO — lo que no se toca: cielo, terreno, caminos, vallas, árboles, rocas, flores y el granero.
   Formas redondas, colores vivos y luz suave. Todo está hecho con geometría, sin imágenes. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Escenario = {}, u = {}, menudos = []; let nubes, cielo, sol;
  const CAMINOS = [[0, 44, 0, 38, 1.4], [10, 36, 10, 24, 1.3], [10, 24, 0, 20, 1.3], [0, 20, 0, -8, 1.8], [0, 6, 26, 6, 1.7], [0, 2, -26, 10, 1.7], [0, 0, -16, -8, 1.6], [-16, -8, -16, -24, 1.6], [26, 6, 32, 2, 1.7], [32, 2, 56, 0, 1.7], [57, 0, 57, -24, 1.5], [57, -24, 60, -34, 1.6], [60, -34, 46, -37, 1.5], [46, -37, 44, -62, 1.6], [26, -62, 44, -62, 1.7], [-16, -24, -19.5, -28, 1.5], [-19.5, -28, -19.5, -57, 1.4], [-19.5, -57, 18, -60, 1.5], [18, -60, 26, -62, 1.6], [-26, 10, -74.5, 11, 1.6], [44, -62, 134, -62, 1.3]];

  function hazCielo(esc) {
    cielo = new THREE.Mesh(U.bola(480, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U.comun, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; ${U.GLSL} void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 c = mix(uNiebla, vec3(0.055, 0.36, 0.86), pow(smoothstep(0.0, 0.75, h), 0.7)); float s = max(dot(n, uSol), 0.0); c += vec3(1.0, 0.85, 0.5) * (pow(s, 40.0) * 0.3 + smoothstep(0.9975, 0.9982, s)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); cielo.frustumCulled = false; cielo.renderOrder = 100; esc.add(cielo);
    // nubes de algodón: bolas juntas, blancas arriba y azuladas abajo
    const rnd = U.azar(3), a = U.color(0.72, 0.86, 0.97), b = U.color(1, 1, 1), partes = []; for (const [x, y, z, r] of [[0, 0, 0, 5], [5, -0.8, 1, 3.8], [-5.4, -1, 0, 3.6], [2.2, 2.6, 0, 3.8], [-2.6, 1.7, -1, 3.6], [9, -1.7, 0, 2.5], [-9, -1.8, 0.4, 2.4]]) { const g = U.bola(r, 18); g.scale(1.15, y > 1 ? 1 : 0.8, 1); g.translate(x, y, z); partes.push(U.tinte(g, (px, py) => a.clone().lerp(b, U.suave(-3.4, 2, py)))); }
    nubes = new THREE.InstancedMesh(THREE.mergeGeometries(partes), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 24); const o = new THREE.Object3D(); for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283 + rnd() * 0.2, d = U.mez(230, 380, rnd()); o.position.set(Math.cos(an) * d, U.mez(62, 135, rnd()), Math.sin(an) * d); o.rotation.y = -an + Math.PI / 2; o.scale.setScalar(U.mez(1.3, 3, rnd())); o.updateMatrix(); nubes.setMatrixAt(i, o.matrix); } nubes.frustumCulled = false; esc.add(nubes);
  }

  function hazSuelo(esc) {
    const g = new THREE.PlaneGeometry(430, 390, 215, 195); g.rotateX(-Math.PI / 2); g.translate(22, 0, -46); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, M.alto(p.getX(i), p.getZ(i)) - (M.campoEn(p.getX(i), p.getZ(i)) ? 0.02 : 0)); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial(); u.uCampo = { value: M.campos.map((q) => new THREE.Vector4(q.cx, q.cz, (q.x1 - q.x0) / 2 + 0.45, (q.z1 - q.z0) / 2 + 0.45)) }; u.uCam = { value: CAMINOS.map((c) => new THREE.Vector4(c[0], c[1], c[2], c[3])) }; u.uAn = { value: CAMINOS.map((c) => c[4]) };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vP; uniform vec4 uCampo[${M.campos.length}], uCam[${CAMINOS.length}]; uniform float uAn[${CAMINOS.length}];
        float dado(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
        vec3 terreno(vec2 p){
          float a = ruido(p * 0.11), b = ruido(p * 0.8), f = ruido(p * vec2(9.0, 5.0)), on = (ruido(p * 1.7) - 0.5) * 0.45;
          vec3 c = mix(vec3(0.13, 0.42, 0.045), vec3(0.27, 0.58, 0.075), smoothstep(0.25, 0.75, a * 0.7 + b * 0.3)); c *= 0.92 + 0.14 * f;
          float d = 9.0; for (int i = 0; i < ${CAMINOS.length}; i++) { vec2 s = uCam[i].xy, v = uCam[i].zw - s, w = p - s; d = min(d, length(w - v * clamp(dot(w, v) / max(dot(v, v), 0.001), 0.0, 1.0)) - uAn[i]); }
          d = min(d, length((p - vec2(0.0, -2.0)) * vec2(0.8, 1.0)) - 7.0); vec3 t = mix(vec3(0.66, 0.44, 0.22), vec3(0.80, 0.58, 0.32), b) * (0.94 + 0.1 * f); d += on; c = mix(c, c * 0.78, smoothstep(0.35, 0.05, d)); c = mix(c, t, smoothstep(0.06, -0.06, d));
          float q = 9.0; for (int i = 0; i < ${M.campos.length}; i++) { vec2 e = abs(p - uCampo[i].xy) - uCampo[i].zw + 0.5; q = min(q, length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.5); }
          q += on * 0.5; float pelo = ruido(p * vec2(26.0, 17.0)), calva = smoothstep(0.60, 0.78, ruido(p * 2.3 + 5.0)); // recién segado: césped corto y claro, con alguna calva de tierra
          vec3 r = mix(vec3(0.34, 0.47, 0.10), vec3(0.58, 0.68, 0.20), pelo * 0.6 + 0.4 * b); r = mix(r, vec3(0.42, 0.25, 0.11) * (0.85 + 0.3 * f), calva * 0.75);
          c = mix(c, vec3(0.47, 0.25, 0.10), smoothstep(0.10, 0.0, q)); return mix(c, r, smoothstep(-0.14, -0.24, q));
        }`).replace('#include <color_fragment>', 'diffuseColor.rgb = terreno(vP);');
    };
    const s = new THREE.Mesh(g, m); s.receiveShadow = true; s.frustumCulled = false; s.renderOrder = 90; esc.add(s);
  }

  /** Reparte copias por cuadros de 48 m: así solo se dibujan las que se ven. sitios: [x, z, …]; coloca(sitio, objeto, color, azar).
      lejos: metros a partir de los que ya no se dibuja. */
  function esparce(esc, geo, mat, sitios, coloca, sombra, lejos) {
    const cuadros = new Map(), o = new THREE.Object3D(), c = new THREE.Color(), rnd = U.azar(sitios.length); for (const s of sitios) { const k = Math.floor(s[0] / 48) + ',' + Math.floor(s[1] / 48); (cuadros.get(k) || cuadros.set(k, []).get(k)).push(s); }
    for (const l of cuadros.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((s, i) => { coloca(s, o, c, rnd); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = sombra; m.computeBoundingSphere(); esc.add(m); if (lejos) menudos.push([m, lejos]); }
  }

  /** Valla de troncos redondos por el borde de cada región, con hueco en las puertas. */
  function hazVallas(esc) {
    const vistos = new Set(), postes = [], largos = [], hueco = (x, z) => M.puertas.some((p) => Math.abs(x - p.x) < (p.dir === 'x' ? 2.4 : 0.5) && Math.abs(z - p.z) < (p.dir === 'x' ? 0.5 : 2.4));
    const tramo = (x0, z0, x1, z1) => { const c = (x0 + x1) + ',' + (z0 + z1); if (vistos.has(c) || hueco((x0 + x1) / 2, (z0 + z1) / 2)) return; vistos.add(c); for (const [x, z] of [[x0, z0], [x1, z1]]) if (!vistos.has(x + '_' + z)) { vistos.add(x + '_' + z); postes.push([x, z]); } largos.push([x0, z0, x1, z1]); };
    for (const r of M.regiones) { for (let x = r.x0; x < r.x1; x += 2) { tramo(x, r.z0, x + 2, r.z0); tramo(x, r.z1, x + 2, r.z1); } for (let z = r.z0; z < r.z1; z += 2) { tramo(r.x0, z, r.x0, z + 2); tramo(r.x1, z, r.x1, z + 2); } }
    const madera = U.mate(0xffffff, {}), a = U.color(0.78, 0.52, 0.29), b = U.color(0.64, 0.39, 0.20), rieles = []; for (const [x0, z0, x1, z1] of largos) for (const k of [0, 1]) rieles.push([(x0 + x1) / 2, (z0 + z1) / 2, x0, z0, x1, z1, k]);
    esparce(esc, new THREE.CapsuleGeometry(0.13, 1.15, 3, 8), madera, postes, ([x, z], o, c, rnd) => { o.position.set(x, M.alto(x, z) + 0.5, z); o.rotation.set((rnd() - 0.5) * 0.06, rnd() * 6, (rnd() - 0.5) * 0.06); c.copy(a).lerp(b, rnd() * 0.6); }, true);
    esparce(esc, U.caja(1, 0.17, 0.09, 0.045, 1), madera, rieles, ([x, z, x0, z0, x1, z1, k], o, c, rnd) => { const h0 = M.alto(x0, z0), h1 = M.alto(x1, z1); o.position.set(x, (h0 + h1) / 2 + 0.42 + k * 0.42, z); o.rotation.set(0, -Math.atan2(z1 - z0, x1 - x0), Math.atan2(h1 - h0, 2) + (rnd() - 0.5) * 0.03, 'YZX'); o.scale.set(2.05, 1, 1); c.copy(a).lerp(b, rnd() * 0.7); }, true);
  }

  /** Reparte sitios fuera de las regiones (o dentro, lejos de campos y caminos). */
  const cercaCamino = (x, z, m) => CAMINOS.some(([a, b, c, d, w]) => { const vx = c - a, vz = d - b, t = U.lim(((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(x - a - vx * t, z - b - vz * t) < w + m; });
  const estorba = (x, z, m) => M.campoEn(x, z, m) || cercaCamino(x, z, m) || (Math.abs(x) < 12 && z > -20 && z < 8) || M.redondos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + m) || M.campos.some((q) => Math.hypot(q.lx - x, q.lz - z) < 3 + m || Math.hypot(q.px - x, q.pz - z) < 2 + m) || M.puertas.some((p) => Math.hypot(p.x - x, p.z - z) < 4 + m);
  const prado = (escala, tinte) => ([x, z, k = 1], o, c, rnd) => { const s = U.mez(escala[0], escala[1], rnd()) * k; o.position.set(x, M.alto(x, z) - 0.06, z); o.rotation.set(0, rnd() * 6.283, 0); o.scale.set(s, s * U.mez(0.9, 1.15, rnd()), s); tinte(c, rnd); };
  const vivo = U.mate(0xffffff, { vertexColors: true, shininess: 8 }), reparte = (esc, geo, sitios, escala, tinte, sombra, lejos) => esparce(esc, geo, vivo, sitios, prado(escala, tinte), sombra, lejos);
  function hazPlantas(esc) {
    const rnd = U.azar(31), corteza = U.color(0.50, 0.31, 0.17), a = U.color(0.08, 0.38, 0.13), b = U.color(0.45, 0.78, 0.20);
    const copa = (l, f) => l.map(([x, y, z, r]) => { const g = U.bola(r, 15); g.scale(1, 0.9, 1); g.translate(x, y, z); return U.tinte(g, f); }), hojas = (y0, y1) => (x, y) => a.clone().lerp(b, U.suave(y0, y1, y));
    const tr = new THREE.CylinderGeometry(0.24, 0.42, 2.8, 12); tr.translate(0, 1.3, 0); const redondo = THREE.mergeGeometries([U.tinte(tr, corteza), ...copa([[0, 4.2, 0, 1.75], [1.25, 3.5, 0.35, 1.2], [-1.2, 3.6, -0.4, 1.25], [0.1, 3.4, 1.2, 1.1], [0, 3.5, -1.2, 1.1], [0.15, 5.4, 0, 1.2]], hojas(2.6, 6))]);
    const tp = new THREE.CylinderGeometry(0.2, 0.34, 1.6, 12); tp.translate(0, 0.7, 0); const a2 = U.color(0.04, 0.30, 0.20), b2 = U.color(0.16, 0.60, 0.30), pino = THREE.mergeGeometries([U.tinte(tp, corteza), ...[[1.75, 2.4, 2.2], [1.4, 2.1, 3.5], [1, 1.9, 4.7]].map(([r, h, y]) => { const g = new THREE.CylinderGeometry(0.1, r, h, 14, 2); g.translate(0, y, 0); return U.tinte(g, (x, py) => a2.clone().lerp(b2, U.lim((py - y + h / 2) / h, 0, 1))); })]);
    const fuera = [], dentro = []; for (let i = 0; i < 9000 && fuera.length < 420; i++) { const x = U.mez(-165, 212, rnd()), z = U.mez(-205, 118, rnd()), d = M.lejosDeTodo(x, z); if (d < 2.6 || d > 75 || rnd() < d / 90 || M.puertas.some((p) => Math.hypot(p.x - x, p.z - z) < 5) || fuera.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4.4)) continue; fuera.push([x, z]); }
    for (let i = 0; i < 4000 && dentro.length < 26; i++) { const r = M.regiones[2 + (rnd() * 4 | 0)], x = U.mez(r.x0 + 2.5, r.x1 - 2.5, rnd()), z = U.mez(r.z0 + 2.5, r.z1 - 2.5, rnd()); if (estorba(x, z, 2) || dentro.some((s) => Math.hypot(s[0] - x, s[1] - z) < 7)) continue; dentro.push([x, z, 0.85]); M.redondos.push({ x, z, r: 0.45 }); }
    for (const [x, z] of [[-21, 15], [20, 15.5], [-20, -14], [19, -15], [-9.6, 22.5], [-9.8, 41.5]]) { dentro.push([x, z]); M.redondos.push({ x, z, r: 0.5 }); }
    const verdes = (c, r) => c.setRGB(U.mez(0.85, 1.12, r()), U.mez(0.92, 1.05, r()), U.mez(0.8, 1, r())); // solo dan sombra los que están a mano
    const cerca = (s) => M.lejosDeTodo(s[0], s[1]) < 7; for (const si of [true, false]) { reparte(esc, redondo, fuera.filter((s, i) => i % 3 && cerca(s) === si).concat(si ? dentro : []), [0.95, 1.5], verdes, si); reparte(esc, pino, fuera.filter((s, i) => !(i % 3) && cerca(s) === si), [1, 1.7], verdes, si); }
    // rocas redondeadas, dentro y fuera
    const roca = U.bola(1, 18), p = roca.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.1 * Math.sin(x * 3.1 + 1) + 0.09 * Math.sin(z * 3.7 + y * 2); p.setXYZ(i, x * k * 1.15, Math.max(-0.2, y * k * 0.72), z * k); } roca.computeVertexNormals(); const g1 = U.color(0.50, 0.50, 0.58), g2 = U.color(0.80, 0.79, 0.80), piedra = U.tinte(roca, (x, y) => g1.clone().lerp(g2, U.suave(-0.1, 0.7, y)));
    const rocas = []; for (let i = 0; i < 5000 && rocas.length < 110; i++) { const x = U.mez(-120, 160, rnd()), z = U.mez(-160, 66, rnd()), d = M.lejosDeTodo(x, z), k = U.mez(0.35, 1.15, rnd() * rnd()) * (M.regionEn(x, z) && M.regionEn(x, z).id === 'cantera' ? 1.5 : 1); if (d > 14 || (d > 0 && d < 1.8) || (!d && estorba(x, z, 1.4)) || fuera.concat(dentro).some((s) => Math.hypot(s[0] - x, s[1] - z) < 2.5)) continue; rocas.push([x, z, k]); if (!d && k > 0.45) M.redondos.push({ x, z, r: k * 1.02 }); }
    reparte(esc, piedra, rocas, [1, 1.0001], (c, r) => c.setScalar(U.mez(0.9, 1.08, r())), true);
    // flores y hierba baja del prado
    const flor = (col) => { const t = []; const ta = new THREE.CylinderGeometry(0.014, 0.018, 0.24, 5); ta.translate(0, 0.12, 0); t.push(U.tinte(ta, U.color(0.20, 0.52, 0.12))); for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(0.055, 6, 4); g.scale(1, 0.45, 1); g.translate(Math.cos(i * 1.2566) * 0.068, 0.25, Math.sin(i * 1.2566) * 0.068); t.push(U.tinte(g, col)); } const c = new THREE.SphereGeometry(0.042, 6, 4); c.translate(0, 0.27, 0); t.push(U.tinte(c, U.color(1, 0.78, 0.12))); return THREE.mergeGeometries(t); };
    const corta = []; { const v = [], n = []; for (let j = 0; j < 6; j++) { const an = j * 2.4, ox = Math.cos(an), oz = Math.sin(an); v.push(ox * 0.02 - oz * 0.028, 0, oz * 0.02 + ox * 0.028, ox * 0.02 + oz * 0.028, 0, oz * 0.02 - ox * 0.028, ox * 0.1, 0.15, oz * 0.1); for (let i = 0; i < 3; i++) n.push(0, 1, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); corta.push(U.tinte(g, (x, y) => U.color(0.22, 0.56, 0.08).lerp(U.color(0.52, 0.82, 0.18), y / 0.15))); }
    const claros = (n, m) => { const l = []; for (let i = 0; i < n * 12 && l.length < n; i++) { const r = M.regiones[rnd() * 6 | 0], x = U.mez(r.x0 - 3, r.x1 + 3, rnd()), z = U.mez(r.z0 - 3, r.z1 + 3, rnd()); if (M.campoEn(x, z, m) || cercaCamino(x, z, 0.25) || (Math.abs(x) < 9.5 && z > -18 && z < 5)) continue; l.push([x, z]); } return l; };
    const igual = (c, r) => c.setScalar(U.mez(0.92, 1.06, r())); reparte(esc, corta[0], claros(3600, 0.7), [0.8, 1.7], igual, false, 60); const fl = claros(900, 0.9); [U.color(1, 0.98, 0.94), U.color(1, 0.50, 0.62), U.color(0.62, 0.55, 1)].forEach((c, i) => reparte(esc, flor(c), fl.filter((s, k) => k % 3 === i), [0.8, 1.3], igual, false, 75));
  }

  function hazGranero(esc) {
    const luz = (c, e) => U.mate(c, { emissive: e }), g = new THREE.Group(), rojo = luz(0xd8392b, 0x3a0d08), rojo2 = luz(0xc22e24, 0x360a07), crema = luz(0xfff1d6, 0x2e2a22), teja = luz(0x4a6f96, 0x0c1622), madera = luz(0xb07840, 0x2c1a0a), oscuro = luz(0xb98a55, 0x3a2612); // con algo de luz propia: dentro no se queda a oscuras g.position.set(0, 0, -12.5);
    const tablas = (w, h, x, z, ry) => { const n = Math.round(w / 0.62), p = new THREE.Group(); for (let i = 0; i < n; i++) U.pon(p, U.caja(w / n - 0.02, h, 0.16, 0.03, 2), i % 2 ? rojo : rojo2, -w / 2 + (i + 0.5) * w / n, h / 2, 0); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); };
    tablas(16, 4.2, 0, -4.5, 0); tablas(9, 4.2, -8, 0, Math.PI / 2); tablas(9, 4.2, 8, 0, Math.PI / 2); tablas(4, 4.2, -6, 4.5, 0); tablas(4, 4.2, 6, 4.5, 0);
    for (const x of [-8, 8]) for (const z of [-4.5, 4.5]) U.pon(g, U.caja(0.42, 4.4, 0.42, 0.06), crema, x, 2.2, z); for (const x of [-4, 4]) U.pon(g, U.caja(0.36, 4.3, 0.36, 0.06), crema, x, 2.15, 4.5); U.pon(g, U.caja(8.36, 0.42, 0.42, 0.06), crema, 0, 4.3, 4.5); U.pon(g, U.caja(16.4, 0.3, 0.3, 0.05), crema, 0, 4.25, -4.5);
    // tejado a cuatro aguas quebradas y los dos triángulos de los lados
    const perfil = [[-4.9, 4.1], [-3.6, 6.5], [0, 8], [3.6, 6.5], [4.9, 4.1]]; for (let i = 0; i < 4; i++) { const [a, b] = perfil[i], [c, d] = perfil[i + 1], l = Math.hypot(c - a, d - b); U.pon(g, U.caja(17.4, 0.26, l + 0.24, 0.1), teja, 0, (b + d) / 2, (a + c) / 2, -Math.atan2(d - b, c - a), 0, 0); }
    const s = new THREE.Shape(); perfil.forEach(([z, y], i) => (i ? s.lineTo(z * 0.95, y - 0.05) : s.moveTo(z * 0.95, y - 0.05))); const tri = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); for (const x of [-7.95, 7.8]) U.pon(g, tri, rojo, x, 0, 0, 0, Math.PI / 2, 0).rotation.set(0, Math.PI / 2, 0);
    U.pon(g, U.cil(0.2, 17.5), crema, 0, 8.08, 0, 0, 0, Math.PI / 2); for (const x of [-4, 0, 4]) U.pon(g, U.caja(0.28, 0.28, 9, 0.05), madera, x, 4.35, 0);
    U.pon(g, U.caja(15.8, 0.12, 8.8, 0.02), oscuro, 0, 0.0, 0); // suelo
    // cartel con una mata encima de la entrada
    U.pon(g, U.caja(4.6, 1.5, 0.22, 0.2), madera, 0, 5.15, 4.75); U.pon(g, U.caja(4.2, 1.1, 0.24, 0.16), crema, 0, 5.15, 4.78); const hoja = U.mate(0x4fae2b); for (let i = -3; i <= 3; i++) { const h = U.pon(g, new THREE.ConeGeometry(0.13, 0.85 - Math.abs(i) * 0.09, 10), hoja, i * 0.13, 5.12 + 0.02 - Math.abs(i) * 0.05, 4.95, 0, 0, -i * 0.2); h.scale.z = 0.5; }
    // balas de paja y cajas para dar vida
    const paja = U.mate(0xf0c548), cinta = U.mate(0xd8392b); for (const [x, z, y, r] of [[-9.6, 2.8, 0.55, 0.3], [-9.7, 1.2, 0.55, 0.1], [-9.6, 2, 1.62, 0.6], [9.7, 2.6, 0.55, -0.4]]) { const b = U.pon(g, new THREE.CylinderGeometry(0.56, 0.56, 1.15, 24), paja, x, y, z, 0, r, Math.PI / 2); for (const k of [-0.3, 0.3]) U.pon(b, U.cil(0.572, 0.07), cinta, 0, k, 0); }
    U.funde(U.sombrea(g)); esc.add(g);
    for (const w of [[-8.2, -17.2, 8.2, -16.8], [-8.2, -17, -7.8, -8], [7.8, -17, 8.2, -8], [-8.2, -8.2, -3.8, -7.8], [3.8, -8.2, 8.2, -7.8]]) M.muros.push({ x0: w[0], z0: w[1], x1: w[2], z1: w[3] }); M.redondos.push({ x: -9.6, z: -10.4, r: 1.2 }, { x: 9.7, z: -9.9, r: 0.8 });
  }

  E.monta = function (esc) {
    hazCielo(esc); hazSuelo(esc); hazVallas(esc); hazPlantas(esc); hazGranero(esc);
    esc.add(new THREE.HemisphereLight(0xe4f3ff, 0xa9b46a, 1.75)); sol = new THREE.DirectionalLight(0xfff1cf, 2.35); esc.add(sol, sol.target); const c = sol.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 130; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; sol.shadow.radius = 3;
  };
  E.calidad = (cal) => { if (!sol) return; sol.castShadow = cal.sombra > 0; if (cal.sombra && sol.shadow.mapSize.x !== cal.sombra) { sol.shadow.mapSize.set(cal.sombra, cal.sombra); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } };
  /** El sol va con la cámara, a saltos, para que las sombras no tiemblen. */
  const frente = new THREE.Vector3();
  E.dibuja = function (cam) { for (const [m, l] of menudos) m.visible = m.boundingSphere.center.distanceTo(cam.position) < l + 20; cielo.position.copy(cam.position); nubes.rotation.y = U.comun.uT.value * 0.0012; cam.getWorldDirection(frente); const x = Math.round((cam.position.x + frente.x * 14) / 2) * 2, z = Math.round((cam.position.z + frente.z * 14) / 2) * 2, y = M.alto(x, z); sol.target.position.set(x, y, z); sol.position.set(x, y, z).addScaledVector(U.comun.uSol.value, 60); };
})();
