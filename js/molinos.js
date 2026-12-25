/* MOLINOS — la figura de los molinos de viento: los pequeños compran la hierba por su tolva y el grande preside el patio.
   Solo es dibujo; lo que cuestan y cuándo giran está en cosas.js. El frente mira a +z. */
'use strict';
(function () {
  const U = K.U, W = K.Molinos = {}, pon = U.pon, V = (l) => l.map((p) => new THREE.Vector2(...p));
  W.TOLVA = [1.3, 1.22]; // a cuántos metros del centro queda la boca, y a qué altura
  /** Un aspa: larguero, travesaños y la lona a rayas. La lona va aparte para poder quitarla. */
  function aspa(l, ancho, ma, lona, lona2, detalle) {
    const g = new THREE.Group(), tela = new THREE.Group(); pon(g, U.caja(0.07, l, 0.06, 0.015, 1), ma, 0, l / 2, 0); const y0 = l * 0.24, h = l - y0 - 0.03, n = detalle;
    for (let i = 0; i <= n; i++) pon(g, U.caja(ancho, 0.035, 0.03, 0.008, 1), ma, ancho / 2 - 0.02, y0 + h * i / n, 0.012); pon(g, U.caja(0.035, h, 0.03, 0.008, 1), ma, ancho - 0.03, y0 + h / 2, 0.012);
    for (let i = 0; i < n; i++) pon(tela, U.caja(ancho * 0.93, h / n - 0.02, 0.018, 0.006, 1), i % 2 ? lona2 : lona, ancho / 2, y0 + h * (i + 0.5) / n, -0.012, 0.07, 0, 0); return [g, tela];
  }
  /** Devuelve { g, aspas (gira en z), telas, tapa }. grande: el del patio, sin tolva y con balcón. */
  W.haz = function (grande = false) {
    const g = new THREE.Group(), cal = U.mate(0xeadfc6), piedra = [0x9c968e, 0x857f78, 0xb3aa9c].map((c) => U.mate(c)), teja = [0x1f6a70, 0x185860, 0x2b7f80].map((c) => U.mate(c)), ma = U.madera(0xa9693a), mb = U.madera(0x704325), laton = U.mate(0xc9963a, { shininess: 60, specular: 0x665522 }), coral = U.mate(0xd2553c), crema = U.mate(0xf3ead2), osc = U.mate(0x23303a), rnd = U.azar(grande ? 3 : 8);
    // zócalo de piedra, torre encalada que se estrecha y anillas de madera
    for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const a = (i + k * 0.5) / 13 * 6.283, r = 0.93 - k * 0.025; pon(g, U.caja(0.46, 0.21, 0.24, 0.05, 2), piedra[rnd() * 3 | 0], Math.sin(a) * r, 0.05 + k * 0.2, Math.cos(a) * r, 0, a, 0); }
    pon(g, new THREE.LatheGeometry(V([[0.96, 0.3], [0.9, 0.7], [0.8, 1.5], [0.71, 2.4], [0.65, 3.12]]), 28), cal); for (const [y, r] of [[0.58, 0.945], [2.02, 0.775], [3.1, 0.68]]) pon(g, U.cil(r, 0.09, r + 0.012, 28), mb, 0, y, 0);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, y = U.mez(0.8, 2.8, rnd()), r = 0.945 - y * 0.098; pon(g, U.caja(0.2 + rnd() * 0.14, 0.11, 0.05, 0.02, 1), piedra[rnd() * 3 | 0], Math.sin(a) * r, y, Math.cos(a) * r, 0, a, (rnd() - 0.5) * 0.1); } // piedras que asoman por la cal
    // tejado de escamas y veleta
    for (let k = 0; k < 7; k++) { const r = 0.9 * (1 - k / 7.4), n = Math.max(5, Math.round(17 * (1 - k / 8))); for (let i = 0; i < n; i++) { const a = (i + k * 0.5) / n * 6.283; pon(g, U.caja(6.283 * r / n * 1.12, 0.045, 0.27, 0.018, 1), teja[rnd() * 3 | 0], Math.sin(a) * (r - 0.03), 3.16 + k * 0.148, Math.cos(a) * (r - 0.03), 0.86, a, 0, 'YXZ').rotation.order = 'YXZ'; } }
    pon(g, new THREE.ConeGeometry(0.86, 1.06, 20), teja[1], 0, 3.63, 0); pon(g, U.cil(0.018, 0.5), laton, 0, 4.36, 0); pon(g, U.bola(0.075, 14), laton, 0, 4.2, 0); pon(g, new THREE.ConeGeometry(0.07, 0.24, 4), laton, 0, 4.47, 0.17, Math.PI / 2); pon(g, U.caja(0.012, 0.13, 0.2, 0.004, 1), laton, 0, 4.47, -0.16);
    // ventana redonda, eje y aspas
    const ven = (y, z, rx) => { pon(g, new THREE.TorusGeometry(0.17, 0.035, 8, 22), mb, 0, y, z, rx); pon(g, new THREE.CircleGeometry(0.17, 20), osc, 0, y, z + 0.004, rx); pon(g, U.caja(0.32, 0.025, 0.02, 0.005, 1), mb, 0, y, z + 0.015, rx); pon(g, U.caja(0.025, 0.32, 0.02, 0.005, 1), mb, 0, y, z + 0.015, rx); }; ven(1.92, 0.785, -0.09);
    pon(g, U.cil(0.075, 0.5, 0.09, 12), mb, 0, 2.98, 0.78, Math.PI / 2); const as = new THREE.Group(), telas = new THREE.Group(); as.position.set(0, 2.98, 1.02); pon(as, U.cil(0.15, 0.12, 0.17, 16), laton, 0, 0, 0.02, Math.PI / 2); pon(as, U.bola(0.09, 14), laton, 0, 0, 0.1); as.add(telas);
    for (let i = 0; i < 4; i++) { const [p, t] = aspa(1.78, 0.44, ma, i % 2 ? crema : coral, i % 2 ? coral : crema, grande ? 8 : 5); p.rotation.z = t.rotation.z = i * Math.PI / 2 + 0.3; as.add(p); telas.add(t); } g.add(as);
    let tapa = null; if (grande) { // puerta con arco y balcón alrededor
      pon(g, U.caja(0.4, 0.62, 0.08, 0.03, 2), U.madera(0x1f6a70), 0, 0.74, 0.9, -0.08); pon(g, U.cil(0.2, 0.08, 0.2, 20), U.madera(0x1f6a70), 0, 1.05, 0.878, Math.PI / 2 - 0.08); pon(g, U.bola(0.025, 10), laton, 0.13, 0.75, 0.95); for (const x of [-0.24, 0.24]) pon(g, U.caja(0.07, 0.78, 0.07, 0.02, 1), mb, x, 0.76, 0.92, -0.08);
      pon(g, U.cil(1.12, 0.05, 1.12, 28), ma, 0, 1.42, 0); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; pon(g, U.caja(0.035, 0.24, 0.035, 0.008, 1), mb, Math.sin(a) * 1.08, 1.55, Math.cos(a) * 1.08); if (i % 2) pon(g, U.caja(0.04, 0.34, 0.04, 0.008, 1), mb, Math.sin(a) * 0.98, 1.26, Math.cos(a) * 0.98, 0.65, a, 0).rotation.order = 'YXZ'; } pon(g, new THREE.TorusGeometry(1.08, 0.022, 8, 40), ma, 0, 1.68, 0, Math.PI / 2);
    } else { // la tolva: embudo cuadrado de tablas con borde de latón, sobre dos patas
      const b = new THREE.Group(), z = W.TOLVA[0]; b.position.set(0, 0, z); const c = new THREE.LatheGeometry(V([[0.2, 0.45], [0.66, 1.18], [0.6, 1.18], [0.17, 0.5]]), 4); c.rotateY(Math.PI / 4); const cn = c.toNonIndexed(); cn.computeVertexNormals(); pon(b, cn, ma); for (const l of [-1, 1]) { pon(b, U.caja(1.02, 0.085, 0.085, 0.02, 2), laton, 0, 1.18, l * 0.465); pon(b, U.caja(0.085, 0.085, 1.02, 0.02, 2), laton, l * 0.465, 1.18, 0); pon(b, U.caja(0.09, 1.1, 0.09, 0.02, 1), mb, l * 0.42, 0.53, 0.32, 0, 0, l * 0.06); }
      pon(b, U.caja(0.24, 0.24, 0.62, 0.03, 1), mb, 0, 0.42, -0.3); pon(b, new THREE.PlaneGeometry(0.8, 0.8), U.mate(0x2c4a18), 0, 1.02, 0, -Math.PI / 2); g.add(b);
      tapa = new THREE.Group(); tapa.position.set(0, 1.25, z); for (const [a, x] of [[0.55, 0], [-0.5, 0.05]]) pon(tapa, U.caja(1.25, 0.05, 0.19, 0.015, 1), U.madera(0x8d6a4c), x, a > 0 ? 0 : 0.05, 0, 0, a, 0.03); g.add(tapa);
    }
    U.sombrea(g); U.funde(g); return { g, aspas: as, telas, tapa };
  };
})();
