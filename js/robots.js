/* ROBOTS — ayudantes averiados que están por el mapa. Se reparan con monedas y trabajan solos en su región:
     segador    va a por matas plantadas, las corta y las deja sueltas
     recogedor  junta las sueltas y, cuando se llena, hace una bala
     cargador   lleva las balas al embudo de la región y las vende */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, R = K.Robots = {}, pon = U.pon; let esc;
  R.oye = { repara() {}, vende() {} };
  R.TIPOS = { segador: { nombre: 'Segador', color: 0x5f6b2c, dice: 'Corta matas' }, recogedor: { nombre: 'Recogedor', color: 0x47663a, dice: 'Junta las sueltas en balas' }, cargador: { nombre: 'Cargador', color: 0x75692f, dice: 'Lleva las balas al tubo' } };
  R.lista = [
    ['segador', 'huerto', 54, 6, 450], ['recogedor', 'huerto', 56.5, 7.5, 450], ['cargador', 'huerto', 59.5, 6, 1000],
    ['recogedor', 'claro', -20.5, -54, 2500], ['segador', 'claro', -20, -61, 2500], ['cargador', 'claro', -11, -60.5, 3500], ['segador', 'claro', 13, -61, 6000],
    ['segador', 'cantera', -76, 4, 9000], ['recogedor', 'cantera', -73.8, 14, 9000], ['cargador', 'cantera', -77, 13, 12000], ['segador', 'cantera', -30, 12, 15000],
    ['segador', 'pradera', 47.4, -57, 40000], ['recogedor', 'pradera', 47.4, -61.5, 40000], ['cargador', 'pradera', 40, -57, 50000], ['segador', 'pradera', 47.6, -80, 60000], ['recogedor', 'pradera', 47.6, -84, 60000], ['cargador', 'pradera', 40.5, -66, 70000],
  ].map(([tipo, region, x, z, precio], i) => ({ i, tipo, region: M.region(region), x, z, x0: x, z0: z, precio, bien: false, giro: i * 1.3, carga: E.carga(), meta: null, t: 0, trabaja: 0, atasco: 0, rodeo: 0, lado: 1, paso: 0 }));

  /* ------------------------------------------------------------------ reglas */
  const vel = (r) => (r.tipo === 'cargador' ? 2.2 * E.val('carRapidez') : 2 * Math.sqrt(E.val(r.tipo === 'segador' ? 'segRapidez' : 'recRapidez'))) * (1 + E.premio('robots'));
  /** Camina hacia (x, z). true si ya está a menos de `cerca`. */
  function va(r, x, z, cerca, dt) {
    const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d <= cerca) return true; let a = Math.atan2(-dx, -dz); if (r.rodeo > 0) { r.rodeo -= dt; a += r.lado * 1.35; }
    r.giro += Math.atan2(Math.sin(a - r.giro), Math.cos(a - r.giro)) * Math.min(1, dt * 9); const v = Math.min(vel(r) * dt, d), p = M.mueve(r.x, r.z, r.x - Math.sin(a) * v, r.z - Math.cos(a) * v, 0.42), hecho = Math.hypot(p[0] - r.x, p[1] - r.z); r.x = p[0]; r.z = p[1]; r.paso += hecho;
    if (hecho < v * 0.35) { r.atasco += dt; if (r.atasco > 0.35) { r.atasco = 0; r.rodeo = 0.9; r.lado = -r.lado; } } else r.atasco = 0; return false;
  }
  const HAZ = {
    segador(r, dt) {
      if (!(r.meta >= 0) || Q.estado[r.meta] !== Q.PLANTADA) { r.meta = Q.unaDe(r.region, r.x + Math.sin(r.i * 2.4) * 0.8, r.z + Math.cos(r.i * 2.4) * 0.8, Q.PLANTADA); if (r.meta < 0) { r.dice = 'Ya no queda nada plantado'; return; } }
      r.dice = 'Cortando'; if (!va(r, Q.x[r.meta], Q.z[r.meta], 0.75, dt)) return; r.trabaja = 0.3; r.t += dt * 1.15 * E.val('segRapidez') * (1 + E.premio('robots')); if (r.t < 1) return; r.t = 0;
      const n = E.val('segMatas'), F = E.val('segFuerza') + E.premio('fuerza'); for (const i of Q.masCercanas(Q.x[r.meta], Q.z[r.meta], 0.3 + 0.32 * Math.sqrt(n), Q.PLANTADA, n)) if (Q.tiron(i, F)) Q.suelta(i, Q.x[i] + (Math.random() - 0.5) * 0.5, Q.z[i] + (Math.random() - 0.5) * 0.5); if (Q.estado[r.meta] !== Q.PLANTADA) r.meta = -1;
    },
    recogedor(r, dt) {
      const tope = E.val('recBala'), empaca = () => { C.hazBala(r.x + Math.sin(r.giro) * 0.95, r.z + Math.cos(r.giro) * 0.95, r.carga); r.carga = E.carga(); r.meta = -1; };
      if (r.carga.n >= tope) empaca(); if (!(r.meta >= 0) || Q.estado[r.meta] !== Q.SUELTA) { r.meta = Q.unaDe(r.region, r.x, r.z, Q.SUELTA); if (r.meta < 0) { r.espera = (r.espera || 0) + dt; if (r.carga.n && r.espera > 4) empaca(); r.dice = 'Espera matas sueltas'; return; } } r.espera = 0;
      r.dice = `Llenando la bala: ${r.carga.n} de ${tope}`; va(r, Q.x[r.meta], Q.z[r.meta], 0.3, dt); r.t += dt * 10 * E.val('recRapidez') * (1 + E.premio('robots')); let n = Math.floor(r.t); if (n < 1) return; r.t -= n; r.t = Math.min(r.t, 1); n = Math.min(n, tope - r.carga.n);
      for (const i of Q.masCercanas(r.x, r.z, 1.15, Q.SUELTA, n)) { if (M.campos[Q.campo[i]].r !== r.region) continue; const x = Q.x[i], z = Q.z[i], y = Q.alturaDe(i), c = Q.coge(i); r.carga.por[c]++; r.carga.n++; r.trabaja = 0.3; if (r.visto) Q.vuela(x, y + 0.15, z, r.x, M.alto(r.x, r.z) + 0.75, r.z, 0.3, 0.35, c, 0.2); }
    },
    cargador(r, dt) {
      const q = C.embudoDe(r.region), balas = r.balas || (r.balas = []); if (!q.abierto) { r.dice = 'Falta destapar el tubo'; return; } const llena = balas.length >= E.val('carBalas');
      if (!llena) { if (!r.meta || !C.balas.includes(r.meta)) { r.meta = null; let md = 1e9; for (const b of C.balas) if (M.regionEn(b.x, b.z) === r.region && !R.lista.some((o) => o !== r && o.bien && o.tipo === 'cargador' && o.meta === b)) { const d = Math.hypot(b.x - r.x, b.z - r.z); if (d < md) { md = d; r.meta = b; } } } if (r.meta) { r.dice = 'Va a por una bala'; if (va(r, r.meta.x, r.meta.z, 0.95, dt)) { C.quitaBala(r.meta); balas.push(r.meta); r.meta = null; } return; } }
      if (!balas.length) { r.dice = 'Espera una bala'; return; } r.dice = 'Lleva la bala al tubo'; if (!va(r, q.x, q.z, 1.9, dt)) return;
      const b = balas.pop(); let c = b.carga.por.findIndex(Boolean); const n = b.carga.n; if (r.visto) for (let i = 0; i < Math.min(14, n); i++) Q.vuela(r.x + (Math.random() - 0.5) * 0.6, M.alto(r.x, r.z) + 1.1, r.z + (Math.random() - 0.5) * 0.6, q.x + (Math.random() - 0.5) * 0.6, M.alto(q.x, q.z) + 1.2, q.z + (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.3, 1.2, c, 0.6); const g = E.vende(b.carga); q.pulso = 1; R.oye.vende(g, q);
    },
  };
  R.anda = function (dt) { for (const r of R.lista) { if (!r.bien) continue; r.trabaja = Math.max(0, r.trabaja - dt); const x = r.x, z = r.z; HAZ[r.tipo](r, dt); r.vel = Math.hypot(r.x - x, r.z - z) / dt; } };

  /* ------------------------------------------------------------------ figuras */
  const num = U.monedas;
  function haz(r) {
    const T = R.TIPOS[r.tipo], g = r.g = new THREE.Group(), c = U.mate(T.color, { shininess: 30, specular: 0x222222 }), crema = U.mate(0xb8733c, { veta: true }), neg = U.mate(0x2a2c33, { shininess: 40 }), oro = U.mate(0xe2641e, { shininess: 40 }), gris = U.mate(0x8d929b, { shininess: 60 }); r.mat = { c, crema, oro, colores: [c.color.clone(), crema.color.clone(), oro.color.clone()] };
    const cu = r.cuerpo = new THREE.Group(), tuerca = (x, y, z) => pon(cu, U.cil(0.026, 0.025, 0.026, 6), gris, x, y, z, Math.PI / 2); g.add(cu); r.ruedas = [];
    // la base común: orugas de tacos, cuerpo de chapa con esquinas de hierro y una pantalla con dos ojos verdes
    for (const x of [-0.36, 0.36]) { pon(g, U.caja(0.17, 0.27, 0.8, 0.12, 4), neg, x, 0.17, 0); for (let i = 0; i < 8; i++) pon(g, U.caja(0.19, 0.03, 0.06, 0.01, 1), neg, x, i % 2 ? 0.31 : 0.03, -0.3 + (i >> 1) * 0.2); for (const z of [-0.25, 0, 0.25]) r.ruedas.push(pon(g, U.cil(0.085, 0.185, 0.085, 10), gris, x, 0.17, z, 0, 0, Math.PI / 2)); }
    const cabeza = r.cabeza = new THREE.Group(); const cara = (y, z, s = 1) => { cabeza.position.set(0, y, z); cabeza.scale.setScalar(s); pon(cabeza, U.caja(0.56, 0.42, 0.42, 0.04, 2), c); pon(cabeza, U.caja(0.6, 0.06, 0.46, 0.02, 1), crema, 0, 0.22, 0); pon(cabeza, U.caja(0.46, 0.31, 0.06, 0.03, 2), gris, 0, -0.01, -0.2); pon(cabeza, U.caja(0.4, 0.25, 0.05, 0.02, 2), neg, 0, -0.01, -0.215); r.ojos = [-0.085, 0.085].map((x) => pon(cabeza, U.caja(0.055, 0.1, 0.02, 0.01, 1), new THREE.MeshBasicMaterial({ color: 0xb6ff3a }), x, 0.01, -0.24)); for (const x of [-0.29, 0.29]) pon(cabeza, U.cil(0.07, 0.05, 0.07, 8), gris, x, 0, 0, 0, 0, Math.PI / 2); pon(cabeza, U.cil(0.012, 0.2, 0.012, 6), gris, 0.18, 0.34, 0.08); r.luz = pon(cabeza, U.bola(0.035, 12), oro, 0.18, 0.45, 0.08); cu.add(cabeza); };
    const caja = (y, z, l, h) => { for (const x of [-0.34, 0.34]) for (let k = 0; k < 2; k++) pon(cu, U.caja(0.045, h / 2 - 0.02, l, 0.01, 1), crema, x, y + (k + 0.5) * h / 2, z); for (const q of [-l / 2, l / 2]) for (let k = 0; k < 2; k++) pon(cu, U.caja(0.7, h / 2 - 0.02, 0.045, 0.01, 1), crema, 0, y + (k + 0.5) * h / 2, z + q); pon(cu, U.caja(0.66, 0.04, l, 0.01, 1), crema, 0, y + 0.02, z); for (const x of [-0.34, 0.34]) for (const q of [-l / 2, l / 2]) pon(cu, U.caja(0.07, h + 0.05, 0.07, 0.01, 1), neg, x, y + h / 2, z + q); };
    if (r.tipo === 'segador') { pon(cu, U.caja(0.62, 0.42, 0.72, 0.04, 2), c, 0, 0.52, 0.03); pon(cu, U.caja(0.66, 0.08, 0.76, 0.02, 1), neg, 0, 0.36, 0.03); for (const x of [-0.25, 0.25]) for (const y of [0.46, 0.66]) tuerca(x, y, -0.34); cara(0.96, 0); r.gira = new THREE.Group(); r.gira.position.set(0, 0.2, -0.68); for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.rotation.y = i * Math.PI / 2; pon(h, U.caja(0.38, 0.02, 0.1, 0.008, 1), gris, 0.2, 0, 0, 0.2); r.gira.add(h); } pon(r.gira, U.cil(0.07, 0.09, 0.07, 8), oro); cu.add(r.gira); pon(cu, U.caja(0.1, 0.09, 0.4, 0.02, 1), oro, 0, 0.33, -0.5); pon(cu, U.cil(0.045, 0.3, 0.045, 10), neg, -0.22, 0.85, 0.3); }
    else if (r.tipo === 'recogedor') { pon(cu, U.caja(0.62, 0.3, 0.74, 0.04, 2), c, 0, 0.46, 0.03); caja(0.62, 0.2, 0.5, 0.3); cara(0.86, -0.2, 0.86); for (const x of [-0.25, 0.25]) tuerca(x, 0.5, -0.35); const b = new THREE.LatheGeometry([[0.1, 0], [0.12, 0.1], [0.22, 0.24], [0.25, 0.3], [0.22, 0.32], [0.17, 0.24], [0.04, 0.06]].map((q) => new THREE.Vector2(...q)), 6); pon(cu, b, oro, 0, 0.38, -0.32, -Math.PI / 2 - 0.45).scale.set(1.35, 1, 0.8); }
    else { pon(cu, U.caja(0.66, 0.24, 0.96, 0.03, 2), c, 0, 0.44, 0.05); cara(0.84, -0.34, 0.84); caja(0.56, 0.28, 0.66, 0.26); for (const x of [-0.27, 0.27]) tuerca(x, 0.44, -0.44); r.pila = [0, 1, 2, 3, 4, 5].map((i) => { const b = C.mallaBala(); b.scale.setScalar(0.72); b.position.set(0, 0.6 + i * 0.52, 0.28); b.visible = false; cu.add(b); return b; }); }
    r.humo = [0, 1, 2].map(() => pon(g, U.bola(0.13, 12), new THREE.MeshBasicMaterial({ color: 0x8a8f98, transparent: true, opacity: 0.6 }))); U.sombrea(g); U.funde(g, [...r.ruedas, ...r.ojos, r.luz, ...r.humo]); for (const h of r.humo) h.castShadow = false; esc.add(g);
    r.cosa = { x: r.x, z: r.z, r: 2.6, y: 1.75, lejos: 24, robot: r, cartel: () => (r.bien ? [T.nombre, r.dice || '', 'hecho'] : [`${T.nombre} averiado`, num(r.precio) + ' monedas', E.monedas >= r.precio ? 'puede' : 'no', T.dice]), accion: () => (r.bien ? null : `reparar ${T.nombre.toLowerCase()} por ${num(r.precio)}`), usa: () => { if (r.bien || !E.paga(r.precio)) return false; r.bien = true; E.tiene[r.tipo] = true; R.oye.repara(r); return true; } }; C.lista.push(r.cosa);
  }
  const roto = new THREE.Color(0x8b8f8c);
  R.monta = (escena) => { esc = escena; R.lista.forEach(haz); };
  R.dibuja = function (cam, dt) {
    const t = U.comun.uT.value; for (const r of R.lista) {
      const d = Math.hypot(r.x - cam.position.x, r.z - cam.position.z); r.visto = d < 60; r.g.visible = d < 72; r.cosa.x = r.x; r.cosa.z = r.z; r.cosa.lejos = r.bien ? 6 : 24; if (!r.g.visible) continue;
      r.bienVe = U.hacia(r.bienVe || 0, r.bien ? 1 : 0, dt / 0.6); const k = r.bienVe; r.g.position.set(r.x, M.alto(r.x, r.z), r.z); r.g.rotation.set(0, r.giro, r.bien ? 0 : 0.13); const m = r.mat; [m.c, m.crema, m.oro].forEach((q, i) => q.color.copy(m.colores[i]).lerp(roto, (1 - k) * 0.72));
      const anda = Math.min(1, (r.vel || 0) / 1.5); r.cuerpo.position.y = r.bien ? Math.sin(t * 9 + r.i) * 0.014 * anda + Math.sin(t * 2.4 + r.i) * 0.008 : -0.04; r.cuerpo.rotation.x = r.trabaja > 0 ? Math.sin(t * 24) * 0.02 : 0; r.cabeza.rotation.set(r.bien ? 0 : 0.42, r.bien ? Math.sin(t * 0.9 + r.i * 2) * 0.22 : 0.3, 0); const p = r.bien ? (Math.sin(t * 1.3 + r.i * 5) > 0.985 ? 0.1 : 1) : 0.12; for (const o of r.ojos) { o.scale.y = p; o.material.color.setHex(r.bien ? 0xb6ff3a : 0x4a5040); } for (const w of r.ruedas) w.rotation.x = -r.paso / 0.18; if (r.gira) r.gira.rotation.y += dt * (r.bien ? (r.trabaja > 0 ? 32 : 5) : 0);
      if (r.pila) r.pila.forEach((b, i) => { b.visible = !!r.balas && i < r.balas.length; }); r.humo.forEach((h, i) => { h.visible = !r.bien; const q = (t * 0.45 + i / 3) % 1; h.position.set(0.1 + Math.sin(q * 5 + i) * 0.1, 1.25 + q * 0.9, 0); h.scale.setScalar(0.5 + q); h.material.opacity = 0.6 * (1 - q); });
    }
  };
})();
