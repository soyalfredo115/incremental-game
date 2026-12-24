/* HERRAMIENTAS — lo que se compra, en orden, y las figuras que se llevan en la mano.
   tipo 'golpe': cada pasada corta una vez; con `arco`, la hoja barre de derecha a izquierda.
   tipo 'disco': corta sin parar donde apunta.   tipo 'vehiculo': se conduce y corta solo.
   Las figuras cuelgan de la cámara. Todas se colocan igual: la punta va al sitio que se
   corta y el brazo sale del hombro, así que la mano llega de verdad a la hierba. */
'use strict';
(function () {
  const U = K.U, T = K.Herramientas = {}, N = K.Manos = {};
  /* radio: metros que corta; cadencia: pasadas por segundo; vel: metros por segundo del jugador;
     ojo: altura de la vista; lejos: hasta dónde llega; largo: de la mano a la punta; alto: de la punta al suelo */
  T.lista = [
    { id: 'mano', nombre: 'Las manos', precio: 0, tipo: 'golpe', radio: 0.2, cadencia: 2.1, vel: 2.4, ojo: 1.22, lejos: 1.35, largo: 0.1, alto: 0.32, nota: 260 },
    { id: 'tijeras', nombre: 'Tijeras', precio: 4000, tipo: 'golpe', radio: 0.31, cadencia: 2.4, vel: 2.7, ojo: 1.3, lejos: 1.5, largo: 0.5, alto: 0.24, nota: 650 },
    { id: 'hoz', nombre: 'Hoz', precio: 22000, tipo: 'golpe', radio: 0.27, cadencia: 1.7, vel: 3, ojo: 1.45, lejos: 1.05, largo: 0.5, alto: 0.2, arco: 0.95, nota: 1300 },
    { id: 'guadana', nombre: 'Guadaña', precio: 75000, tipo: 'golpe', radio: 0.42, cadencia: 1.15, vel: 3.2, ojo: 1.62, lejos: 1.75, largo: 1.25, arco: 1.05, nota: 2200 },
    { id: 'desbrozadora', nombre: 'Desbrozadora', precio: 220000, tipo: 'disco', radio: 0.68, cadencia: 1, vel: 3.6, ojo: 1.68, lejos: 2, largo: 1.35, nota: 2600 },
    { id: 'podadora', nombre: 'Podadora', precio: 500000, tipo: 'vehiculo', radio: 0.72, cadencia: 1, vel: 5.4, ojo: 1.72, atras: 1.75, nota: 3200 },
    { id: 'tractor', nombre: 'Tractor', precio: 2200000, tipo: 'vehiculo', radio: 1.35, cadencia: 1, vel: 7, ojo: 1.95, atras: 0.62, nota: 9000 },
  ];

  const M = U.metal, cuero = M(0xe9b44c, 12), puno = M(0xc8342a, 12), manga = M(0x2f6fa8, 6), acero = M(0xc9d2d8, 130, { side: THREE.DoubleSide }), madera = M(0xa8713c, 18), rojo = M(0xd8261c, 90), negro = M(0x24262b, 25), verde = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  /** Guante de jardinero: palma hacia abajo, dedos hacia -z y el brazo hacia +z. cierra(0 a 1) dobla los dedos. */
  N.guante = function (izquierda) {
    const g = new THREE.Group(), m = new THREE.Group(), dedos = [], cap = (r, l) => { const q = new THREE.CapsuleGeometry(r, l, 5, 10); q.rotateX(Math.PI / 2); q.translate(0, 0, -l / 2); return q; }; g.add(m);
    const palma = new THREE.SphereGeometry(0.058, 18, 12); palma.scale(0.92, 0.5, 1.15); U.pon(m, palma, cuero, 0, 0, 0.012);
    for (let i = 0; i < 4; i++) { const x = -0.039 + i * 0.026, r = i === 3 ? 0.0135 : 0.0155, l = [0.036, 0.042, 0.039, 0.03][i], a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, 0.004, -0.044 + Math.abs(i - 1.3) * 0.005); U.pon(a, cap(r, l), cuero); b.position.z = -l; U.pon(b, cap(r * 0.94, l * 0.85), cuero); a.add(b); m.add(a); dedos.push([a, b]); }
    const p = new THREE.Group(), p2 = new THREE.Group(); p.position.set(-0.044, -0.006, 0.02); U.pon(p, cap(0.017, 0.036), cuero); p2.position.z = -0.036; U.pon(p2, cap(0.0155, 0.028), cuero); p.add(p2); m.add(p);
    U.pon(m, U.cil(0.041, 0.05, 0.052), cuero, 0, 0, 0.085, -Math.PI / 2); const aro = new THREE.TorusGeometry(0.05, 0.012, 8, 24); U.pon(m, aro, puno, 0, 0, 0.112); U.pon(m, U.cil(0.042, 1.3, 0.066), manga, 0, 0, 0.77, -Math.PI / 2);
    if (izquierda) { m.scale.x = -1; }
    const cierra = (k) => { for (const [a, b] of dedos) { a.rotation.x = -0.15 - 1.35 * k; b.rotation.x = -0.2 - 1.5 * k; } p.rotation.set(-0.35 - 0.5 * k, 0.75 - 0.95 * k, 0); p2.rotation.y = -0.15 - 0.7 * k; }; cierra(0); return { g, cierra };
  };
  const forma = (p, grueso) => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: grueso, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }; // dibujada en planta: x a la derecha, y hacia delante
  /** Hoja curva entre dos arcos, con la punta fina. */
  const curva = (r, ancho, a0, a1, cx, cy) => { const f = [], d = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = U.mez(a0, a1, t), w = ancho * Math.pow(1 - t, 0.55); f.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); d.unshift([cx + Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]); } return forma(f.concat(d), 0.006); };

  const HOMBRO = [new THREE.Vector3(0.58, -0.78, 0.0), new THREE.Vector3(-0.58, -0.78, 0.0)], frente = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3(), cuat = new THREE.Quaternion(), punta = new THREE.Vector3();
  let camara, manos, figs = {}, luz;
  /** Lleva la punta de una figura a `b` (en coordenadas de cámara), con el brazo saliendo del hombro. */
  function lleva(g, b, hombro, largo, vuelta) { dir.copy(b).sub(hombro).normalize(); g.position.copy(b).addScaledVector(dir, -largo); g.quaternion.setFromUnitVectors(frente, dir).multiply(cuat.setFromAxisAngle(frente, vuelta)); }

  T.monta = function (cam) {
    camara = cam; const caja = () => { const g = new THREE.Group(); g.visible = false; cam.add(g); return g; };
    // las dos manos sueltas, cada una con el manojo que arranca
    figs.mano = { g: caja() }; manos = [false, true].map((izq) => { const n = N.guante(izq), g = new THREE.Group(), q = []; n.g.scale.setScalar(1.45); g.add(n.g); figs.mano.g.add(g); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.008 + (i % 5) * 0.006, x = Math.cos(a) * r, z = Math.sin(a) * r, l = 0.15 + (i * 7 % 10) * 0.012, c = 0.05 + (i * 3 % 7) * 0.012; q.push(x - 0.006, -0.1, z, x + 0.006, -0.1, z, x + Math.cos(a) * c, l, z + Math.sin(a) * c); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3)); b.computeVertexNormals(); const h = new THREE.Mesh(b, verde); h.rotation.x = -Math.PI / 2 - 0.5; h.position.set(0, -0.045, -0.06); g.add(h); return { g, cierra: n.cierra, manojo: h }; });
    const arma = (id, mano = true) => { const f = figs[id] = { g: caja() }; if (mano) { const n = N.guante(false); n.g.scale.setScalar(id === 'hoz' || id === 'tijeras' ? 1.12 : 1.35); n.cierra(0.85); f.g.add(n.g); f.guante = n; } return f; };

    const ti = arma('tijeras'); ti.g.scale.setScalar(1.25); ti.hojas = [-1, 1].map((l) => { const h = new THREE.Group(); h.position.z = -0.17; U.pon(h, forma([[-0.004 * l, -0.02], [0.022 * l, 0.0], [0.026 * l, 0.12], [0.002 * l, 0.29], [-0.004 * l, 0.29]].map((p) => [p[0], p[1]]), 0.007), acero, 0, l * 0.004, 0); U.pon(h, U.tubo([[0, 0, 0], [-0.03 * l, 0, 0.06], [-0.034 * l, -0.01, 0.15], [-0.02 * l, -0.015, 0.22]], 0.0125, 16), rojo); ti.g.add(h); return h; }); U.pon(ti.g, U.cil(0.013, 0.03), negro, 0, 0, -0.17);

    const ho = arma('hoz'); U.pon(ho.g, U.cil(0.019, 0.24, 0.023), madera, 0, -0.03, -0.04, -Math.PI / 2); U.pon(ho.g, U.cil(0.023, 0.03), acero, 0, -0.03, -0.17, -Math.PI / 2); const hh = U.pon(ho.g, curva(0.24, 0.07, -1.9, 1.75, 0.0, 0.24), acero, 0.07, -0.035, -0.17); hh.rotation.y = -0.1; ho.g.scale.setScalar(1.25);

    const gu = arma('guadana'); U.pon(gu.g, U.tubo([[0.03, 0.1, 0.55], [0, 0, 0.1], [0, -0.05, -0.35], [0, -0.02, -0.8], [0, 0, -1.22]], 0.018), madera); U.pon(gu.g, U.cil(0.013, 0.13), madera, 0, 0.03, -0.38); U.pon(gu.g, curva(0.75, 0.12, -0.5, 0.85, -0.72, 0.33), acero, 0, -0.01, -1.2 + 0.33); const gi = N.guante(true); gi.g.scale.setScalar(1.35); gi.cierra(0.9); gi.g.position.set(-0.02, 0.07, -0.36); gu.g.add(gi.g); gu.otra = gi.g;

    const de = arma('desbrozadora'); U.pon(de.g, U.tubo([[0, 0.02, 0.5], [0, 0, 0], [0, 0, -0.95], [0, -0.03, -1.22], [0, -0.09, -1.3]], 0.016), U.metal(0xb9c0c8, 120)); U.pon(de.g, U.tubo([[-0.12, 0.13, -0.33], [-0.1, 0.02, -0.33], [0, 0.0, -0.33], [0.1, 0.02, -0.33], [0.12, 0.13, -0.33]], 0.013, 24), negro); U.pon(de.g, new THREE.SphereGeometry(0.1, 20, 14), rojo, 0, 0.03, 0.52).scale.set(0.9, 0.9, 1.3);
    const prot = new THREE.LatheGeometry([[0.17, -0.03], [0.16, 0], [0.06, 0.035], [0, 0.04]].map((q) => new THREE.Vector2(...q)), 24, 0, Math.PI); U.pon(de.g, prot, U.metal(0xffb81f, 40, { side: THREE.DoubleSide }), 0, -0.09, -1.28, 0, -Math.PI / 2); de.gira = new THREE.Group(); de.gira.position.set(0, -0.12, -1.33); U.pon(de.gira, U.cil(0.05, 0.05), negro); for (const s of [-1, 1]) U.pon(de.gira, new THREE.BoxGeometry(0.2, 0.005, 0.007), ambarino(), s * 0.13, -0.01, 0); de.g.add(de.gira); const di = N.guante(true); di.g.scale.setScalar(1.35); di.cierra(0.9); di.g.position.set(-0.13, 0.14, -0.3); de.g.add(di.g); de.otra = di.g;
  };
  const ambarino = () => (luz = luz || U.metal(0xfff08a, 20));

  /** La otra mano se queda en su agarre, con el brazo saliendo del hombro izquierdo. */
  const inv = new THREE.Quaternion(), agarre = new THREE.Vector3();
  function otraMano(g, m) { agarre.copy(m.position).applyQuaternion(g.quaternion).add(g.position); dir.copy(agarre).sub(HOMBRO[1]).normalize(); m.quaternion.setFromUnitVectors(frente, dir).premultiply(inv.copy(g.quaternion).invert()); }

  const reposo = { mano: [0.24, -0.27, -0.6], tijeras: [0.2, -0.2, -0.78], hoz: [0.34, -0.2, -0.8], guadana: [0.45, -0.62, -1.45], desbrozadora: [0.22, -0.85, -1.5] }, b = new THREE.Vector3(), w = new THREE.Vector3(), HOMBRO2 = new THREE.Vector3(0.46, -0.62, 0.05);
  /** f: por dónde va la pasada, de 0 a 1; punto: sitio del mundo que se corta. */
  T.dibuja = function (J, dt, t) {
    const id = J.def.id, f = J.pasada; for (const k in figs) figs[k].g.visible = k === id && !J.fuera; if (!figs[id] || J.fuera) return;
    w.set(J.px, U.loma(J.px, J.pz) + (J.def.alto || 0.12), J.pz); punta.copy(w).applyMatrix4(camara.matrixWorldInverse); const anda = Math.min(1, J.vel / 2), vaiv = Math.sin(t * 7) * 0.012 * anda, resp = Math.sin(t * 1.7) * 0.005;
    const quieta = (id, lado) => { const r = reposo[id]; return b.set(r[0] * lado + Math.cos(t * 3.5) * 0.01 * anda, r[1] + vaiv * lado + resp, r[2]); };
    if (id === 'mano') {
      manos.forEach((m, i) => {
        const lado = i ? -1 : 1, suya = J.golpeando && J.turno === i, k = suya ? (f < 0.36 ? U.suave(0, 0.36, f) : 1 - U.suave(0.46, 0.9, f)) : 0; quieta('mano', lado).lerp(punta, k); if (suya && f > 0.44) b.y += Math.sin(U.lim((f - 0.44) / 0.5, 0, 1) * Math.PI) * 0.1;
        lleva(m.g, b, HOMBRO[i], 0.1, lado * (0.35 - k * 0.2)); m.cierra(suya ? (f < 0.44 ? U.suave(0.3, 0.43, f) : 1 - U.suave(0.86, 1, f)) : 0.22 + 0.06 * Math.sin(t * 1.7 + i)); m.manojo.visible = suya && f > 0.42 && f < 0.9; if (m.manojo.visible && J.zona) verde.color.copy(J.zona.punta);
      }); return;
    }
    const q = figs[id], d = J.def; let k = 0, vuelta = 0;
    if (d.tipo === 'disco') { J.empuje = U.sigue(J.empuje || 0, J.usando ? 1 : 0.55, 8, dt); k = J.empuje; q.gira.rotation.y += dt * (J.usando ? 47 : 9); if (J.usando) punta.x += Math.sin(t * 90) * 0.002; }
    else if (J.golpeando) k = d.arco ? U.suave(0, 0.2, f) * (1 - U.suave(0.66, 1, f)) : f < 0.36 ? U.suave(0, 0.36, f) : 1 - U.suave(0.5, 1, f);
    quieta(id, 1).lerp(punta, k); if (d.arco) vuelta = U.mez(-0.5, 0.05, k); if (id === 'tijeras') { const a = J.golpeando ? (f < 0.32 ? U.suave(0.02, 0.28, f) : 1 - U.suave(0.34, 0.42, f)) : 0.25; q.hojas[0].rotation.y = 0.42 * a; q.hojas[1].rotation.y = -0.42 * a; q.guante.cierra(0.85 - 0.25 * a); }
    lleva(q.g, b, d.arco || d.tipo === 'disco' ? HOMBRO2 : HOMBRO[0], d.largo, vuelta); if (q.otra) otraMano(q.g, q.otra);
  };
})();
