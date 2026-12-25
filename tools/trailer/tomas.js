/* TOMAS — cada plano del tráiler y de los vídeos cortos, jugado de verdad dentro del juego.
   Lo carga captura.js en la página. Una toma es:
     dura        segundos
     hud         true si se ve el marcador
     prepara()   deja la partida como hace falta: herramientas, mejoras, campos ya segados
     anda(t,dt)  maneja al jugador (60 veces por segundo): I.mz, I.gx, I.usa, quiere.usar…
     camara(t)   opcional: cámara suelta, { de: [x, alto, z], a: [x, alto, z], fov }. Los altos son sobre el suelo
     robots      opcional: cuántas veces más rápido van los robots (a cámara rápida)
   Con `prisa` se adelanta la partida esos segundos antes de empezar a grabar. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco, Q = K.Matas, J = K.Jugador, I = K.Entrada, C = K.Cosas, R = K.Robots, S = K.Sonido, T = window.T = { lista: {}, sonidos: [] }, L = T.lista;
  const quiere = {}, suave = (a, b, t) => { const k = U.lim((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, mez = (a, b, k) => a + (b - a) * k;
  I.lee = () => {}; I.captura = () => {}; I.pulsa = (a) => { const v = quiere[a]; quiere[a] = false; return !!v; };

  /* -------------------------------------------------------------- ayudas */
  const pon = (x, z, giro, cabeceo) => { J.x = x; J.z = z; J.giro = giro; J.cabeceo = cabeceo; };
  const nivel = (o) => { for (const id in o) if (E.por[id]) E.nivel[id] = Math.min(o[id], E.por[id].tope); };
  const util = (id) => { E.tiene[id] = true; J.empuna(id); };
  const abre = () => { M.puertas.forEach((p) => { p.abierta = true; p.giro = 1; }); C.EMBUDOS.forEach((q) => { q.abierto = true; }); };
  /** Deja vendidas las matas del campo c que cumplan f(x, z). */
  const siega = (c, f = () => true) => { const q = M.campos[c]; let n = 0; for (let i = q.primera; i < q.primera + q.total; i++) if (Q.estado[i] === Q.PLANTADA && f(Q.x[i], Q.z[i])) { Q.coge(i); n++; } Q.vende(c, n); E.ganadas += n; };
  const blandas = () => { for (const q of M.campos) q.dura = 1; }; // como con la fuerza ya mejorada
  const mira = (dt, giro, cabeceo, k = 5) => { const a = Math.atan2(Math.sin(giro - J.giro), Math.cos(giro - J.giro)); I.gx = a * Math.min(1, dt * k); I.gy = (cabeceo - J.cabeceo) * Math.min(1, dt * k); };
  const bolsa = (n, c) => { J.carga.n = n; J.carga.por[c] = n; M.campos[c].llevan = (M.campos[c].llevan || 0) + n; };

  /* --------------------------------------------------------------- tomas */
  // el principio: dos manos y la primera mata
  L.manos = { dura: 7, hud: true, prepara() { pon(0.6, 34.1, 0, -0.62); }, anda(t, dt) {
    mira(dt, t < 4 ? 0.05 : 0.25, t < 0.8 ? -0.4 : -0.66, 3); const golpe = t > 0.9 && (t - 0.9) % 0.85 < 0.03; I.usa = I.clic = golpe; I.mx = t > 2 ? -0.13 : 0; } };
  // manos ya rápidas: matas a puñados
  L.punados = { dura: 5, hud: true, prepara() { abre(); nivel({ mantener: 1, cosecha: 5, rapidez: 14, mochila: 7, suerte: 9 }); E.monedas = 340; pon(41, 21.6, 0, -0.62); }, anda(t, dt) { I.usa = true; I.mz = 0.22; mira(dt, Math.sin(t * 1.3) * 0.35, -0.6, 4); } };
  // la mochila entera al tubo
  L.vender = { dura: 4, hud: true, prepara() { abre(); nivel({ mochila: 6, valor: 4 }); bolsa(150, 1); E.monedas = 1260; pon(58.2, -2.6, Math.PI - 0.33, 0.1); }, anda(t) { if (t > 0.5 && !this.ya) { this.ya = quiere.usar = true; } } };
  L.guadana = { dura: 5, hud: true, prepara() { abre(); blandas(); nivel({ guaAncho: 6, guaRapidez: 7, mochila: 7 }); E.monedas = 5200; util('guadana'); siega(3, (x, z) => z < -9); pon(76, 19.6, 0, -0.42); }, anda(t, dt) { I.usa = true; I.mz = 0.5; mira(dt, Math.sin(t) * 0.18, -0.42, 4); } };
  L.rastrillo = { dura: 5, hud: true, prepara() { abre(); blandas(); nivel({ rasAncho: 7, rasRapidez: 6, mochila: 11 }); E.monedas = 21000; const q = M.campos[3]; const l = []; Q.cerca(76, 6, 9, Q.PLANTADA, (i) => l.push(i)); for (const i of l) Q.suelta(i, Q.x[i] + (Math.random() - 0.5), Q.z[i] + (Math.random() - 0.5), 0); util('rastrillo'); siega(3, (x, z) => z < -5); pon(76, 14, 0, -0.45); }, anda(t, dt) { I.usa = true; I.mz = 0.45; mira(dt, Math.sin(t * 0.9) * 0.2, -0.45, 4); } };
  L.tragahojas = { dura: 5, hud: true, prepara() { abre(); blandas(); nivel({ aspFuerza: 10, aspLejos: 8, mochila: 13 }); E.monedas = 88000; const l = []; Q.cerca(-12, -84, 12, Q.PLANTADA, (i) => l.push(i)); for (const i of l) Q.suelta(i, Q.x[i] + (Math.random() - 0.5) * 1.2, Q.z[i] + (Math.random() - 0.5) * 1.2, 0); util('aspiradora'); siega(6, (x, z) => z < -98); pon(-12, -73, 0, -0.34); }, anda(t, dt) { I.usa = t > 0.35; I.mz = 0.55; mira(dt, Math.sin(t * 1.5) * 0.4, -0.34, 5); } };
  L.petardos = { dura: 6, hud: true, prepara() { abre(); blandas(); nivel({ petRadio: 5, petRapidez: 7, mochila: 10 }); E.monedas = 164000; util('petardos'); pon(92, -66.5, 0, 0.05); }, anda(t, dt) { I.usa = t > 0.5; mira(dt, Math.sin(t * 1.15) * 0.42, 0.05 - 0.04 * Math.sin(t * 2.1), 5); } };
  L.cortacesped = { dura: 8, hud: true, prepara() { abre(); blandas(); nivel({ corAncho: 10, corVel: 8, correr: 6, mochila: 16 }); E.monedas = 1840000; util('cortacesped'); siega(11, (x, z) => x > 124 && x < 132.6); pon(134.6, -148.2, 0, -0.3); }, anda(t, dt) { I.usa = true; I.mz = 1; mira(dt, Math.sin(t * 0.5) * 0.03, -0.3 + 0.06 * suave(2, 6, t), 3); } };
  // el cortacésped visto de cerca, en pasada recta: para el vídeo que se repite
  L.pasada = { dura: 14, hud: false, prepara() { L.cortacesped.prepara(); J.cabeceo = -0.42; }, anda(t, dt) { I.usa = true; I.mz = 0.85; mira(dt, 0, -0.42, 3); } };
  L.puerta = { dura: 4.5, hud: false, prepara() { M.campos[2].llave = 2; pon(-15.8, -16.9, 0.05, 0.02); }, anda(t, dt) { if (t > 0.6 && !this.ya) { this.ya = quiere.usar = true; } I.mz = suave(1.3, 2.2, t) * 0.75; mira(dt, 0, 0.0, 2); } };

  // los robots, a la altura de sus ojos
  const repara = (region, precio = 1e12) => R.lista.forEach((r) => { if (r.region.id === region && r.precio < precio) { r.bien = true; r.bienVe = 1; E.tiene[r.tipo] = true; } });
  const grupo = () => R.lista.filter((r) => r.bien && r.tipo !== 'cargador' && r.region.id === 'huerto'), sigue = { x: 0, z: 0, ya: false };
  L.robots = { dura: 6, hud: false, robots: 1, prisa: 12, prepara() { abre(); blandas(); nivel({ segRapidez: 8, segMatas: 6, segFuerza: 5, recRapidez: 9, recBala: 1, carRapidez: 5, carBalas: 3 }); repara('huerto'); R.lista.forEach((r, i) => { if (r.bien) { r.x = 45.5 + (i % 3) * 2.4; r.z = 10 + (i % 3) * 3.5; } }); siega(1, (x) => x > 44.5); pon(80, 26, 0, 0); },
    // la cámara va con ellos, desde el lado ya segado
    camara() { const g = grupo(), x = g.reduce((a, r) => a + r.x, 0) / g.length, z = g.reduce((a, r) => a + r.z, 0) / g.length, k = sigue.ya ? 0.03 : 1; sigue.x += (x - sigue.x) * k; sigue.z += (z - sigue.z) * k; sigue.ya = true; return { de: [sigue.x + 3.4, 1.25, sigue.z + 2.6], a: [sigue.x - 0.4, 0.55, sigue.z], fov: 58 }; } };
  // un campo entero vaciándose a cámara rápida
  L.vacian = { dura: 8, hud: false, robots: 30, prepara() { abre(); blandas(); nivel({ segRapidez: 15, segMatas: 20, segFuerza: 7, recRapidez: 15, recBala: 5, carRapidez: 15, carBalas: 5 }); repara('huerto'); siega(1); siega(2); R.lista.forEach((r, i) => { if (r.bien) { r.x = 68 + (i % 3) * 5; r.z = 12; } }); pon(80, 26, 0, 0); },
    camara(t) { return { de: [mez(79, 74, t / 8), mez(13, 17, t / 8), 31], a: [75, 0, 1], fov: 58 }; } };

  // paisaje: cuánto césped hay
  L.revela = { dura: 5, hud: false, prepara() { abre(); pon(108, -148, 0, 0); }, camara(t) { const k = suave(0.3, 4.9, t); return { de: [108 + 6 * k, mez(0.75, 24, k * k), -147 + 9 * k], a: [114, mez(0.95, -3, k), mez(-165, -205, k)], fov: 62 }; } };
  L.vuelo = { dura: 8, hud: false, prepara() { abre(); pon(92, -70, 0, 0); }, camara(t) { const z = -72 - t * 9; return { de: [100 + t * 3.2, 2.1 + 0.25 * Math.sin(t * 1.1), z], a: [118 + t * 3.2, 2.3, z - 40], fov: 66 }; } };
  L.brisa = { dura: 8, hud: false, prepara() { abre(); pon(76, -6, 0, 0); }, camara(t) { return { de: [70 + t * 0.5, 0.62, 12], a: [76 + t * 0.5, 1.35, -14], fov: 52 }; } };
  // la pradera, medio segada: lo hecho y lo que falta
  L.frontera = { dura: 7, hud: false, prepara() { abre(); siega(11, (x, z) => z > -190 + 5 * Math.sin(x * 0.12) && x > 90); pon(136, -148, 0, 0); }, camara(t) { return { de: [112 + t * 3, 15, -152], a: [128 + t * 2, 0, -196], fov: 60 }; } };

  /* -------------------------------------------------------------- grabar */
  for (const n of Object.keys(S)) if (typeof S[n] === 'function' && !/^(arranca|prepara|anda|pon.*)$/.test(n)) S[n] = (...a) => { T.sonidos.push([T.t, n, a]); };
  S.arranca = () => {}; S.anda = () => { const e = [J.def.id, J.usando ? 1 : 0], u = T.ultimo; if (!u || u[0] !== e[0] || u[1] !== e[1]) { T.ultimo = e; T.sonidos.push([T.t, '', e]); } };
  let toma, fijo = 0;
  T.t = 0;
  T.empieza = function (id) {
    toma = L[id]; if (!toma) throw new Error('No hay toma ' + id); document.getElementById('jugar').click(); toma.prepara();
    for (let i = 0; i < 90; i++) { E.anda(1 / 60); C.anda(1 / 60); K.UI.anda(1 / 60); } if (toma.prisa) for (let i = 0; i < toma.prisa * 60; i++) { R.anda(1 / 60); U.comun.uT.value = i / 60; }
    K.Guardado.anda = () => {}; if (K.Logros) K.Logros.oye = () => {}; // sin guardar y sin tarjetas de logros
    for (let i = 0; i < 40; i++) { K.escena().visible = i > 38; coloca(0); K.pinta(1 / 60); } K.jugando = true; // siembra el prado y monta los trozos sin gastar en dibujarlos
    T.sonidos.length = 0; T.ultimo = null; return toma.dura;
  };
  function coloca(t) {
    const c = toma.camara && toma.camara(t); if (!c) return; K.jugando = false; const k = K.camara(), alto = (p) => M.alto(p[0], p[2]) + p[1]; if (!fijo) fijo = M.alto(c.de[0], c.de[2]);
    k.fov = innerWidth < innerHeight ? c.fov * 1.25 : c.fov; k.updateProjectionMatrix(); k.position.set(c.de[0], Math.max(alto(c.de), fijo + c.de[1]), c.de[2]); k.lookAt(c.a[0], fijo + c.a[1], c.a[2]);
  }
  /** Avanza dt segundos, en pasos de 1/60, y dibuja. Devuelve la imagen. */
  T.fotograma = function (dt, calidad) {
    const n = Math.max(1, Math.round(dt * 60)); K.jugando = true; for (let i = 0; i < n; i++) { if (toma.anda) toma.anda(T.t, 1 / 60); K.paso(1 / 60); I.clic = I.clic && I.usa; for (let j = 1; j < (toma.robots || 1); j++) R.anda(1 / 60); T.t += 1 / 60; }
    K.UI.empezado = true; coloca(T.t); K.pinta(dt); K.jugando = true; return document.getElementById('mundo').toDataURL('image/jpeg', calidad);
  };
  /** Las animaciones del marcador van con el reloj de la toma, no con el del navegador. */
  T.anima = function (dt) { for (const a of document.getAnimations()) { if (a.playState === 'running') { a.pause(); a.currentTime = 0; } else if (a.playState === 'paused') { const fin = a.effect.getComputedTiming().endTime; if (a.currentTime + dt * 1000 >= fin) a.finish(); else a.currentTime += dt * 1000; } } };
})();
