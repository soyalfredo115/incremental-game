/* COSAS — lo que se usa con E: molinos que compran la hierba (en el código, `embudos`), puertas, llaves, utensilios del granero, fuentes, cofres
   y la palanca de temporada. Cada cosa: { x, z, r (alcance), y (altura del cartel), lejos (hasta dónde se lee),
   cartel() → [título, detalle, clase] o null, accion() → texto o null, usa() → si se ha podido, anda(dt) }. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, C = K.Cosas = { lista: [], embudos: [], balas: [] }; const grupos = []; let esc, pilaBalas, pilaCinta;
  C.oye = { abre() {}, llave() {}, cofre() {}, fuente() {}, util() {}, temporada() {}, palanca() {} };
  const ORO = 0xe0a02c, HIERRO = 0x3a3d47, num = U.monedas, pon = U.pon;
  const nueva = (o) => { C.lista.push(o); return o; }, grupo = (x, z, giro = 0) => { const g = new THREE.Group(); g.position.set(x, M.alto(x, z), z); g.rotation.y = giro; g.lejos = 58; esc.add(g); grupos.push(g); return g; };

  /* ------------------------------------------------------- molinos de venta */
  C.MOLINO = [-15, -1.2, 0.95, 2.9]; // x, z, hacia dónde mira y tamaño
  C.EMBUDOS = [{ id: 'jardin', x: 9.2, z: 30, giro: -1.57, precio: 0 }, { id: 'patio', x: 11, z: 9, giro: -2.1, precio: 160 }, { id: 'huerto', x: 56.5, z: 2.5, giro: -2.4, precio: 240 }, { id: 'claro', x: -16, z: -58, giro: 0, precio: 6000 }, { id: 'cantera', x: -74.6, z: 9, giro: 1.57, precio: 16000 }, { id: 'pradera', x: 44, z: -59, giro: 3.14, precio: 120000 }, { id: 'pradera', x: 136, z: -145, giro: 0, precio: 500000 }, { id: 'laberinto', x: -68.6, z: -58.6, giro: -2.36, precio: 60000 }, { id: 'cueva', x: -52, z: 55.5, giro: 0, precio: 40000 }];
  C.EMBUDOS.forEach((q) => { q.abierto = !q.precio; q.pulso = 0; });
  /** El de esa región: abierto si lo hay, y de esos el más cercano. */
  C.embudoDe = (region, x = 0, z = 0) => C.EMBUDOS.filter((q) => q.id === region.id).sort((a, b) => b.abierto - a.abierto || Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  function hazEmbudo(q) {
    const g = q.g = grupo(q.x, q.z, q.giro), f = K.Molinos.haz(), [tz, ty] = K.Molinos.TOLVA; g.lejos = 95; g.add(f.g); q.bx = q.x + Math.sin(q.giro) * tz; q.bz = q.z + Math.cos(q.giro) * tz; q.by = M.alto(q.x, q.z) + ty; q.rueda = 0.12; q.brinca = 9;
    const mo = U.mate(0xffc02e, { emissive: 0x5a3200, shininess: 60 }), geo = U.cil(0.13, 0.035, 0.13, 20); q.monedas = [0, 1, 2, 3, 4, 5].map(() => { const m = pon(g, geo, mo); m.visible = false; return m; }); f.tapa.visible = !q.abierto; M.redondos.push({ x: q.x, z: q.z, r: 1.3 });
    q.cosa = nueva({ x: q.x, z: q.z, r: 5, y: 2.6, lejos: 40, embudo: q,
      cartel: () => (q.abierto ? null : [num(E.coste(q)), '', E.monedas >= E.coste(q) ? 'puede' : 'no']),
      accion: () => (q.abierto ? (K.Jugador.carga.n ? K.tr('Vender') : null) : K.tr('Arreglar')),
      usa: () => { if (q.abierto) { K.Jugador.echa = q; return true; } if (!E.paga(E.coste(q))) return false; q.abierto = true; q.rueda = 6; C.oye.abre('embudo', q); return true; },
      // las aspas: una brisa cuando no pasa nada, y cada venta les da un empujón
      anda: (dt) => { if (q.pulso > 0.95) q.rueda = Math.min(9, q.rueda + dt * 26); q.pulso = Math.max(0, q.pulso - dt * 4); q.rueda = U.sigue(q.rueda, q.abierto ? 0.45 : 0, 0.8, dt); f.aspas.rotation.z -= q.rueda * dt; f.telas.visible = q.abierto; f.tapa.visible = !q.abierto; f.g.rotation.z = q.abierto ? 0 : 0.045; if (q.pulso > 0.7 && q.brinca > 0.75) q.brinca = 0; q.brinca += dt; q.monedas.forEach((m, i) => { const t = q.brinca - i * 0.05, si = t > 0 && t < 0.7, an = i * 2.4; m.visible = si; if (si) { m.position.set(Math.cos(an) * t * 0.7, ty + t * 3.6 - t * t * 5.2, tz + Math.sin(an) * t * 0.7); m.rotation.set(1.57, 0, t * 9 + i); } }); } });
  }
  /** El molino grande del patio: no se usa, pero gira más deprisa cuanto más mapa está segado. */
  function hazMolinoGrande() {
    const [x, z, giro, k] = C.MOLINO, f = K.Molinos.haz(true); f.g.position.set(x, M.alto(x, z) - 0.1, z); f.g.rotation.y = giro; f.g.scale.setScalar(k); esc.add(f.g); M.redondos.push({ x, z, r: k + 0.15 }); let v = 0.25;
    nueva({ x, z, r: 0, y: 0, lejos: 0, cartel: () => null, anda: (dt) => { v = U.sigue(v, 0.22 + 0.7 * C.EMBUDOS.reduce((s, q) => s + q.pulso, 0), 0.5, dt); f.aspas.rotation.z -= v * dt; } });
  }

  /* ----------------------------------------------------------------- puertas */
  function hazPuerta(p) {
    const g = grupo(p.x, p.z, p.dir === 'x' ? 0 : Math.PI / 2), ma = U.madera(0xb8733c), mb = U.madera(0x8a5430), hi = U.mate(HIERRO, { shininess: 50, specular: 0x333333 }), h = []; for (const x of [-2.12, 2.12]) { pon(g, U.caja(0.3, 2.1, 0.3, 0.04, 2), mb, x, 0.95, 0, 0, 0, x * 0.008); pon(g, U.caja(0.38, 0.09, 0.38, 0.03, 2), ma, x, 2.02, 0); }
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.x = s * 1.95; for (let i = 0; i < 6; i++) { const alto = 1.3 + 0.42 * Math.sin((i + 0.6) / 6 * Math.PI / 2); pon(e, U.caja(0.3, alto, 0.09, 0.025, 1), i % 2 ? ma : mb, -s * (0.17 + i * 0.315), 0.16 + alto / 2, 0, 0, 0, Math.sin(i * 5 + s) * 0.012); } for (const y of [0.45, 1.2]) for (const z of [0.075, -0.075]) pon(e, U.caja(1.86, 0.17, 0.06, 0.02, 1), mb, -s * 0.95, y, z); pon(e, U.caja(1.9, 0.14, 0.05, 0.02, 1), ma, -s * 0.95, 0.82, 0.08, 0, 0, s * 0.4); for (const y of [0.45, 1.2]) for (const x of [0.16, 1.7]) pon(e, U.cil(0.035, 0.03, 0.035, 8), hi, -s * x, y, 0.115, Math.PI / 2); g.add(e); h.push([e, s]); }
    // cadenas colgadas de poste a poste y el candado en medio, por las dos caras
    const lado = () => { const c = new THREE.Group(); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const t = (i + 0.7) / 15.4, e = pon(c, new THREE.TorusGeometry(0.075, 0.021, 6, 12), hi, s * 2.15 * t, 0.98 + 0.34 * t * t - 0.05 * Math.sin(t * 9), 0, i % 2 ? Math.PI / 2 : 0, 0, 0); e.scale.set(1.45, 1, 1); e.rotation.z = s * 0.3 * t; } pon(c, U.caja(0.36, 0.33, 0.15, 0.05), hi, 0, 0.72, 0.03); pon(c, U.caja(0.3, 0.06, 0.17, 0.02), U.mate(ORO), 0, 0.79, 0.03); pon(c, new THREE.TorusGeometry(0.115, 0.032, 8, 20, Math.PI), hi, 0, 0.88, 0.03); pon(c, U.cil(0.035, 0.02, 0.035, 12), U.mate(0x14151a), 0, 0.68, 0.112, Math.PI / 2); return c; };
    const c = p.candado = lado(), c2 = p.c2 = lado(); c.position.z = 0.2; c2.position.z = -0.2; c2.rotation.y = Math.PI; g.add(c, c2); U.sombrea(g); U.funde(g); g.lejos = 95;
    nueva({ x: p.x, z: p.z, r: 3.6, y: 3, lejos: 34, puerta: p, cartel: () => { if (p.abierta) return null; const q = M.campos[p.llave]; return q.llave === 2 ? [K.tr(p.nombre), K.Demo.cierra(p) ? K.tr('En el juego completo') : '', 'puede'] : [K.tr(p.nombre), K.tr(q.nombre) + ' ' + Math.floor(q.vendidas / q.total * 100) + ' %', '']; },
      accion: () => (p.abierta ? null : M.campos[p.llave].llave === 2 ? K.tr('Abrir') : null), usa: () => { if (p.abierta || M.campos[p.llave].llave !== 2) return false; if (K.Demo.cierra(p)) { K.Demo.final(); return true; } p.abierta = true; C.oye.abre('puerta', p); return true; },
      anda: (dt) => { p.giro = U.hacia(p.giro, p.abierta ? 1 : 0, dt / 0.9); const k = U.suave(0, 1, p.giro) * 1.75; for (const [e, s] of h) e.rotation.y = s * k; c.visible = c2.visible = !p.abierta; } });
  }

  /* ------------------------------------------------ letrero y llave de cada campo */
  function hazCampo(q) {
    const g = grupo(q.lx, q.lz), ma = U.madera(0xc98b4e), mb = U.madera(0x8f5a32); pon(g, U.caja(0.14, 1.2, 0.14, 0.05), mb, 0, 0.55, 0); const t = pon(g, U.caja(0.86, 0.46, 0.07, 0.02), ma, 0, 1.1, 0.02, 0, 0, 0.03); const v = U.mate(0x4fae2b, {}); v.color.copy(q.punta); for (let i = -2; i <= 2; i++) for (const z of [0.045, -0.045]) pon(t, new THREE.ConeGeometry(0.028, 0.3 - Math.abs(i) * 0.05, 4), v, i * 0.06, 0, z, 0, 0, -i * 0.26); U.sombrea(g); U.funde(g); M.redondos.push({ x: q.lx, z: q.lz, r: 0.15 });
    nueva({ x: q.lx, z: q.lz, r: 0, y: 1.9, lejos: 26, cartel: () => [K.tr(q.nombre), q.hecho ? '✓' : '', q.hecho ? 'hecho' : ''] });
    if (!M.puertas.some((p) => p.llave === q.i)) return;
    const h = grupo(q.px, q.pz), pi = U.mate(0x9c978c), oro = U.mate(ORO, { shininess: 100, specular: 0xaa8833, emissive: 0x4a3000 }); for (const [y, l, a, r] of [[0.12, 0.78, 0.26, 0.1], [0.38, 0.62, 0.26, -0.15], [0.62, 0.56, 0.22, 0.2], [0.8, 0.72, 0.14, 0.05]]) pon(h, U.caja(l, a, l * 0.95, 0.05, 2), pi, 0, y, 0, 0, r, 0); M.redondos.push({ x: q.px, z: q.pz, r: 0.42 });
    const k = new THREE.Group(); pon(k, new THREE.TorusGeometry(0.13, 0.042, 12, 28), oro, 0, 0.26, 0); pon(k, U.cil(0.036, 0.36), oro, 0, -0.05, 0); pon(k, U.caja(0.13, 0.055, 0.055, 0.015), oro, 0.075, -0.13, 0); pon(k, U.caja(0.1, 0.055, 0.055, 0.015), oro, 0.06, -0.21, 0); h.add(k); U.sombrea(h); U.funde(h);
    const halo = pon(h, U.cil(0.34, 5, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), 0, 3.3, 0);
    nueva({ x: q.px, z: q.pz, r: 2.6, y: 2.1, lejos: 30, llave: q, cartel: () => null, accion: () => (q.llave === 1 ? K.tr('Coger') : null), usa: () => { if (q.llave !== 1) return false; q.llave = 2; C.oye.llave(q); return true; },
      anda: () => { const t2 = U.comun.uT.value; k.visible = halo.visible = q.llave === 1; k.position.y = 1.35 + Math.sin(t2 * 2.2) * 0.07; k.rotation.y = t2 * 1.6; } });
  }

  /* ------------------------------------------------------ utensilios del granero */
  function hazUtiles() {
    const l = K.Herramientas.lista.filter((h) => h.precio); l.forEach((h, i) => {
      const x = -5.6 + i * 2.8, z = -15.3, g = grupo(x, z); g.position.y = 0.06; g.lejos = 34; pon(g, U.cil(0.78, 0.5, 0.86, 28), U.madera(0xc07c42), 0, 0.25, 0); pon(g, U.cil(0.82, 0.1, 0.82, 28), U.mate(0x9a5c2e), 0, 0.53, 0); const f = K.Herramientas.muestra(h.id); g.add(f); U.sombrea(g); U.funde(g); M.redondos.push({ x, z, r: 0.85 });
      nueva({ x, z, r: 3, y: 2.55, lejos: 11, cartel: () => (E.tiene[h.id] ? null : K.Demo.falta(h.id) ? [K.tr(h.nombre), K.tr('En el juego completo'), ''] : [K.tr(h.nombre), num(h.precio), E.monedas >= h.precio ? 'puede' : 'no']), accion: () => (E.tiene[h.id] || K.Demo.falta(h.id) ? null : K.tr('Comprar')), usa: () => { if (E.tiene[h.id] || K.Demo.falta(h.id) || !E.paga(h.precio)) return false; E.tiene[h.id] = true; K.Jugador.empuna(h.id); C.oye.util(h); return true; }, anda: () => { f.visible = !E.tiene[h.id]; f.rotation.y = U.comun.uT.value * 0.6; } });
    });
    const g = grupo(9.6, -5), pal = new THREE.Group(); pon(g, U.caja(0.7, 0.9, 0.5, 0.08), U.mate(0x3a3d47), 0, 0.45, 0); pal.position.y = 0.9; pon(pal, U.cil(0.05, 0.8), U.mate(0xb9c0c8), 0, 0.4, 0); pon(pal, U.bola(0.13, 16), U.mate(0xd9541e), 0, 0.84, 0); g.add(pal); U.sombrea(g); U.funde(g); M.redondos.push({ x: 9.6, z: -5, r: 0.55 });
    nueva({ x: 9.6, z: -5, r: 2.6, y: 2.4, lejos: 12, cartel: () => (E.acabado() ? [K.tr(K.Estaciones.nombre(E.vuelta() + 1)), `×${E.temporada * 2}`, 'puede'] : null), accion: () => (E.acabado() ? K.tr('Empezar') : null), usa: () => { if (!E.acabado()) return false; C.oye.palanca(); return true; }, anda: () => { pal.rotation.z = E.acabado() ? Math.sin(U.comun.uT.value * 3) * 0.25 + 0.5 : 0.5; } });
  }

  /* ------------------------------------------------------------ fuentes y cofres */
  C.FUENTES = [[58, -22], [21, -64], [-75, -13], [40, -45]].map(([x, z]) => ({ x, z, espera: 0 }));
  function hazFuente(f) {
    const g = grupo(f.x, f.z), p = U.mate(0x9c978c), p2 = U.mate(0x878276), a = U.mate(0x2f7f96, { shininess: 120, specular: 0xffffff, emissive: 0x0a3a55 }); pon(g, new THREE.LatheGeometry([[0, 0], [1.25, 0], [1.3, 0.12], [1.18, 0.2], [1.2, 0.5], [1.28, 0.58], [1.2, 0.66], [1.06, 0.62], [1.0, 0.34], [0, 0.3]].map((q) => new THREE.Vector2(...q)), 36), p); pon(g, U.cil(0.16, 0.9, 0.24), p2, 0, 0.7, 0); pon(g, new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.52, 0.16], [0.56, 0.24], [0.48, 0.24], [0, 0.14]].map((q) => new THREE.Vector2(...q)), 28), p, 0, 1.1, 0);
    const agua = pon(g, new THREE.CircleGeometry(1.04, 32), a, 0, 0.52, 0, -Math.PI / 2), agua2 = pon(g, new THREE.CircleGeometry(0.48, 24), a, 0, 1.31, 0, -Math.PI / 2), gotas = [0, 1, 2, 3, 4, 5].map(() => pon(g, U.bola(0.07, 10), a)); U.sombrea(g); U.funde(g, [agua, agua2, ...gotas]); M.redondos.push({ x: f.x, z: f.z, r: 1.3 });
    nueva({ x: f.x, z: f.z, r: 3, y: 2.3, lejos: 26, cartel: () => (f.espera > 0 ? [Math.ceil(f.espera) + ' s', '', ''] : [K.tr('Monedas ×2'), '', 'puede']), accion: () => (f.espera > 0 ? null : K.tr('Beber')), usa: () => { if (f.espera > 0) return false; f.espera = 240; E.fuente = E.val('fuente'); C.oye.fuente(); return true; },
      anda: (dt) => { f.espera = Math.max(0, f.espera - dt); const si = f.espera <= 0, t = U.comun.uT.value; agua.visible = agua2.visible = si; gotas.forEach((b, i) => { const k = (t * 0.9 + i / 6) % 1; b.visible = si; b.position.set(Math.cos(i * 1.047) * k * 0.8, 1.35 + 1.1 * k - 1.9 * k * k, Math.sin(i * 1.047) * k * 0.8); }); } });
  }
  C.COFRES = [[-10.4, 32, 100, 1.2], [-23.5, 17.5, 240, 2.4], [23.6, -17.6, 240, -0.8], [93.5, -31, 1600, -0.8], [29, 33.5, 800, 2.3], [93, 33, 2000, -2.3], [-47.6, -109, 16000, 0.8], [23.4, -109, 20000, -0.8], [-97.6, 47, 32000, 2.4], [-28.6, -17.6, 10000, -0.7], [223.4, -145, 240000, -0.8], [29, -139, 160000, 0.8], [29, -243, 600000, 0.8], [223, -243, 1000000, -0.8], ...[0.08, 0.5, 0.93].map((k) => { const l = M.callejones, [x, z, g] = l[Math.floor(l.length * k)]; return [x - Math.sin(g) * 1.1, z - Math.cos(g) * 1.1, 60000, g]; }), [-33, 103, 200000, -2.4]].map(([x, z, oro, giro]) => ({ x, z, oro, giro, abierto: false, t: 0 }));
  function hazCofre(c) {
    const g = grupo(c.x, c.z, c.giro), ma = U.madera(0x8f5a32), oro = U.mate(ORO, { shininess: 80, specular: 0x886622 }); pon(g, U.caja(0.95, 0.5, 0.62, 0.06), ma, 0, 0.27, 0); const mon = pon(g, U.bola(0.4, 16), oro, 0, 0.42, 0); mon.scale.set(1, 0.42, 0.62); const t = new THREE.Group(); t.position.set(0, 0.52, -0.31); pon(t, new THREE.CylinderGeometry(0.31, 0.31, 0.95, 20, 1, false, 0, Math.PI), ma, 0, 0, 0.31, 0, 0, Math.PI / 2); for (const x of [-0.34, 0.34]) { pon(t, new THREE.CylinderGeometry(0.325, 0.325, 0.09, 20, 1, false, 0, Math.PI), oro, x, 0, 0.31, 0, 0, Math.PI / 2); pon(g, U.caja(0.09, 0.52, 0.65, 0.02), oro, x, 0.27, 0); } pon(t, U.caja(0.16, 0.2, 0.07, 0.03), oro, 0, 0, 0.64); g.add(t); U.sombrea(g); U.funde(g, [mon]); M.redondos.push({ x: c.x, z: c.z, r: 0.55 });
    nueva({ x: c.x, z: c.z, r: 2.4, y: 1.5, lejos: 9, cartel: () => null, accion: () => (c.abierto ? null : K.tr('Abrir')), usa: () => { if (c.abierto) return false; c.abierto = true; const g = c.oro * E.don('olfato') * E.temporada; E.monedas += g; E.ganadas += g; c.dio = g; C.oye.cofre(c); return true; }, anda: (dt) => { c.t = U.hacia(c.t, c.abierto ? 1 : 0, dt / 0.5); t.rotation.x = -1.9 * U.suave(0, 1, c.t); mon.visible = !c.abierto || c.t < 0.9; } });
  }

  /* --------------------------------------------- balas que hacen los recogedores */
  /** carga: {n, por}. La bala se queda ahí hasta que se la lleve un cargador o el jugador. */
  C.hazBala = (x, z, carga) => { const b = { x, z, carga, t: U.comun.uT.value, giro: Math.random() * 6.28 }; C.balas.push(b); return b; };
  C.quitaBala = (b) => { const i = C.balas.indexOf(b); if (i >= 0) C.balas.splice(i, 1); return i >= 0; };
  C.TOPE = 400; const o = new THREE.Object3D();
  C.mallaBala = () => { const g = new THREE.Group(); pon(g, U.cil(0.42, 0.86, 0.42, 24), C.mBala, 0, 0.42, 0, 0, 0, Math.PI / 2); for (const x of [-0.22, 0.22]) pon(g, U.cil(0.432, 0.08, 0.432, 24), C.mCinta, x, 0.42, 0, 0, 0, Math.PI / 2); return U.funde(U.sombrea(g)); };

  C.monta = function (escena) {
    esc = escena; C.EMBUDOS.forEach(hazEmbudo); hazMolinoGrande(); M.puertas.forEach(hazPuerta); M.campos.forEach(hazCampo); hazUtiles(); C.FUENTES.forEach(hazFuente); C.COFRES.forEach(hazCofre);
    C.mBala = U.mate(0x86a838); C.mCinta = U.mate(0xeadfc6); const a = U.cil(0.42, 0.86, 0.42, 20), b = U.cil(0.432, 0.09, 0.432, 20), c = b.clone(); for (const g of [a, b, c]) g.rotateZ(Math.PI / 2); b.translate(-0.22, 0, 0); c.translate(0.22, 0, 0);
    pilaBalas = new THREE.InstancedMesh(a, C.mBala, C.TOPE); pilaCinta = new THREE.InstancedMesh(THREE.mergeGeometries([b, c]), C.mCinta, C.TOPE); for (const m of [pilaBalas, pilaCinta]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; esc.add(m); }
  };
  C.anda = (dt) => { for (const c of C.lista) if (c.anda) c.anda(dt); };
  C.dibuja = function (cam) { for (const g of grupos) g.visible = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < g.lejos * K.Rend.cal.cosas; const n = Math.min(C.TOPE, C.balas.length); for (let i = 0; i < n; i++) { const b = C.balas[i], k = U.lim((U.comun.uT.value - b.t) / 0.35, 0, 1), s = (0.8 + Math.min(0.5, b.carga.n / 900)) * (0.2 + 0.8 * k + 0.25 * Math.sin(k * Math.PI)); o.position.set(b.x, M.alto(b.x, b.z) + 0.42 * s, b.z); o.rotation.set(0, b.giro, 0); o.scale.setScalar(s); o.updateMatrix(); pilaBalas.setMatrixAt(i, o.matrix); pilaCinta.setMatrixAt(i, o.matrix); } for (const m of [pilaBalas, pilaCinta]) { m.count = n; m.instanceMatrix.needsUpdate = true; } };
  /** Lo que se puede usar desde (x, z): lo más cercano que tenga algo que hacer. */
  C.cercana = function (x, z) { let m = null, md = 1e9; for (const c of C.lista) { if (!c.accion) continue; const d = Math.hypot(c.x - x, c.z - z) - (c.embudo ? 1 : 0); if (d < c.r && d < md && c.accion()) { md = d; m = c; } } return m; };
})();
