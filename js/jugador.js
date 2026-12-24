/* JUGADOR — andar, conducir, dar pasadas con lo que se lleve, y comprar.
   Precios de mejora: BASE × SUBE^nivel. Valen para todas las herramientas y se conservan. */
'use strict';
(function () {
  const U = K.U, C = K.Campo, I = K.Entrada, H = K.Herramientas, J = K.Jugador = { x: 0, z: 44, giro: 0, cabeceo: -0.5, vel: 0, carga: 0, vira: 0, visto: 1, tiene: 1, lleva: 0, alcance: 0, ritmo: 0, px: 0, pz: 43, pasada: 0, golpeando: false, usando: false, turno: 0, fuera: false, zona: null, def: H.lista[0] };
  J.MEJORAS = { alcance: { nombre: 'Alcance', base: 400, sube: 2, tope: 12, cada: 0.06 }, ritmo: { nombre: 'Ritmo', base: 600, sube: 2, tope: 12, cada: 0.06 } };
  J.oye = { golpe() {}, compra() {}, fuera() {} };
  let vx = 0, vz = 0, ang = 0, cortado = false, debe = 0, reloj = 0, ax = 0, az = 0;
  J.fx = () => -Math.sin(J.giro); J.fz = () => -Math.cos(J.giro);
  const mas = (m) => 1 + J.MEJORAS[m].cada * J[m];
  J.radio = () => J.def.radio * mas('alcance'); J.velocidad = () => J.def.vel * (J.def.tipo === 'vehiculo' ? mas('ritmo') : 1 + (mas('ritmo') - 1) * 0.4);

  /* ------------------------------------------------------------- comprar */
  J.siguiente = () => H.lista[J.tiene] || null;
  J.precio = (q) => { if (q === 'herramienta') { const s = J.siguiente(); return s ? s.precio : Infinity; } const m = J.MEJORAS[q]; return J[q] >= m.tope ? Infinity : Math.round(m.base * Math.pow(m.sube, J[q]) / 100) * 100; };
  J.compra = function (q) { const p = J.precio(q); if (C.banco < p) return false; C.banco -= p; if (q === 'herramienta') { J.tiene++; J.empuna(J.tiene - 1); } else J[q]++; J.oye.compra(q); return true; };
  J.empuna = (i) => { J.lleva = U.lim(i, 0, J.tiene - 1); J.def = H.lista[J.lleva]; J.golpeando = J.usando = false; J.pasada = 0; vx = vz = 0; J.vel = 0; J.visto = mas('alcance'); };
  J.cambia = (d) => J.empuna((J.lleva + d + J.tiene) % J.tiene);

  /* ---------------------------------------------------------------- andar */
  function apunta() { // dónde mira, a la distancia a la que llega el brazo
    const d = J.def, ojo = d.ojo, lej = d.lejos * (1 + (mas('alcance') - 1) * 0.5), mira = J.cabeceo < -0.05 ? ojo / Math.tan(-J.cabeceo) : 99, q = d.arco ? lej : U.lim(mira, 0.55, lej); J.px = J.x + J.fx() * q; J.pz = J.z + J.fz() * q; return q;
  }
  const suelta = (n, x, z, k, vx, vy, vz) => { const q = C.zonaEn(x, z); if (n && q) K.Efectos.recortes(k, x, U.loma(x, z) + 0.3, z, vx, vy, vz, q, 1); };

  function aPie(dt) {
    const v = J.velocidad(), l = Math.max(1, Math.hypot(I.mx, I.mz)), fx = J.fx(), fz = J.fz(), k = 1 - Math.exp(-11 * dt); vx += ((fx * I.mz - fz * I.mx) / l * v - vx) * k; vz += ((fz * I.mz + fx * I.mx) / l * v - vz) * k;
    const [x, z] = C.resbala(J.x, J.z, J.x + vx * dt, J.z + vz * dt); J.x = x; J.z = z; J.vel = Math.hypot(vx, vz); const q = apunta(), d = J.def, r = J.radio(); let n = 0; J.usando = I.usa;
    if (d.tipo === 'disco') { // la cabeza va y viene un poco sola
      reloj += dt; const a = J.giro + Math.sin(reloj * 5 * mas('ritmo')) * (I.usa ? 0.55 : 0), hx = J.x - Math.sin(a) * q, hz = J.z - Math.cos(a) * q; J.px = hx; J.pz = hz;
      if (I.usa) { if (cortado) n = C.corta(ax, az, hx, hz, r); cortado = true; ax = hx; az = hz; if (n) { debe += 210 * dt; const m = Math.floor(debe); debe -= m; suelta(n, hx, hz, m, -fz * 2.2, 2.6, fx * 2.2); } } else cortado = false;
      return n / Math.max(1, C.DENSIDAD * r * 2 * 3 * dt);
    }
    if (!J.golpeando && I.usa) { J.golpeando = true; J.pasada = 0; cortado = false; J.turno = 1 - J.turno; }
    if (!J.golpeando) return 0; const antes = J.pasada; J.pasada += dt * d.cadencia * mas('ritmo'); const f = J.pasada;
    if (d.arco) { // la hoja barre y va cortando a su paso
      const en = (t) => { const a = J.giro + U.mez(-d.arco, d.arco, U.lim((t - 0.22) / 0.4, 0, 1)); return [J.x - Math.sin(a) * q, J.z - Math.cos(a) * q]; }; [J.px, J.pz] = en(f);
      if (f > 0.22 && antes < 0.62) { if (!cortado) { cortado = true; J.golpeado = 0; [ax, az] = en(0.22); J.oye.golpe(d.id, 0, J.px, J.pz); } const a0 = Math.max(antes, 0.22), a1 = Math.min(f, 0.62), pasos = Math.max(1, Math.ceil((a1 - a0) / 0.05)); for (let i = 1; i <= pasos; i++) { const [hx, hz] = en(U.mez(a0, a1, i / pasos)), m = C.corta(ax, az, hx, hz, r); n += m; ax = hx; az = hz; if (m) suelta(m, hx, hz, 5, fz * 1.6 + fx, 2.2, -fx * 1.6 + fz); } J.golpeado += n; if (f >= 0.62) J.oye.golpe('', J.golpeado, J.x + fx * q, J.z + fz * q); }
    } else if (f >= 0.42 && !cortado) { cortado = true; n = C.corta(J.px, J.pz, J.px + fx * 0.02, J.pz + fz * 0.02, r); J.oye.golpe(d.id, n, J.px, J.pz); suelta(n, J.px, J.pz, d.id === 'mano' ? 12 : 20, -fx * 0.8, 2.6, -fz * 0.8); }
    if (f >= 1) { J.golpeando = false; J.pasada = 0; } return n ? 1 : 0;
  }

  function conduce(dt) {
    const v = J.velocidad(), g = J.giro; J.giro -= I.mx * 2.2 * dt; J.vira = U.sigue(J.vira, I.mx * -1.6 + I.gx / Math.max(dt, 0.001) * 0.4, 8, dt); J.vel = U.hacia(J.vel, (I.mz > 0 ? I.mz : I.mz * 0.6) * v * (1 - 0.16 * J.carga), 14 * dt); if (g !== J.giro) J.golpeando = false;
    const x0 = J.x, z0 = J.z, fx = J.fx(), fz = J.fz(), r = J.radio(), s = J.visto; [J.x, J.z] = C.resbala(x0, z0, x0 + fx * J.vel * dt, z0 + fz * J.vel * dt); J.px = J.x; J.pz = J.z; const n = C.corta(x0, z0, J.x, J.z, r), carga = n / Math.max(1, C.DENSIDAD * r * 2 * v * dt);
    if (n) { debe = Math.min(debe + J.carga * 330 * dt, 14); const k = Math.floor(debe), q = C.zonaEn(J.x, J.z); debe -= k; const f = Math.sqrt(s), rx = -fz, rz = fx; if (k && q) K.Efectos.recortes(k, J.x + rx * r * 1.1, U.loma(J.x, J.z) + 0.42 * s, J.z + rz * r * 1.1, (rx * 2 + fx * 1.6) * f, 2.9 * f, (rz * 2 + fz * 1.6) * f, q, s); }
    return carga;
  }

  J.anda = function (dt) {
    J.giro += I.gx; J.cabeceo = U.lim(J.cabeceo + I.gy, -1.35, 0.5); J.visto = U.sigue(J.visto, mas('alcance'), 10, dt); const c = J.def.tipo === 'vehiculo' ? conduce(dt) : aPie(dt); J.carga = U.sigue(J.carga, U.lim(c, 0, 1), 12, dt); if (c >= 1 && J.golpeando) J.carga = 0.8; J.zona = C.zonaEn(J.px, J.pz);
    U.comun.uPod.value.set(J.x, J.z, J.def.tipo === 'vehiculo' ? J.radio() : 0.3, J.giro); U.comun.uMira.value.set(J.px, J.pz, J.def.tipo === 'golpe' && !J.def.arco ? J.radio() : 0);
  };
})();
