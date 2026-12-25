/* HERRAMIENTAS — lo que se lleva en la mano: la lista con sus números y sus figuras.
   Unas arrancan y dejan las matas sueltas (guadaña, petardos), otras recogen las sueltas (rastrillo,
   tragahojas) y las manos y el cortacésped hacen las dos cosas. Cómo actúa cada una está en jugador.js.
   Las figuras cuelgan de la cámara, con la punta hacia -z y el brazo saliendo del hombro. */
'use strict';
(function () {
  const U = K.U, T = K.Herramientas = {}, N = K.Manos = {};
  /* cadencia: pasadas por segundo; lejos: metros hasta donde llega; momento: parte de la pasada en la que actúa */
  T.lista = [
    { id: 'mano', nombre: 'Las manos', precio: 0, tecla: 1, cadencia: 2, lejos: 2.3, momento: 0.42, largo: 0.1, alto: 0.26 },
    { id: 'guadana', nombre: 'Guadaña', precio: 700, tecla: 2, cadencia: 1.15, lejos: 2.1, momento: 0.42, largo: 1.25, alto: 0.12 },
    { id: 'rastrillo', nombre: 'Rastrillo', precio: 2800, tecla: 3, cadencia: 1.3, lejos: 3.2, momento: 0.5, largo: 1.6, alto: 0.05 },
    { id: 'aspiradora', nombre: 'Tragahojas', precio: 24000, tecla: 4, cadencia: 1, lejos: 4.6, apunta: true },
    { id: 'petardos', nombre: 'Tirachinas', precio: 36000, tecla: 5, cadencia: 0.8, lejos: 14, momento: 0.02, apunta: true },
    { id: 'cortacesped', nombre: 'Cortacésped', precio: 400000, tecla: 6, cadencia: 1, lejos: 1.6, carro: true },
  ];
  T.de = (id) => T.lista.find((h) => h.id === id);

  const M = U.metal, cuero = M(0xa86a34, 14), costura = M(0x6b3f1e, 10), acero = M(0x9aa2ab, 90, { side: THREE.DoubleSide }), hierro = M(0x434853, 60), madera = U.mate(0xb8733c, { veta: true }), madera2 = U.mate(0x8a5430, { veta: true }), esmalte = M(0x1c7a78, 50), laton = M(0xd9a441, 70), negro = M(0x1d1f25, 25);
  /** Manga de camisa de cuadros, con el puño doblado y arrugas cada vez más anchas hacia el hombro. */
  const manga = () => { const l = [[0.046, 0], [0.058, 0.002], [0.061, 0.03], [0.060, 0.056], [0.052, 0.062]]; for (let i = 1; i <= 40; i++) { const t = i / 40; l.push([0.05 + 0.03 * t + 0.0035 * Math.sin(i * 1.9) + 0.0025 * Math.sin(i * 3.7 + 1), 0.062 + 1.64 * t]); } const g = new THREE.LatheGeometry(l.map((p) => new THREE.Vector2(...p)), 22), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = y < 0.07 ? 1 : 1 + 0.05 * Math.sin(a * 3 + y * 21); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 3, y * 7.5); } g.computeVertexNormals(); return g; };
  let tela; const franela = () => { if (tela) return tela; const n = 128, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = n; x.fillStyle = '#a8322a'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(38,20,34,.55)'; x.fillRect(0, 0, n, 44); x.fillRect(0, 0, 44, n); x.fillStyle = 'rgba(250,226,180,.6)'; x.fillRect(0, 84, n, 5); x.fillRect(84, 0, 5, n); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = 1000; /* RepeatWrapping */ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (tela = new THREE.MeshPhongMaterial({ map: t, shininess: 4, specular: 0x080808, side: THREE.DoubleSide })); };
  /** Guante de cuero: palma hacia abajo, dedos hacia -z y el puño hacia +z. cierra(0 a 1) dobla los dedos. */
  N.guante = function (izquierda) {
    const g = new THREE.Group(), m = new THREE.Group(), dedos = [], cap = (r, l) => { const q = new THREE.CapsuleGeometry(r, l, 5, 12); q.rotateX(Math.PI / 2); q.translate(0, 0, -l / 2); return q; }; g.add(m);
    U.pon(m, U.caja(0.094, 0.046, 0.105, 0.022, 5), cuero, 0, 0, 0.006); const dorso = U.bola(0.046, 18); dorso.scale(0.95, 0.45, 1.15); U.pon(m, dorso, cuero, 0, 0.012, 0.008);
    for (let i = 0; i < 4; i++) { const x = -0.0355 + i * 0.0237, r = i === 3 ? 0.0112 : 0.0128, l = [0.036, 0.042, 0.039, 0.029][i], a = new THREE.Group(), b = new THREE.Group(), n = new THREE.TorusGeometry(r * 0.98, 0.0016, 5, 14); a.position.set(x, 0.004, -0.044 + Math.abs(i - 1.3) * 0.004); U.pon(a, cap(r, l), cuero); U.pon(a, n, costura, 0, 0, -0.008); b.position.z = -l; U.pon(b, cap(r * 0.95, l * 0.8), cuero); U.pon(b, n, costura, 0, 0, -l * 0.55); a.add(b); m.add(a); dedos.push([a, b]); U.pon(m, U.caja(0.002, 0.003, 0.05, 0.001, 1), costura, x, 0.0325 - Math.abs(i - 1.5) * 0.0035, -0.004); }
    const p = new THREE.Group(), p2 = new THREE.Group(); p.position.set(-0.041, -0.006, 0.02); U.pon(p, cap(0.0155, 0.034), cuero); p2.position.z = -0.034; U.pon(p2, cap(0.0138, 0.026), cuero); p.add(p2); m.add(p);
    const pu = U.cil(0.04, 0.095, 0.056, 20); U.pon(m, pu, cuero, 0, 0, 0.1, -Math.PI / 2).scale.set(1, 1, 0.8); for (const [z, r] of [[0.066, 0.0425], [0.146, 0.057]]) U.pon(m, new THREE.TorusGeometry(r, 0.0035, 6, 24), costura, 0, 0, z).scale.y = 0.8; U.pon(m, U.caja(0.07, 0.012, 0.018, 0.005, 2), costura, 0, 0.036, 0.085); U.pon(m, manga(), franela(), 0, 0, 0.128, Math.PI / 2);
    if (izquierda) { m.scale.x = -1; }
    const cierra = (k) => { for (const [a, b] of dedos) { a.rotation.x = -0.15 - 1.35 * k; b.rotation.x = -0.2 - 1.5 * k; } p.rotation.set(-0.35 - 0.5 * k, 0.75 - 0.95 * k, 0); p2.rotation.y = -0.15 - 0.7 * k; }; cierra(0); return { g, cierra };
  };
  const forma = (p, grueso) => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: grueso, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }; // dibujada en planta: x a la derecha, y hacia delante
  /** Hoja curva entre dos arcos, con la punta fina. */
  const curva = (r, ancho, a0, a1, cx, cy) => { const f = [], d = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = U.mez(a0, a1, t), w = ancho * Math.pow(1 - t, 0.55); f.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); d.unshift([cx + Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]); } return forma(f.concat(d), 0.006); };

  /* ------------------------------------------------------------- figuras */
  const pon = U.pon, eje = Math.PI / 2, anillo = (g, m, r, z, l, n = 0) => { pon(g, U.cil(r, l, r, 28), m, 0, 0, z, eje); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.283; tuerca(g, Math.cos(a) * r, Math.sin(a) * r, z, a - eje); } };
  /** Cabeza de tornillo hexagonal, mirando hacia fuera. */
  const tuerca = (g, x, y, z, giro, r = 0.017) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.z = giro; pon(q, U.cil(r * 1.35, 0.008, r * 1.35, 14), hierro); pon(q, U.cil(r, 0.024, r, 6), acero, 0, 0.012, 0); g.add(q); };
  const FIG = {
    guadana(g) {
      pon(g, U.tubo([[0.05, 0.12, 0.6], [0.0, 0.0, 0.1], [0.012, -0.05, -0.35], [-0.008, -0.02, -0.8], [0, 0, -1.22]], 0.031), madera); for (const z of [0.0, -0.45]) { pon(g, U.cil(0.021, 0.17, 0.026, 10), madera2, 0, 0.09, z, 0.15); anillo(g, hierro, 0.043, z, 0.05); } anillo(g, esmalte, 0.049, -1.1, 0.1, 4); anillo(g, hierro, 0.043, -1.2, 0.12);
      const h = new THREE.Group(); h.position.z = -1.2; h.rotation.x = 0.72; pon(h, curva(0.75, 0.17, -0.45, 1.15, -0.72, 0.33), acero, 0, -0.01, 0.33); pon(h, curva(0.752, 0.075, -0.45, 1.05, -0.72, 0.33), hierro, 0, -0.006, 0.33).scale.y = 2.6; g.add(h);
    },
    rastrillo(g) {
      pon(g, U.cil(0.026, 2.05, 0.03, 12), madera, 0, 0, -0.5, eje); anillo(g, hierro, 0.036, -1.38, 0.24, 3); anillo(g, esmalte, 0.041, -1.24, 0.05); pon(g, U.caja(0.82, 0.055, 0.06, 0.015, 2), hierro, 0, 0, -1.6); pon(g, U.tubo([[-0.33, 0, -1.58], [-0.1, 0, -1.42], [0, 0, -1.36], [0.1, 0, -1.42], [0.33, 0, -1.58]], 0.018, 24), hierro); for (const x of [-0.3, 0.3]) tuerca(g, x, 0.028, -1.6, 0);
      for (let i = 0; i < 9; i++) pon(g, U.tubo([[-0.36 + i * 0.09, 0, -1.6], [-0.36 + i * 0.09, 0.0, -1.7], [-0.36 + i * 0.09, -0.06, -1.77], [-0.36 + i * 0.09, -0.19, -1.79]], 0.0135, 10), acero);
    },
    aspiradora(g) { // fuelle de cuero entre dos tapas esmaltadas y una bocina de gramófono por boca
      for (let i = 0; i < 6; i++) { const z = 0.32 - i * 0.055, r = i % 2 ? 0.115 : 0.155; pon(g, U.cil(r, 0.05, i % 2 ? 0.155 : 0.115, 28), cuero, 0, 0, z, eje); } anillo(g, esmalte, 0.168, 0.375, 0.05, 6); anillo(g, esmalte, 0.168, 0.005, 0.05, 8); for (const a of [0.5, 2.6, 4.2]) pon(g, U.cil(0.012, 0.4, 0.012, 8), laton, Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0.19, eje);
      pon(g, U.bola(0.1, 20), laton, 0, 0, -0.07); anillo(g, hierro, 0.062, -0.17, 0.06); const v = (l) => new THREE.LatheGeometry(l.map((q) => new THREE.Vector2(...q)), 30); pon(g, v([[0.055, 0], [0.062, 0.14], [0.085, 0.28], [0.14, 0.4], [0.235, 0.5], [0.25, 0.505], [0.235, 0.515], [0.13, 0.41], [0.07, 0.28], [0.045, 0.1]]), laton, 0, 0, -0.18, -eje); for (let i = 0; i < 10; i++) { const a = i * 0.6283; pon(g, U.tubo([[Math.cos(a) * 0.064, Math.sin(a) * 0.064, -0.32], [Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.46], [Math.cos(a) * 0.145, Math.sin(a) * 0.145, -0.58], [Math.cos(a) * 0.238, Math.sin(a) * 0.238, -0.68]], 0.006, 12), hierro); }
      pon(g, new THREE.TorusGeometry(0.243, 0.013, 8, 36), esmalte, 0, 0, -0.69); pon(g, U.tubo([[0, 0.16, 0.37], [0, 0.29, 0.3], [0, 0.29, 0.09], [0, 0.16, 0.01]], 0.022, 24), madera); const w = new THREE.Group(); w.position.set(0.19, 0, 0.19); w.rotation.z = -eje; pon(w, new THREE.TorusGeometry(0.085, 0.014, 8, 24), hierro, 0, 0.03, 0, eje); for (let i = 0; i < 3; i++) pon(w, U.caja(0.16, 0.012, 0.018, 0.004, 1), hierro, 0, 0.03, 0, 0, i * 1.047, 0); pon(w, U.cil(0.018, 0.09, 0.018, 10), madera, 0.08, 0.075, 0); g.add(w);
    },
    petardos(g) { // tirachinas de horquilla torcida; la badana se estira hacia atrás con la semilla dentro
      pon(g, U.tubo([[0, -0.62, 0.1], [0.012, -0.32, 0.03], [-0.006, -0.05, 0], [0, 0.06, 0]], 0.04, 24), madera); for (const l of [-1, 1]) { pon(g, U.tubo([[0, 0.02, 0], [l * 0.09, 0.13, -0.005], [l * 0.155, 0.27, 0.005], [l * 0.165, 0.44, -0.02]], 0.03, 24), madera); pon(g, U.cil(0.036, 0.06, 0.036, 14), esmalte, l * 0.164, 0.4, -0.015); pon(g, U.bola(0.033, 12), madera2, l * 0.165, 0.45, -0.022); pon(g, U.tubo([[l * 0.164, 0.4, 0.015], [l * 0.1, 0.36, 0.17], [l * 0.045, 0.33, 0.31]], 0.011, 14), M(0xb8402e, 20)); }
      for (let i = 0; i < 7; i++) pon(g, new THREE.TorusGeometry(0.043, 0.0095, 6, 18), cuero, 0.004, -0.2 - i * 0.02, 0.012 + i * 0.004, eje); pon(g, U.cil(0.048, 0.035, 0.048, 14), laton, 0, -0.03, 0); pon(g, U.caja(0.12, 0.075, 0.018, 0.01, 2), cuero, 0, 0.33, 0.325); const s = new THREE.Group(); s.position.set(0, 0.335, 0.285); pon(s, U.bola(0.052, 16), M(0xc8402c, 40)); pon(s, new THREE.TorusGeometry(0.051, 0.009, 6, 18), laton, 0, 0, 0, eje); pon(s, U.cil(0.008, 0.06, 0.008, 6), negro, 0, 0.06, 0); g.add(s);
    },
    cortacesped(g) { // el morro hacia -z y el manillar hacia +z, a ras del suelo
      pon(g, U.caja(0.95, 0.22, 0.86, 0.05, 3), esmalte, 0, 0.25, 0); pon(g, U.caja(1.0, 0.07, 0.92, 0.03, 2), hierro, 0, 0.15, 0); pon(g, U.caja(0.5, 0.22, 0.44, 0.04, 2), laton, 0, 0.46, 0); pon(g, U.cil(0.17, 0.08, 0.19, 24), hierro, 0, 0.61, 0); for (let i = 0; i < 8; i++) { const a = i * 0.785; pon(g, U.caja(0.12, 0.015, 0.02, 0.004, 1), acero, Math.cos(a) * 0.09, 0.655, Math.sin(a) * 0.09, 0, -a, 0); } for (let i = 0; i < 5; i++) pon(g, U.caja(0.42, 0.018, 0.03, 0.005, 1), hierro, 0, 0.39 + i * 0.035, -0.225); for (const x of [-0.4, 0.4]) for (const z of [-0.36, 0.36]) tuerca(g, x, 0.36, z, 0, 0.022); pon(g, U.cil(0.035, 0.26, 0.035, 10), hierro, 0.3, 0.5, -0.1);
      const w = []; for (const [x, z, r] of [[-0.52, -0.3, 0.15], [0.52, -0.3, 0.15], [-0.54, 0.3, 0.2], [0.54, 0.3, 0.2]]) { const q = new THREE.Group(); q.position.set(x, r, z); pon(q, U.cil(r, 0.1, r, 20), negro, 0, 0, 0, 0, 0, eje); for (let i = 0; i < 10; i++) { const a = i * 0.628; pon(q, U.caja(0.11, 0.03, 0.04, 0.006, 1), negro, 0, Math.cos(a) * r, Math.sin(a) * r, a, 0, 0); } pon(q, U.cil(r * 0.6, 0.115, r * 0.6, 16), acero, 0, 0, 0, 0, 0, eje); pon(q, U.cil(r * 0.22, 0.14, r * 0.22, 6), esmalte, 0, 0, 0, 0, 0, eje); g.add(q); w.push([q, r]); } g.userData.ruedas = w;
      for (let k = 0; k < 4; k++) { const y = 0.34 + k * 0.1; for (const z of [0.46, 0.92]) pon(g, U.caja(0.66, 0.09, 0.03, 0.008, 1), madera, 0, y, z); for (const x of [-0.33, 0.33]) pon(g, U.caja(0.03, 0.09, 0.46, 0.008, 1), madera, x, y, 0.69); } pon(g, U.caja(0.6, 0.03, 0.42, 0.01, 1), M(0x5f9a1c, 5), 0, 0.66, 0.69); for (const x of [-0.33, 0.33]) for (const z of [0.46, 0.92]) pon(g, U.caja(0.05, 0.44, 0.05, 0.01, 1), hierro, x, 0.5, z);
      for (const x of [-0.42, 0.42]) pon(g, U.tubo([[x, 0.3, 0.3], [x, 0.6, 0.8], [x * 0.95, 0.96, 1.22]], 0.024, 30), hierro); pon(g, U.cil(0.026, 0.86, 0.026, 12), madera, 0, 0.98, 1.24, 0, 0, eje);
    },
  };
  /** La figura sola, de pie, para enseñarla en el granero. */
  T.muestra = function (id) { const g = new THREE.Group(), f = new THREE.Group(); FIG[id](f); U.aplana(f); const giro = { guadana: [Math.PI / 2, 1.35, 0.85], rastrillo: [-Math.PI / 2, 1.35, 0.8], aspiradora: [0.25, 1.15, 1.5], petardos: [0, 1.2, 1.25], cortacesped: [0, 0.6, 0.85] }[id]; f.rotation.x = giro[0]; f.position.y = giro[1]; f.scale.setScalar(giro[2]); g.add(f); return g; };

  const HOMBRO = [new THREE.Vector3(0.58, -0.78, 0.0), new THREE.Vector3(-0.58, -0.78, 0.0)], HOMBRO2 = new THREE.Vector3(0.46, -0.62, 0.05), frente = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3(), cuat = new THREE.Quaternion(), punta = new THREE.Vector3(), b = new THREE.Vector3();
  let camara, escena, manos, figs = {}; const humos = [], proyectiles = []; let hi = 0;
  /** Lleva la punta de una figura a `b` (en coordenadas de cámara), con el brazo saliendo del hombro. */
  function lleva(g, b, hombro, largo, vuelta) { dir.copy(b).sub(hombro).normalize(); g.position.copy(b).addScaledVector(dir, -largo); g.quaternion.setFromUnitVectors(frente, dir).multiply(cuat.setFromAxisAngle(frente, vuelta)); }

  T.monta = function (cam, esc) {
    camara = cam; escena = esc; const caja = (padre) => { const g = new THREE.Group(); g.visible = false; padre.add(g); return g; };
    figs.mano = { g: caja(cam) }; manos = [false, true].map((izq) => { const n = N.guante(izq), g = new THREE.Group(); n.g.scale.setScalar(1.75); g.add(n.g); U.funde(g); figs.mano.g.add(g); return { g, cierra: n.cierra }; });
    for (const id of ['guadana', 'rastrillo', 'aspiradora', 'petardos']) { const f = figs[id] = { g: caja(cam) }; FIG[id](f.g); U.funde(U.aplana(f.g)); if (T.de(id).apunta) f.g.scale.setScalar(1.12); }
    const c = figs.cortacesped = { g: caja(esc) }; FIG.cortacesped(c.g); U.sombrea(c.g); U.funde(U.aplana(c.g, c.g.userData.ruedas.map((w) => w[0])));
    /* bola de fuego: nace blanca, pasa por amarillo y naranja y se deshace a jirones */
    const llama = (i) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, s: { value: i * 3.7 }, c: { value: 0 } }, vertexShader: 'varying vec3 p, n, o; uniform float k, s; void main(){ o = position; vec3 q = position * (1.0 + 0.10 * sin(position.x * 5.0 + s) + 0.10 * sin(position.y * 6.0 + s * 2.0 + k * 3.0) + 0.08 * sin(position.z * 7.0 + s)); vec4 v = modelViewMatrix * vec4(q, 1.0); p = v.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * v; }', fragmentShader: `varying vec3 p, n, o; uniform float k, s, c;
      float da(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float ru(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(da(i), da(i + e.yxx), f.x), mix(da(i + e.xyx), da(i + e.yyx), f.x), f.y), mix(mix(da(i + e.xxy), da(i + e.yxy), f.x), mix(da(i + e.xyy), da(i + e.yyy), f.x), f.y), f.z); }
      void main(){ float b = abs(dot(normalize(n), normalize(p))), r = 0.6 * ru(o * 2.6 + s) + 0.4 * ru(o * 6.0 - s + k * 2.0), h = clamp(b * 0.75 + r * 0.55 + c * 0.35 - k * 0.85, 0.0, 1.0); vec3 q = mix(vec3(0.75, 0.07, 0.01), vec3(1.25, 0.24, 0.01), smoothstep(0.05, 0.4, h)); q = mix(q, vec3(1.55, 0.66, 0.03), smoothstep(0.35, 0.65, h)); q = mix(q, vec3(2.4, 1.75, 0.5), smoothstep(0.78, 1.0, h));
        float a = smoothstep(0.12, 0.62, b + (r - 0.5) * 0.7) * smoothstep(k * 1.15 - 0.28, k * 1.15, r * 0.75 + 0.25 * b); if (a < 0.02) discard; gl_FragColor = vec4(q, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(U.bola(1, 26), llama(i)); m.visible = false; esc.add(m); humos.push({ m, t: 9, d: 1 }); }
    for (let i = 0; i < 6; i++) { const g = caja(esc); pon(g, U.bola(0.12, 16), M(0xc8402c, 40)); pon(g, new THREE.TorusGeometry(0.118, 0.02, 6, 18), laton, 0, 0, 0, eje); pon(g, U.bola(0.04, 10), new THREE.MeshBasicMaterial({ color: 0xffe066 }), 0, 0.16, 0); proyectiles.push(g); }
  };
  /** Nubes de tebeo que crecen y se van. */
  T.estalla = function (x, y, z, r) { for (let i = 0; i < 7; i++) { const h = humos[hi]; hi = (hi + 1) % humos.length; const a = i * 0.9, d = i ? r * 0.42 : 0; Object.assign(h, { t: 0, d: 0.5 + (i % 3) * 0.1, r: r * (i ? 0.36 : 0.55), x: x + Math.cos(a) * d, y: y + (i ? 0.2 + (i % 2) * 0.35 : 0.35), z: z + Math.sin(a) * d }); h.m.material.uniforms.c.value = i ? 0 : 1; } };

  const reposo = { mano: [0.34, -0.36, -0.8], guadana: [0.45, -0.62, -1.45], rastrillo: [0.3, -0.62, -1.75] };

  T.dibuja = function (J, dt, t) {
    for (const h of humos) { if (h.t > h.d) { h.m.visible = false; continue; } h.t += dt; const k = U.lim(h.t / h.d, 0, 1); h.m.visible = true; h.m.position.set(h.x, h.y + k * 0.7, h.z); h.m.scale.setScalar(h.r * (0.35 + 0.95 * Math.sqrt(k))); h.m.material.uniforms.k.value = k; }
    proyectiles.forEach((g, i) => { const p = J.tiros[i]; g.visible = !!p; if (p) { g.position.set(p.x, p.y, p.z); g.rotation.set(t * 9 + i, 0, t * 6); } });
    const id = J.def.id, f = J.pasada; for (const k in figs) figs[k].g.visible = k === id && !J.fuera; if (J.fuera) return;
    const anda = Math.min(1, J.vel / 3), vaiv = Math.sin(t * 9) * 0.014 * anda, resp = Math.sin(t * 1.7) * 0.005, d = J.def, q = figs[id];
    if (d.carro) { const x = J.x + J.fx() * 1.45, z = J.z + J.fz() * 1.45, y = K.Mapa.alto(x, z), y2 = K.Mapa.alto(J.x, J.z); q.g.position.set(x, y + J.y + (J.usando ? Math.sin(t * 70) * 0.004 : 0), z); q.g.rotation.set(Math.atan2(y - y2, 1.45), J.giro, 0, 'YXZ'); for (const [w, r] of q.g.userData.ruedas) w.rotation.x -= J.vel * dt / r; return; }
    punta.set(J.px, K.Mapa.alto(J.px, J.pz) + (d.alto || 0.1), J.pz).applyMatrix4(camara.matrixWorldInverse);
    if (d.apunta) { // a la cadera y mirando a donde se apunta
      const si = J.usando, salta = id === 'petardos' && J.golpeando ? (1 - U.suave(0, 0.35, f)) : 0; if (id === 'petardos') { q.g.position.set(0.3, -0.3 + vaiv + resp - salta * 0.04, -0.78 + salta * 0.1); q.g.rotation.set(-0.12 + salta * 0.3, 0.16, -0.2); return; } q.g.position.set(0.36, -0.4 + vaiv + resp - salta * 0.03, -0.62 + salta * 0.16 + (id === 'aspiradora' && si ? Math.sin(t * 60) * 0.004 : 0)); q.g.rotation.set(0.1 + salta * 0.25, 0.3, 0.05); return;
    }
    const quieta = (lado) => { const r = reposo[id]; return b.set(r[0] * lado + Math.cos(t * 4.5) * 0.01 * anda, r[1] + vaiv * lado + resp, r[2]); };
    if (id === 'mano') {
      manos.forEach((m, i) => { const lado = i ? -1 : 1, suya = J.golpeando && J.turno === i, k = suya ? (f < 0.32 ? U.suave(0, 0.32, f) : 1 - U.suave(0.44, 0.85, f)) : 0; quieta(lado).lerp(punta, k); if (suya && f > 0.4) b.y += Math.sin(U.lim((f - 0.4) / 0.5, 0, 1) * Math.PI) * 0.12; lleva(m.g, b, HOMBRO[i], 0.1, lado * (0.35 - k * 0.2)); m.cierra(suya ? (f < 0.4 ? U.suave(0.24, 0.36, f) : 1 - U.suave(0.6, 0.9, f)) : 0.22 + 0.06 * Math.sin(t * 1.7 + i)); }); return;
    }
    let k = 0, vuelta = 0; if (J.golpeando) k = U.suave(0, 0.2, f) * (1 - U.suave(0.66, 1, f)); quieta(1).lerp(punta, k); if (id === 'guadana') vuelta = U.mez(-0.5, 0.05, k); lleva(q.g, b, HOMBRO2, d.largo, vuelta);
  };
})();
