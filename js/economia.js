/* ECONOMÍA — monedas, mejoras y premios. Todo lo que se compra por niveles está en E.lista:
   el precio es base × sube^nivel, y val(nivel) es lo que usa el juego. Pestaña `grupo` del panel (Tab). */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco = { monedas: 0, ganadas: 0, nivel: {}, temporada: 1, fuente: 0, tiene: { mano: true }, semillas: 0, raiz: {},
    cuenta: Object.assign(K.Matas.cuenta, { oro: 0, topos: 0, dientes: 0, cadena: 0, figuras: [], segundos: 0 }) }; // cuenta: lo que se lleva hecho en toda la partida
  const BOLSA = [20, 40, 60, 100, 160, 240, 360, 560, 900, 1400, 2200, 3600, 6000, 10000, 16000, 26000, 42000], crece = (l) => (n) => (n < l.length ? l[n] : Math.round(l[l.length - 1] * Math.pow(1.5, n - l.length + 1) / 1000) * 1000), bolsa = crece(BOLSA), bala = crece([160, 240, 400, 600, 800, 1200, 1600, 2400, 3200, 4000, 6000, 9000]), mas = (k) => (n) => 1 + k * n, pct = (k) => (n) => `+${Math.round(k * n * 100)} %`;
  /* que(n): cómo se lee el nivel n. pide: herramienta o robot que hay que tener para verla */
  E.lista = [
    { id: 'mantener', grupo: 'manos', nombre: 'Mantener pulsado', base: 60, sube: 1, tope: 1, fijo: true, val: (n) => n, que: (n) => K.tr(n ? 'Sí' : 'No') },
    { id: 'cosecha', grupo: 'manos', nombre: 'Matas por tirón', base: 120, sube: 2.15, tope: 18, val: (n) => 4 + 4 * n, que: (n) => 4 + 4 * n },
    { id: 'rapidez', grupo: 'manos', nombre: 'Rapidez de tirón', base: 100, sube: 1.42, tope: 20, val: mas(0.1), que: pct(0.1) },
    { id: 'fuerza', grupo: 'manos', nombre: 'Fuerza de tirón', base: 480, sube: 2.2, tope: 9, val: (n) => 1 + n, que: (n) => 1 + n },
    { id: 'suerte', grupo: 'manos', nombre: 'Matas de oro', base: 360, sube: 1.75, tope: 15, val: (n) => 0.01 * n, que: (n) => n + ' %' },
    { id: 'mochila', grupo: 'cuerpo', nombre: 'Mochila', base: 60, sube: 2.05, tope: BOLSA.length - 1, val: bolsa, que: (n) => K.tr('{0} matas', U.puntos(bolsa(n))) },
    { id: 'valor', grupo: 'cuerpo', nombre: 'Precio de la mata', base: 600, sube: 1.75, tope: 25, val: mas(0.2), que: pct(0.2) },
    { id: 'correr', grupo: 'cuerpo', nombre: 'Correr', base: 160, sube: 1.7, tope: 12, val: mas(0.08), que: pct(0.08) },
    { id: 'salto', grupo: 'cuerpo', nombre: 'Salto', base: 320, sube: 2.4, tope: 5, fijo: true, val: mas(0.18), que: pct(0.18) },
    { id: 'fuente', grupo: 'cuerpo', nombre: 'Efecto de las fuentes', base: 520, sube: 2, tope: 8, val: (n) => 45 + 15 * n, que: (n) => 45 + 15 * n + ' s' },
    { id: 'guaAncho', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: largo de hoja', base: 720, sube: 1.75, tope: 10, val: mas(0.08), que: pct(0.08) },
    { id: 'guaRapidez', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: rapidez', base: 640, sube: 1.6, tope: 12, val: mas(0.1), que: pct(0.1) },
    { id: 'guaFuerza', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: filo', base: 1200, sube: 2.3, tope: 8, val: (n) => 2 + n, que: (n) => 2 + n },
    { id: 'rasAncho', grupo: 'utiles', pide: 'rastrillo', nombre: 'Rastrillo: ancho', base: 1040, sube: 1.75, tope: 10, val: mas(0.1), que: pct(0.1) },
    { id: 'rasRapidez', grupo: 'utiles', pide: 'rastrillo', nombre: 'Rastrillo: rapidez', base: 960, sube: 1.6, tope: 10, val: mas(0.1), que: pct(0.1) },
    { id: 'aspFuerza', grupo: 'utiles', pide: 'aspiradora', nombre: 'Tragahojas: succión', base: 6000, sube: 1.7, tope: 12, val: mas(0.25), que: pct(0.25) },
    { id: 'aspLejos', grupo: 'utiles', pide: 'aspiradora', nombre: 'Tragahojas: alcance', base: 5600, sube: 1.75, tope: 10, val: mas(0.09), que: pct(0.09) },
    { id: 'petRadio', grupo: 'utiles', pide: 'petardos', nombre: 'Tirachinas: radio', base: 8800, sube: 1.75, tope: 12, val: mas(0.08), que: pct(0.08) },
    { id: 'petRapidez', grupo: 'utiles', pide: 'petardos', nombre: 'Tirachinas: cadencia', base: 8000, sube: 1.65, tope: 10, val: mas(0.12), que: pct(0.12) },
    { id: 'corAncho', grupo: 'utiles', pide: 'cortacesped', nombre: 'Cortacésped: ancho', base: 36000, sube: 1.7, tope: 12, val: mas(0.1), que: pct(0.1) },
    { id: 'corVel', grupo: 'utiles', pide: 'cortacesped', nombre: 'Cortacésped: motor', base: 32000, sube: 1.65, tope: 10, val: mas(0.08), que: pct(0.08) },
    { id: 'segRapidez', grupo: 'robots', pide: 'segador', nombre: 'Escarabajos: rapidez', base: 520, sube: 1.55, tope: 15, val: mas(0.15), que: pct(0.15) },
    { id: 'segMatas', grupo: 'robots', pide: 'segador', nombre: 'Escarabajos: matas por corte', base: 800, sube: 1.9, tope: 20, val: (n) => 8 + 8 * n, que: (n) => 8 + 8 * n },
    { id: 'segFuerza', grupo: 'robots', pide: 'segador', nombre: 'Escarabajos: filo', base: 1040, sube: 2.2, tope: 7, val: (n) => 1 + n, que: (n) => 1 + n },
    { id: 'recRapidez', grupo: 'robots', pide: 'recogedor', nombre: 'Caracoles: rapidez', base: 520, sube: 1.55, tope: 15, val: mas(0.15), que: pct(0.15) },
    { id: 'recBala', grupo: 'robots', pide: 'recogedor', nombre: 'Caracoles: matas por bala', base: 880, sube: 1.8, tope: 11, val: bala, que: (n) => U.puntos(bala(n)) },
    { id: 'carRapidez', grupo: 'robots', pide: 'cargador', nombre: 'Hormigas: velocidad', base: 500, sube: 1.55, tope: 15, val: mas(0.2), que: pct(0.2) },
    { id: 'carBalas', grupo: 'robots', pide: 'cargador', nombre: 'Hormigas: balas por viaje', base: 2400, sube: 2.4, tope: 5, fijo: true, val: (n) => 1 + n, que: (n) => 1 + n },
  ];
  E.GRUPOS = [['manos', 'Manos'], ['cuerpo', 'Mochila y piernas'], ['utiles', 'Herramientas'], ['robots', 'Bichos'], ['semillas', 'Semillas'], ['campos', 'Campos'], ['hallazgos', 'Hallazgos']];
  const por = {}; for (const m of E.lista) { por[m.id] = m; E.nivel[m.id] = 0; } E.por = por;
  E.val = (id) => por[id].val(E.nivel[id]);
  /** Vueltas al mapa que ya se han dado: 0 en la primera primavera. */
  E.vuelta = () => Math.round(Math.log2(E.temporada));
  /** Cada estación deja subir las mejoras un poco más. */
  E.tope = (m) => m.tope + (m.fijo ? 0 : 2 * Math.min(8, E.vuelta()));

  /* lo que se compra con semillas: se ganan al cambiar de estación y es para siempre */
  E.raices = [
    { id: 'abono', nombre: 'Abono', tope: 10, val: mas(0.5), que: (n) => K.tr('+{0} % de monedas', 50 * n) },
    { id: 'raigon', nombre: 'Tirón de raíz', tope: 10, val: (n) => 2 * n, que: (n) => K.tr('+{0} de fuerza', 2 * n) },
    { id: 'bolsillos', nombre: 'Bolsillos hondos', tope: 8, val: mas(0.5), que: (n) => K.tr('+{0} % de mochila', 50 * n) },
    { id: 'cuerda', nombre: 'Cuerda nueva', tope: 8, val: (n) => 0.25 * n, que: (n) => K.tr('Bichos +{0} %', 25 * n) },
    { id: 'viento', nombre: 'Viento a favor', tope: 5, val: (n) => 0.1 * n, que: (n) => K.tr('+{0} % de velocidad', 10 * n) },
    { id: 'trebol', nombre: 'Trébol de cuatro hojas', tope: 5, val: (n) => 10 * (1 + n), que: (n) => K.tr('Matas de oro ×{0}', 10 * (1 + n)) },
    { id: 'olfato', nombre: 'Buen olfato', tope: 4, val: mas(1), que: (n) => K.tr('Topos y cofres ×{0}', 1 + n) },
  ];
  const deRaiz = {}; for (const m of E.raices) { deRaiz[m.id] = m; E.raiz[m.id] = 0; }
  E.don = (id) => deRaiz[id].val(E.raiz[id]);
  E.precioRaiz = (id) => (E.raiz[id] >= deRaiz[id].tope ? Infinity : 2 + 2 * E.raiz[id]);
  E.planta = (id) => { const p = E.precioRaiz(id); if (E.semillas < p) return false; E.semillas -= p; E.raiz[id]++; E.oye.compra(id); return true; };
  E.semillasSiguiente = () => 14 + 4 * E.vuelta() + Math.floor(E.cuenta.figuras.length / 3);
  /** Cada estación todo cuesta más. */
  E.carestia = () => Math.pow(2.5, E.vuelta());
  E.coste = (q) => { const p = q.precio * E.carestia(); return E.vuelta() ? Math.round(p / 10) * 10 : p; };
  E.precio = (id) => { const m = por[id], n = E.nivel[id]; if (n >= E.tope(m)) return Infinity; const p = m.base * Math.pow(m.sube, n) * E.carestia(), r = p < 200 ? 5 : p < 2000 ? 10 : p < 20000 ? 100 : 1000; return Math.round(p / r) * r; };
  E.visible = (m) => !m.pide || !!E.tiene[m.pide];
  E.oye = { compra() {}, llave() {} };
  E.paga = (p) => { if (E.monedas + 1e-6 < p) return false; E.monedas -= p; return true; };
  E.compra = (id) => { if (!E.visible(por[id]) || !E.paga(E.precio(id))) return false; E.nivel[id]++; E.oye.compra(id); return true; };

  /** Suma de los premios de ese tipo ganados al vaciar campos. */
  E.premio = (que) => M.campos.reduce((s, q) => s + (q.premiado && q.premio[0] === que ? q.premio[1] : 0), 0) + (que === 'valor' ? 0.02 * E.cuenta.figuras.length : que === 'fuerza' ? E.don('raigon') : que === 'robots' ? E.don('cuerda') : que === 'correr' ? E.don('viento') : 0);
  const cien = (v) => Math.round(v * 100);
  E.PREMIOS = { valor: (v) => K.tr('+{0} % de monedas', cien(v)), rapidez: (v) => K.tr('+{0} % de rapidez', cien(v)), fuerza: (v) => K.tr('+{0} de fuerza', v), correr: (v) => K.tr('+{0} % de velocidad', cien(v)), robots: (v) => K.tr('Bichos +{0} %', cien(v)) };
  /** Por cuánto se multiplica lo que vale cada mata. */
  E.porMata = () => E.val('valor') * (1 + E.premio('valor')) * E.don('abono') * (E.fuente > 0 ? 2 : 1) * E.temporada;
  /** Vende lo que haya en `carga` ({n, por}), hasta `tope` matas. Devuelve las monedas. */
  E.vende = function (carga, tope = 1e9) {
    let n = 0, g = 0; for (let c = 0; c < M.campos.length && n < tope; c++) { const k = Math.min(carga.por[c], tope - n); if (!k) continue; carga.por[c] -= k; n += k; g += k * M.campos[c].vale * E.porMata(); K.Matas.vende(c, k); const q = M.campos[c]; if (!q.hecho && q.vendidas >= q.total) { q.hecho = true; const nuevo = !q.premiado; q.premiado = true; if (M.puertas.some((p) => p.llave === c && !p.abierta)) q.llave = 1; E.oye.campo(q, nuevo); } }
    carga.n -= n; E.monedas += g; E.ganadas += g; return g;
  };
  E.carga = () => ({ n: 0, por: new Array(M.campos.length).fill(0) });
  E.llaves = () => M.campos.filter((q) => q.llave === 2 && M.puertas.some((p) => p.llave === q.i && !p.abierta)).length;
  /** Con todo vacío: vuelve a crecer y cada mata vale el doble. Vuelven a empezar las monedas, sus mejoras, las puertas, los molinos y
      los bichos; quedan las semillas, las herramientas, los premios de los campos y los hallazgos. */
  E.acabado = () => M.campos.every((q) => q.hecho);
  E.nuevaTemporada = () => { if (!E.acabado()) return false; E.cuenta.antes = [E.cuenta.cortadas, E.cuenta.segundos]; for (const c of K.Cosas.COFRES) c.abierto = false; E.semillas += E.semillasSiguiente(); for (const q of M.campos) K.Matas.replanta(q); E.temporada *= 2; E.monedas = 0; for (const m of E.lista) if (m.id !== 'mantener') E.nivel[m.id] = 0;
    for (const q of M.campos) q.llave = 0; for (const p of M.puertas) p.abierta = p.llave === null || p.llave === 0; for (const q of K.Cosas.EMBUDOS) q.abierto = !q.precio; for (const r of K.Robots.lista) Object.assign(r, { bien: false, x: r.x0, z: r.z0, meta: null }); K.Gigantes.replanta(); K.Clima.quita(); E.pide(); return true; };
  /** Con cada estación la hierba agarra más. */
  E.pide = () => { for (const q of M.campos) { q.dura0 = q.dura0 || q.dura; q.dura = Math.min(250, Math.ceil(q.dura0 * (1 + 0.9 * E.vuelta()))); } };
  E.anda = (dt) => { E.cuenta.segundos += dt; if (E.fuente > 0) E.fuente = Math.max(0, E.fuente - dt); };
})();
