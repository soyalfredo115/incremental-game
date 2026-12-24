/* COSAS — lo que se usa con E: embudos de venta, puertas, llaves, utensilios del granero, fuentes, cofres
   y la palanca de temporada. Cada cosa: { x, z, r (alcance), y (altura del cartel), lejos (hasta dónde se lee),
   cartel() → [título, detalle, clase] o null, accion() → texto o null, usa() → si se ha podido, anda(dt) }. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, C = K.Cosas = { lista: [], embudos: [], balas: [] }; const grupos = []; let esc, pilaBalas, pilaCinta;
  C.oye = { abre() {}, llave() {}, cofre() {}, fuente() {}, util() {}, temporada() {} };
  const AZUL = 0x2f8fe8, ORO = 0xffc62e, num = U.monedas, pon = U.pon;
  const nueva = (o) => { C.lista.push(o); return o; }, grupo = (x, z, giro = 0) => { const g = new THREE.Group(); g.position.set(x, M.alto(x, z), z); g.rotation.y = giro; esc.add(g); grupos.push(g); return g; };

  /* ------------------------------------------------------- embudos de venta */
  C.EMBUDOS = [{ id: 'jardin', x: 9.2, z: 30, precio: 0 }, { id: 'patio', x: 11, z: 9, precio: 40 }, { id: 'huerto', x: 56.5, z: 2.5, precio: 60 }, { id: 'claro', x: -16, z: -58, precio: 1500 }, { id: 'cantera', x: -74.6, z: 9, precio: 4000 }, { id: 'pradera', x: 44, z: -59, precio: 30000 }];
  C.EMBUDOS.forEach((q) => { q.abierto = !q.precio; q.pulso = 0; });
  C.embudoDe = (region) => C.EMBUDOS.find((q) => q.id === region.id);
  function hazEmbudo(q) {
    const g = q.g = grupo(q.x, q.z), a = U.mate(AZUL, { shininess: 70, specular: 0x555555 }), o = U.mate(ORO, { shininess: 60 }), n = U.mate(0x0d2540);
    const cuerpo = q.boca = new THREE.Group(); g.add(cuerpo); const perfil = [[0.0, 0], [0.86, 0], [0.9, 0.08], [0.8, 0.22], [0.74, 0.6], [0.78, 0.95], [1.0, 1.25], [1.16, 1.36], [1.2, 1.46], [1.14, 1.54], [1.02, 1.52], [0.88, 1.3], [0.7, 1.0], [0.62, 0.7]].map((p) => new THREE.Vector2(...p));
    const m = new THREE.LatheGeometry(perfil, 40); pon(cuerpo, m, a); pon(cuerpo, new THREE.CircleGeometry(0.72, 32), n, 0, 0.98, 0, -Math.PI / 2); pon(cuerpo, new THREE.TorusGeometry(0.79, 0.075, 12, 40), o, 0, 0.42, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; pon(cuerpo, U.bola(0.06, 10), o, Math.cos(an) * 1.13, 1.47, Math.sin(an) * 1.13); }
    pon(cuerpo, U.tubo([[0, 0.55, -0.6], [0, 0.62, -1.2], [0, 0.4, -1.75], [0, -0.5, -1.9]], 0.36, 28), a); pon(cuerpo, new THREE.TorusGeometry(0.37, 0.07, 10, 28), o, 0, 0.62, -1.1);
    const ta = q.tapa = pon(g, U.cil(1.24, 0.14, 1.24, 32), U.mate(0xb07840), 0, 1.56, 0); pon(ta, U.caja(2.3, 0.1, 0.3, 0.04), U.mate(0x8a5a30), 0, 0.1, 0); ta.visible = !q.abierto; U.sombrea(g); U.funde(g, [ta]); M.redondos.push({ x: q.x, z: q.z, r: 1.15 });
    q.cosa = nueva({ x: q.x, z: q.z, r: 5, y: 2.4, lejos: 40, embudo: q,
      cartel: () => (q.abierto ? ['Embudo', `Paga ×${E.porMata().toLocaleString('es', { maximumFractionDigits: 2 })}`, ''] : ['Embudo cerrado', num(q.precio) + ' monedas', E.monedas >= q.precio ? 'puede' : 'no']),
      accion: () => (q.abierto ? (K.Jugador.carga.n ? `echar ${U.puntos(K.Jugador.carga.n)} ${K.Jugador.carga.n === 1 ? 'mata' : 'matas'}` : null) : `abrir el embudo por ${num(q.precio)}`),
      usa: () => { if (q.abierto) { K.Jugador.echa = q; return true; } if (!E.paga(q.precio)) return false; q.abierto = true; ta.visible = false; C.oye.abre('embudo', q); return true; },
      anda: (dt) => { q.pulso = Math.max(0, q.pulso - dt * 4); const k = q.pulso; cuerpo.scale.set(1 + k * 0.09, 1 - k * 0.1, 1 + k * 0.09); } });
  }

  /* ----------------------------------------------------------------- puertas */
  function hazPuerta(p) {
    const g = grupo(p.x, p.z, p.dir === 'x' ? 0 : Math.PI / 2), ma = U.mate(0xb87a42), mb = U.mate(0x935c2e), h = []; for (const x of [-2.15, 2.15]) { pon(g, U.caja(0.42, 2.5, 0.42, 0.1), mb, x, 1.15, 0); pon(g, U.bola(0.24, 16), ma, x, 2.5, 0); }
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.x = s * 1.95; for (let i = 0; i < 4; i++) pon(e, U.caja(0.43, 1.5 + 0.12 * Math.sin((i + 0.5) / 4 * Math.PI), 0.12, 0.05), i % 2 ? ma : mb, -s * (0.24 + i * 0.46), 0.95, 0); for (const y of [0.5, 1.35]) pon(e, U.caja(1.8, 0.2, 0.1, 0.04), mb, -s * 0.92, y, 0.09); g.add(e); h.push([e, s]); }
    const oro = U.mate(ORO, { shininess: 90, specular: 0x886622 }), hierro = U.mate(0x59636e, { shininess: 80 }), c = p.candado = new THREE.Group(); pon(c, U.caja(0.52, 0.46, 0.2, 0.09), oro, 0, 0, 0); pon(c, new THREE.TorusGeometry(0.17, 0.045, 10, 24, Math.PI), hierro, 0, 0.22, 0); pon(c, U.bola(0.055, 12), U.mate(0x5a3a08), 0, 0.03, 0.09); pon(c, U.caja(0.045, 0.13, 0.04, 0.01), U.mate(0x5a3a08), 0, -0.06, 0.095); c.position.set(0, 1, 0.24); const c2 = c.clone(); c2.position.z = -0.24; c2.rotation.y = Math.PI; g.add(c, c2); p.c2 = c2; U.sombrea(g); U.funde(g);
    nueva({ x: p.x, z: p.z, r: 3.6, y: 3, lejos: 34, puerta: p, cartel: () => { if (p.abierta) return null; const q = M.campos[p.llave]; return q.llave === 2 ? [p.nombre, 'Tienes la llave', 'puede'] : [p.nombre, `Llave: vacía ${q.nombre}`, 'no']; },
      accion: () => (p.abierta ? null : M.campos[p.llave].llave === 2 ? 'abrir con la llave' : null), usa: () => { if (p.abierta || M.campos[p.llave].llave !== 2) return false; p.abierta = true; C.oye.abre('puerta', p); return true; },
      anda: (dt) => { p.giro = U.hacia(p.giro, p.abierta ? 1 : 0, dt / 0.9); const k = U.suave(0, 1, p.giro) * 1.75; for (const [e, s] of h) e.rotation.y = s * k; c.visible = c2.visible = !p.abierta; } });
  }

  /* ------------------------------------------------ letrero y llave de cada campo */
  function hazCampo(q) {
    const g = grupo(q.lx, q.lz), ma = U.mate(0xc98d50), mb = U.mate(0x935c2e); pon(g, U.caja(0.14, 1.2, 0.14, 0.05), mb, 0, 0.55, 0); const t = pon(g, U.caja(0.95, 0.55, 0.1, 0.06), ma, 0, 1.15, 0.02, 0, 0, 0.03); const v = U.mate(0x4fae2b, {}); v.color.copy(q.punta); for (let i = -2; i <= 2; i++) for (const z of [0.07, -0.07]) pon(t, new THREE.ConeGeometry(0.05, 0.34 - Math.abs(i) * 0.05, 8), v, i * 0.075, 0, z, 0, 0, -i * 0.22); U.sombrea(g); U.funde(g); M.redondos.push({ x: q.lx, z: q.lz, r: 0.15 });
    nueva({ x: q.lx, z: q.lz, r: 0, y: 1.9, lejos: 26, cartel: () => (q.hecho ? [q.nombre, 'Vacío. ' + E.PREMIOS[q.premio[0]](q.premio[1]), 'hecho'] : [q.nombre, `${U.puntos(q.vendidas)} de ${U.puntos(q.total)} vendidas · ${q.vale === 1 ? '1 moneda' : q.vale + ' monedas'} cada una` + (q.premiado ? '' : ` · Premio: ${E.PREMIOS[q.premio[0]](q.premio[1])}`), '']) });
    if (!M.puertas.some((p) => p.llave === q.i)) return;
    const h = grupo(q.px, q.pz), pi = U.mate(0xd9d5cf), oro = U.mate(ORO, { shininess: 100, specular: 0xaa8833, emissive: 0x4a3000 }); pon(h, U.cil(0.42, 0.18, 0.5, 28), pi, 0, 0.08, 0); pon(h, U.cil(0.26, 0.62, 0.32, 28), pi, 0, 0.45, 0); pon(h, U.cil(0.4, 0.14, 0.34, 28), pi, 0, 0.82, 0); M.redondos.push({ x: q.px, z: q.pz, r: 0.42 });
    const k = new THREE.Group(); pon(k, new THREE.TorusGeometry(0.13, 0.042, 12, 28), oro, 0, 0.26, 0); pon(k, U.cil(0.036, 0.36), oro, 0, -0.05, 0); pon(k, U.caja(0.13, 0.055, 0.055, 0.015), oro, 0.075, -0.13, 0); pon(k, U.caja(0.1, 0.055, 0.055, 0.015), oro, 0.06, -0.21, 0); h.add(k); U.sombrea(h); U.funde(h);
    const halo = pon(h, U.cil(0.34, 5, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), 0, 3.3, 0);
    nueva({ x: q.px, z: q.pz, r: 2.6, y: 2.1, lejos: 30, llave: q, cartel: () => (q.llave === 1 ? ['¡Una llave!', '', 'puede'] : null), accion: () => (q.llave === 1 ? 'coger la llave' : null), usa: () => { if (q.llave !== 1) return false; q.llave = 2; C.oye.llave(q); return true; },
      anda: () => { const t2 = U.comun.uT.value; k.visible = halo.visible = q.llave === 1; k.position.y = 1.35 + Math.sin(t2 * 2.2) * 0.07; k.rotation.y = t2 * 1.6; } });
  }

  /* ------------------------------------------------------ utensilios del granero */
  function hazUtiles() {
    const l = K.Herramientas.lista.filter((h) => h.precio); l.forEach((h, i) => {
      const x = -5.6 + i * 2.8, z = -15.3, g = grupo(x, z); g.position.y = 0.06; pon(g, U.cil(0.78, 0.5, 0.86, 28), U.mate(0xb07840), 0, 0.25, 0); pon(g, U.cil(0.82, 0.1, 0.82, 28), U.mate(0xfff1d6), 0, 0.53, 0); const f = K.Herramientas.muestra(h.id); g.add(f); U.sombrea(g); U.funde(g); M.redondos.push({ x, z, r: 0.85 });
      nueva({ x, z, r: 3, y: 2.55, lejos: 11, cartel: () => (E.tiene[h.id] ? [h.nombre, `Tecla ${h.tecla}`, 'hecho'] : [h.nombre, num(h.precio) + ' monedas', E.monedas >= h.precio ? 'puede' : 'no', h.dice]), accion: () => (E.tiene[h.id] ? null : `comprar ${h.nombre} por ${num(h.precio)}`), usa: () => { if (E.tiene[h.id] || !E.paga(h.precio)) return false; E.tiene[h.id] = true; K.Jugador.empuna(h.id); C.oye.util(h); return true; }, anda: () => { f.visible = !E.tiene[h.id]; f.rotation.y = U.comun.uT.value * 0.6; } });
    });
    const g = grupo(9.6, -5), pal = new THREE.Group(); pon(g, U.caja(0.7, 0.9, 0.5, 0.08), U.mate(0x59636e), 0, 0.45, 0); pal.position.y = 0.9; pon(pal, U.cil(0.05, 0.8), U.mate(0xb9c0c8), 0, 0.4, 0); pon(pal, U.bola(0.13, 16), U.mate(0xe23b2e), 0, 0.84, 0); g.add(pal); U.sombrea(g); U.funde(g); M.redondos.push({ x: 9.6, z: -5, r: 0.55 });
    nueva({ x: 9.6, z: -5, r: 2.6, y: 2.4, lejos: 12, cartel: () => (E.acabado() ? ['Nueva temporada', `Todo vuelve a crecer y vale ×${E.temporada * 2}`, 'puede'] : ['Palanca de temporada', 'Vacía todo el mapa para usarla', 'no']), accion: () => (E.acabado() ? 'empezar una temporada nueva' : null), usa: () => { if (!E.nuevaTemporada()) return false; C.oye.temporada(); return true; }, anda: () => { pal.rotation.z = E.acabado() ? Math.sin(U.comun.uT.value * 3) * 0.25 + 0.5 : 0.5; } });
  }

  /* ------------------------------------------------------------ fuentes y cofres */
  C.FUENTES = [[58, -22], [21, -64], [-75, -13], [40, -45]].map(([x, z]) => ({ x, z, espera: 0 }));
  function hazFuente(f) {
    const g = grupo(f.x, f.z), p = U.mate(0xd9d5cf), p2 = U.mate(0xbab6c4), a = U.mate(0x4fd0ff, { shininess: 120, specular: 0xffffff, emissive: 0x0a3a55 }); pon(g, new THREE.LatheGeometry([[0, 0], [1.25, 0], [1.3, 0.12], [1.18, 0.2], [1.2, 0.5], [1.28, 0.58], [1.2, 0.66], [1.06, 0.62], [1.0, 0.34], [0, 0.3]].map((q) => new THREE.Vector2(...q)), 36), p); pon(g, U.cil(0.16, 0.9, 0.24), p2, 0, 0.7, 0); pon(g, new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.52, 0.16], [0.56, 0.24], [0.48, 0.24], [0, 0.14]].map((q) => new THREE.Vector2(...q)), 28), p, 0, 1.1, 0);
    const agua = pon(g, new THREE.CircleGeometry(1.04, 32), a, 0, 0.52, 0, -Math.PI / 2), agua2 = pon(g, new THREE.CircleGeometry(0.48, 24), a, 0, 1.31, 0, -Math.PI / 2), gotas = [0, 1, 2, 3, 4, 5].map(() => pon(g, U.bola(0.07, 10), a)); U.sombrea(g); U.funde(g, [agua, agua2, ...gotas]); M.redondos.push({ x: f.x, z: f.z, r: 1.3 });
    nueva({ x: f.x, z: f.z, r: 3, y: 2.3, lejos: 26, cartel: () => (f.espera > 0 ? ['Fuente vacía', `Se llena en ${Math.ceil(f.espera)} s`, 'no'] : ['Fuente', `Monedas dobles ${E.val('fuente')} s`, 'puede']), accion: () => (f.espera > 0 ? null : 'beber'), usa: () => { if (f.espera > 0) return false; f.espera = 240; E.fuente = E.val('fuente'); C.oye.fuente(); return true; },
      anda: (dt) => { f.espera = Math.max(0, f.espera - dt); const si = f.espera <= 0, t = U.comun.uT.value; agua.visible = agua2.visible = si; gotas.forEach((b, i) => { const k = (t * 0.9 + i / 6) % 1; b.visible = si; b.position.set(Math.cos(i * 1.047) * k * 0.8, 1.35 + 1.1 * k - 1.9 * k * k, Math.sin(i * 1.047) * k * 0.8); }); } });
  }
  C.COFRES = [[-10.4, 32, 25, 1.2], [-23.5, 17.5, 60, 2.4], [23.6, -17.6, 60, -0.8], [93.5, -31, 400, -0.8], [29, 33.5, 200, 2.3], [93, 33, 500, -2.3], [-47.6, -109, 4000, 0.8], [23.4, -109, 5000, -0.8], [-97.6, 47, 8000, 2.4], [-28.6, -17.6, 2500, -0.7], [140.6, -138.6, 60000, -0.8], [29, -139, 40000, 0.8]].map(([x, z, oro, giro]) => ({ x, z, oro, giro, abierto: false, t: 0 }));
  function hazCofre(c) {
    const g = grupo(c.x, c.z, c.giro), ma = U.mate(0xa9652f), oro = U.mate(ORO, { shininess: 80, specular: 0x886622 }); pon(g, U.caja(0.95, 0.5, 0.62, 0.06), ma, 0, 0.27, 0); const mon = pon(g, U.bola(0.4, 16), oro, 0, 0.42, 0); mon.scale.set(1, 0.42, 0.62); const t = new THREE.Group(); t.position.set(0, 0.52, -0.31); pon(t, new THREE.CylinderGeometry(0.31, 0.31, 0.95, 20, 1, false, 0, Math.PI), ma, 0, 0, 0.31, 0, 0, Math.PI / 2); for (const x of [-0.34, 0.34]) { pon(t, new THREE.CylinderGeometry(0.325, 0.325, 0.09, 20, 1, false, 0, Math.PI), oro, x, 0, 0.31, 0, 0, Math.PI / 2); pon(g, U.caja(0.09, 0.52, 0.65, 0.02), oro, x, 0.27, 0); } pon(t, U.caja(0.16, 0.2, 0.07, 0.03), oro, 0, 0, 0.64); g.add(t); U.sombrea(g); U.funde(g, [mon]); M.redondos.push({ x: c.x, z: c.z, r: 0.55 });
    nueva({ x: c.x, z: c.z, r: 2.4, y: 1.5, lejos: 9, cartel: () => (c.abierto ? null : ['Cofre', '', 'puede']), accion: () => (c.abierto ? null : 'abrir el cofre'), usa: () => { if (c.abierto) return false; c.abierto = true; E.monedas += c.oro; E.ganadas += c.oro; C.oye.cofre(c); return true; }, anda: (dt) => { c.t = U.hacia(c.t, c.abierto ? 1 : 0, dt / 0.5); t.rotation.x = -1.9 * U.suave(0, 1, c.t); mon.visible = !c.abierto || c.t < 0.9; } });
  }

  /* --------------------------------------------- balas que hacen los recogedores */
  /** carga: {n, por}. La bala se queda ahí hasta que se la lleve un cargador o el jugador. */
  C.hazBala = (x, z, carga) => { const b = { x, z, carga, t: U.comun.uT.value, giro: Math.random() * 6.28 }; C.balas.push(b); return b; };
  C.quitaBala = (b) => { const i = C.balas.indexOf(b); if (i >= 0) C.balas.splice(i, 1); return i >= 0; };
  C.TOPE = 400; const o = new THREE.Object3D();
  C.mallaBala = () => { const g = new THREE.Group(); pon(g, U.cil(0.42, 0.86, 0.42, 24), C.mBala, 0, 0.42, 0, 0, 0, Math.PI / 2); for (const x of [-0.22, 0.22]) pon(g, U.cil(0.432, 0.08, 0.432, 24), C.mCinta, x, 0.42, 0, 0, 0, Math.PI / 2); return U.funde(U.sombrea(g)); };

  C.monta = function (escena) {
    esc = escena; C.EMBUDOS.forEach(hazEmbudo); M.puertas.forEach(hazPuerta); M.campos.forEach(hazCampo); hazUtiles(); C.FUENTES.forEach(hazFuente); C.COFRES.forEach(hazCofre);
    C.mBala = U.mate(0x8fd444); C.mCinta = U.mate(0xe23b2e); const a = U.cil(0.42, 0.86, 0.42, 20), b = U.cil(0.432, 0.09, 0.432, 20), c = b.clone(); for (const g of [a, b, c]) g.rotateZ(Math.PI / 2); b.translate(-0.22, 0, 0); c.translate(0.22, 0, 0);
    pilaBalas = new THREE.InstancedMesh(a, C.mBala, C.TOPE); pilaCinta = new THREE.InstancedMesh(THREE.mergeGeometries([b, c]), C.mCinta, C.TOPE); for (const m of [pilaBalas, pilaCinta]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; esc.add(m); }
  };
  C.anda = (dt) => { for (const c of C.lista) if (c.anda) c.anda(dt); };
  C.dibuja = function (cam) { for (const g of grupos) g.visible = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < 95; const n = Math.min(C.TOPE, C.balas.length); for (let i = 0; i < n; i++) { const b = C.balas[i], k = U.lim((U.comun.uT.value - b.t) / 0.35, 0, 1), s = (0.8 + Math.min(0.5, b.carga.n / 900)) * (0.2 + 0.8 * k + 0.25 * Math.sin(k * Math.PI)); o.position.set(b.x, M.alto(b.x, b.z) + 0.42 * s, b.z); o.rotation.set(0, b.giro, 0); o.scale.setScalar(s); o.updateMatrix(); pilaBalas.setMatrixAt(i, o.matrix); pilaCinta.setMatrixAt(i, o.matrix); } for (const m of [pilaBalas, pilaCinta]) { m.count = n; m.instanceMatrix.needsUpdate = true; } };
  /** Lo que se puede usar desde (x, z): lo más cercano que tenga algo que hacer. */
  C.cercana = function (x, z) { let m = null, md = 1e9; for (const c of C.lista) { if (!c.accion) continue; const d = Math.hypot(c.x - x, c.z - z) - (c.embudo ? 1 : 0); if (d < c.r && d < md && c.accion()) { md = d; m = c; } } return m; };
})();
