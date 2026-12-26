/* JUGADOR — andar, saltar, usar la herramienta, llevar matas en la mochila y echarlas al embudo. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, I = K.Entrada, H = K.Herramientas;
  const J = K.Jugador = { x: 0, z: 37.4, y: 0, giro: 0, cabeceo: -0.32, vel: 0, px: 0, pz: 36, def: H.lista[0], carga: E.carga(), pasada: 0, golpeando: false, usando: false, turno: 0, fuera: false, echa: null, tiros: [], lleno: 0, puno: -1, freno: 0 };
  J.oye = { arranca() {}, siega() {}, resiste() {}, golpe() {}, lleno() {}, echa() {}, oro() {}, estalla() {}, util() {} };
  const OJO = 1.55; let vx = 0, vz = 0, vy = 0, hecho = false, meta = -1, debe = 0, debeVuelo = 0, debeEcha = 0, pedido = 0;
  J.fx = () => -Math.sin(J.giro); J.fz = () => -Math.cos(J.giro);
  J.cabe = () => Math.round(E.val('mochila') * E.don('bolsillos')); J.hueco = () => Math.max(0, J.cabe() - J.carga.n);
  J.fuerza = () => ({ mano: E.val('fuerza'), guadana: E.val('guaFuerza'), petardos: 4, cortacesped: 5 }[J.def.id] || 0) + E.premio('fuerza');
  const ritmo = () => ({ mano: E.val('rapidez') * (1 + E.premio('rapidez')), guadana: E.val('guaRapidez'), rastrillo: E.val('rasRapidez'), petardos: E.val('petRapidez') }[J.def.id] || 1);
  J.lejos = () => J.def.lejos * (J.def.id === 'guadana' ? E.val('guaAncho') : J.def.id === 'aspiradora' ? E.val('aspLejos') : 1);
  J.velocidad = () => 3.7 * E.val('correr') * (1 + E.premio('correr')) * (I.corre ? 1.45 : 1) * (J.def.carro ? E.val('corVel') : 1);

  J.empuna = function (id) { if (!E.tiene[id]) return false; J.def = H.de(id); J.golpeando = J.usando = false; J.pasada = 0; meta = -1; J.oye.util(id); return true; };
  J.cambia = (d) => { const l = H.lista.filter((h) => E.tiene[h.id]); J.empuna(l[(l.indexOf(J.def) + d + l.length) % l.length].id); };

  /** Mete la mata en la mochila, con su vuelo. Si no cabe, una plantada se queda suelta donde estaba. */
  function gana(i, vuela = true) {
    const plantada = Q.estado[i] === Q.PLANTADA, x = Q.x[i], z = Q.z[i], y = Q.alturaDe(i);
    if (plantada && J.def.id === 'mano' && Math.random() < E.val('suerte')) { const g = E.porMata() * M.campos[Q.campo[i]].vale * E.don('trebol'); E.cuenta.oro++; E.monedas += g; E.ganadas += g; J.oye.oro(g, x, y + 0.7, z); }
    if (J.hueco() < 1) { if (plantada) Q.suelta(i, x + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5); if (J.lleno <= 0) { J.lleno = 1.6; J.oye.lleno(); } return false; }
    const c = Q.coge(i); J.carga.por[c]++; J.carga.n++; if (vuela) { const p = M.alto(J.x, J.z) + J.y; Q.vuela(x, y + 0.2, z, J.x + J.fx() * 0.35 + J.fz() * 0.1, p + (J.def.id === 'aspiradora' ? 1.15 : 0.85), J.z + J.fz() * 0.35, J.def.id === 'aspiradora' ? 0.22 : 0.42, J.def.id === 'aspiradora' ? 0.1 : 0.55, c, 0.15); } return true;
  }

  /** Dónde se apunta en el suelo y qué se cogería. */
  function apunta() {
    const d = J.def, lej = J.lejos(), mira = J.cabeceo < -0.04 ? (OJO + J.y) / Math.tan(-J.cabeceo) : 99, q = d.id === 'guadana' ? lej * 0.8 : U.lim(mira, 0.55, lej); J.px = J.x + J.fx() * q; J.pz = J.z + J.fz() * q; const m = U.comun.uMira.value; m.z = 0; J.meta = -1;
    if (d.id === 'mano') { if (J.golpeando && meta < 0) { J.px = J.x + J.fx() * 1.1; J.pz = J.z + J.fz() * 1.1; } if (J.golpeando && !hecho && meta >= 0) { J.px = Q.x[meta]; J.pz = Q.z[meta]; } const i = J.golpeando && !hecho ? meta : (Q.masCercanas(J.px, J.pz, 0.9, -1, 12).find((k) => Math.hypot(Q.x[k] - J.x, Q.z[k] - J.z) < lej + 0.4) ?? -1); J.meta = i; if (i >= 0) m.set(Q.x[i], Q.z[i], Q.radio(cuantas(i)) - 0.05, Q.estado[i]); }
    else if (d.id === 'guadana') m.set(J.x + J.fx() * lej * 0.62, J.z + J.fz() * lej * 0.62, lej * 0.6, 0); else if (d.id === 'rastrillo') { const a = J.golpeando ? U.mez(2.5, 1, U.suave(0.2, 0.7, J.pasada)) : 2.2; J.px = J.x + J.fx() * a; J.pz = J.z + J.fz() * a; m.set(J.x + J.fx() * 1.9, J.z + J.fz() * 1.9, 1.5 * E.val('rasAncho'), 1); } else if (d.id === 'cortacesped') m.set(J.x + J.fx() * 1.25, J.z + J.fz() * 1.25, radioCorte(), 0);
  }
  const cuantas = (i) => E.val('cosecha') * (Q.estado[i] === Q.SUELTA ? 3 : 1), radioCorte = () => 1.05 * E.val('corAncho');

  /** Por dónde va la hoja en ese punto de la pasada: radianes a la derecha de la mirada (de la derecha a la izquierda). */
  J.tajo = (f) => U.mez(1.12, -1.12, U.suave(TAJO[0], TAJO[1], f));
  const TAJO = [0.14, 0.58]; let siega = null, segadas = 0, segado = false;
  /** La guadaña siega según pasa: cada mata cae cuando la hoja llega a ella. */
  function siegaya() {
    if (!siega) { siega = []; segadas = 0; const fx = J.fx(), fz = J.fz(); Q.cerca(J.x, J.z, J.lejos(), Q.PLANTADA, (i, d) => { const dx = Q.x[i] - J.x, dz = Q.z[i] - J.z, f = dx * fx + dz * fz; if (f > Math.sqrt(d) * 0.5) siega.push([Math.atan2(dz * fx - dx * fz, f), i]); }); siega.sort((a, b) => a[0] - b[0]); }
    const a = J.pasada >= TAJO[1] ? -9 : J.tajo(J.pasada), F = J.fuerza(), fx = J.fx(), fz = J.fz(); let k = 0, n = 0; while (siega.length && siega[siega.length - 1][0] >= a) { const i = siega.pop()[1]; n++; if (Q.estado[i] !== Q.PLANTADA || !Q.tiron(i, F)) continue; const l = 0.35 + Math.random() * 0.7; Q.suelta(i, Q.x[i] + fx * l * 0.4 + fz * l, Q.z[i] + fz * l * 0.4 - fx * l); k++; }
    segadas += k; if (k) J.oye.siega(k, J.x + fx * Math.cos(a < -2 ? -1.1 : a) * J.lejos() * 0.7 - fz * Math.sin(a < -2 ? -1.1 : a) * J.lejos() * 0.7, J.z + fz * Math.cos(a < -2 ? -1.1 : a) * J.lejos() * 0.7 + fx * Math.sin(a < -2 ? -1.1 : a) * J.lejos() * 0.7); if (a < -2 && siega) { siega = null; if (segadas) { J.freno = 0.03; J.oye.arranca(segadas, J.x + fx * 1.3, J.z + fz * 1.3, true); } else if (n) J.oye.resiste(J.px, J.pz); return true; } return false;
  }

  /** El momento en que la pasada hace efecto. */
  function actua() {
    const id = J.def.id, fx = J.fx(), fz = J.fz(), r = Math.random; if (id === 'mano') J.toca(J.px, J.pz, 0.35); else if (id === 'guadana') J.toca(J.x + fx * J.lejos() * 0.6, J.z + fz * J.lejos() * 0.6, J.lejos() * 0.55); else if (id === 'rastrillo') J.toca(J.px, J.pz, 0.7);
    if (id === 'mano') {
      if (meta < 0 || Q.estado[meta] === Q.FUERA) { J.oye.golpe(id, 0); return; } const est = Q.estado[meta], suyo = Q.campo[meta], x = Q.x[meta], z = Q.z[meta], n = cuantas(meta), l = Q.masCercanas(x, z, Q.radio(n), est, n), F = J.fuerza(); let k = 0; for (const i of l) if (est === Q.SUELTA) { if (!gana(i)) break; k++; } else if (Q.tiron(i, F)) { gana(i); k++; }
      if (k) { J.puno = suyo; J.freno = 0.035; J.oye.arranca(k, x, z); } else if (l.length) J.oye.resiste(x, z); return;
    }
    if (id === 'guadana') { J.oye.golpe(id, 0); return; }
    if (id === 'rastrillo') { const an = 1.15 * E.val('rasAncho'), l = []; Q.cerca(J.x + fx * 1.7, J.z + fz * 1.7, 1.9 + an, Q.SUELTA, (i, d) => { const dx = Q.x[i] - J.x, dz = Q.z[i] - J.z, f = dx * fx + dz * fz, s = dx * -fz + dz * fx; if (f > -0.4 && f < J.def.lejos + 0.3 && Math.abs(s) < an) l.push([f, i, s]); }); l.sort((a, b) => a[0] - b[0]); let k = 0; for (const [f, i, s] of l) if (J.hueco() > 0) { if (gana(i, k < 60)) k++; } else if (f > 1.3) Q.suelta(i, J.x + fx * (0.8 + r() * 0.5) - fz * s * 0.4, J.z + fz * (0.8 + r() * 0.5) + fx * s * 0.4, 1); if (l.length && !J.hueco() && J.lleno <= 0) { J.lleno = 1.6; J.oye.lleno(); } J.oye.golpe(id, k); if (k) J.oye.arranca(k, J.px, J.pz); return; }
    if (id === 'petardos') { if (J.tiros.length >= 6) return; const c = Math.cos(J.cabeceo + 0.12), s = Math.sin(J.cabeceo + 0.12), v = 15; J.tiros.push({ x: J.x + fx * 0.7 - fz * 0.25, y: M.alto(J.x, J.z) + J.y + OJO - 0.25, z: J.z + fz * 0.7 + fx * 0.25, vx: fx * c * v, vy: s * v, vz: fz * c * v, t: 0 }); J.oye.golpe(id, 1); }
  }
  /** Arranca todo lo que haya a menos de R y lo desperdiga alrededor. */
  J.toca = () => {}; // lo pone sorpresas.js: avisa de cada golpe
  J.explota = function (x, z, R, F, suave) { if (!suave) J.toca(x, z, R); const l = []; let k = 0; Q.cerca(x, z, R, Q.PLANTADA, (i, d) => l.push([i, Math.sqrt(d)])); for (const [i, d] of l) if (Q.tiron(i, F)) { const a = Math.atan2(Q.z[i] - z, Q.x[i] - x) + (Math.random() - 0.5) * 0.8, e = d + R * (0.15 + Math.random() * 0.45); Q.suelta(i, x + Math.cos(a) * e, z + Math.sin(a) * e); k++; } if (!suave) H.estalla(x, M.alto(x, z), z, R); J.oye.estalla(k, x, z); if (k) J.oye.arranca(k, x, z, true); return k; };
  function tiros(dt) { for (let i = J.tiros.length - 1; i >= 0; i--) { const p = J.tiros[i]; p.t += dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y <= M.alto(p.x, p.z) + 0.08 || p.t > 4) { J.tiros.splice(i, 1); J.explota(p.x, p.z, 2.3 * E.val('petRadio'), 4 + E.premio('fuerza')); } } }

  function usa(dt) {
    const d = J.def, id = d.id; J.usando = I.usa; if (I.clic) pedido = 0.35; I.clic = false; pedido -= dt; apunta(); const puedeSeguir = id !== 'mano' || E.val('mantener') > 0;
    if (id === 'aspiradora') { if (!I.usa) return; debe += dt * 170 * E.val('aspFuerza'); let n = Math.floor(debe); if (n < 1) return; debe -= n; n = Math.min(n, 1200); const L = J.lejos(), fx = J.fx(), fz = J.fz(), l = []; Q.cerca(J.x + fx * L * 0.5, J.z + fz * L * 0.5, L * 0.6, Q.SUELTA, (i) => { const dx = Q.x[i] - J.x, dz = Q.z[i] - J.z, e = Math.hypot(dx, dz); if (e < L && (e < 0.9 || dx * fx + dz * fz > e * 0.86)) l.push([e, i]); }); if (l.length && !J.hueco()) { if (J.lleno <= 0) { J.lleno = 1.6; J.oye.lleno(); } return; } l.sort((a, b) => a[0] - b[0]); let k = 0; for (const [, i] of l) { if (k >= n || !gana(i, k < 6)) break; k++; } if (k) J.oye.arranca(k, J.px, J.pz); return; }
    if (id === 'cortacesped') { if (!I.usa) return; const x = J.x + J.fx() * 1.25, z = J.z + J.fz() * 1.25, R = radioCorte(), F = J.fuerza(), l = []; for (const e of [Q.PLANTADA, Q.SUELTA]) { Q.cerca(x, z, R, e, (i) => l.push(i)); Q.cerca(J.x, J.z, 0.55, e, (i) => l.push(i)); } let k = 0; debe += dt; const golpe = debe > 0.12; if (golpe) { debe = 0; J.toca(x, z, R); } for (const i of l) if (Q.estado[i] === Q.SUELTA) { if (J.hueco() > 0 && gana(i, k < 5)) k++; } else if (Q.estado[i] === Q.PLANTADA && golpe && Q.tiron(i, F)) { gana(i, k < 5); k++; } if (k) J.oye.arranca(k, x, z, J.hueco() < 1); return; }
    if ((!J.golpeando && I.usa && puedeSeguir) || (!J.golpeando && pedido > 0)) { J.golpeando = true; J.pasada = 0; hecho = false; segado = false; siega = null; J.puno = -1; J.turno = 1 - J.turno; meta = J.meta; pedido = 0; }
    const t = U.comun.uTira.value; t.z = 0; if (!J.golpeando) return; if (J.freno > 0) { const q = Math.min(J.freno, dt * 0.8); J.freno -= q; J.pasada += (dt - q) * d.cadencia * ritmo(); } else J.pasada += dt * d.cadencia * ritmo();
    if (id === 'mano' && meta >= 0 && !hecho && Q.estado[meta] === Q.PLANTADA) t.set(Q.x[meta], Q.z[meta], U.suave(0.24, d.momento, J.pasada), Q.radio(cuantas(meta)));
    if (id === 'guadana' && !segado && J.pasada >= TAJO[0]) segado = siegaya();
    if (!hecho && J.pasada >= d.momento) { hecho = true; actua(); t.z = 0; } if (J.pasada >= 1) J.golpeando = false;
  }
  /** Echa la mochila al embudo, en un chorro de un segundo más o menos. */
  function echa(dt) {
    const q = J.echa; if (!q) return; if (!J.carga.n || Math.hypot(q.x - J.x, q.z - J.z) > 6.2) { J.echa = null; return; }
    debeEcha += dt * Math.max(60, J.echaba || (J.echaba = J.carga.n / 1.1)); const n = Math.min(J.carga.n, Math.floor(debeEcha)); if (!n) return; debeEcha -= n; debeVuelo += Math.min(n, 3); const c = J.carga.por.findIndex(Boolean), y = M.alto(J.x, J.z) + J.y + 1.1, by = q.by; for (; debeVuelo >= 1; debeVuelo--) Q.vuela(J.x + J.fx() * 0.5 + (Math.random() - 0.5) * 0.5, y, J.z + J.fz() * 0.5 + (Math.random() - 0.5) * 0.5, q.bx + (Math.random() - 0.5) * 0.4, by, q.bz + (Math.random() - 0.5) * 0.4, 0.45, 1.5, c, 0.6);
    const g = E.vende(J.carga, n); q.pulso = 1; J.oye.echa(n, g, q); if (!J.carga.n) { J.echa = null; J.echaba = 0; }
  }
  /** Bala de recogedor al alcance: se puede echar a la mochila. */
  J.bala = () => { let m = null, md = 1.9; for (const b of C.balas) { const d = Math.hypot(b.x - J.x, b.z - J.z); if (d < md) { md = d; m = b; } } return m && J.hueco() > 0 ? m : null; };
  J.cogeBala = (b) => { let h = J.hueco(); for (let c = 0; c < b.carga.por.length && h > 0; c++) { const k = Math.min(h, b.carga.por[c]); b.carga.por[c] -= k; b.carga.n -= k; J.carga.por[c] += k; J.carga.n += k; h -= k; } if (!b.carga.n) C.quitaBala(b); };

  J.anda = function (dt) {
    J.giro += I.gx; J.cabeceo = U.lim(J.cabeceo + I.gy, -1.4, 1.2); J.lleno -= dt; const v = J.velocidad(), l = Math.max(1, Math.hypot(I.mx, I.mz)), fx = J.fx(), fz = J.fz(), k = 1 - Math.exp(-(J.y > 0 ? 4 : 12) * dt); vx += ((fx * I.mz - fz * I.mx) / l * v - vx) * k; vz += ((fz * I.mz + fx * I.mx) / l * v - vz) * k;
    const x0 = J.x, z0 = J.z, p = M.mueve(x0, z0, x0 + vx * dt, z0 + vz * dt); J.x = p[0]; J.z = p[1]; J.vel = dt > 0 ? Math.min(Math.hypot(vx, vz), Math.hypot(J.x - x0, J.z - z0) / dt + 0.1) : 0;
    if (J.y <= 0 && I.pulsa('saltar')) { vy = 4.7 * Math.sqrt(E.val('salto')); J.y = 0.001; } if (J.y > 0) { vy -= 13.5 * dt; J.y = Math.max(0, J.y + vy * dt); }
    usa(dt); tiros(dt); echa(dt); if (!J.echa) J.echaba = 0; U.comun.uJug.value.set(J.x, J.z, Math.max(0, 1 - J.y * 2));
  };
  /** De qué campo es la hierba de ese sitio: para el color de los trozos que saltan. */
  J.golpeC = (x, z) => { const q = M.campoEn(x, z, 3); return q ? q.i : 0; };
  J.ojo = OJO;
})();
