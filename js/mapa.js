/* MAPA — un solo mapa: el patio del granero en medio y las regiones alrededor, unidas por puertas.
   Aquí están las reglas del terreno: regiones, campos, alturas y por dónde se puede andar. No dibuja nada.
   Añadir un campo es añadir una línea a M.campos; las matas salen de nx × nz. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa = {};
  M.PASO = 0.2; // metros entre matas

  M.regiones = [
    { id: 'patio', nombre: 'El Granero', x0: -26, z0: -20, x1: 26, z1: 20 },
    { id: 'jardin', nombre: 'El Jardín', x0: -12, z0: 20, x1: 12, z1: 44 },
    { id: 'huerto', nombre: 'El Huerto Viejo', x0: 26, z0: -34, x1: 96, z1: 36 },
    { id: 'claro', nombre: 'El Claro', x0: -50, z0: -112, x1: 26, z1: -20 },
    { id: 'cantera', nombre: 'La Cantera', x0: -100, z0: -20, x1: -26, z1: 50 },
    { id: 'pradera', nombre: 'La Gran Pradera', x0: 26, z0: -246, x1: 226, z1: -34 },
  ];
  M.region = (id) => M.regiones.find((r) => r.id === id);

  /* cx, cz: centro; nx × nz: matas; h: altura del bancal; dura: tirones que aguanta cada mata; vale: monedas que paga;
     premio: lo que se queda para siempre al vaciarlo; base y punta: colores */
  const c = U.color;
  M.campos = [
    { nombre: 'El Jardín', region: 'jardin', cx: 0, cz: 30.5, nx: 42, nz: 21, h: 0.15, dura: 1, vale: 1, premio: ['valor', 0.1], base: c(0.13, 0.50, 0.10), punta: c(0.62, 0.90, 0.24) },
    { nombre: 'Bancal bajo', region: 'huerto', cx: 42, cz: 15, nx: 84, nz: 63, h: 0.3, dura: 1, vale: 1, premio: ['rapidez', 0.15], base: c(0.12, 0.52, 0.14), punta: c(0.55, 0.92, 0.30) },
    { nombre: 'Bancal medio', region: 'huerto', cx: 42, cz: -15, nx: 105, nz: 84, h: 1.3, dura: 1, vale: 1, premio: ['valor', 0.15], base: c(0.20, 0.52, 0.06), punta: c(0.80, 0.93, 0.22) },
    { nombre: 'Bancal alto', region: 'huerto', cx: 76, cz: 0, nx: 150, nz: 200, h: 2.4, dura: 2, vale: 2, premio: ['fuerza', 1], base: c(0.08, 0.47, 0.18), punta: c(0.45, 0.90, 0.38) },
    { nombre: 'Claro de la entrada', region: 'claro', cx: -34, cz: -38, nx: 126, nz: 105, h: 0.6, dura: 2, vale: 2, premio: ['correr', 0.1], base: c(0.05, 0.45, 0.17), punta: c(0.44, 0.92, 0.40) },
    { nombre: 'Claro del arroyo', region: 'claro', cx: 3, cz: -40, nx: 210, nz: 126, h: 1.2, dura: 3, vale: 3, premio: ['valor', 0.2], base: c(0.10, 0.50, 0.12), punta: c(0.62, 0.95, 0.35) },
    { nombre: 'Claro grande', region: 'claro', cx: -12, cz: -87, nx: 320, nz: 210, h: 2.2, dura: 4, vale: 4, premio: ['robots', 0.25], base: c(0.04, 0.42, 0.20), punta: c(0.40, 0.90, 0.46) },
    { nombre: 'Cantera seca', region: 'cantera', cx: -52, cz: -5, nx: 210, nz: 105, h: -0.6, dura: 3, vale: 3, premio: ['valor', 0.2], base: c(0.26, 0.46, 0.05), punta: c(0.84, 0.92, 0.30) },
    { nombre: 'Cantera honda', region: 'cantera', cx: -50, cz: 31, nx: 210, nz: 147, h: -1.8, dura: 4, vale: 4, premio: ['fuerza', 2], base: c(0.22, 0.38, 0.06), punta: c(0.68, 0.80, 0.26) },
    { nombre: 'Cantera del fondo', region: 'cantera', cx: -87, cz: 15, nx: 84, nz: 250, h: 0.6, dura: 5, vale: 5, premio: ['robots', 0.25], base: c(0.18, 0.42, 0.10), punta: c(0.80, 0.95, 0.46) },
    { nombre: 'Pradera del sur', region: 'pradera', cx: 136, cz: -50, nx: 840, nz: 120, h: 1.4, dura: 6, vale: 7, premio: ['valor', 0.5], base: c(0.05, 0.42, 0.20), punta: c(0.52, 0.92, 0.50) },
    { nombre: 'La Gran Pradera', region: 'pradera', cx: 136, cz: -194, nx: 840, nz: 460, h: 3, dura: 8, vale: 9, premio: ['valor', 1], base: c(0.06, 0.45, 0.16), punta: c(0.55, 0.95, 0.38) },
    { nombre: 'Loma del Viento', region: 'pradera', cx: 92.5, cz: -105, nx: 405, nz: 370, h: 4, dura: 7, vale: 8, premio: ['robots', 0.5], base: c(0.16, 0.48, 0.08), punta: c(0.76, 0.95, 0.30) },
    { nombre: 'Pradera Honda', region: 'pradera', cx: 179.5, cz: -105, nx: 405, nz: 370, h: 0.8, dura: 7, vale: 8, premio: ['valor', 0.5], base: c(0.05, 0.42, 0.24), punta: c(0.44, 0.90, 0.52) },
  ];
  /* cada puerta pide la llave que da un campo; x, z: centro; dir: por dónde corre la valla */
  M.puertas = [
    { nombre: 'Puerta del Granero', x: 0, z: 20, dir: 'x', llave: 0, a: 'patio' },
    { nombre: 'Puerta del Huerto', x: 26, z: 6, dir: 'z', llave: null, a: 'huerto' },
    { nombre: 'Puerta del Claro', x: -16, z: -20, dir: 'x', llave: 2, a: 'claro' },
    { nombre: 'Puerta de la Cantera', x: -26, z: 10, dir: 'z', llave: 3, a: 'cantera' },
    { nombre: 'Puerta de la Pradera', x: 26, z: -62, dir: 'z', llave: 6, a: 'pradera' },
    { nombre: 'Atajo de la Pradera', x: 60, z: -34, dir: 'x', llave: 8, a: 'pradera' },
  ];
  M.puertas.forEach((p, i) => { p.i = i; p.abierta = p.llave === null; p.giro = p.abierta ? 1 : 0; });

  M.LIM = { x0: -106, z0: -252, ancho: 348, fondo: 312, cx: 63, cz: -95 }; // lo que ocupa todo, y su centro
  M.total = 0;
  M.campos.forEach((q, i) => {
    q.i = i; q.total = q.nx * q.nz; M.total += q.total; q.r = M.region(q.region); (q.r.campos = q.r.campos || []).push(q); q.color = q.punta;
    q.x0 = q.cx - q.nx * M.PASO / 2; q.x1 = q.cx + q.nx * M.PASO / 2; q.z0 = q.cz - q.nz * M.PASO / 2; q.z1 = q.cz + q.nz * M.PASO / 2; q.vendidas = 0; q.hecho = false; q.llave = 0; // llave: 0 no, 1 esperando en el pedestal, 2 recogida
  });
  M.regiones.forEach((r) => { r.campos = r.campos || []; });
  // el letrero y el pedestal van en la esquina más cercana a la entrada de su región
  const entrada = { jardin: [-9, 44], huerto: [26, 6], claro: [-16, -20], cantera: [-26, 10], pradera: [26, -62] };
  for (const q of M.campos) { const [ex, ez] = entrada[q.region], sx = ex > q.cx ? 1 : -1, sz = ez > q.cz ? 1 : -1; q.lx = (sx > 0 ? q.x1 : q.x0) + sx * 0.5; q.lz = (sz > 0 ? q.z1 : q.z0) + sz * 1; q.px = q.lx - sx * 2.6; q.pz = q.lz + sz * 0.3; }

  const lejosDe = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
  M.alto = function (x, z) {
    let s = 0, w = 0, fuera = 1e9;
    for (const q of M.campos) { const d = lejosDe(q, x, z); if (d < 9) { const k = 1 - U.suave(1.2, 9, d); s += k * q.h; w += k; } }
    const p = M.regiones[0], dp = Math.hypot(Math.max(Math.abs(x) - p.x1 + 4, 0), Math.max(Math.abs(z) - p.z1 + 4, 0)); if (dp < 9) w += 1 - U.suave(0, 9, dp);
    for (const r of M.regiones) { const d = lejosDe(r, x, z); if (d < fuera) fuera = d; }
    const loma = 0.55 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.08) + 0.25 * Math.sin(x * 0.15 + z * 0.11) + 0.3;
    let h = s / Math.max(1, w) + (1 - Math.min(1, w)) * loma;
    if (fuera > 2) h += U.suave(2, 75, fuera) * (13 + 7 * Math.sin(x * 0.033 + z * 0.021) + 5 * Math.sin(z * 0.047 - x * 0.026));
    return h;
  };
  M.lejosDeTodo = (x, z) => { let d = 1e9; for (const r of M.regiones) d = Math.min(d, lejosDe(r, x, z)); return d; };
  M.regionEn = (x, z) => M.regiones.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null;
  M.campoEn = (x, z, borde = 0) => M.campos.find((q) => x > q.x0 - borde && x < q.x1 + borde && z > q.z0 - borde && z < q.z1 + borde) || null;

  /* ------------------------------------------------------------- andar */
  M.redondos = []; M.muros = []; // {x, z, r} y {x0, z0, x1, z1}
  M.libre = function (x, z, r = 0.45) {
    for (const q of M.regiones) if (x > q.x0 + r && x < q.x1 - r && z > q.z0 + r && z < q.z1 - r) return true;
    for (const p of M.puertas) if (p.abierta) { const a = p.dir === 'x' ? x - p.x : z - p.z, b = p.dir === 'x' ? z - p.z : x - p.x; if (Math.abs(a) < 1.9 - r && Math.abs(b) < 1.2) return true; }
    return false;
  };
  const pos = [0, 0];
  /** Va de (x0, z0) a (x1, z1) resbalando por vallas, muros y cosas redondas. Devuelve siempre la misma pareja. */
  M.mueve = function (x0, z0, x1, z1, r = 0.45) {
    let x = x1, z = z1; if (!M.libre(x, z, r)) { if (M.libre(x1, z0, r)) z = z0; else if (M.libre(x0, z1, r)) x = x0; else { x = x0; z = z0; } }
    const bx = x, bz = z;
    for (const o of M.redondos) { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz), m = o.r + r; if (l < m) { const k = l > 0.001 ? m / l : 0; x = o.x + (k ? dx * k : m); z = o.z + dz * k; } }
    for (const o of M.muros) if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) { const a = x - o.x0 + r, b = o.x1 + r - x, d = z - o.z0 + r, e = o.z1 + r - z, m = Math.min(a, b, d, e); if (m === a) x = o.x0 - r; else if (m === b) x = o.x1 + r; else if (m === d) z = o.z0 - r; else z = o.z1 + r; }
    if ((x !== bx || z !== bz) && !M.libre(x, z, r)) { x = x0; z = z0; }
    pos[0] = x; pos[1] = z; return pos;
  };
})();
