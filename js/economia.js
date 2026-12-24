/* ECONOMÍA — monedas, mejoras y premios. Todo lo que se compra por niveles está en E.lista:
   el precio es base × sube^nivel, y val(nivel) es lo que usa el juego. Pestaña `grupo` del panel (Tab). */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Eco = { monedas: 0, ganadas: 0, nivel: {}, temporada: 1, fuente: 0, tiene: { mano: true } };
  const BOLSA = [20, 40, 60, 100, 160, 240, 360, 560, 900, 1400, 2200, 3600, 6000, 10000, 16000, 26000, 42000], mas = (k) => (n) => 1 + k * n, pct = (k) => (n) => `+${Math.round(k * n * 100)} %`;
  /* que(n): cómo se lee el nivel n. pide: herramienta o robot que hay que tener para verla */
  E.lista = [
    { id: 'mantener', grupo: 'manos', nombre: 'Mantener pulsado', base: 60, sube: 1, tope: 1, val: (n) => n, que: (n) => (n ? 'Sí' : 'No') },
    { id: 'cosecha', grupo: 'manos', nombre: 'Matas por tirón', base: 120, sube: 2.15, tope: 18, val: (n) => 4 + 4 * n, que: (n) => 4 + 4 * n },
    { id: 'rapidez', grupo: 'manos', nombre: 'Rapidez de tirón', base: 100, sube: 1.42, tope: 20, val: mas(0.1), que: pct(0.1) },
    { id: 'fuerza', grupo: 'manos', nombre: 'Fuerza de tirón', base: 480, sube: 2.2, tope: 9, val: (n) => 1 + n, que: (n) => 1 + n },
    { id: 'suerte', grupo: 'manos', nombre: 'Matas de oro', base: 360, sube: 1.75, tope: 15, val: (n) => 0.01 * n, que: (n) => n + ' %' },
    { id: 'mochila', grupo: 'cuerpo', nombre: 'Mochila', base: 60, sube: 2.05, tope: BOLSA.length - 1, val: (n) => BOLSA[n], que: (n) => U.puntos(BOLSA[n]) + ' matas' },
    { id: 'valor', grupo: 'cuerpo', nombre: 'Precio de la mata', base: 600, sube: 1.75, tope: 25, val: mas(0.2), que: pct(0.2) },
    { id: 'correr', grupo: 'cuerpo', nombre: 'Correr', base: 160, sube: 1.7, tope: 12, val: mas(0.08), que: pct(0.08) },
    { id: 'salto', grupo: 'cuerpo', nombre: 'Salto', base: 320, sube: 2.4, tope: 5, val: mas(0.18), que: pct(0.18) },
    { id: 'fuente', grupo: 'cuerpo', nombre: 'Efecto de las fuentes', base: 520, sube: 2, tope: 8, val: (n) => 45 + 15 * n, que: (n) => 45 + 15 * n + ' s' },
    { id: 'guaAncho', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: largo de hoja', base: 720, sube: 1.75, tope: 10, val: mas(0.08), que: pct(0.08) },
    { id: 'guaRapidez', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: rapidez', base: 640, sube: 1.6, tope: 12, val: mas(0.1), que: pct(0.1) },
    { id: 'guaFuerza', grupo: 'utiles', pide: 'guadana', nombre: 'Guadaña: filo', base: 1200, sube: 2.3, tope: 8, val: (n) => 2 + n, que: (n) => 2 + n },
    { id: 'rasAncho', grupo: 'utiles', pide: 'rastrillo', nombre: 'Rastrillo: ancho', base: 1040, sube: 1.75, tope: 10, val: mas(0.1), que: pct(0.1) },
    { id: 'rasRapidez', grupo: 'utiles', pide: 'rastrillo', nombre: 'Rastrillo: rapidez', base: 960, sube: 1.6, tope: 10, val: mas(0.1), que: pct(0.1) },
    { id: 'aspFuerza', grupo: 'utiles', pide: 'aspiradora', nombre: 'Tragahojas: succión', base: 6000, sube: 1.7, tope: 12, val: mas(0.25), que: pct(0.25) },
    { id: 'aspLejos', grupo: 'utiles', pide: 'aspiradora', nombre: 'Tragahojas: alcance', base: 5600, sube: 1.75, tope: 10, val: mas(0.09), que: pct(0.09) },
    { id: 'petRadio', grupo: 'utiles', pide: 'petardos', nombre: 'Petardos: radio', base: 8800, sube: 1.75, tope: 12, val: mas(0.08), que: pct(0.08) },
    { id: 'petRapidez', grupo: 'utiles', pide: 'petardos', nombre: 'Petardos: cadencia', base: 8000, sube: 1.65, tope: 10, val: mas(0.12), que: pct(0.12) },
    { id: 'corAncho', grupo: 'utiles', pide: 'cortacesped', nombre: 'Cortacésped: ancho', base: 36000, sube: 1.7, tope: 12, val: mas(0.1), que: pct(0.1) },
    { id: 'corVel', grupo: 'utiles', pide: 'cortacesped', nombre: 'Cortacésped: motor', base: 32000, sube: 1.65, tope: 10, val: mas(0.08), que: pct(0.08) },
    { id: 'segRapidez', grupo: 'robots', pide: 'segador', nombre: 'Segadores: rapidez', base: 520, sube: 1.55, tope: 15, val: mas(0.15), que: pct(0.15) },
    { id: 'segMatas', grupo: 'robots', pide: 'segador', nombre: 'Segadores: matas por corte', base: 800, sube: 1.9, tope: 20, val: (n) => 8 + 8 * n, que: (n) => 8 + 8 * n },
    { id: 'segFuerza', grupo: 'robots', pide: 'segador', nombre: 'Segadores: filo', base: 1040, sube: 2.2, tope: 7, val: (n) => 1 + n, que: (n) => 1 + n },
    { id: 'recRapidez', grupo: 'robots', pide: 'recogedor', nombre: 'Recogedores: rapidez', base: 520, sube: 1.55, tope: 15, val: mas(0.15), que: pct(0.15) },
    { id: 'recBala', grupo: 'robots', pide: 'recogedor', nombre: 'Recogedores: matas por bala', base: 880, sube: 1.8, tope: 11, val: (n) => [160, 240, 400, 600, 800, 1200, 1600, 2400, 3200, 4000, 6000, 9000][n], que: (n) => [160, 240, 400, 600, 800, 1200, 1600, 2400, 3200, 4000, 6000, 9000][n] },
    { id: 'carRapidez', grupo: 'robots', pide: 'cargador', nombre: 'Cargadores: velocidad', base: 500, sube: 1.55, tope: 15, val: mas(0.2), que: pct(0.2) },
    { id: 'carBalas', grupo: 'robots', pide: 'cargador', nombre: 'Cargadores: balas por viaje', base: 2400, sube: 2.4, tope: 5, val: (n) => 1 + n, que: (n) => 1 + n },
  ];
  E.GRUPOS = [['manos', 'Manos'], ['cuerpo', 'Mochila y piernas'], ['utiles', 'Herramientas'], ['robots', 'Robots'], ['campos', 'Campos']];
  const por = {}; for (const m of E.lista) { por[m.id] = m; E.nivel[m.id] = 0; } E.por = por;
  E.val = (id) => por[id].val(E.nivel[id]);
  E.precio = (id) => { const m = por[id], n = E.nivel[id]; if (n >= m.tope) return Infinity; const p = m.base * Math.pow(m.sube, n), r = p < 200 ? 5 : p < 2000 ? 10 : p < 20000 ? 100 : 1000; return Math.round(p / r) * r; };
  E.visible = (m) => !m.pide || !!E.tiene[m.pide];
  E.oye = { compra() {}, llave() {} };
  E.paga = (p) => { if (E.monedas + 1e-6 < p) return false; E.monedas -= p; return true; };
  E.compra = (id) => { if (!E.visible(por[id]) || !E.paga(E.precio(id))) return false; E.nivel[id]++; E.oye.compra(id); return true; };

  /** Suma de los premios de ese tipo ganados al vaciar campos. */
  E.premio = (que) => M.campos.reduce((s, q) => s + (q.premiado && q.premio[0] === que ? q.premio[1] : 0), 0);
  E.PREMIOS = { valor: (v) => `+${Math.round(v * 100)} % de monedas`, rapidez: (v) => `+${Math.round(v * 100)} % de rapidez`, fuerza: (v) => `+${v} de fuerza`, correr: (v) => `+${Math.round(v * 100)} % de velocidad`, robots: (v) => `Robots +${Math.round(v * 100)} %` };
  /** Por cuánto se multiplica lo que vale cada mata. */
  E.porMata = () => E.val('valor') * (1 + E.premio('valor')) * (E.fuente > 0 ? 2 : 1) * E.temporada;
  /** Vende lo que haya en `carga` ({n, por}), hasta `tope` matas. Devuelve las monedas. */
  E.vende = function (carga, tope = 1e9) {
    let n = 0, g = 0; for (let c = 0; c < M.campos.length && n < tope; c++) { const k = Math.min(carga.por[c], tope - n); if (!k) continue; carga.por[c] -= k; n += k; g += k * M.campos[c].vale * E.porMata(); K.Matas.vende(c, k); const q = M.campos[c]; if (!q.hecho && q.vendidas >= q.total) { q.hecho = true; const nuevo = !q.premiado; q.premiado = true; if (nuevo && M.puertas.some((p) => p.llave === c && !p.abierta)) q.llave = 1; E.oye.campo(q, nuevo); } }
    carga.n -= n; E.monedas += g; E.ganadas += g; return g;
  };
  E.carga = () => ({ n: 0, por: new Array(M.campos.length).fill(0) });
  E.llaves = () => M.campos.filter((q) => q.llave === 2 && M.puertas.some((p) => p.llave === q.i && !p.abierta)).length;
  /** Con todo vacío: vuelve a crecer y cada mata vale el doble. Lo comprado se queda. */
  E.acabado = () => M.campos.every((q) => q.hecho);
  E.nuevaTemporada = () => { if (!E.acabado()) return false; for (const q of M.campos) K.Matas.replanta(q); E.temporada *= 2; return true; };
  E.anda = (dt) => { if (E.fuente > 0) E.fuente = Math.max(0, E.fuente - dt); };
})();
