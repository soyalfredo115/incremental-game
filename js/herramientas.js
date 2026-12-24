/* HERRAMIENTAS — lo que se lleva en la mano: la lista con sus números y sus figuras.
   Unas arrancan y dejan las matas sueltas (guadaña, petardos), otras recogen las sueltas (rastrillo,
   tragahojas) y las manos y el cortacésped hacen las dos cosas. Cómo actúa cada una está en jugador.js.
   Las figuras cuelgan de la cámara, con la punta hacia -z y el brazo saliendo del hombro. */
'use strict';
(function () {
  const U = K.U, T = K.Herramientas = {}, N = K.Manos = {};
  /* cadencia: pasadas por segundo; lejos: metros hasta donde llega; momento: parte de la pasada en la que actúa */
  T.lista = [
    { id: 'mano', nombre: 'Las manos', precio: 0, tecla: 1, cadencia: 2, lejos: 2.3, momento: 0.42, largo: 0.1, alto: 0.26, dice: 'Arrancan y recogen' },
    { id: 'guadana', nombre: 'Guadaña', precio: 300, tecla: 2, cadencia: 1.15, lejos: 2.1, momento: 0.42, largo: 1.25, alto: 0.12, dice: 'Corta un abanico y lo deja suelto' },
    { id: 'rastrillo', nombre: 'Rastrillo', precio: 700, tecla: 3, cadencia: 1.3, lejos: 3.2, momento: 0.5, largo: 1.6, alto: 0.05, dice: 'Recoge las matas sueltas' },
    { id: 'aspiradora', nombre: 'Tragahojas', precio: 6000, tecla: 4, cadencia: 1, lejos: 4.6, apunta: true, dice: 'Aspira todo lo que esté suelto' },
    { id: 'petardos', nombre: 'Lanzapetardos', precio: 9000, tecla: 5, cadencia: 0.8, lejos: 14, momento: 0.02, apunta: true, dice: 'Arranca un corro entero y lo desperdiga' },
    { id: 'cortacesped', nombre: 'Cortacésped', precio: 45000, tecla: 6, cadencia: 1, lejos: 1.6, carro: true, dice: 'Corta y recoge a la vez' },
  ];
  T.de = (id) => T.lista.find((h) => h.id === id);

  const M = U.metal, cuero = M(0xffc84a, 26), puno = M(0xe23b2e, 20), manga = M(0x3f86d6, 10), acero = M(0xc9d2d8, 130, { side: THREE.DoubleSide }), madera = M(0xc08446, 24), rojo = M(0xe23b2e, 80), negro = M(0x24262b, 25);
  /** Guante de jardinero: palma hacia abajo, dedos hacia -z y el puño hacia +z. cierra(0 a 1) dobla los dedos. */
  N.guante = function (izquierda) {
    const g = new THREE.Group(), m = new THREE.Group(), dedos = [], cap = (r, l) => { const q = new THREE.CapsuleGeometry(r, l, 5, 10); q.rotateX(Math.PI / 2); q.translate(0, 0, -l / 2); return q; }; g.add(m);
    const palma = new THREE.SphereGeometry(0.058, 18, 12); palma.scale(0.92, 0.5, 1.15); U.pon(m, palma, cuero, 0, 0, 0.012);
    for (let i = 0; i < 4; i++) { const x = -0.039 + i * 0.026, r = i === 3 ? 0.0135 : 0.0155, l = [0.036, 0.042, 0.039, 0.03][i], a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, 0.004, -0.044 + Math.abs(i - 1.3) * 0.005); U.pon(a, cap(r, l), cuero); b.position.z = -l; U.pon(b, cap(r * 0.94, l * 0.85), cuero); a.add(b); m.add(a); dedos.push([a, b]); }
    const p = new THREE.Group(), p2 = new THREE.Group(); p.position.set(-0.044, -0.006, 0.02); U.pon(p, cap(0.017, 0.036), cuero); p2.position.z = -0.036; U.pon(p2, cap(0.0155, 0.028), cuero); p.add(p2); m.add(p);
    U.pon(m, U.cil(0.041, 0.05, 0.052), cuero, 0, 0, 0.085, -Math.PI / 2); const aro = new THREE.TorusGeometry(0.05, 0.012, 8, 24); U.pon(m, aro, puno, 0, 0, 0.112); U.pon(m, U.caja(0.105, 0.105, 0.15, 0.045, 4), manga, 0, 0, 0.18);
    if (izquierda) { m.scale.x = -1; }
    const cierra = (k) => { for (const [a, b] of dedos) { a.rotation.x = -0.15 - 1.35 * k; b.rotation.x = -0.2 - 1.5 * k; } p.rotation.set(-0.35 - 0.5 * k, 0.75 - 0.95 * k, 0); p2.rotation.y = -0.15 - 0.7 * k; }; cierra(0); return { g, cierra };
  };
  const forma = (p, grueso) => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: grueso, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }; // dibujada en planta: x a la derecha, y hacia delante
  /** Hoja curva entre dos arcos, con la punta fina. */
  const curva = (r, ancho, a0, a1, cx, cy) => { const f = [], d = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = U.mez(a0, a1, t), w = ancho * Math.pow(1 - t, 0.55); f.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); d.unshift([cx + Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]); } return forma(f.concat(d), 0.006); };

  /* ------------------------------------------------------------- figuras */
  const pon = U.pon, crema = M(0xfff1d6, 30), azul = M(0x2f8fe8, 70), oro = M(0xffc62e, 60);
  const FIG = {
    guadana(g) { pon(g, U.tubo([[0.03, 0.1, 0.55], [0, 0, 0.1], [0, -0.05, -0.35], [0, -0.02, -0.8], [0, 0, -1.22]], 0.024), madera); pon(g, U.cil(0.018, 0.14), rojo, 0, 0.03, -0.38); pon(g, U.cil(0.035, 0.09), rojo, 0, 0, -1.2, Math.PI / 2); const h = new THREE.Group(); h.position.z = -1.2; h.rotation.x = 0.72; pon(h, curva(0.75, 0.17, -0.45, 1.15, -0.72, 0.33), acero, 0, -0.01, 0.33); g.add(h); return [-0.02, 0.07, -0.36]; },
    rastrillo(g) { pon(g, U.cil(0.021, 2.1), madera, 0, 0, -0.55, Math.PI / 2); pon(g, U.caja(0.78, 0.07, 0.08, 0.03), rojo, 0, 0, -1.6); pon(g, U.tubo([[-0.3, 0, -1.58], [-0.08, 0, -1.3], [0, 0, -1.24], [0.08, 0, -1.3], [0.3, 0, -1.58]], 0.014, 24), rojo); for (let i = 0; i < 9; i++) pon(g, U.tubo([[-0.34 + i * 0.085, 0, -1.6], [-0.34 + i * 0.085, -0.03, -1.68], [-0.34 + i * 0.085, -0.15, -1.71]], 0.012, 8), oro); return [-0.02, 0.05, -0.45]; },
    aspiradora(g) { pon(g, U.caja(0.24, 0.26, 0.44, 0.1), azul, 0, 0.02, 0.1); pon(g, U.bola(0.15, 24), crema, 0, 0.06, 0.3).scale.set(0.9, 0.9, 1); pon(g, U.cil(0.075, 0.55, 0.085), azul, 0, 0, -0.34, Math.PI / 2); for (let i = 0; i < 4; i++) pon(g, new THREE.TorusGeometry(0.083, 0.016, 8, 24), crema, 0, 0, -0.16 - i * 0.11); const b = new THREE.LatheGeometry([[0.075, 0], [0.09, 0.08], [0.16, 0.2], [0.19, 0.24], [0.175, 0.26], [0.14, 0.2], [0.05, 0.06]].map((q) => new THREE.Vector2(...q)), 28); pon(g, b, oro, 0, 0, -0.58, -Math.PI / 2); pon(g, U.tubo([[0, 0.13, 0.22], [0, 0.26, 0.12], [0, 0.26, -0.02], [0, 0.13, -0.08]], 0.02, 20), rojo); return [-0.02, 0.03, -0.3]; },
    petardos(g) { pon(g, U.cil(0.11, 0.62), rojo, 0, 0, -0.3, Math.PI / 2); pon(g, new THREE.TorusGeometry(0.115, 0.03, 12, 28), oro, 0, 0, -0.62); pon(g, new THREE.CircleGeometry(0.1, 24), negro, 0, 0, -0.625, 0, Math.PI); pon(g, new THREE.TorusGeometry(0.115, 0.02, 10, 28), oro, 0, 0, -0.1); pon(g, U.bola(0.15, 24), rojo, 0, 0, 0.04); pon(g, U.caja(0.07, 0.2, 0.09, 0.03), madera, 0, -0.14, 0.02, 0.25); pon(g, U.caja(0.09, 0.13, 0.36, 0.05), madera, 0, -0.03, 0.26); for (let i = 0; i < 3; i++) pon(g, U.cil(0.027, 0.13), oro, -0.05 + i * 0.05, 0.15, 0.02, Math.PI / 2); return [-0.02, -0.06, -0.3]; },
    cortacesped(g) { // el morro hacia -z y el manillar hacia +z, a ras del suelo
      pon(g, U.caja(0.95, 0.26, 0.9, 0.12, 4), rojo, 0, 0.24, 0); pon(g, U.cil(0.27, 0.2, 0.31), crema, 0, 0.45, -0.02); pon(g, U.cil(0.13, 0.12, 0.16), negro, 0, 0.6, -0.02); pon(g, U.caja(0.7, 0.1, 0.12, 0.04), oro, 0, 0.18, -0.44); for (const x of [-0.17, 0.17]) { pon(g, U.bola(0.07, 16), crema, x, 0.3, -0.43); pon(g, U.bola(0.034, 12), negro, x, 0.3, -0.487); }
      const w = []; for (const [x, z, r] of [[-0.5, -0.3, 0.15], [0.5, -0.3, 0.15], [-0.52, 0.3, 0.2], [0.52, 0.3, 0.2]]) { const q = new THREE.Group(); q.position.set(x, r, z); pon(q, new THREE.TorusGeometry(r * 0.7, r * 0.34, 12, 24), negro, 0, 0, 0, 0, Math.PI / 2); pon(q, U.cil(r * 0.5, 0.09), oro, 0, 0, 0, 0, 0, Math.PI / 2); g.add(q); w.push([q, r]); } g.userData.ruedas = w;
      pon(g, U.caja(0.6, 0.42, 0.46, 0.14), azul, 0, 0.46, 0.6); pon(g, U.tubo([[-0.34, 0.3, 0.3], [-0.34, 0.55, 0.75], [-0.33, 0.98, 1.2], [0, 1.0, 1.24], [0.33, 0.98, 1.2], [0.34, 0.55, 0.75], [0.34, 0.3, 0.3]], 0.024, 50), M(0xb9c0c8, 100)); return null; },
  };
  /** La figura sola, de pie, para enseñarla en el granero. */
  T.muestra = function (id) { const g = new THREE.Group(), f = new THREE.Group(); FIG[id](f); const giro = { guadana: [Math.PI / 2, 1.35, 0.85], rastrillo: [-Math.PI / 2, 1.35, 0.8], aspiradora: [0.25, 1.15, 1.5], petardos: [0.35, 1.15, 1.5], cortacesped: [0, 0.6, 0.85] }[id]; f.rotation.x = giro[0]; f.position.y = giro[1]; f.scale.setScalar(giro[2]); g.add(f); return g; };

  const HOMBRO = [new THREE.Vector3(0.58, -0.78, 0.0), new THREE.Vector3(-0.58, -0.78, 0.0)], HOMBRO2 = new THREE.Vector3(0.46, -0.62, 0.05), frente = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3(), cuat = new THREE.Quaternion(), punta = new THREE.Vector3(), b = new THREE.Vector3();
  let camara, escena, manos, figs = {}; const humos = [], proyectiles = []; let hi = 0;
  /** Lleva la punta de una figura a `b` (en coordenadas de cámara), con el brazo saliendo del hombro. */
  function lleva(g, b, hombro, largo, vuelta) { dir.copy(b).sub(hombro).normalize(); g.position.copy(b).addScaledVector(dir, -largo); g.quaternion.setFromUnitVectors(frente, dir).multiply(cuat.setFromAxisAngle(frente, vuelta)); }

  T.monta = function (cam, esc) {
    camara = cam; escena = esc; const caja = (padre) => { const g = new THREE.Group(); g.visible = false; padre.add(g); return g; };
    figs.mano = { g: caja(cam) }; manos = [false, true].map((izq) => { const n = N.guante(izq), g = new THREE.Group(); n.g.scale.setScalar(1.9); g.add(n.g); figs.mano.g.add(g); return { g, cierra: n.cierra }; });
    for (const id of ['guadana', 'rastrillo', 'aspiradora', 'petardos']) { const f = figs[id] = { g: caja(cam) }, otra = FIG[id](f.g), n = N.guante(false), i = N.guante(true); n.g.scale.setScalar(1.35); n.cierra(0.85); if (T.de(id).apunta) f.g.scale.setScalar(0.85); else f.g.add(n.g); // la derecha va en la culata, fuera de cuadro
      i.g.scale.setScalar(1.35); i.cierra(0.9); i.g.position.set(...otra); f.g.add(i.g); f.otra = i.g; for (const h of [...f.g.children]) if (h !== n.g && h !== i.g && h.children.length) U.funde(h); }
    const c = figs.cortacesped = { g: caja(esc) }; FIG.cortacesped(c.g); U.sombrea(c.g); for (const izq of [false, true]) { const n = N.guante(izq); n.g.scale.setScalar(1.3); n.cierra(0.9); n.g.position.set(izq ? -0.2 : 0.2, 1.05, 1.26); n.g.rotation.x = 0.35; c.g.add(n.g); }
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(U.bola(1, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.visible = false; esc.add(m); humos.push({ m, t: 9, d: 1 }); }
    for (let i = 0; i < 6; i++) { const g = caja(esc); pon(g, U.cil(0.075, 0.26), rojo, 0, 0, 0); pon(g, U.cil(0.078, 0.05), oro, 0, 0.06, 0); pon(g, U.bola(0.045, 10), new THREE.MeshBasicMaterial({ color: 0xffe066 }), 0, 0.18, 0); proyectiles.push(g); }
  };
  /** Nubes de tebeo que crecen y se van. */
  T.estalla = function (x, y, z, r) { for (let i = 0; i < 7; i++) { const h = humos[hi]; hi = (hi + 1) % humos.length; const a = i * 0.9, d = i ? r * 0.42 : 0; Object.assign(h, { t: 0, d: 0.42 + (i % 3) * 0.08, r: r * (i ? 0.36 : 0.55), x: x + Math.cos(a) * d, y: y + (i ? 0.2 + (i % 2) * 0.35 : 0.35), z: z + Math.sin(a) * d }); h.m.material.color.setHex(i ? (i % 2 ? 0xffd23e : 0xff8a2b) : 0xfffbe0); } };

  /** La otra mano se queda en su agarre, con el brazo saliendo del hombro izquierdo. */
  const inv = new THREE.Quaternion(), agarre = new THREE.Vector3();
  function otraMano(g, m) { agarre.copy(m.position).applyQuaternion(g.quaternion).add(g.position); dir.copy(agarre).sub(HOMBRO[1]).normalize(); m.quaternion.setFromUnitVectors(frente, dir).premultiply(inv.copy(g.quaternion).invert()); }
  const reposo = { mano: [0.34, -0.36, -0.8], guadana: [0.45, -0.62, -1.45], rastrillo: [0.3, -0.62, -1.75] };

  T.dibuja = function (J, dt, t) {
    for (const h of humos) { if (h.t > h.d) { h.m.visible = false; continue; } h.t += dt; const k = U.lim(h.t / h.d, 0, 1); h.m.visible = true; h.m.position.set(h.x, h.y + k * 0.7, h.z); h.m.scale.setScalar(h.r * (0.35 + 0.95 * Math.sqrt(k))); h.m.material.opacity = 1 - k * k * k; }
    proyectiles.forEach((g, i) => { const p = J.tiros[i]; g.visible = !!p; if (p) { g.position.set(p.x, p.y, p.z); g.rotation.set(t * 9 + i, 0, t * 6); } });
    const id = J.def.id, f = J.pasada; for (const k in figs) figs[k].g.visible = k === id && !J.fuera; if (J.fuera) return;
    const anda = Math.min(1, J.vel / 3), vaiv = Math.sin(t * 9) * 0.014 * anda, resp = Math.sin(t * 1.7) * 0.005, d = J.def, q = figs[id];
    if (d.carro) { const x = J.x + J.fx() * 1.45, z = J.z + J.fz() * 1.45, y = K.Mapa.alto(x, z), y2 = K.Mapa.alto(J.x, J.z); q.g.position.set(x, y + J.y + (J.usando ? Math.sin(t * 70) * 0.004 : 0), z); q.g.rotation.set(Math.atan2(y - y2, 1.45), J.giro, 0, 'YXZ'); for (const [w, r] of q.g.userData.ruedas) w.rotation.x -= J.vel * dt / r; return; }
    punta.set(J.px, K.Mapa.alto(J.px, J.pz) + (d.alto || 0.1), J.pz).applyMatrix4(camara.matrixWorldInverse);
    if (d.apunta) { // a la cadera y mirando a donde se apunta
      const si = J.usando, salta = id === 'petardos' && J.golpeando ? (1 - U.suave(0, 0.35, f)) : 0; q.g.position.set(0.3, -0.36 + vaiv + resp - salta * 0.03, -0.62 + salta * 0.16 + (id === 'aspiradora' && si ? Math.sin(t * 60) * 0.004 : 0)); q.g.rotation.set(0.05 + salta * 0.25, 0.13, 0); otraMano(q.g, q.otra); return;
    }
    const quieta = (lado) => { const r = reposo[id]; return b.set(r[0] * lado + Math.cos(t * 4.5) * 0.01 * anda, r[1] + vaiv * lado + resp, r[2]); };
    if (id === 'mano') {
      manos.forEach((m, i) => { const lado = i ? -1 : 1, suya = J.golpeando && J.turno === i, k = suya ? (f < 0.32 ? U.suave(0, 0.32, f) : 1 - U.suave(0.44, 0.85, f)) : 0; quieta(lado).lerp(punta, k); if (suya && f > 0.4) b.y += Math.sin(U.lim((f - 0.4) / 0.5, 0, 1) * Math.PI) * 0.12; lleva(m.g, b, HOMBRO[i], 0.1, lado * (0.35 - k * 0.2)); m.cierra(suya ? (f < 0.4 ? U.suave(0.24, 0.36, f) : 1 - U.suave(0.6, 0.9, f)) : 0.22 + 0.06 * Math.sin(t * 1.7 + i)); }); return;
    }
    let k = 0, vuelta = 0; if (J.golpeando) k = U.suave(0, 0.2, f) * (1 - U.suave(0.66, 1, f)); quieta(1).lerp(punta, k); if (id === 'guadana') vuelta = U.mez(-0.5, 0.05, k); lleva(q.g, b, HOMBRO2, d.largo, vuelta); otraMano(q.g, q.otra);
  };
})();
