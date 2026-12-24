/* CAMPO — las reglas del mapa: zonas, qué está cortado, precios y vallas.
   El corte vive en una sola textura para todo el mapa, con una celda cada 8 cm:
     R = cortado (0 o 255), G y B = hacia dónde iba la podadora (128 = sin peinar).
   Aquí no se dibuja nada: hierba.js sube a la tarjeta solo el trozo que cambia. */
'use strict';
(function () {
  const U = K.U, C = K.Campo = {};
  const BALDOSA = C.BALDOSA = 4, CELDA = C.CELDA = 0.08, LADO = C.LADO = 50, POR_MATA = C.POR_MATA = 7;
  C.MATAS = 1760;                                   // por baldosa: 110 por m²
  C.DENSIDAD = C.MATAS * POR_MATA / (BALDOSA * BALDOSA);
  C.COLS = 3; C.FILAS = 2; C.ANCHO = 60; C.LARGO = 48;  // cada zona, en metros (múltiplos de 4)
  C.PRECIOS = [90000, 400000, 1200000, 2500000, 5000000]; // la primera que abras, la segunda…
  C.ACABA = 0.97;                                   // desde aquí lo que queda cae solo
  C.MARGEN = 0.6;                                   // lo que la podadora se separa de una valla

  const c = U.color, zona = (nombre, base, punta, seca, segada, alto, flores) => ({ nombre, base, punta, seca, segada, alto, flores });
  C.zonas = [
    zona('Trigal seco', c(0.42, 0.27, 0.08), c(0.88, 0.67, 0.24), c(0.97, 0.82, 0.42), c(0.93, 0.80, 0.50), 1.35, 0),
    zona('Campo de lavanda', c(0.17, 0.22, 0.20), c(0.53, 0.34, 0.82), c(0.70, 0.48, 0.90), c(0.62, 0.70, 0.46), 1.1, 0),
    zona('Prado otoñal', c(0.34, 0.12, 0.05), c(0.88, 0.36, 0.12), c(0.96, 0.62, 0.18), c(0.92, 0.66, 0.36), 1, 250),
    zona('Pradera de flores', c(0.06, 0.27, 0.10), c(0.30, 0.66, 0.26), c(0.50, 0.76, 0.32), c(0.56, 0.84, 0.40), 1, 5000),
    zona('Jardín de casa', c(0.07, 0.25, 0.05), c(0.36, 0.66, 0.13), c(0.62, 0.74, 0.20), c(0.58, 0.85, 0.27), 1, 800),
    zona('Hierba alta', c(0.02, 0.19, 0.14), c(0.08, 0.52, 0.36), c(0.24, 0.66, 0.42), c(0.38, 0.74, 0.48), 1.9, 0),
  ];
  C.TX = C.ANCHO / BALDOSA; C.TZ = C.LARGO / BALDOSA;
  const W = C.W = C.TX * C.COLS * LADO, H = C.H = C.TZ * C.FILAS * LADO;
  C.x0 = -C.ANCHO * C.COLS / 2; C.z0 = -C.LARGO * C.FILAS / 2; C.x1 = -C.x0; C.z1 = -C.z0;
  C.zonas.forEach((z, i) => Object.assign(z, { i, x0: C.x0 + (i % C.COLS) * C.ANCHO, z0: C.z0 + Math.floor(i / C.COLS) * C.LARGO, total: C.TX * C.TZ * C.MATAS * POR_MATA, cortadas: 0, abierta: i === 4, frente: 1000, restos: null }));
  for (const z of C.zonas) { z.x1 = z.x0 + C.ANCHO; z.z1 = z.z0 + C.LARGO; }
  C.total = C.zonas.reduce((s, z) => s + z.total, 0);

  /* Las matas de una baldosa, siempre las mismas; cada baldosa del mapa las gira 0, 90, 180 o 270 grados. */
  const rnd = U.azar(7); C.matas = [];
  for (let i = 0; i < C.MATAS; i++) C.matas.push([rnd() * BALDOSA, rnd() * BALDOSA]);
  const gira = (x, z, r) => { x -= 2; z -= 2; return r === 0 ? [x + 2, z + 2] : r === 1 ? [2 - z, x + 2] : r === 2 ? [2 - x, 2 - z] : [z + 2, 2 - x]; };
  const patron = [0, 1, 2, 3].map((r) => { const p = new Uint8Array(LADO * LADO); for (const [x, z] of C.matas) { const [a, b] = gira(x, z, r); p[Math.min(LADO - 1, b / CELDA | 0) * LADO + Math.min(LADO - 1, a / CELDA | 0)] += POR_MATA; } return p; });
  C.giros = new Uint8Array(C.TX * C.COLS * C.TZ * C.FILAS).map(() => rnd() * 4 | 0);
  const briznas = (cx, cz) => patron[C.giros[(cz / LADO | 0) * C.TX * C.COLS + (cx / LADO | 0)]][(cz % LADO) * LADO + cx % LADO];

  const pix = C.pix = new Uint8Array(W * H * 4); new Uint32Array(pix.buffer).fill(0xff808000);
  /** Trozo de textura pendiente de subir: [x0, z0, x1, z1] en celdas, o null. */
  C.sucio = null;
  const mancha = (a, b, d, e) => { const s = C.sucio; if (!s) C.sucio = [a, b, d, e]; else { s[0] = Math.min(s[0], a); s[1] = Math.min(s[1], b); s[2] = Math.max(s[2], d); s[3] = Math.max(s[3], e); } };
  const celdas = (z) => [Math.round((z.x0 - C.x0) / CELDA), Math.round((z.z0 - C.z0) / CELDA), Math.round((z.x1 - C.x0) / CELDA) - 1, Math.round((z.z1 - C.z0) / CELDA) - 1];

  C.banco = 0; C.oye = { corta() {}, acaba() {}, abre() {} };
  C.progreso = (z) => z.cortadas / z.total;
  C.zonaEn = (x, z) => C.zonas.find((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1) || null;
  const suma = (z, n) => { if (!n) return; z.cortadas += n; C.banco += n; C.oye.corta(n, z); };

  /** Corta lo que haya a menos de `radio` del tramo a → b. Devuelve cuántas briznas cayeron. */
  C.corta = function (ax, az, bx, bz, radio) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 < 1e-7) return 0;
    const l = Math.sqrt(l2), g = Math.round((dx / l * 0.5 + 0.5) * 255), b = Math.round((dz / l * 0.5 + 0.5) * 255), r2 = radio * radio; let todo = 0;
    for (const z of C.zonas) {
      if (!z.abierta || z.restos || z.frente < 1000) continue; const q = celdas(z);
      const i0 = Math.max(q[0], Math.floor((Math.min(ax, bx) - radio - C.x0) / CELDA)), i1 = Math.min(q[2], Math.ceil((Math.max(ax, bx) + radio - C.x0) / CELDA));
      const j0 = Math.max(q[1], Math.floor((Math.min(az, bz) - radio - C.z0) / CELDA)), j1 = Math.min(q[3], Math.ceil((Math.max(az, bz) + radio - C.z0) / CELDA));
      if (i0 > i1 || j0 > j1) continue; let n = 0;
      for (let j = j0; j <= j1; j++) {
        const pz = (j + 0.5) * CELDA + C.z0 - az;
        for (let i = i0; i <= i1; i++) {
          const px = (i + 0.5) * CELDA + C.x0 - ax; let t = (px * dx + pz * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = px - dx * t, ez = pz - dz * t; if (ex * ex + ez * ez > r2) continue;
          const p = (j * W + i) * 4; if (!pix[p]) { pix[p] = 255; n += briznas(i, j); }
          pix[p + 1] = g; pix[p + 2] = b; // lo ya cortado también se vuelve a peinar
        }
      }
      mancha(i0, j0, i1, j1); suma(z, n); todo += n;
      if (z.cortadas < z.total && C.progreso(z) >= C.ACABA) remata(z, bx, bz);
    }
    return todo;
  };

  /** Lo poco que queda cae solo, de lo más cercano a lo más lejano. */
  function remata(z, x, zz) {
    const q = celdas(z), cx = (x - C.x0) / CELDA, cz = (zz - C.z0) / CELDA, r = [];
    for (let j = q[1]; j <= q[3]; j++) for (let i = q[0]; i <= q[2]; i++) if (!pix[(j * W + i) * 4]) r.push([i, j, (i - cx) * (i - cx) + (j - cz) * (j - cz)]);
    r.sort((a, b) => b[2] - a[2]); z.restos = r;
  }
  /** Qué está cortado en una zona, un bit por celda, y al revés (null = toda). Para guardar la partida. */
  C.lee = (z) => { const q = celdas(z), b = new Uint8Array(Math.ceil((q[2] - q[0] + 1) * (q[3] - q[1] + 1) / 8)); let k = 0; for (let j = q[1]; j <= q[3]; j++) for (let i = q[0]; i <= q[2]; i++, k++) if (pix[(j * W + i) * 4]) b[k >> 3] |= 1 << (k & 7); return b; };
  C.pone = (z, b) => { const q = celdas(z); let k = 0, n = 0; for (let j = q[1]; j <= q[3]; j++) for (let i = q[0]; i <= q[2]; i++, k++) if (!b || (b[k >> 3] >> (k & 7)) & 1) { pix[(j * W + i) * 4] = 255; n += briznas(i, j); } z.cortadas = n; mancha(...q); };
  /** Vuelve a crecer desde el centro, en una ola. */
  C.crece = function (z) {
    if (!z.cortadas || z.frente < 1000) return; const q = celdas(z), u = new Uint32Array(pix.buffer);
    for (let j = q[1]; j <= q[3]; j++) u.fill(0xff808000, j * W + q[0], j * W + q[2] + 1);
    mancha(...q); z.cortadas = 0; z.restos = null; z.frente = 0;
  };
  C.anda = function (dt) {
    for (const z of C.zonas) {
      if (z.frente < 1000) { z.frente += dt * 26; if (z.frente > 43) z.frente = 1000; }
      if (!z.restos) continue; let n = 0;
      for (let k = Math.max(1, Math.round(11000 * dt)); k > 0 && z.restos.length; k--) { const [i, j] = z.restos.pop(); pix[(j * W + i) * 4] = 255; n += briznas(i, j); mancha(i, j, i, j); }
      suma(z, n); if (!z.restos.length) { z.restos = null; C.oye.acaba(z); }
    }
  };

  const dentro = (z, x, zz, m) => x > z.x0 - m && x < z.x1 + m && zz > z.z0 - m && zz < z.z1 + m;
  const libre = (x, z) => x > C.x0 + C.MARGEN && x < C.x1 - C.MARGEN && z > C.z0 + C.MARGEN && z < C.z1 - C.MARGEN && !C.zonas.some((q) => !q.abierta && dentro(q, x, z, C.MARGEN));
  /** Mueve de a hacia b resbalando por las vallas. */
  C.resbala = (ax, az, bx, bz) => { const x = libre(bx, az) ? bx : ax; return [x, libre(x, bz) ? bz : az]; };
  /** La zona cerrada que hay al otro lado de la valla, si la hay. Por la esquina no vale. */
  C.vecina = (x, z, m) => C.zonas.find((q) => !q.abierta && dentro(q, x, z, m) && ((x >= q.x0 && x <= q.x1) || (z >= q.z0 && z <= q.z1))) || null;
  C.precio = () => C.PRECIOS[Math.min(C.PRECIOS.length, C.zonas.filter((z) => z.abierta).length) - 1];
  C.abre = (z) => { const p = C.precio(); if (z.abierta || C.banco < p) return false; C.banco -= p; z.abierta = true; C.oye.abre(z); return true; };
})();
