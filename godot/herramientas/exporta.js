/* Saca del juego web todo lo que la versión de Godot necesita: números, textos, figuras, dibujos y el sitio de cada mata.
   Así no hay nada copiado a mano: si cambia el juego web, se vuelve a pasar y listo.
     node godot/herramientas/exporta.js        (necesita Playwright con Chromium)
   Escribe en godot/datos/: juego.json (reglas y textos), mundo.json + mundo.bin.gz (figuras), matas.bin.gz (césped), alturas.bin.gz,
   y los dibujos .png. Las figuras las lee guiones/modelos.gd, y ahí está explicado el formato. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..', '..'), SALE = path.join(__dirname, '..', 'datos'); fs.mkdirSync(SALE, { recursive: true });
const CAMINOS = (0, eval)(/const CAMINOS = (\[\[.*?\]\]);/.exec(fs.readFileSync(path.join(RAIZ, 'js/escenario.js'), 'utf8'))[1]);

/* Antes de que main.js monte el mundo se envuelven las funciones que hacen figuras, para poner nombre a las partes que se mueven. */
function prepara() {
  const real = window.setTimeout; let guarda = null; window.setTimeout = (f, ms, ...a) => { if (ms === 30 && !guarda && window.K && K.UI) { guarda = f; return 0; } return real(f, ms, ...a); };
  window.EMPIEZA = () => {
    const nom = (o, n) => { if (o) o.name = n; }, mol = K.Molinos.haz, bi = K.Bichos.haz, gu = K.Manos.guante, esp = K.Escenario.esparce;
    K.Molinos.haz = (g) => { const f = mol(g); nom(f.g, 'molino'); nom(f.aspas, 'aspas'); nom(f.telas, 'telas'); nom(f.tapa, 'tapa'); return f; };
    K.Bichos.haz = (t) => { const b = bi(t); for (const k of ['cuerpo', 'cabeza', 'llave', 'rodillo', 'concha']) nom(b[k], k); (b.patas || []).forEach((q, i) => { nom(q, 'pata' + i); q.userData.guarda = { a: q.userData.a, f: q.userData.f, l: q.userData.l }; }); (b.tijeras || []).forEach((q, i) => nom(q, 'tijera' + i)); b.ojos.forEach((q, i) => nom(q, 'ojo' + i)); return b; };
    let man = 0; K.Manos.guante = (izq) => { const n = gu(izq), m = n.g.children[0]; nom(n.g, 'guante'); nom(m, 'palma'); const l = m.children.filter((q) => q.isGroup); l.forEach((q, i) => { nom(q, i < 4 ? 'dedo' + i : 'pulgar'); nom(q.children.find((c) => c.isGroup), 'punta'); }); man++; return n; };
    K.Escenario.esparce = (esc, geo, mat, sitios, coloca, sombra, lejos, lado, sencilla) => { const n = esc.children.length; esp(esc, geo, mat, sitios, coloca, sombra, lejos, lado, sencilla); for (const m of esc.children.slice(n)) { m.userData.lejos = lejos || 0; m.userData.sencilla = sencilla || null; } };
    guarda();
  };
}

function saca(CAMINOS) {
  const M = K.Mapa, E = K.Eco, C = K.Cosas, Q = K.Matas, U = K.U, H = K.Herramientas, R = K.Robots, esc = K.escena(), cam = K.camara(), d = {}, r4 = (v) => Math.round(v * 1e4) / 1e4, lin = (c) => [c.r, c.g, c.b].map((v) => Math.round(v * 1e5) / 1e5);
  const enIdiomas = (f) => { const s = {}; for (const id of ['es', 'en']) { K.Idioma.id = id; s[id] = f(); } K.Idioma.id = 'es'; return s; };
  /* ---- reglas */
  d.titulo = K.TITULO; d.lim = M.LIM; d.paso = M.PASO; d.total = M.total; d.caminos = CAMINOS;
  d.regiones = M.regiones.map(({ id, nombre, x0, z0, x1, z1 }) => ({ id, nombre, x0, z0, x1, z1 }));
  const matas = K.Estaciones.lista; // colores ya naturalizados
  d.campos = M.campos.map((q) => ({ nombre: q.nombre, region: q.region, cx: q.cx, cz: q.cz, nx: q.nx, nz: q.nz, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, dura: q.dura, vale: q.vale, premio: q.premio, total: q.total, primera: q.primera, lx: q.lx, lz: q.lz, px: q.px, pz: q.pz, fijo: !!q.fijo, luce: !!q.luce, laberinto: !!q.hay, base: lin(U.comun.uBase.value[q.i]), punta: lin(U.comun.uPunta.value[q.i]) }));
  d.puertas = M.puertas.map((p) => ({ nombre: p.nombre, x: p.x, z: p.z, dir: p.dir, llave: p.llave === null ? -1 : p.llave, a: p.a }));
  d.redondos = M.redondos.map((o) => [r4(o.x), r4(o.z), r4(o.r)]); d.muros = M.muros.map((o) => [o.x0, o.z0, o.x1, o.z1]);
  { const l = []; for (let j = 0; j < 21; j++) for (let i = 0; i < 13; i++) { const x = -102 + i * 4, z = -108 + j * 4, a = M.despega(x + 0.01, z + 2), b = M.despega(x + 3.99, z + 2), c = M.despega(x + 2, z + 0.01), e = M.despega(x + 2, z + 3.99); l.push((a[0] > x + 0.1 ? 1 : 0) | (b[0] < x + 3.9 ? 2 : 0) | (c[1] > z + 0.1 ? 4 : 0) | (e[1] < z + 3.9 ? 8 : 0)); } d.laberinto = l; } // paredes de cada casilla: oeste 1, este 2, norte 4, sur 8
  const N = 60; d.mejoras = E.lista.map((m) => { const n = m.fijo ? m.tope : m.tope + 16; const q = { id: m.id, grupo: m.grupo, nombre: m.nombre, base: m.base, sube: m.sube, tope: m.tope, fijo: !!m.fijo, pide: m.pide || '', val: [] }; for (let i = 0; i <= n; i++) q.val.push(Math.round(m.val(i) * 1e6) / 1e6); q.que = enIdiomas(() => { const l = []; for (let i = 0; i <= n; i++) l.push(String(m.que(i))); return l; }); return q; });
  d.raices = E.raices.map((m) => { const q = { id: m.id, nombre: m.nombre, tope: m.tope, val: [] }; for (let i = 0; i <= m.tope; i++) q.val.push(m.val(i)); q.que = enIdiomas(() => { const l = []; for (let i = 0; i <= m.tope; i++) l.push(String(m.que(i))); return l; }); return q; });
  d.grupos = E.GRUPOS; d.herramientas = H.lista.map((h) => ({ ...h }));
  d.molinos = C.EMBUDOS.map((q) => ({ region: q.id, x: q.x, z: q.z, giro: q.giro, precio: q.precio, bx: q.bx, by: q.by, bz: q.bz }));
  d.cofres = C.COFRES.map((c) => ({ x: c.x, z: c.z, oro: c.oro, giro: c.giro })); d.fuentes = C.FUENTES.map((f) => ({ x: f.x, z: f.z }));
  d.bichos = R.lista.map((r) => ({ tipo: r.tipo, region: r.region.id, x: r.x0, z: r.z0, precio: r.precio, giro: r.giro })); d.nombreBicho = { segador: R.TIPOS.segador.nombre, recogedor: R.TIPOS.recogedor.nombre, cargador: R.TIPOS.cargador.nombre };
  d.gigantes = K.Gigantes.lista.map((g) => ({ region: g.region.id, x: g.x, z: g.z, vida: g.vida, paga: g.paga, talla: g.talla }));
  d.hallazgos = K.Hallazgos.lista.map((o) => [r4(o.x), r4(o.z), o.campo.i]); d.dientes = K.Sorpresas.dientes.map((o) => [r4(o.x), r4(o.z), o.campo.i, r4(o.alto), r4(o.gira)]);
  K.escena().traverse((o) => { const at = o.geometry && o.geometry.attributes; if (at && at.iY) d.charcos = Array.from({ length: at.iA.count }, (_, i) => [0, 1, 2, 3].map((k) => r4(at.iA.array[i * 4 + k]))); }); // la luz del suelo de la cueva
  d.estaciones = K.Estaciones.lista.map((s) => ({ nombre: s.nombre, tinte: lin(s.tinte), tinte2: lin(s.tinte2), k: s.k, mata0: lin(s.mata[0]), mata1: lin(s.mata[1]), matak: s.mata[2], sol: lin(s.sol), fuerza: s.fuerza, cielo: lin(s.cielo), suelo: lin(s.suelo), luz: s.luz, cenit: lin(s.cenit), raso: lin(s.raso), nubes: s.nubes, cae: s.cae }));
  d.mosaicos = K.Mosaicos.datos; d.textos = K.Idioma.textos; d.logros = K.Logros.lista.map((l) => ({ id: l.id, nombre: l.nombre, que: l.que, meta: l.n() ? l.n()[1] : 0 }));

  /* ---- césped: por cada mata, su sitio, su trozo de 12 × 12 m y su hueco en él; en cada trozo van antes las que se ven de lejos */
  const n = M.total, lim = M.LIM, X = new Float32Array(n), Z = new Float32Array(n), gt = new Uint8Array(n * 2), PT = 64 * 57 * 4, campo = new Uint8Array(n), trozo = new Uint16Array(n), hueco = new Uint16Array(n), rnd = U.azar(77), TW = lim.ancho / 12; let i = 0;
  for (const q of M.campos) for (let b = 0; b < q.nz; b++) for (let a = 0; a < q.nx; a++) { if (!M.lleva(q, a, b)) continue; rnd(); rnd(); gt[i * 2] = Math.min(255, rnd() * 256); gt[i * 2 + 1] = Math.min(255, rnd() * 256); X[i] = Q.x[i]; Z[i] = Q.z[i]; campo[i] = q.i; i++; }
  const por = new Map(), clase = (i) => { const h = Math.imul(i + 1, 0x9e3779b1) >>> 28; return h === 0 ? 0 : h < 4 ? 1 : 2; }; for (i = 0; i < n; i++) { const k = Math.floor((Z[i] - lim.z0) / 12) * TW + Math.floor((X[i] - lim.x0) / 12); (por.get(k) || por.set(k, [[], [], []]).get(k))[clase(i)].push(i); }
  d.trozos = []; for (const [k, l] of [...por].sort((a, b) => a[0] - b[0])) { const t = d.trozos.length; [...l[0], ...l[1], ...l[2]].forEach((m, j) => { trozo[m] = t; hueco[m] = j; }); d.trozos.push([k % TW, Math.floor(k / TW), l[0].length, l[0].length + l[1].length, l[0].length + l[1].length + l[2].length]); }
  /* un dibujo de 64 × 57 por trozo, con un punto por mata: x y z desde el centro, giro, y campo + talla. Números cortos de 16 bits */
  const medio = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return (v) => { f[0] = v; const x = u[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112, m = x >>> 13 & 1023; return e <= 0 ? s : Math.min(0x7bff, (e << 10 | m) + (x >>> 12 & 1)) | s; }; })(), sitio = new Uint16Array(d.trozos.length * PT);
  for (i = 0; i < n; i++) { const t = d.trozos[trozo[i]], o = trozo[i] * PT + hueco[i] * 4; sitio[o] = medio(X[i] - lim.x0 - t[0] * 12 - 6); sitio[o + 1] = medio(Z[i] - lim.z0 - t[1] * 12 - 6); sitio[o + 2] = medio(gt[i * 2] / 256); sitio[o + 3] = medio(campo[i] + gt[i * 2 + 1] / 256 * 0.95 + 0.02); }
  /* las matas de cada metro cuadrado, seguidas: buscar cerca de un sitio no depende de cuántas haya */
  const W = lim.ancho, F = lim.fondo, ini = new Int32Array(W * F + 1), orden = new Int32Array(n), celda = (i) => Math.floor(Z[i] - lim.z0) * W + Math.floor(X[i] - lim.x0); for (i = 0; i < n; i++) ini[celda(i) + 1]++; for (i = 0; i < W * F; i++) ini[i + 1] += ini[i]; const va = ini.slice(); for (i = 0; i < n; i++) orden[va[celda(i)]++] = i;

  /* ---- alturas cada metro, y dónde hay hierba corta de adorno (medio metro por punto) */
  const A = { x0: lim.cx - 265, z0: lim.cz - 250, w: 531, h: 501 }, alt = new Float32Array(A.w * A.h); for (let b = 0; b < A.h; b++) for (let a = 0; a < A.w; a++) alt[b * A.w + a] = M.alto(A.x0 + a, A.z0 + b); d.alturas = A;
  const P = { x0: lim.x0 - 46, z0: lim.z0 - 46, w: (lim.ancho + 92) * 2, h: (lim.fondo + 92) * 2 }, cv = document.createElement('canvas'), g2 = cv.getContext('2d'); cv.width = P.w; cv.height = P.h; const im = g2.createImageData(P.w, P.h); for (let b = 0; b < P.h; b++) for (let a = 0; a < P.w; a++) { const x = P.x0 + (a + 0.5) / 2, z = P.z0 + (b + 0.5) / 2, no = M.campoEn(x, z, 0.35) || M.enCueva(x, z, 3) || K.Escenario.cercaCamino(x, z, 0.05) || (Math.abs(x) < 8.2 && z > -17.2 && z < -7.8) || Math.hypot(x * 0.8, z + 2) < 7.2, o = (b * P.w + a) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = no ? 0 : 255; im.data[o + 3] = 255; } g2.putImageData(im, 0, 0); d.prado = P;

  /* ---- figuras */
  const mundo = { mallas: [], materiales: [], nodos: [] }, trozosBin = []; let largo = 0; const mete = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength), o = largo; trozosBin.push(u); largo += u.length; const f = (4 - largo % 4) % 4; if (f) { trozosBin.push(new Uint8Array(f)); largo += f; } return o; };
  /* guantes: la piel con los dedos estirados y qué dedo mueve cada vértice; los dobla un esqueleto en guiones/utiles.gd */
  const MA = K.Manos, sin = MA.esculpe(), guantes = [], tela = MA.tela(); cam.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count === sin.p.length / 3) guantes.push(o); }); if (guantes.length !== 2) throw Error('No aparecen los guantes');
  guantes.forEach((o) => { const g = o.geometry; g.userData.guante = true; g.attributes.position.array.set(sin.p); g.attributes.normal.array.set(sin.n); g.setAttribute('aH', new THREE.BufferAttribute(sin.w, 3)); o.userData.guarda = { dedos: MA.DEDOS, pulgar: MA.PULGAR }; });
  const mats = new Map(), copas = [], gam = (v) => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2));
  /** Qué sombreador le toca a un material: ver guiones/modelos.gd. null si se hace en Godot aparte. */
  function mat(m, g) {
    const src = String(m.onBeforeCompile), clave = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; let q = null;
    if (m === tela) q = { t: 'tela' };
    else if (m.isMeshPhongMaterial) q = { t: 'mate', mancha: /^(gasta|paleta)/.test(clave) ? 1 : 0, emi: lin(m.emissive), dos: m.side === 2 };
    else if (m.isMeshLambertMaterial && m.map) { let k = copas.indexOf(m.map); if (k < 0) { k = copas.length; copas.push(m.map); } q = { t: 'copa', dibujo: k }; }
    else if (m.isMeshLambertMaterial) q = /Object\.assign\(s\.uniforms, u\)/.test(src) ? { t: 'suelo' } : /gl_FrontFacing/.test(src) ? { t: 'boveda' } : { t: 'montes' };
    else if (m.isMeshBasicMaterial && m.vertexColors) q = { t: 'punado' };
    else if (m.isMeshBasicMaterial) q = { t: 'luz', color: lin(m.color), op: m.transparent ? m.opacity : 1, dos: m.side === 2 };
    else if (m.isShaderMaterial && g.attributes.aD) q = { t: 'gigante', a: lin(m.uniforms.uA.value), b: lin(m.uniforms.uB.value), luce: m.uniforms.uLuce.value };
    else if (m.isShaderMaterial && /0\.42, 0\.74, 0\.92/.test(m.fragmentShader)) q = { t: 'cascada' };
    if (!q) return -1; const s = JSON.stringify(q); if (!mats.has(s)) { mats.set(s, mundo.materiales.length); mundo.materiales.push(q); } return mats.get(s);
  }
  const hechas = new Map(), porFirma = new Map();
  /** Guarda una geometría con los vértices repetidos juntados. Color (con la veta en alfa), brillo (color y dureza) y sitio de la veta van por vértice. */
  function malla(g, m) {
    const clave = g.userData.guante ? 'guante' : g.uuid + (m.isMeshPhongMaterial && !g.attributes.aC ? m.uuid : ''); if (hechas.has(clave)) return hechas.get(clave);
    const at = g.attributes, p = at.position, no = at.normal, idx = g.index ? g.index.array : null, cuantos = idx ? idx.length : p.count, pale = !!at.aC, veta = pale || /true/.test(m.customProgramCacheKey ? m.customProgramCacheKey() : ''), quiereV = m.isMeshPhongMaterial && !!at.aV && (pale || veta), mapa = new Map(), I = [], P3 = [], N3 = [], CO = [], BR = [], V3 = [], UV = [], H3 = [], ex = at.aD, conUV = !!at.uv && (!!m.map || (m.isShaderMaterial && !ex));
    const rs = (a, i, k) => a.getComponent(i, k), q3 = (v) => Math.round(v * 2000); let firma = cuantos + '|';
    for (let j = 0; j < cuantos; j++) {
      const i = idx ? idx[j] : j, x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = no ? no.getX(i) : 0, ny = no ? no.getY(i) : 1, nz = no ? no.getZ(i) : 0; let c = [255, 255, 255, 0], b = [0, 0, 0, 0], v = [0, 0, 0], t = [0, 0];
      if (pale) { c = [gam(rs(at.aC, i, 0)), gam(rs(at.aC, i, 1)), gam(rs(at.aC, i, 2)), rs(at.aC, i, 3) > 0.5 ? 255 : 0]; const w = rs(at.aS, i, 3); b = [gam(rs(at.aS, i, 0)), gam(rs(at.aS, i, 1)), gam(rs(at.aS, i, 2)), Math.min(127, Math.round((w * 2 % 1) * 128)) + (w > 0.5 ? 128 : 0)]; }
      else { const k = m.color || { r: 1, g: 1, b: 1 }, h = at.color && m.vertexColors ? [rs(at.color, i, 0), rs(at.color, i, 1), rs(at.color, i, 2)] : [1, 1, 1]; c = m.isMeshPhongMaterial || at.color ? [gam(k.r * h[0]), gam(k.g * h[1]), gam(k.b * h[2]), veta ? 255 : 0] : c; if (m.isMeshPhongMaterial) b = [gam(m.specular.r), gam(m.specular.g), gam(m.specular.b), Math.min(127, Math.round(m.shininess))]; }
      if (quiereV) v = [rs(at.aV, i, 0), rs(at.aV, i, 1), rs(at.aV, i, 2)]; if (conUV) t = [at.uv.getX(i), at.uv.getY(i)]; if (ex) v = [ex.getX(i), ex.getY(i), ex.getZ(i)];
      const k = [q3(x), q3(y), q3(z), Math.round(nx * 100), Math.round(ny * 100), Math.round(nz * 100), ...c, ...b, ...v.map((w) => Math.round(w * 500)), ...t.map((w) => Math.round(w * 4000))].join(); let o = mapa.get(k); if (o === undefined) { o = P3.length / 3; mapa.set(k, o); P3.push(x, y, z); N3.push(nx, ny, nz); CO.push(...c); BR.push(...b); V3.push(...v); UV.push(...t); if (at.aH) H3.push(rs(at.aH, i, 0), rs(at.aH, i, 1), rs(at.aH, i, 2)); if (firma.length < 6000) firma += q3(x) + ',' + q3(y) + ',' + q3(z) + ',' + c.join('.') + ';'; } I.push(o);
    }
    for (let j = 0; j < I.length; j += 3) { const w = I[j + 1]; I[j + 1] = I[j + 2]; I[j + 2] = w; } // Godot da las caras al revés que three.js
    if (quiereV && porFirma.has(firma)) { hechas.set(clave, porFirma.get(firma)); return porFirma.get(firma); } // la misma figura con otra veta: se reaprovecha
    const q = { v: P3.length / 3, i: I.length, p: mete(new Float32Array(P3)), n: mete(new Float32Array(N3)), ix: mete(new Int32Array(I)) }; if (m.isMeshPhongMaterial || at.color) q.c = mete(new Uint8Array(CO)); if (m.isMeshPhongMaterial) q.b = mete(new Uint8Array(BR)); if (quiereV || ex) q.a = mete(new Float32Array(V3)); if (at.aH) q.h = mete(new Float32Array(H3)); if (conUV) q.uv = mete(new Float32Array(UV));
    const id = mundo.mallas.length; mundo.mallas.push(q); hechas.set(clave, id); if (quiereV) porFirma.set(firma, id); return id;
  }
  const mtx = (e) => { const m = e; return [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]].map(r4); }; // por filas, como los MultiMesh
  function nodo(o) {
    if (o.matrixAutoUpdate) o.updateMatrix(); const q = {}; if (o.name) q.nombre = o.name; if (o.isMesh) {
      const g = o.geometry, k = g.isInstancedBufferGeometry ? -1 : mat(o.material, g); if (k >= 0) { q.malla = malla(g, o.material); q.mat = k; if (o.castShadow) q.som = 1;
        if (o.isInstancedMesh) { const f = new Float32Array(o.count * 16); for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array, b = i * 16, e = [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14]; e.forEach((w, j) => { f[i * 16 + j] = a[b + w]; }); const c = o.instanceColor; for (let j = 0; j < 3; j++) f[i * 16 + 12 + j] = c ? Math.pow(c.array[i * 3 + j], 1 / 2.2) : 1; f[i * 16 + 15] = 1; } q.copias = o.count; q.co = mete(f); if (o.userData.lejos) q.lejos = o.userData.lejos; if (o.userData.sencilla) q.sencilla = malla(o.userData.sencilla, o.material); } }
    }
    const hijos = o.children.map(nodo).filter(Boolean); if (hijos.length) q.hijos = hijos; if (q.malla === undefined && !hijos.length && !o.name) return null; if (!o.isInstancedMesh) { const m = mtx(o.matrix.elements); if (m.join() !== '1,0,0,0,0,1,0,0,0,0,1,0') q.m = m; } if (o.userData.guarda) q.dato = o.userData.guarda; return q;
  }
  /* nombres de lo que se mueve o se esconde */
  const gr = esc.children.filter((o) => o.isGroup), en = (x, z) => gr.find((g) => !g.name && Math.abs(g.position.x - x) < 0.01 && Math.abs(g.position.z - z) < 0.01), nom = (o, n) => { if (o) o.name = n; else throw Error('No aparece ' + n); return o; }, sub = (g) => g.children.filter((o) => o.isGroup && !o.name);
  C.EMBUDOS.forEach((q, i) => { nom(q.g, 'molino' + i); q.monedas.forEach((m, k) => { nom(m, 'moneda' + k); }); }); nom(gr.find((g) => g.name === 'molino'), 'molinoGrande');
  M.puertas.forEach((p, i) => { const g = nom(p.candado.parent, 'puerta' + i); nom(p.candado, 'candado'); nom(p.c2, 'candado2'); sub(g).forEach((h, k) => nom(h, 'hoja' + k)); });
  M.campos.forEach((q, i) => { nom(en(q.lx, q.lz), 'letrero' + i); if (!M.puertas.some((p) => p.llave === i)) return; const g = nom(en(q.px, q.pz), 'pedestal' + i); nom(sub(g)[0], 'llave'); nom(g.children.find((o) => o.isMesh && o.material.transparent), 'halo'); });
  H.lista.filter((h) => h.precio).forEach((h, i) => { const g = nom(en(-5.6 + i * 2.8, -15.3), 'puesto_' + h.id); nom(sub(g)[0], 'muestra'); }); nom(sub(nom(en(9.6, -5), 'palanca'))[0], 'palo');
  C.FUENTES.forEach((f, i) => { const g = nom(en(f.x, f.z), 'fuente' + i), l = g.children.filter((o) => o.isMesh && o.material.emissive && o.material.emissive.getHex() === 0x0a3a55); l.forEach((o, k) => nom(o, k < 2 ? 'agua' + k : 'gota' + (k - 2))); });
  C.COFRES.forEach((c, i) => { const g = nom(en(c.x, c.z), 'cofre' + i); nom(sub(g)[0], 'tapa'); nom(g.children.find((o) => o.isMesh && o.geometry.type === 'SphereGeometry'), 'oro'); });
  R.lista.forEach((r, i) => { nom(r.g, 'bicho' + i); (r.pila || []).forEach((q, k) => nom(q, 'bala' + k)); }); K.Gigantes.lista.forEach((g, i) => { nom(g.g, 'gigante' + i); nom(g.hojas, 'hojas'); nom(g.cepa, 'cepa'); nom(g.hoyo, 'hoyo' + i); });
  const figs = cam.children.filter((o) => o.isGroup); ['mano_derecha', 'mano_izquierda', 'util_guadana', 'util_rastrillo', 'util_aspiradora', 'util_petardos'].forEach((n, i) => nom(figs[i], n)); guantes.forEach((o) => nom(o, 'piel')); figs.slice(0, 2).forEach((g) => g.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial) nom(o, 'punado'); })); const cor = nom(gr.find((g) => g.userData.ruedas), 'util_cortacesped'); cor.userData.ruedas.forEach(([w, r], i) => { nom(w, 'rueda' + i); w.userData.guarda = { r }; });
  const tiro = gr.find((g) => !g.name && !g.visible && g.children.length === 3); if (tiro) nom(tiro, 'tiro');
  const ocultos = esc.children.filter((o) => o.isGroup && !o.name && !o.visible); nom(ocultos[ocultos.length - 2], 'topo'); nom(ocultos[ocultos.length - 1], 'tierra'); // los dos últimos que monta sorpresas.js
  mundo.nodos = [...figs, ...esc.children.filter((o) => o !== cam && !(o.isGroup && !o.name && !o.visible))].map(nodo).filter(Boolean);
  const bala = C.mallaBala(); nom(bala, 'bala'); mundo.nodos.push(nodo(bala)); for (let i = 0; i < K.Hallazgos.lista.length; i++) { const g = K.Hallazgos.figura(i); nom(g, 'figura' + i); mundo.nodos.push(nodo(g)); }
  { // hojas del césped para cada distancia, y lo que Godot dibuja por su cuenta
    const pon = (nombre, f) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', f.p); g.setAttribute('normal', f.n); g.setAttribute('aD', f.d); if (f.i) g.setIndex(f.i); mundo.nodos.push({ nombre: 'forma_' + nombre, malla: malla(g, { isShaderMaterial: true }), mat: -1 }); };
    [[11, 3, 0.0125, false, 0.13], [6, 1, 0.021, false, 0.13], [9, 0, 0.055, false, 0.24], [6, 0, 0.23, false, 0.5]].forEach((a, i) => pon('pie' + i, Q.mata(...a))); [[8, 2, 0.012, true], [5, 1, 0.021, true], [6, 0, 0.045, true], [5, 0, 0.12, true]].forEach((a, i) => pon('suelta' + i, Q.mata(...a))); pon('vuelo', Q.mata(24, 2, 0.012, true)); pon('prado0', Q.mata(20, 1, 0.0125)); pon('prado1', Q.mata(11, 0, 0.028));
  }
  const bin = new Uint8Array(largo); { let o = 0; for (const u of trozosBin) { bin.set(u, o); o += u.length; } }
  const b64 = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const png = (c) => c.toDataURL('image/png').split(',')[1], fotos = document.createElement('canvas'), f2 = fotos.getContext('2d'); fotos.width = 96 * 9; fotos.height = 96 * 6; for (let i = 0; i < K.Hallazgos.lista.length; i++) f2.drawImage(K.UI.retrato(i), (i % 9) * 96, Math.floor(i / 9) * 96);
  return { juego: d, mundo, bin: b64(bin), matas: [X, Z, sitio, ini, orden, trozo, hueco, campo].map(b64), alturas: b64(alt), png: { mosaicos: png(K.Mosaicos.lienzo), prado: png(cv), retratos: png(fotos), tela: png(tela.map.image), ...Object.fromEntries(copas.map((t, i) => ['copa' + i, png(t.image)])) } };
}

(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: 160, height: 90 }, locale: 'es-ES' }); p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  /* manos.js no enseña la piel sin doblar: se le añade una línea al cargarlo */
  await p.route('**/js/manos.js', (r) => { const t = fs.readFileSync(path.join(RAIZ, 'js/manos.js'), 'utf8'), a = '  N.guante = function'; if (!t.includes(a)) throw Error('manos.js ha cambiado'); r.fulfill({ contentType: 'text/javascript', body: t.replace(a, '  Object.assign(N, { esculpe, DEDOS, PULGAR, tela: franela });\n' + a) }); });
  await p.addInitScript(prepara); await p.goto('file://' + path.join(RAIZ, 'index.html') + '?prueba=1&calidad=alta'); await p.evaluate(() => window.EMPIEZA()); await p.waitForFunction('window.K && K.listo', null, { timeout: 120000 });
  const r = await p.evaluate(saca, CAMINOS), escribe = (n, b) => { fs.writeFileSync(path.join(SALE, n), b); console.log(n, (b.length / 1048576).toFixed(2) + ' MB'); }, de = (t) => Buffer.from(t, 'base64');
  escribe('juego.json', JSON.stringify(r.juego)); escribe('mundo.json', JSON.stringify(r.mundo)); const z = (b) => zlib.gzipSync(b, { level: 9 }); escribe('mundo.bin.gz', z(de(r.bin))); escribe('alturas.bin.gz', z(de(r.alturas))); escribe('matas.bin.gz', z(Buffer.concat(r.matas.map(de)))); for (const k in r.png) escribe(k + '.png', de(r.png[k]));
  console.log(`${r.juego.total} matas, ${r.mundo.mallas.length} mallas, ${r.mundo.materiales.length} materiales, ${r.mundo.mallas.reduce((s, m) => s + m.v, 0)} vértices`); await nav.close();
})();
