/* ROBOTS — los bichos mecánicos: ayudantes averiados que están por el mapa (la figura, en bichos.js). Se reparan con monedas y trabajan solos en su región:
     segador    va a por matas plantadas, las corta y las deja sueltas
     recogedor  junta las sueltas y, cuando se llena, hace una bala
     cargador   lleva las balas al molino de la región y las vende */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, R = K.Robots = {}; let esc;
  R.oye = { repara() {}, vende() {} };
  R.TIPOS = { segador: { nombre: 'Escarabajo' }, recogedor: { nombre: 'Caracol' }, cargador: { nombre: 'Hormiga' } };
  R.lista = [
    ['segador', 'huerto', 54, 6, 1400], ['recogedor', 'huerto', 56.5, 7.5, 1600], ['cargador', 'huerto', 59.5, 6, 3200],
    ['recogedor', 'claro', -20.5, -54, 10000], ['segador', 'claro', -20, -61, 10000], ['cargador', 'claro', -11, -60.5, 14000], ['segador', 'claro', 13, -61, 24000],
    ['segador', 'cantera', -76, 4, 36000], ['recogedor', 'cantera', -73.8, 14, 36000], ['cargador', 'cantera', -77, 13, 48000], ['segador', 'cantera', -30, 12, 60000],
    ['segador', 'pradera', 47.4, -57, 160000], ['recogedor', 'pradera', 47.4, -61.5, 160000], ['cargador', 'pradera', 40, -57, 200000], ['segador', 'pradera', 47.6, -80, 240000], ['recogedor', 'pradera', 47.6, -84, 240000], ['cargador', 'pradera', 40.5, -66, 280000],
    ['segador', 'pradera', 134.4, -138, 400000], ['recogedor', 'pradera', 137.6, -138, 400000], ['cargador', 'pradera', 134.4, -134, 480000], ['segador', 'pradera', 137.6, -134, 600000], ['recogedor', 'pradera', 134.4, -130, 600000], ['cargador', 'pradera', 137.6, -130, 720000], ['segador', 'pradera', 134.4, -126, 900000], ['segador', 'pradera', 137.6, -126, 1200000],
    ['segador', 'cueva', -58, 60, 90000], ['recogedor', 'cueva', -46, 60.5, 90000], ['cargador', 'cueva', -47.5, 56, 120000],
  ].map(([tipo, region, x, z, precio], i) => ({ i, tipo, region: M.region(region), x, z, x0: x, z0: z, precio, bien: false, giro: i * 1.3, carga: E.carga(), meta: null, t: 0, trabaja: 0, atasco: 0, rodeo: 0, lado: 1, paso: 0 }));

  /* ------------------------------------------------------------------ reglas */
  const vel = (r) => (r.tipo === 'cargador' ? 2.2 * E.val('carRapidez') : 2 * Math.sqrt(E.val(r.tipo === 'segador' ? 'segRapidez' : 'recRapidez'))) * (1 + E.premio('robots'));
  /** Camina hacia (x, z). true si ya está a menos de `cerca`. */
  function va(r, x, z, cerca, dt) {
    const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d <= cerca) return true; let a = Math.atan2(-dx, -dz); if (r.rodeo > 0) { r.rodeo -= dt; a += r.lado * 1.35; }
    r.giro += Math.atan2(Math.sin(a - r.giro), Math.cos(a - r.giro)) * Math.min(1, dt * 9); const v = Math.min(vel(r) * dt, d), p = M.mueve(r.x, r.z, r.x - Math.sin(a) * v, r.z - Math.cos(a) * v, 0.42), hecho = Math.hypot(p[0] - r.x, p[1] - r.z); r.x = p[0]; r.z = p[1]; r.paso += hecho;
    if (hecho < v * 0.35) { r.atasco += dt; if (r.atasco > 0.35) { r.atasco = 0; r.rodeo = 0.9; r.lado = -r.lado; } } else r.atasco = 0; return false;
  }
  /** Un campo ya segado y recogido: lo que falta por vender va por delante, que de eso depende la llave. */
  const ultima = R.ultima = (c) => { const q = M.campos[c]; return !q.hecho && !q.plantadas && !q.sueltas; };
  const HAZ = {
    segador(r, dt) {
      if (!(r.meta >= 0) || Q.estado[r.meta] !== Q.PLANTADA) { r.meta = Q.unaDe(r.region, r.x + Math.sin(r.i * 2.4) * 0.8, r.z + Math.cos(r.i * 2.4) * 0.8, Q.PLANTADA); if (r.meta < 0) return; } if (!va(r, Q.x[r.meta], Q.z[r.meta], 0.75, dt)) return; r.trabaja = 0.3; r.t += dt * 1.15 * E.val('segRapidez') * (1 + E.premio('robots')); if (r.t < 1) return; r.t = 0;
      const n = E.val('segMatas'), F = E.val('segFuerza') + E.premio('fuerza'); for (const i of Q.masCercanas(Q.x[r.meta], Q.z[r.meta], Q.radio(n), Q.PLANTADA, n)) if (Q.tiron(i, F)) Q.suelta(i, Q.x[i] + (Math.random() - 0.5) * 0.5, Q.z[i] + (Math.random() - 0.5) * 0.5); if (Q.estado[r.meta] !== Q.PLANTADA) r.meta = -1;
    },
    recogedor(r, dt) {
      const tope = E.val('recBala'), empaca = () => { C.hazBala(r.x + Math.sin(r.giro) * 0.95, r.z + Math.cos(r.giro) * 0.95, r.carga); r.carga = E.carga(); r.meta = -1; };
      if (r.carga.n >= tope || (r.carga.n && r.carga.por.some((k, c) => k && ultima(c)))) empaca(); if (!(r.meta >= 0) || Q.estado[r.meta] !== Q.SUELTA) { r.meta = Q.unaDe(r.region, r.x, r.z, Q.SUELTA); if (r.meta < 0) { r.espera = (r.espera || 0) + dt; if (r.carga.n && r.espera > 4) empaca(); return; } } r.espera = 0; va(r, Q.x[r.meta], Q.z[r.meta], 0.3, dt); r.t += dt * 44 * E.val('recRapidez') * (1 + E.premio('robots')); let n = Math.floor(r.t); if (n < 1) return; r.t = Math.min(r.t - n, 1); n = Math.min(n, tope - r.carga.n);
      for (const i of Q.masCercanas(r.x, r.z, 1.15, Q.SUELTA, n)) { if (M.campos[Q.campo[i]].r !== r.region) continue; const x = Q.x[i], z = Q.z[i], y = Q.alturaDe(i), c = Q.coge(i); r.carga.por[c]++; r.carga.n++; r.trabaja = 0.3; if (r.visto) Q.vuela(x, y + 0.15, z, r.x, M.alto(r.x, r.z) + 0.75, r.z, 0.3, 0.35, c, 0.2); }
    },
    cargador(r, dt) {
      const q = C.embudoDe(r.region, r.x, r.z), balas = r.balas || (r.balas = []); if (!q.abierto) return; const llena = balas.length >= E.val('carBalas');
      if (!llena) { if (!r.meta || !C.balas.includes(r.meta)) { r.meta = null; let md = 1e9; for (const b of C.balas) if (M.regionEn(b.x, b.z) === r.region && !R.lista.some((o) => o !== r && o.bien && o.tipo === 'cargador' && o.meta === b)) { const d = Math.hypot(b.x - r.x, b.z - r.z) - (b.carga.por.some((k, c) => k && ultima(c)) ? 1e4 : 0); if (d < md) { md = d; r.meta = b; } } } if (r.meta) { if (va(r, r.meta.x, r.meta.z, 0.95, dt)) { C.quitaBala(r.meta); balas.push(r.meta); r.meta = null; } return; } }
      if (!balas.length) return; if (!va(r, q.x, q.z, 1.9, dt)) return;
      const b = balas.pop(); let c = b.carga.por.findIndex(Boolean); const n = b.carga.n; if (r.visto) for (let i = 0; i < Math.min(14, n); i++) Q.vuela(r.x + (Math.random() - 0.5) * 0.6, M.alto(r.x, r.z) + 1.1, r.z + (Math.random() - 0.5) * 0.6, q.bx + (Math.random() - 0.5) * 0.4, q.by, q.bz + (Math.random() - 0.5) * 0.4, 0.4 + Math.random() * 0.3, 1.2, c, 0.6); const g = E.vende(b.carga); q.pulso = 1; R.oye.vende(g, q);
    },
  };
  R.anda = function (dt) { for (const r of R.lista) { if (!r.bien) continue; r.trabaja = Math.max(0, r.trabaja - dt); const x = r.x, z = r.z; HAZ[r.tipo](r, dt); r.vel = Math.hypot(r.x - x, r.z - z) / dt; } aparta(dt); };
  /** Que no se atraviesen: los que se tocan se van separando, y cede más el que no está cortando. */
  function aparta(dt) {
    const l = R.lista; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (!a.bien || !b.bien || a.region !== b.region) continue; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= 1.7) continue; if (d < 0.01) { dx = 0.01; dz = 0.01; d = 0.014; } const v = Math.min((1.7 - d) * 5, 3.5) * dt / d, ka = a.tipo === 'segador' && b.tipo !== 'segador' ? 0.25 : b.tipo === 'segador' && a.tipo !== 'segador' ? 0.75 : 0.5; let p = M.mueve(a.x, a.z, a.x - dx * v * ka, a.z - dz * v * ka, 0.42); a.x = p[0]; a.z = p[1]; p = M.mueve(b.x, b.z, b.x + dx * v * (1 - ka), b.z + dz * v * (1 - ka), 0.42); b.x = p[0]; b.z = p[1]; }
  }

  /* ------------------------------------------------------------------ figuras */
  const num = U.monedas;
  function haz(r) {
    const T = R.TIPOS[r.tipo], b = r.b = K.Bichos.haz(r.tipo), g = r.g = b.g; r.oxido = { value: 0 }; r.sano = b.colores.map((c) => { c.userData.oxido = r.oxido; return c.color.clone(); });
    if (r.tipo === 'cargador') r.pila = [0, 1, 2, 3, 4, 5].map((i) => { const q = C.mallaBala(); q.scale.setScalar(0.68); q.position.set(0, 0.75 + i * 0.5, 0.14); q.visible = false; b.cuerpo.add(q); return q; }); U.sombrea(g); U.funde(g, b.ojos); esc.add(g);
    r.cosa = { x: r.x, z: r.z, r: 2.6, y: 1.75, lejos: 24, robot: r, cartel: () => (r.bien ? null : [K.tr(T.nombre), num(E.coste(r)), E.monedas >= E.coste(r) ? 'puede' : 'no']), accion: () => (r.bien ? null : K.tr('Reparar')), usa: () => { if (r.bien || !E.paga(E.coste(r))) return false; r.bien = true; E.tiene[r.tipo] = true; R.oye.repara(r); return true; } }; C.lista.push(r.cosa);
  }
  const roto = new THREE.Color(0x6d5a4c);
  R.monta = (escena) => { esc = escena; R.lista.forEach(haz); };
  R.dibuja = function (cam, dt) {
    const t = U.comun.uT.value; for (const r of R.lista) {
      const d = Math.hypot(r.x - cam.position.x, r.z - cam.position.z); r.visto = d < 60; r.g.visible = d < 72 * K.Rend.cal.cosas; r.cosa.x = r.x; r.cosa.z = r.z; r.cosa.lejos = r.bien ? 6 : 24; if (!r.g.visible) continue;
      r.bienVe = U.hacia(r.bienVe || 0, r.bien ? 1 : 0, dt / 0.6); const k = r.bienVe; r.g.position.set(r.x, M.alto(r.x, r.z), r.z); r.g.rotation.set(0, r.giro, r.bien ? 0 : 0.16); r.oxido.value = (1 - k) * 0.7; r.b.colores.forEach((q, i) => q.color.copy(r.sano[i]).lerp(roto, r.oxido.value));
      const anda = Math.min(1, (r.vel || 0) / 1.5), b = r.b, p = r.paso * 5; b.cuerpo.position.y = r.bien ? Math.abs(Math.sin(p)) * 0.025 * anda + Math.sin(t * 2.4 + r.i) * 0.008 : -0.1; b.cuerpo.rotation.set(r.trabaja > 0 ? Math.sin(t * 24) * 0.025 : 0, 0, Math.sin(p) * 0.05 * anda); b.cabeza.rotation.set(r.bien ? 0 : 0.4, r.bien ? Math.sin(t * 0.9 + r.i * 2) * 0.25 : 0.35, 0);
      for (const q of b.patas) { const u = q.userData, f = p + u.f; q.rotation.set(0, u.a + Math.sin(f) * 0.38 * anda, u.l * Math.max(0, Math.cos(f)) * 0.28 * anda + (r.bien ? 0 : u.l * 0.2)); } b.llave.rotation.y += dt * (r.bien ? 1.6 + 5 * anda + (r.trabaja > 0 ? 5 : 0) : 0);
      const ab = r.bien ? 1 : 0.15, guino = r.bien && Math.sin(t * 1.3 + r.i * 5) > 0.985 ? 0.15 : 1; for (const o of b.ojos) { o.scale.y = guino; o.material.color.setRGB(0.32 + 0.68 * ab, 0.22 + 0.33 * ab, 0.12 + 0.02 * ab); }
      if (b.tijeras) b.tijeras.forEach((q, i) => { q.rotation.y = (i ? -1 : 1) * (r.trabaja > 0 ? 0.35 * Math.abs(Math.sin(t * 13)) : r.bien ? 0.12 + 0.06 * Math.sin(t * 2) : 0.3); }); if (b.rodillo) b.rodillo.rotation.x -= dt * (r.bien ? (r.trabaja > 0 ? 16 : 3) : 0);
      if (b.concha) { r.gorda = U.sigue(r.gorda || 0, Math.min(1, r.carga.n / E.val('recBala')), 5, dt); b.concha.scale.setScalar(0.82 + 0.4 * r.gorda); } if (r.pila) r.pila.forEach((q, i) => { q.visible = !!r.balas && i < r.balas.length; });
    }
  };
})();
