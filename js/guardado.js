/* GUARDADO — la partida en este navegador. Formato v2 en `cesped_partida2`: un bit por mata plantada,
   la posición de las sueltas y lo que lleva cada uno. Lo vendido de un campo es lo que falta. */
'use strict';
(function () {
  const M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, J = K.Jugador, R = K.Robots, G = K.Guardado = {}, CLAVE = 'cesped_partida2'; let reloj = 0;
  const aTexto = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }, deTexto = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const carga = (c) => [c.n, ...c.por], deCarga = (a) => ({ n: a[0], por: a.slice(1) }), dec = (v) => Math.round(v * 100) / 100;
  G.guarda = function () {
    reloj = 0; const { b, s } = Q.lee(), d = { v: 2, monedas: E.monedas, ganadas: E.ganadas, nivel: E.nivel, temporada: E.temporada, fuente: E.fuente, tiene: E.tiene, lleva: J.def.id, x: dec(J.x), z: dec(J.z), giro: dec(J.giro), carga: carga(J.carga), plantadas: aTexto(b), sueltas: aTexto(s),
      campos: M.campos.map((q) => [q.hecho ? 1 : 0, q.premiado ? 1 : 0, q.llave]), puertas: M.puertas.map((p) => (p.abierta ? 1 : 0)), embudos: C.EMBUDOS.map((q) => (q.abierto ? 1 : 0)), cofres: C.COFRES.map((c) => (c.abierto ? 1 : 0)), fuentes: C.FUENTES.map((f) => Math.round(f.espera)),
      balas: C.balas.map((q) => [dec(q.x), dec(q.z), carga(q.carga)]), robots: R.lista.map((r) => [r.bien ? 1 : 0, dec(r.x), dec(r.z), carga(r.carga), (r.balas || []).map((q) => carga(q.carga))]) };
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; } catch (e) { return false; }
  };
  G.carga = function () {
    let d = null; try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* no hay o está rota: se empieza de nuevo */ } if (!d || d.v !== 2) return false;
    Q.pone(deTexto(d.plantadas), deTexto(d.sueltas)); Object.assign(E, { monedas: d.monedas, ganadas: d.ganadas, temporada: d.temporada, fuente: d.fuente }); Object.assign(E.nivel, d.nivel); Object.assign(E.tiene, d.tiene);
    M.campos.forEach((q, i) => { q.hecho = !!d.campos[i][0]; q.premiado = !!d.campos[i][1]; q.llave = d.campos[i][2]; }); M.puertas.forEach((p, i) => { p.abierta = !!d.puertas[i]; p.giro = p.abierta ? 1 : 0; }); C.EMBUDOS.forEach((q, i) => { q.abierto = !!d.embudos[i]; }); C.COFRES.forEach((c, i) => { c.abierto = !!d.cofres[i]; }); C.FUENTES.forEach((f, i) => { f.espera = d.fuentes[i]; });
    J.carga = deCarga(d.carga); for (const [x, z, c] of d.balas) C.balas.push({ x, z, carga: deCarga(c), t: -9, giro: x }); d.robots.forEach((a, i) => { const r = R.lista[i]; r.bien = !!a[0]; r.x = a[1]; r.z = a[2]; r.carga = deCarga(a[3]); if (a[4].length) r.balas = a[4].map((c) => ({ x: 0, z: 0, carga: deCarga(c), t: -9, giro: 0 })); });
    // lo que falta del campo y no lo lleva nadie está vendido
    const llevan = M.campos.map(() => 0), suma = (c) => c.por.forEach((n, i) => { llevan[i] += n; }); suma(J.carga); for (const b of C.balas) suma(b.carga); for (const r of R.lista) { suma(r.carga); for (const b of r.balas || []) suma(b.carga); } M.campos.forEach((q, i) => { q.vendidas = (q.llevan || 0) - llevan[i]; q.llevan = llevan[i]; });
    Object.assign(J, { x: d.x, z: d.z, giro: d.giro }); J.empuna(d.lleva); return true;
  };
  G.borra = () => { try { localStorage.removeItem(CLAVE); } catch (e) { /* no había */ } };
  G.anda = (dt) => { reloj += dt; if (reloj > 15) G.guarda(); };
})();
