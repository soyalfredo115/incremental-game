/* MAIN — monta el mundo, lleva la cámara y el bucle.
   index.html?prueba=1 no arranca el bucle: las pruebas usan K.paso(dt) y K.pinta() (tests/juego.js). */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, C = K.Cosas, J = K.Jugador, I = K.Entrada, V = K.Rend, S = K.Sonido, UI = K.UI, R = K.Robots, prueba = /[?&]prueba=1/.test(location.search), cv = document.getElementById('mundo');
  let G, esc, cam, antes = 0, t = 0, paseo = 0, tiembla = 0, montado = false; K.jugando = false;

  function tam() { G.setPixelRatio(V.razon(innerWidth, innerHeight)); G.setSize(innerWidth, innerHeight, false); G.shadowMap.enabled = V.cal.sombra > 0; K.Escenario.calidad(V.cal); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 80 : UI.ajustes.fov; cam.updateProjectionMatrix(); }
  function monta() {
    try { G = new THREE.WebGLRenderer({ canvas: cv, antialias: !V.movil, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('jugar').textContent = K.tr('Este equipo no puede mostrar 3D'); document.getElementById('consejo').textContent = K.tr('Prueba a activar la aceleración de gráficos del navegador, o con otro navegador.'); return false; }
    V.elegida = UI.ajustes.calidad; V.conoce(G.getContext()); G.toneMapping = THREE.NeutralToneMapping; K.Brillo.monta(G); G.shadowMap.type = THREE.PCFSoftShadowMap; esc = new THREE.Scene(); esc.fog = new THREE.Fog(U.comun.uNiebla.value, U.comun.uLejos.value.x, U.comun.uLejos.value.y); cam = new THREE.PerspectiveCamera(68, 1, 0.06, 1100); esc.add(cam);
    Q.monta(esc); K.Herramientas.monta(cam, esc); C.monta(esc); R.monta(esc); K.Escenario.monta(esc); K.Prado.monta(esc); K.Ambiente.monta(esc); K.Hallazgos.monta(esc); K.Estaciones.monta(esc); K.Sorpresas.monta(esc); K.Clima.monta(esc); K.Faros.monta(esc); I.monta(cv); K.Mando.monta(); UI.monta(tam); tam(); addEventListener('resize', tam); montado = true; return true;
  }

  /* tirón de la cámara: un muelle que cabecea y ladea un poco con cada golpe que corta */
  const mu = { x: 0, vx: 0, z: 0, vz: 0 }; function tira(n) { const id = J.def.id, k = Math.min(1, 0.45 + n / 90); if (id === 'mano') { mu.vx += 0.34 * k; mu.vz += (J.turno ? 0.16 : -0.16) * k; } else if (id === 'guadana') { mu.vz += 0.42 * k; mu.vx -= 0.1 * k; } else if (id === 'rastrillo') mu.vx += 0.22 * k; }
  const muelle = (dt) => { for (let q = Math.min(dt, 0.05); q > 0; q -= 0.01) { const h = Math.min(q, 0.01); mu.vx += (-190 * mu.x - 17 * mu.vx) * h; mu.vz += (-190 * mu.z - 17 * mu.vz) * h; mu.x += mu.vx * h; mu.z += mu.vz * h; } };
  const p3 = new THREE.Vector3(), en = (x, y, z) => { p3.set(x, y, z).project(cam); return [U.lim((p3.x + 1) / 2, 0.08, 0.92) * innerWidth, U.lim((1 - p3.y) / 2, 0.12, 0.85) * innerHeight]; }, numero = (s, x, z, cl, h = 0.8) => { const [a, b] = en(x, M.alto(x, z) + h, z); UI.numero(s, a, b, cl); };
  Object.assign(J.oye, {
    arranca: (n, x, z, suelta) => { S.mata(n); if (J.def.id === 'mano' || suelta) numero((suelta ? '' : '+') + U.puntos(n), x, z, suelta ? 'suelta' : ''); if (J.def.id !== 'guadana') K.Ambiente.trozos(x, z, n, J.golpeC(x, z)); tira(n); }, siega: (n, x, z) => { K.Ambiente.trozos(x, z, n, J.golpeC(x, z)); }, resiste: (x, z) => { S.resiste(); K.Ambiente.trozos(x, z, 2, J.golpeC(x, z)); }, golpe: (id) => S.golpe(id), lleno: () => { S.lleno(); UI.sacude(); },
    echa: (n, g) => { UI.gana(g); S.moneda(); }, oro: (g, x, y, z) => { S.fiesta('oro'); UI.gana(g); numero('+' + U.monedas(g), x, z, 'oro', 1.3); }, estalla: (n, x, z) => { S.bum(x, z); tiembla = 0.35; }, util: () => {},
  });
  Object.assign(E.oye, { compra: () => { S.compra(); K.Guardado.guarda(); }, campo: (q, nuevo) => { S.fiesta('campo'); UI.di(K.tr(q.nombre) + ' ✓' + (nuevo ? `\n${E.PREMIOS[q.premio[0]](q.premio[1])}` : ''), 4.5); if (K.Demo.acabada()) setTimeout(K.Demo.final, 2500); } });
  Object.assign(C.oye, { abre: (que, o) => { S.fiesta(que); K.Guardado.guarda(); }, llave: () => { S.fiesta('llave'); }, cofre: (c) => { S.fiesta('cofre'); UI.gana(c.dio); numero('+' + U.monedas(c.dio), c.x, c.z, 'oro', 1.2); }, fuente: () => { S.fiesta('fuente'); }, util: (h) => { S.fiesta('util'); UI.di(K.tr(h.nombre)); K.Guardado.guarda(); }, palanca: () => UI.final(), temporada: () => { S.fiesta('temporada'); UI.di(`${K.tr(K.Estaciones.nombre())} · ×${E.temporada}`, 5); K.Guardado.guarda(); } });
  Object.assign(R.oye, { repara: (r) => { S.fiesta('repara'); K.Guardado.guarda(); }, vende: (g, q) => { UI.gana(g); if (Math.hypot(q.x - J.x, q.z - J.z) < 30) { S.moneda(q); numero('+' + U.monedas(g), q.x, q.z, 'oro', 2); } } });

  const suena = (f, ...a) => { if (S[f]) S[f](...a); else if (f !== 'topo') S.fiesta(); };
  K.Hallazgos.oye = (o, g) => { suena('hallazgo'); UI.gana(g); UI.hallazgo(o); K.Guardado.guarda(); };
  Object.assign(K.Sorpresas.oye, { revienta: (d, n) => { if (S.estallido) S.estallido(n, d.x, d.z); else S.bum(); if (n > 1) numero('×' + n, d.x, d.z, 'oro', 2.4); }, topo: (que, T) => { if (que === 'pillado') { UI.gana(T.dio); numero('+' + U.monedas(T.dio), T.x, T.z, 'oro', 1.4); if (!S.topo) S.fiesta(); } if (S.topo) S.topo(que, T.x, T.z); } });
  Object.assign(K.Gigantes.oye, { tiron: (g, k) => { if (S.gigante) S.gigante('tiron', k, g.x, g.z); else S.resiste(); K.Ambiente.trozos(g.x, g.z, 6, g.region.campos.length ? g.region.campos[0].i : 0); tiembla = Math.max(tiembla, 0.12); }, sale: (g) => { if (S.gigante) S.gigante('sale', 1, g.x, g.z); else { S.bum(g.x, g.z); S.fiesta('cofre'); } tiembla = 0.6; K.Ambiente.trozos(g.x, g.z, 300, g.region.campos.length ? g.region.campos[0].i : 0); K.Herramientas.estalla(g.x, M.alto(g.x, g.z), g.z, 1.8 * g.talla); UI.gana(g.dio); numero('+' + U.monedas(g.dio), g.x, g.z, 'oro', 3); setTimeout(() => numero('+' + K.tr('{0} semillas', 2), g.x, g.z, 'suelta', 2.2), 450); K.Guardado.guarda(); } });
  Object.assign(K.Clima.oye, {
    sol: (que, o, g) => { if (S.clima) S.clima('sol', que, o.x, o.z); else if (que === 'sale') S.fiesta('fuente'); if (que === 'paga') { UI.gana(g); numero('+' + U.monedas(g), o.x + (Math.random() - 0.5) * 2, o.z + (Math.random() - 0.5) * 2, 'oro', 1.2); } },
    remolino: (que, o, n) => { if (S.clima) S.clima('remolino', que, o.x, o.z); if (que === 'siega') { K.Ambiente.trozos(o.x, o.z, Math.min(n, 40), J.golpeC(o.x, o.z)); if (!S.clima) S.mata(4); } },
    hielo: (que, o, n, c) => { if (S.clima) S.clima('hielo', que, o.x, o.z, c); else if (que === 'rompe') S.estallido(c + 3, o.x, o.z); if (que === 'rompe') { tiembla = Math.max(tiembla, 0.15); if (c > 1) numero('×' + c, o.x, o.z, 'suelta', 1.6); } },
  });
  UI.retrato = (i) => (G.retrato = G.retrato || K.Hallazgos.retratos(G))(i);
  function camara(dt) {
    if (!K.jugando) { const a = t * 0.02 + 0.55; if (!montado || UI.empezado) return; const [x, z] = C.MOLINO, y = M.alto(x, z); cam.position.set(x + 13 + Math.sin(a) * 0.6, y + 1.5, z + 14.5); cam.lookAt(x + 3.6 + Math.sin(a) * 0.2, y + 6.6, z); return; }
    UI.empezado = true; if (K.Demo.camara(cam, dt)) return; const pie = Math.min(1.4, J.vel / 3.5); paseo += dt * 5.2 * pie; tiembla = Math.max(0, tiembla - dt); const s = UI.ajustes.sacude ? 1 : 0, k = tiembla * 0.12 * s; cam.position.set(J.x + (Math.random() - 0.5) * k, M.alto(J.x, J.z) + J.ojo + J.y + (J.y > 0 ? 0 : Math.abs(Math.sin(paseo)) * 0.035 * Math.min(1, pie)) + (Math.random() - 0.5) * k, J.z); muelle(dt); cam.rotation.set(J.cabeceo + mu.x * s, J.giro, mu.z * s, 'YXZ');
  }
  function usa() { const c = C.cercana(J.x, J.z); if (c) { if (!c.usa()) S.niega(); return; } const b = J.bala(); if (b) { J.cogeBala(b); S.coge(); } }
  function paso(dt) {
    K.Mando.anda(dt); t += dt; U.comun.uT.value = t; if (K.jugando) {
      I.lee(dt); if (I.pulsa('pausa')) { if (UI.panel) UI.mejoras(false); else UI.pausa(); } if (I.pulsa('mejoras')) UI.mejoras(!UI.panel); if (UI.panel) { I.mx = I.mz = I.gx = I.gy = 0; I.usa = I.clic = false; }
      if (I.pulsa('mas')) J.cambia(1); if (I.pulsa('menos')) J.cambia(-1); for (const h of K.Herramientas.lista) if (I.pulsa('util' + h.tecla)) J.empuna(h.id); if (I.pulsa('usar')) usa();
      J.anda(dt); R.anda(dt); E.anda(dt); C.anda(dt); K.Sorpresas.anda(dt); K.Hallazgos.anda(dt); K.Gigantes.anda(dt); K.Clima.anda(dt); K.Faros.anda(dt); UI.anda(dt); K.Guardado.anda(dt); K.Logros.anda(dt);
    } else C.anda(dt);
    S.anda(dt, K.jugando && !UI.panel);
  }
  function pinta(dt) {
    K.Estaciones.anda(dt);
    J.fuera = !K.jugando || K.Demo.viendo(); camara(dt); cam.updateMatrixWorld(); K.Herramientas.dibuja(J, dt, t); C.dibuja(cam); R.dibuja(cam, dt); K.Escenario.dibuja(cam); K.Cueva.dibuja(cam); K.Gigantes.dibuja(cam); K.Hallazgos.dibuja(cam); K.Sorpresas.dibuja(); K.Clima.dibuja(); K.Prado.dibuja(cam, V.cal); Q.dibuja(cam, V.cal); if (K.jugando) UI.carteles(cam); K.Brillo.pinta(esc, cam, V.cal.brillo, K.Estaciones.dentro());
  }
  let toca = 0;
  function bucle(ms) { requestAnimationFrame(bucle); if (V.tope) { const c = 1000 / V.tope; if (ms < toca - 1.5) return; toca = ms - toca > c ? ms + c : toca + c; } const real = ms - antes, dt = U.lim(real / 1000, 0, 0.05); antes = ms; if (document.hidden || dt <= 0) return; paso(dt); pinta(dt); V.anota(real, tam); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && !prueba) UI.pausa(); });
  addEventListener('pagehide', () => { if (!prueba && UI.empezado && !UI.borrando) K.Guardado.guarda(true); });
  if (prueba) Q.plazo = 1e9; K.paso = paso; K.pinta = (dt = 1 / 60) => { pinta(dt); return G.info.render; }; K.ajusta = (c) => { V.elige(c); tam(); }; K.camara = () => cam; K.escena = () => esc;
  setTimeout(() => { const sigue = K.Guardado.carga(); if (!monta()) return; C.anda(0); pinta(0.016); K.listo = true; UI.listo(sigue); if (!K.Demo.si) K.Logros.repite(); if (!prueba) requestAnimationFrame((ms) => { antes = ms; bucle(ms); }); }, 30);
})();
