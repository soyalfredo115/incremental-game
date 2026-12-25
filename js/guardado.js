/* GUARDADO — la partida en este navegador. Formato v4 en `cesped_partida2`: un bit por mata plantada,
   la posición de las sueltas y lo que lleva cada uno. Las de v2 (86.900 matas) se pasan al mapa grande; las de v3 guardaban las sueltas en centímetros. Lo vendido de un campo es lo que falta. */
'use strict';
(function () {
  const M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, J = K.Jugador, R = K.Robots, G = K.Guardado = {}, CLAVE = 'cesped_partida2'; let reloj = 0;
  const aTexto = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }, deTexto = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const carga = (c) => [c.n, ...c.por], deCarga = (a) => ({ n: a[0], por: M.campos.map((q, i) => a[i + 1] || 0) }), dec = (v) => Math.round(v * 100) / 100;
  /** Las partidas del mapa pequeño: cada campo queda segado por donde estaba segado, y todo lo comprado se conserva. */
  const V2 = [[20, 10], [40, 30], [50, 40], [70, 50], [60, 50], [100, 60], [110, 100], [100, 50], [100, 70], [40, 100], [200, 50], [200, 170]];
  function deV2(d) {
    const viejo = deTexto(d.plantadas), b = new Uint8Array(M.total + 7 >> 3); let p = 0; const nada = [0, ...M.campos.map(() => 0)];
    M.campos.forEach((q, c) => { const v = V2[c]; for (let k = 0; k < q.total; k++) { let si = true; if (v) { const i = p + Math.floor(Math.floor(k / q.nx) * v[1] / q.nz) * v[0] + Math.floor((k % q.nx) * v[0] / q.nx); si = viejo[i >> 3] >> (i & 7) & 1; } if (si) { const i = q.primera + k; b[i >> 3] |= 1 << (i & 7); } } if (v) p += v[0] * v[1]; });
    return Object.assign(d, { plantadas: aTexto(b), sueltas: aTexto(new Uint8Array(b.length)), sitios: '', monedas: d.monedas * 4, carga: nada, balas: [], robots: d.robots.map((r) => [r[0], r[1], r[2], nada, []]) });
  }
  /** ya: el juego se está cerrando y hay que esperar a que quede escrito. */
  G.guarda = function (ya = false) {
    reloj = 0; const { b, f, s } = Q.lee(), d = { v: 4, total: M.total, monedas: E.monedas, semillas: E.semillas, raiz: E.raiz, cuenta: E.cuenta, ganadas: E.ganadas, nivel: E.nivel, temporada: E.temporada, fuente: E.fuente, tiene: E.tiene, lleva: J.def.id, x: dec(J.x), z: dec(J.z), giro: dec(J.giro), carga: carga(J.carga), plantadas: aTexto(b), sueltas: aTexto(f), sitios: aTexto(s),
      campos: M.campos.map((q) => [q.hecho ? 1 : 0, q.premiado ? 1 : 0, q.llave]), puertas: M.puertas.map((p) => (p.abierta ? 1 : 0)), embudos: C.EMBUDOS.map((q) => (q.abierto ? 1 : 0)), cofres: C.COFRES.map((c) => (c.abierto ? 1 : 0)), fuentes: C.FUENTES.map((f) => Math.round(f.espera)),
      balas: C.balas.map((q) => [dec(q.x), dec(q.z), carga(q.carga)]), robots: R.lista.map((r) => [r.bien ? 1 : 0, dec(r.x), dec(r.z), carga(r.carga), (r.balas || []).map((q) => carga(q.carga))]) };
    const bien = K.Plat.escribe(CLAVE, JSON.stringify(d), ya); if (bien) K.Plat.evento('guardado'); return bien;
  };
  G.carga = function () {
    let d = null; try { d = JSON.parse(K.Plat.lee(CLAVE)); } catch (e) { /* no hay o está rota: se empieza de nuevo */ } if (!d || !(d.v >= 2 && d.v <= 4)) return false; const v3 = d.v < 4; if (d.v === 2) d = deV2(d);
    let b = deTexto(d.plantadas), f = deTexto(d.sueltas); if (b.length < M.total + 7 >> 3) { const n = new Uint8Array(M.total + 7 >> 3).fill(255), h = d.total || 1012704; n.set(b); if (h & 7) n[h >> 3] |= 255 << (h & 7) & 255; const s = new Uint8Array(n.length); s.set(f); b = n; f = s; } // el mapa ha crecido: los campos nuevos están enteros
    Q.pone(b, f, deTexto(d.sitios), v3); E.semillas = d.semillas || 0; Object.assign(E.raiz, d.raiz); Object.assign(E.cuenta, d.cuenta); Object.assign(E, { monedas: d.monedas, ganadas: d.ganadas, temporada: d.temporada, fuente: d.fuente }); Object.assign(E.nivel, d.nivel); Object.assign(E.tiene, d.tiene); E.pide();
    M.campos.forEach((q, i) => { const c = d.campos[i] || [0, 0, 0]; q.hecho = !!c[0]; q.premiado = !!c[1]; q.llave = c[2]; }); M.puertas.forEach((p, i) => { p.abierta = !!d.puertas[i]; p.giro = p.abierta ? 1 : 0; }); C.EMBUDOS.forEach((q, i) => { q.abierto = !!d.embudos[i]; }); C.COFRES.forEach((c, i) => { c.abierto = !!d.cofres[i]; }); C.FUENTES.forEach((f, i) => { f.espera = d.fuentes[i] || 0; });
    J.carga = deCarga(d.carga); for (const [x, z, c] of d.balas) C.balas.push({ x, z, carga: deCarga(c), t: -9, giro: x }); d.robots.forEach((a, i) => { const r = R.lista[i]; r.bien = !!a[0]; r.x = a[1]; r.z = a[2]; r.carga = deCarga(a[3]); if (a[4].length) r.balas = a[4].map((c) => ({ x: 0, z: 0, carga: deCarga(c), t: -9, giro: 0 })); });
    // lo que falta del campo y no lo lleva nadie está vendido
    const llevan = M.campos.map(() => 0), suma = (c) => c.por.forEach((n, i) => { llevan[i] += n; }); suma(J.carga); for (const b of C.balas) suma(b.carga); for (const r of R.lista) { suma(r.carga); for (const b of r.balas || []) suma(b.carga); } M.campos.forEach((q, i) => { q.vendidas = (q.llevan || 0) - llevan[i]; q.llevan = llevan[i]; if (!q.hecho && q.vendidas >= q.total) { q.hecho = q.premiado = true; if (M.puertas.some((p) => p.llave === i && !p.abierta)) q.llave = 1; } });
    Object.assign(J, { x: d.x, z: d.z, giro: d.giro }); J.empuna(d.lleva); return true;
  };
  G.borra = () => K.Plat.borra(CLAVE);
  G.anda = (dt) => { reloj += dt; if (reloj > 15) G.guarda(); };
})();
