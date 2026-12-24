/* MAIN — monta el mundo, lleva la cámara y el bucle.
   index.html?prueba=1 no arranca el bucle: las pruebas usan K.paso(dt) y K.pinta() (tests/juego.js). */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, J = K.Jugador, I = K.Entrada, V = K.Rend, S = K.Sonido, UI = K.UI, R = K.Robots, prueba = /[?&]prueba=1/.test(location.search), cv = document.getElementById('mundo');
  let G, esc, cam, antes = 0, t = 0, paseo = 0, tiembla = 0, montado = false; K.jugando = false;

  function tam() { G.setPixelRatio(V.razon(innerWidth, innerHeight)); G.setSize(innerWidth, innerHeight, false); G.shadowMap.enabled = V.cal.sombra > 0; K.Escenario.calidad(V.cal); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 80 : 68; cam.updateProjectionMatrix(); }
  function monta() {
    try { G = new THREE.WebGLRenderer({ canvas: cv, antialias: !V.movil, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('jugar').textContent = 'Este equipo no puede mostrar 3D'; document.getElementById('consejo').textContent = 'Prueba a activar la aceleración de gráficos del navegador, o con otro navegador.'; return false; }
    V.elegida = UI.ajustes.calidad; V.conoce(G.getContext()); G.toneMapping = THREE.NeutralToneMapping; G.shadowMap.type = THREE.PCFSoftShadowMap; esc = new THREE.Scene(); esc.fog = new THREE.Fog(U.comun.uNiebla.value, U.comun.uLejos.value.x, U.comun.uLejos.value.y); cam = new THREE.PerspectiveCamera(68, 1, 0.06, 700); esc.add(cam);
    Q.monta(esc); K.Herramientas.monta(cam, esc); C.monta(esc); R.monta(esc); K.Escenario.monta(esc); K.Prado.monta(esc); I.monta(cv); UI.monta(tam); tam(); addEventListener('resize', tam); montado = true; return true;
  }

  const p3 = new THREE.Vector3(), en = (x, y, z) => { p3.set(x, y, z).project(cam); return [U.lim((p3.x + 1) / 2, 0.08, 0.92) * innerWidth, U.lim((1 - p3.y) / 2, 0.12, 0.85) * innerHeight]; }, numero = (s, x, z, cl, h = 0.8) => { const [a, b] = en(x, M.alto(x, z) + h, z); UI.numero(s, a, b, cl); };
  Object.assign(J.oye, {
    arranca: (n, x, z, suelta) => { S.mata(); if (J.def.id === 'mano' || suelta) numero((suelta ? '' : '+') + U.puntos(n) + (suelta ? (n === 1 ? ' suelta' : ' sueltas') : ''), x, z, suelta ? 'suelta' : ''); }, resiste: (x, z) => { S.resiste(); numero('¡Fuerte!', x, z, 'dura'); }, golpe: (id) => S.golpe(id), lleno: () => { S.lleno(); UI.di('¡Mochila llena!', 1.5); },
    echa: (n, g) => { UI.gana(g); S.moneda(); }, oro: (g, x, y, z) => { S.fiesta(); UI.gana(g); numero('¡Mata de oro! +' + U.monedas(g), x, z, 'oro', 1.3); }, estalla: () => { S.bum(); tiembla = 0.35; }, util: () => {},
  });
  Object.assign(E.oye, { compra: () => { S.compra(); K.Guardado.guarda(); }, campo: (q, nuevo) => { S.fiesta(); UI.di(`¡${q.nombre}, vacío!` + (nuevo ? `\n${E.PREMIOS[q.premio[0]](q.premio[1])}` + (q.llave === 1 ? ' y una llave' : '') : ''), 4.5); } });
  Object.assign(C.oye, { abre: (que, o) => { S.fiesta(); UI.di(que === 'puerta' ? `${o.nombre}, abierta` : 'Tubo destapado'); K.Guardado.guarda(); }, llave: () => { S.fiesta(); UI.di('¡Tienes una llave!'); }, cofre: (c) => { S.fiesta(); UI.gana(c.oro); numero('+' + U.monedas(c.oro), c.x, c.z, 'oro', 1.2); }, fuente: () => { S.fiesta(); UI.di(`Monedas dobles durante ${E.val('fuente')} segundos`); }, util: (h) => { S.fiesta(); UI.di(`${h.nombre}\n${h.dice}`); K.Guardado.guarda(); }, temporada: () => { S.fiesta(); UI.di(`Temporada nueva: cada mata vale ×${E.temporada}`, 5); K.Guardado.guarda(); } });
  Object.assign(R.oye, { repara: (r) => { S.fiesta(); UI.di(`¡${R.TIPOS[r.tipo].nombre} reparado!\n${R.TIPOS[r.tipo].dice}`); K.Guardado.guarda(); }, vende: (g, q) => { UI.gana(g); if (Math.hypot(q.x - J.x, q.z - J.z) < 30) { S.moneda(); numero('+' + U.monedas(g), q.x, q.z, 'oro', 2); } } });

  function camara(dt) {
    if (!K.jugando) { const a = t * 0.02 + 0.55; if (!montado || UI.empezado) return; const [x, z] = K.Escenario.RINCON, y = M.alto(x, z); cam.position.set(x + 0.6 + Math.sin(a) * 0.5, y + 2.1, z + 9.4); cam.lookAt(x + 0.6 + Math.sin(a) * 0.2, y + 2.9, z); return; }
    UI.empezado = true; const pie = Math.min(1.4, J.vel / 3.5); paseo += dt * 5.2 * pie; tiembla = Math.max(0, tiembla - dt); const k = tiembla * 0.12; cam.position.set(J.x + (Math.random() - 0.5) * k, M.alto(J.x, J.z) + J.ojo + J.y + (J.y > 0 ? 0 : Math.abs(Math.sin(paseo)) * 0.035 * Math.min(1, pie)) + (Math.random() - 0.5) * k, J.z); cam.rotation.set(J.cabeceo, J.giro, 0, 'YXZ');
  }
  function usa() { const c = C.cercana(J.x, J.z); if (c) { if (!c.usa()) S.niega(); return; } const b = J.bala(); if (b) { J.cogeBala(b); S.compra(); } }
  function paso(dt) {
    t += dt; U.comun.uT.value = t; if (K.jugando) {
      I.lee(dt); if (I.pulsa('pausa')) { if (UI.panel) UI.mejoras(false); else UI.pausa(); } if (I.pulsa('mejoras')) UI.mejoras(!UI.panel); if (UI.panel) { I.mx = I.mz = I.gx = I.gy = 0; I.usa = I.clic = false; }
      if (I.pulsa('mas')) J.cambia(1); if (I.pulsa('menos')) J.cambia(-1); for (const h of K.Herramientas.lista) if (I.pulsa('util' + h.tecla)) J.empuna(h.id); if (I.pulsa('usar')) usa();
      J.anda(dt); R.anda(dt); E.anda(dt); C.anda(dt); UI.anda(dt); K.Guardado.anda(dt);
    } else C.anda(dt);
    S.anda(dt, K.jugando && !UI.panel);
  }
  function pinta(dt) {
    J.fuera = !K.jugando; camara(dt); cam.updateMatrixWorld(); K.Herramientas.dibuja(J, dt, t); C.dibuja(cam); R.dibuja(cam, dt); K.Escenario.dibuja(cam); K.Prado.dibuja(cam, V.cal); Q.dibuja(cam, V.cal); if (K.jugando) UI.carteles(cam); G.render(esc, cam);
  }
  function bucle(ms) { requestAnimationFrame(bucle); const real = ms - antes, dt = U.lim(real / 1000, 0, 0.05); antes = ms; if (document.hidden || dt <= 0) return; paso(dt); pinta(dt); V.anota(real, tam); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !prueba) UI.pausa(); });
  addEventListener('pagehide', () => { if (!prueba && UI.empezado && !UI.borrando) K.Guardado.guarda(); });
  K.paso = paso; K.pinta = (dt = 1 / 60) => { pinta(dt); return G.info.render; }; K.ajusta = (c) => { V.elige(c); tam(); }; K.camara = () => cam; K.escena = () => esc;
  setTimeout(() => { const sigue = K.Guardado.carga(); if (!monta()) return; C.anda(0); pinta(0.016); K.listo = true; UI.listo(sigue); if (!prueba) requestAnimationFrame((ms) => { antes = ms; bucle(ms); }); }, 30);
})();
