/* PODADORA — cómo se conduce y cómo se ve. Mira hacia -z con giro 0. */
'use strict';
(function () {
  const U = K.U, C = K.Campo, I = K.Entrada, P = K.Podadora = { x: 0, z: 44, giro: 0, vel: 0, carga: 0, tam: 1 };
  P.VEL = 4.6; P.ACEL = 14; P.RADIO = 0.55; P.GIRO = 2.4; let raiz, cuerpo, ruedas = [], t = 0, visto = 1, debe = 0, px = 0, pz = 0;
  P.radio = () => P.RADIO * P.tam; P.fx = () => -Math.sin(P.giro); P.fz = () => -Math.cos(P.giro);

  P.monta = function (esc) {
    const M = (color, brillo = 40, op) => new THREE.MeshPhongMaterial(Object.assign({ color, shininess: brillo, specular: brillo > 60 ? 0x777777 : 0x222222 }, op)), rojo = M(0xd8261c, 90), negro = M(0x24262b, 25), cromo = M(0xb9c0c8, 120), ambar = M(0xffb81f, 60), lona = M(0x33383f, 8);
    raiz = new THREE.Group(); cuerpo = new THREE.Group(); raiz.add(cuerpo); esc.add(raiz); raiz.rotation.order = 'YXZ';
    const pon = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); cuerpo.add(q); return q; };
    const cil = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 24), tubo = (p, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), 40, r, 8);
    // chasis: silueta redondeada por delante, con canto suave
    const s = new THREE.Shape(); s.moveTo(-0.43, -0.42); s.lineTo(-0.43, 0.12); s.bezierCurveTo(-0.43, 0.66, 0.43, 0.66, 0.43, 0.12); s.lineTo(0.43, -0.42); s.quadraticCurveTo(0.43, -0.5, 0.34, -0.5); s.lineTo(-0.34, -0.5); s.quadraticCurveTo(-0.43, -0.5, -0.43, -0.42);
    const ch = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.03, bevelSegments: 4, curveSegments: 20 }); ch.rotateX(-Math.PI / 2); pon(ch, rojo, 0, 0.17, 0);
    pon(new THREE.LatheGeometry([[0.36, 0], [0.34, 0.05], [0.27, 0.085], [0, 0.09]].map((q) => new THREE.Vector2(...q)), 32), rojo, 0, 0.33, -0.1);
    // motor con aletas, tapa y tirador
    pon(cil(0.2, 0.16), negro, 0, 0.47, -0.1); for (let i = 0; i < 4; i++) pon(cil(0.225, 0.014), cromo, 0, 0.42 + i * 0.032, -0.1); pon(cil(0.15, 0.05, 0.2), negro, 0, 0.575, -0.1); pon(cil(0.115, 0.035, 0.13), ambar, 0, 0.615, -0.1); pon(cil(0.03, 0.03), negro, 0, 0.645, -0.1);
    pon(cil(0.05, 0.13), cromo, 0.27, 0.42, -0.2, Math.PI / 2, 0, 0.5); pon(new THREE.BoxGeometry(0.15, 0.1, 0.18), ambar, -0.25, 0.43, 0.02); pon(cil(0.03, 0.03), negro, -0.25, 0.495, 0.02);
    // boca de salida y saco
    const boca = new THREE.BoxGeometry(0.22, 0.1, 0.32); pon(boca, negro, 0.47, 0.24, 0.02, 0, 0, -0.18);
    const sa = new THREE.Shape(); sa.moveTo(-0.25, 0); sa.lineTo(0.25, 0); sa.quadraticCurveTo(0.29, 0.3, 0.2, 0.32); sa.lineTo(-0.2, 0.32); sa.quadraticCurveTo(-0.29, 0.3, -0.25, 0); pon(new THREE.ExtrudeGeometry(sa, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), lona, 0, 0.24, 0.5); pon(new THREE.BoxGeometry(0.3, 0.02, 0.05), rojo, 0, 0.6, 0.74);
    // manillar de una pieza, con puño y palanca
    pon(tubo([[-0.33, 0.3, 0.3], [-0.33, 0.68, 0.78], [-0.31, 1.0, 1.17], [-0.2, 1.05, 1.24], [0.2, 1.05, 1.24], [0.31, 1.0, 1.17], [0.33, 0.68, 0.78], [0.33, 0.3, 0.3]], 0.018), cromo); pon(cil(0.029, 0.44), negro, 0, 1.052, 1.243, 0, 0, Math.PI / 2); pon(tubo([[-0.22, 1.0, 1.15], [-0.19, 1.07, 1.17], [0.19, 1.07, 1.17], [0.22, 1.0, 1.15]], 0.009), rojo);
    for (const [x, z, r] of [[-0.45, -0.32, 0.14], [0.45, -0.32, 0.14], [-0.47, 0.36, 0.17], [0.47, 0.36, 0.17]]) { const w = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(r - 0.04, 0.045, 10, 26), negro), b = new THREE.Mesh(cil(r - 0.05, 0.05), cromo), d = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.03, r * 1.3), rojo); a.rotation.y = Math.PI / 2; b.rotation.z = Math.PI / 2; w.add(a, b, d); w.position.set(x, r, z); w.radio = r; cuerpo.add(w); ruedas.push(w); }
    px = P.x; pz = P.z; P.dibuja(0);
  };

  P.crece = (f) => { P.tam = U.lim(P.tam * f, 0.6, 8); };
  P.anda = function (dt) {
    t += dt; P.giro += I.gx - I.mx * P.GIRO * dt; const quiere = (I.mz > 0 ? I.mz : I.mz * 0.6) * P.VEL * (1 - 0.16 * P.carga); // el césped denso frena un poco
    P.vel = U.hacia(P.vel, quiere, P.ACEL * dt); const ax = P.x, az = P.z; [P.x, P.z] = C.resbala(ax, az, ax + P.fx() * P.vel * dt, az + P.fz() * P.vel * dt);
    const n = C.corta(ax, az, P.x, P.z, P.radio()), tope = C.DENSIDAD * P.radio() * 2 * P.VEL * dt; P.carga = U.sigue(P.carga, U.lim(n / Math.max(tope, 1), 0, 1), 12, dt);
    // recortes por la boca de la derecha
    if (n) { debe = Math.min(debe + P.carga * 330 * dt, 14); const k = Math.floor(debe); debe -= k; const s = P.tam, rx = Math.cos(P.giro), rz = -Math.sin(P.giro), z = C.zonaEn(P.x, P.z), f = Math.sqrt(s); if (k && z) K.Efectos.recortes(k, P.x + rx * 0.62 * s, raiz.position.y + 0.42 * s, P.z + rz * 0.62 * s, (rx * 2 + P.fx() * 1.6) * f, 2.9 * f, (rz * 2 + P.fz() * 1.6) * f, z, s); }
  };
  P.dibuja = function (dt) {
    visto = U.sigue(visto, P.tam, 10, dt); const s = visto, e = 0.6 * s, h = U.loma, y = h(P.x, P.z), fx = P.fx(), fz = P.fz(), k = 0.003 + 0.008 * P.carga; raiz.position.set(P.x, y, P.z); raiz.scale.setScalar(s);
    raiz.rotation.set(Math.atan2(h(P.x + fx * e, P.z + fz * e) - h(P.x - fx * e, P.z - fz * e), 2 * e), P.giro, Math.atan2(h(P.x - fz * e, P.z + fx * e) - h(P.x + fz * e, P.z - fx * e), 2 * e));
    cuerpo.position.y = Math.sin(t * 71) * k; cuerpo.rotation.z = Math.sin(t * 53) * k; cuerpo.rotation.x = U.sigue(cuerpo.rotation.x, 0.03 * P.vel / P.VEL, 8, dt);
    const av = (P.x - px) * fx + (P.z - pz) * fz; px = P.x; pz = P.z; for (const w of ruedas) w.rotation.x -= av / (w.radio * s); U.comun.uPod.value.set(P.x, P.z, P.radio(), P.giro); P.visto = s;
  };
})();
