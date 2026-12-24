/* VEHÍCULOS — la podadora de empuje y el tractor. Aquí solo está su figura y cómo se
   asienta en el terreno; se conducen desde jugador.js. Miran hacia -z con giro 0. */
'use strict';
(function () {
  const U = K.U, W = K.Vehiculos = {}, todos = {}; let t = 0, px = 0, pz = 0;
  const M = U.metal, rojo = M(0xd8261c, 90), negro = M(0x24262b, 25), cromo = M(0xb9c0c8, 120), ambar = M(0xffb81f, 60), lona = M(0x33383f, 8);

  function podadora() {
    const g = new THREE.Group(), ruedas = [], pon = (...a) => U.pon(g, ...a);
    // chasis: silueta redondeada por delante, con canto suave
    const s = new THREE.Shape(); s.moveTo(-0.43, -0.42); s.lineTo(-0.43, 0.12); s.bezierCurveTo(-0.43, 0.66, 0.43, 0.66, 0.43, 0.12); s.lineTo(0.43, -0.42); s.quadraticCurveTo(0.43, -0.5, 0.34, -0.5); s.lineTo(-0.34, -0.5); s.quadraticCurveTo(-0.43, -0.5, -0.43, -0.42);
    const ch = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.03, bevelSegments: 4, curveSegments: 20 }); ch.rotateX(-Math.PI / 2); pon(ch, rojo, 0, 0.17, 0);
    pon(new THREE.LatheGeometry([[0.36, 0], [0.34, 0.05], [0.27, 0.085], [0, 0.09]].map((q) => new THREE.Vector2(...q)), 32), rojo, 0, 0.33, -0.1);
    // motor con aletas, tapa y tirador
    pon(U.cil(0.2, 0.16), negro, 0, 0.47, -0.1); for (let i = 0; i < 4; i++) pon(U.cil(0.225, 0.014), cromo, 0, 0.42 + i * 0.032, -0.1); pon(U.cil(0.15, 0.05, 0.2), negro, 0, 0.575, -0.1); pon(U.cil(0.115, 0.035, 0.13), ambar, 0, 0.615, -0.1); pon(U.cil(0.03, 0.03), negro, 0, 0.645, -0.1);
    pon(U.cil(0.05, 0.13), cromo, 0.27, 0.42, -0.2, Math.PI / 2, 0, 0.5); pon(new THREE.BoxGeometry(0.15, 0.1, 0.18), ambar, -0.25, 0.43, 0.02); pon(U.cil(0.03, 0.03), negro, -0.25, 0.495, 0.02);
    // boca de salida y saco
    const boca = new THREE.BoxGeometry(0.22, 0.1, 0.32); pon(boca, negro, 0.47, 0.24, 0.02, 0, 0, -0.18);
    const sa = new THREE.Shape(); sa.moveTo(-0.25, 0); sa.lineTo(0.25, 0); sa.quadraticCurveTo(0.29, 0.3, 0.2, 0.32); sa.lineTo(-0.2, 0.32); sa.quadraticCurveTo(-0.29, 0.3, -0.25, 0); pon(new THREE.ExtrudeGeometry(sa, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), lona, 0, 0.24, 0.5); pon(new THREE.BoxGeometry(0.3, 0.02, 0.05), rojo, 0, 0.6, 0.74);
    // manillar de una pieza, con puño y palanca
    pon(U.tubo([[-0.33, 0.3, 0.3], [-0.33, 0.68, 0.78], [-0.31, 1.0, 1.17], [-0.2, 1.05, 1.24], [0.2, 1.05, 1.24], [0.31, 1.0, 1.17], [0.33, 0.68, 0.78], [0.33, 0.3, 0.3]], 0.018), cromo); pon(U.cil(0.029, 0.44), negro, 0, 1.052, 1.243, 0, 0, Math.PI / 2); pon(U.tubo([[-0.22, 1.0, 1.15], [-0.19, 1.07, 1.17], [0.19, 1.07, 1.17], [0.22, 1.0, 1.15]], 0.009), rojo);
    for (const [x, z, r] of [[-0.45, -0.32, 0.14], [0.45, -0.32, 0.14], [-0.47, 0.36, 0.17], [0.47, 0.36, 0.17]]) { const w = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(r - 0.04, 0.045, 10, 26), negro), b = new THREE.Mesh(U.cil(r - 0.05, 0.05), cromo), d = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.03, r * 1.3), rojo); a.rotation.y = Math.PI / 2; b.rotation.z = Math.PI / 2; w.add(a, b, d); w.position.set(x, r, z); w.radio = r; g.add(w); ruedas.push(w); }
    // las manos van en el manillar
    for (const x of [-0.14, 0.14]) { const m = K.Manos.guante(x < 0); m.g.scale.setScalar(1.25); m.cierra(1); m.g.position.set(x, 1.1, 1.3); m.g.rotation.set(-0.35, x * 0.9, 0); g.add(m.g); }
    return { g, ruedas };
  }

  function tractor() {
    const g = new THREE.Group(), ruedas = [], pon = (...a) => U.pon(g, ...a);
    const caja = (w, h, l, r, m, x, y, z) => { const s = new THREE.Shape(), a = w / 2, b = l / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const q = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 4, curveSegments: 8 }); q.rotateX(-Math.PI / 2); return pon(q, m, x, y, z); };
    caja(1.0, 0.1, 2.3, 0.15, negro, 0, 0.36, -0.1); caja(0.72, 0.42, 1.0, 0.2, rojo, 0, 0.55, -0.85); caja(0.4, 0.05, 0.6, 0.1, negro, 0, 1.03, -0.85); caja(0.66, 0.3, 0.04, 0.015, negro, 0, 0.6, -1.36); caja(0.8, 0.28, 0.12, 0.05, rojo, 0, 0.6, -0.26);
    for (const x of [-0.22, 0.22]) pon(U.cil(0.075, 0.04), ambar, x, 0.86, -1.37, Math.PI / 2); pon(U.cil(0.03, 0.34), cromo, 0.28, 1.15, -0.75); pon(U.cil(0.045, 0.08), negro, 0.28, 1.3, -0.75);
    // plataforma de corte, más ancha que el chasis
    const d = new THREE.LatheGeometry([[0.98, 0], [1, 0.1], [0.9, 0.17], [0, 0.19]].map((q) => new THREE.Vector2(...q)), 40), pl = pon(d, rojo, 0, 0.14, 0.02); pl.scale.set(1.3, 1, 0.62); pon(new THREE.BoxGeometry(0.34, 0.12, 0.42), negro, 1.34, 0.22, 0.02, 0, 0, -0.2);
    // asiento, guardabarros, volante y sus manos
    caja(0.52, 0.1, 0.5, 0.12, lona, 0, 0.72, 0.62); caja(0.5, 0.5, 0.08, 0.03, lona, 0, 0.82, 0.88); for (const x of [-0.58, 0.58]) caja(0.3, 0.07, 0.8, 0.12, rojo, x, 0.84, 0.62);
    const eje = new THREE.Group(); eje.position.set(0, 1.12, -0.06); eje.rotation.x = 0.62; g.add(eje); const vol = new THREE.Group(); eje.add(vol); U.pon(vol, new THREE.TorusGeometry(0.2, 0.022, 10, 32), negro, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) U.pon(vol, new THREE.BoxGeometry(0.2, 0.016, 0.035), cromo, Math.cos(i * 2.094) * 0.1, 0, -Math.sin(i * 2.094) * 0.1, 0, i * 2.094); U.pon(vol, U.cil(0.045, 0.04), rojo); U.pon(eje, U.cil(0.022, 0.4), cromo, 0, -0.2, 0);
    for (const x of [-0.19, 0.19]) { const m = K.Manos.guante(x < 0); m.g.scale.setScalar(1.15); m.cierra(1); m.g.position.set(x, 0.05, 0.1); m.g.rotation.set(-0.75, x * 0.8, 0); vol.add(m.g); }
    for (const [x, z, r, a] of [[-0.52, -0.95, 0.25, 0.1], [0.52, -0.95, 0.25, 0.1], [-0.6, 0.62, 0.4, 0.15], [0.6, 0.62, 0.4, 0.15]]) {
      const w = new THREE.Group(), q = new THREE.Mesh(new THREE.TorusGeometry(r - a * 0.8, a * 0.8, 12, 30), negro); q.scale.z = 1.35; q.rotation.y = Math.PI / 2; w.add(q); U.pon(w, U.cil(r - a, a * 1.7), ambar, 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) U.pon(w, U.cil(0.018, a * 1.9), cromo, 0, Math.sin(i * 1.257) * (r - a) * 0.6, Math.cos(i * 1.257) * (r - a) * 0.6, 0, 0, Math.PI / 2);
      for (let i = 0; i < 18; i++) U.pon(w, new THREE.BoxGeometry(a * 1.7, 0.02, 0.05), negro, 0, Math.sin(i * 0.349) * r, Math.cos(i * 0.349) * r, -i * 0.349); w.position.set(x, r, z); w.radio = r; g.add(w); ruedas.push(w);
    }
    return { g, ruedas, vol };
  }

  W.monta = function (esc) { for (const [n, f] of [['podadora', podadora], ['tractor', tractor]]) { const v = todos[n] = f(); v.raiz = new THREE.Group(); v.raiz.rotation.order = 'YXZ'; v.raiz.add(v.g); v.raiz.visible = false; esc.add(v.raiz); } };
  /** Coloca el que se esté usando sobre el terreno. */
  W.dibuja = function (J, dt) {
    t += dt; const cual = J.def.tipo === 'vehiculo' ? J.def.id : ''; for (const n in todos) todos[n].raiz.visible = n === cual; if (!cual) { px = J.x; pz = J.z; return; }
    const v = todos[cual], s = J.visto, e = 0.6 * s, h = U.loma, fx = J.fx(), fz = J.fz(), k = 0.003 + 0.008 * J.carga; v.raiz.position.set(J.x, h(J.x, J.z), J.z); v.raiz.scale.setScalar(s);
    v.raiz.rotation.set(Math.atan2(h(J.x + fx * e, J.z + fz * e) - h(J.x - fx * e, J.z - fz * e), 2 * e), J.giro, Math.atan2(h(J.x - fz * e, J.z + fx * e) - h(J.x + fz * e, J.z - fx * e), 2 * e));
    v.g.position.y = Math.sin(t * 71) * k; v.g.rotation.z = Math.sin(t * 53) * k * 0.6; if (v.vol) v.vol.rotation.y = U.sigue(v.vol.rotation.y, U.lim(J.vira * 0.5, -0.9, 0.9), 9, dt);
    const av = (J.x - px) * fx + (J.z - pz) * fz; px = J.x; pz = J.z; for (const w of v.ruedas) w.rotation.x -= av / (w.radio * s);
  };
})();
