/* MAIN — monta el mundo, lleva la cámara y el bucle.
   index.html?prueba=1 no arranca el bucle: las pruebas usan K.paso(dt) y K.pinta() (tests/juego.js). */
'use strict';
(function () {
  const U = K.U, C = K.Campo, J = K.Jugador, I = K.Entrada, V = K.Rend, S = K.Sonido, UI = K.UI, prueba = /[?&]prueba=1/.test(location.search), cv = document.getElementById('mundo');
  let R, esc, cam, antes = 0, t = 0, detras = 0, lejos = false, mira = 0, ojo = 1.2, atras = 0, paseo = 0; K.jugando = false;

  function tam() { R.setPixelRatio(V.razon(innerWidth, innerHeight)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 78 : 64; cam.updateProjectionMatrix(); }
  function monta() {
    try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !V.movil, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('jugar').textContent = 'Este equipo no puede mostrar 3D'; document.getElementById('consejo').textContent = 'Prueba a activar la aceleración de gráficos del navegador, o con otro navegador.'; return false; }
    V.elegida = UI.ajustes.calidad; V.conoce(R.getContext()); R.toneMapping = THREE.NoToneMapping; esc = new THREE.Scene(); esc.fog = new THREE.Fog(U.comun.uNiebla.value, U.comun.uLejos.value.x, U.comun.uLejos.value.y); cam = new THREE.PerspectiveCamera(64, 1, 0.05, 600);
    esc.add(new THREE.HemisphereLight(0xeaf4ff, 0x9ab070, 2.0)); const sol = new THREE.DirectionalLight(0xfff0d0, 2.0); sol.position.copy(U.comun.uSol.value); esc.add(sol);
    K.Hierba.monta(esc); K.Escenario.monta(esc); K.Efectos.monta(esc); K.Vehiculos.monta(esc); esc.add(cam); K.Herramientas.monta(cam); I.monta(cv); UI.monta(tam); tam(); addEventListener('resize', tam); return true;
  }
  C.oye = {
    corta: (n) => S.corta(n), acaba: (z) => { S.fiesta(); UI.di(`¡${z.nombre}, terminado!\nPulsa R para que vuelva a crecer`); },
    abre: (z) => { S.fiesta(); K.Escenario.abre(z); UI.di(`Zona abierta: ${z.nombre}`); K.Guardado.guarda(); },
  };

  const enPantalla = new THREE.Vector3();
  J.oye = {
    golpe: (id, n, x, z) => { S.golpe(id); if (!n) return; enPantalla.set(x, U.loma(x, z) + 0.55, z).project(cam); UI.numero(n, U.lim((enPantalla.x + 1) / 2, 0.1, 0.9) * innerWidth, U.lim((1 - enPantalla.y) / 2, 0.15, 0.8) * innerHeight); },
    compra: (q) => { S.compra(); UI.compra(q); K.Guardado.guarda(); },
  };

  function camara(dt) {
    if (!K.jugando && !mira) { // portada: un paseo lento sobre el mapa
      const a = t * 0.035 + 0.5; cam.position.set(Math.sin(a) * 62, 11, Math.cos(a) * 40); cam.lookAt(Math.sin(a + 0.9) * 26, 1, Math.cos(a + 0.9) * 14); return;
    }
    const d = J.def, auto = d.tipo === 'vehiculo', s = auto ? J.visto : 1; if (!mira) ojo = d.ojo; mira = 1; detras = U.hacia(detras, lejos && auto ? 1 : 0, dt / 0.5); ojo = U.sigue(ojo, d.ojo * s, 6, dt); atras = U.sigue(atras, auto ? d.atras * s : 0, 8, dt);
    const k = U.suave(0, 1, detras), a = U.mez(atras, 4.6 * s, k), x = J.x - J.fx() * a, z = J.z - J.fz() * a, pie = Math.abs(J.vel) / 3; paseo += dt * (auto ? 9 : 4.2 * Math.min(1.6, pie));
    cam.position.set(x, U.mez(K.Escenario.altura(J.x, J.z), K.Escenario.altura(x, z), 0.6) + U.mez(ojo, 3.2 * s, k) + Math.sin(paseo * (auto ? 1 : 2)) * (auto ? 0.012 : 0.026) * Math.min(1, pie), z); cam.rotation.set(J.cabeceo - k * 0.12, J.giro, 0, 'YXZ');
  }
  function paso(dt) {
    t += dt; U.comun.uT.value = t; if (K.jugando) {
      I.lee(dt); if (I.pulsa('pausa')) UI.pausa(); if (I.pulsa('camara')) lejos = !lejos; if (I.pulsa('mas')) J.cambia(1); if (I.pulsa('menos')) J.cambia(-1); for (const q of ['herramienta', 'alcance', 'ritmo']) if (I.pulsa(q) && !J.compra(q)) S.niega();
      if (I.pulsa('usar')) { const v = C.vecina(J.x, J.z, 3); if (v && !C.abre(v)) S.niega(); } if (I.pulsa('crece')) { const z = C.zonaEn(J.x, J.z); if (z) C.crece(z); }
      J.anda(dt); C.anda(dt); K.Escenario.anda(dt); UI.anda(dt); K.Guardado.anda(dt);
    }
    S.anda(dt, K.jugando);
  }
  function pinta(dt) {
    J.fuera = !K.jugando; K.Vehiculos.dibuja(J, dt); camara(dt); cam.updateMatrixWorld(); K.Herramientas.dibuja(J, dt, t); K.Escenario.dibuja(cam, K.jugando); K.Hierba.dibuja(R, cam, V.cal); R.render(esc, cam);
  }
  function bucle(ms) { requestAnimationFrame(bucle); const real = ms - antes, dt = U.lim(real / 1000, 0, 0.05); antes = ms; if (document.hidden) return; paso(dt); pinta(dt); V.anota(real, tam); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !prueba) UI.pausa(); });
  addEventListener('pagehide', () => { if (!prueba && mira && !UI.borrando) K.Guardado.guarda(); });
  K.paso = paso; K.pinta = (dt = 1 / 60) => { pinta(dt); return R.info.render; }; K.ajusta = (c) => { V.elige(c); tam(); };
  setTimeout(() => { const sigue = K.Guardado.carga(); if (!monta()) return; pinta(0.016); K.listo = true; UI.listo(sigue); if (!prueba) requestAnimationFrame((ms) => { antes = ms; bucle(ms); }); }, 30);
})();
