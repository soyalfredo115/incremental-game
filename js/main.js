/* MAIN — monta el mundo, lleva la cámara y el bucle.
   index.html?prueba=1 no arranca el bucle: las pruebas usan K.paso(dt) y K.pinta() (tests/juego.js). */
'use strict';
(function () {
  const U = K.U, C = K.Campo, P = K.Podadora, I = K.Entrada, V = K.Rend, S = K.Sonido, UI = K.UI, prueba = /[?&]prueba=1/.test(location.search), cv = document.getElementById('mundo');
  let R, esc, cam, antes = 0, t = 0, cabeceo = -0.3, detras = 0, lejos = false, mira = 0; K.jugando = false;

  function tam() { R.setPixelRatio(V.razon(innerWidth, innerHeight)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 78 : 64; cam.updateProjectionMatrix(); }
  function monta() {
    try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !V.movil, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('jugar').textContent = 'Este equipo no puede mostrar 3D'; document.getElementById('consejo').textContent = 'Prueba a activar la aceleración de gráficos del navegador, o con otro navegador.'; return false; }
    V.elegida = UI.ajustes.calidad; V.conoce(R.getContext()); R.toneMapping = THREE.NoToneMapping; esc = new THREE.Scene(); esc.fog = new THREE.Fog(U.comun.uNiebla.value, U.comun.uLejos.value.x, U.comun.uLejos.value.y); cam = new THREE.PerspectiveCamera(64, 1, 0.1, 600);
    esc.add(new THREE.HemisphereLight(0xeaf4ff, 0x9ab070, 2.0)); const sol = new THREE.DirectionalLight(0xfff0d0, 2.0); sol.position.copy(U.comun.uSol.value); esc.add(sol);
    K.Hierba.monta(esc); K.Escenario.monta(esc); K.Efectos.monta(esc); P.monta(esc); I.monta(cv); UI.monta(tam); tam(); addEventListener('resize', tam); return true;
  }
  C.oye = {
    corta: (n) => S.corta(n), acaba: (z) => { S.fiesta(); UI.di(`¡${z.nombre}, terminado!\nPulsa R para que vuelva a crecer`); },
    abre: (z) => { S.fiesta(); K.Escenario.abre(z); UI.di(`Zona abierta: ${z.nombre}`); },
  };

  function camara(dt) {
    if (!K.jugando && !mira) { // portada: un paseo lento sobre el mapa
      const a = t * 0.035 + 0.5; cam.position.set(Math.sin(a) * 62, 11, Math.cos(a) * 40); cam.lookAt(Math.sin(a + 0.9) * 26, 1, Math.cos(a + 0.9) * 14); return;
    }
    mira = 1; detras = U.hacia(detras, lejos ? 1 : 0, dt / 0.5); const k = U.suave(0, 1, detras), s = P.visto, atras = U.mez(1.75, 4.4, k) * s, alto = U.mez(1.72, 3.1, k) * s, x = P.x - P.fx() * atras, z = P.z - P.fz() * atras;
    cam.position.set(x, U.mez(K.Escenario.altura(P.x, P.z), K.Escenario.altura(x, z), 0.6) + alto + Math.sin(t * 9) * 0.012 * Math.abs(P.vel) / P.VEL, z); cam.rotation.set(cabeceo - k * 0.12, P.giro, 0, 'YXZ');
  }
  function paso(dt) {
    t += dt; U.comun.uT.value = t; if (K.jugando) {
      I.lee(dt); if (I.pulsa('pausa')) UI.pausa(); cabeceo = U.lim(cabeceo + I.gy, -1.2, 0.5); if (I.pulsa('camara')) lejos = !lejos; if (I.pulsa('mas')) P.crece(1.1); if (I.pulsa('menos')) P.crece(1 / 1.1);
      if (I.pulsa('usar')) { const v = C.vecina(P.x, P.z, 3); if (v && !C.abre(v)) S.niega(); } if (I.pulsa('crece')) { const z = C.zonaEn(P.x, P.z); if (z) C.crece(z); }
      P.anda(dt); C.anda(dt); K.Escenario.anda(dt); UI.anda(dt);
    }
    S.anda(dt, K.jugando);
  }
  function pinta(dt) {
    P.dibuja(dt); camara(dt); cam.updateMatrixWorld(); K.Escenario.dibuja(cam, K.jugando); K.Hierba.dibuja(R, cam, V.cal); R.render(esc, cam);
  }
  function bucle(ms) { requestAnimationFrame(bucle); const real = ms - antes, dt = U.lim(real / 1000, 0, 0.05); antes = ms; if (document.hidden) return; paso(dt); pinta(dt); V.anota(real, tam); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !prueba) UI.pausa(); });
  K.paso = paso; K.pinta = (dt = 1 / 60) => { pinta(dt); return R.info.render; }; K.ajusta = (c) => { V.elige(c); tam(); };
  setTimeout(() => { if (!monta()) return; pinta(0.016); K.listo = true; UI.listo(); if (!prueba) requestAnimationFrame((ms) => { antes = ms; bucle(ms); }); }, 30);
})();
