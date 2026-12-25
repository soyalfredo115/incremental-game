/* Guarda cada clave del juego en un archivo .json de la carpeta de datos.
   Se escribe en un archivo aparte y luego se cambia el nombre: un apagón a medias no estropea la partida.
   Al empezar cada sesión se aparta una copia (.bak), que se usa si el archivo no se puede leer. */
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function (carpeta) {
  const pendiente = new Map(), apartada = new Set(), G = {}; let ocupado = false;
  const archivo = (c) => { if (!/^[\w-]{1,60}$/.test(c)) throw new Error('clave no válida: ' + c); return path.join(carpeta, c + '.json'); };
  const sano = (f) => { try { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); return t; } catch (e) { return null; } };
  fs.mkdirSync(carpeta, { recursive: true });
  G.lee = function () { const d = {}; G.acaba(); for (const n of fs.readdirSync(carpeta)) if (n.endsWith('.json')) { const f = path.join(carpeta, n), t = sano(f) || sano(f.replace(/json$/, 'bak')); if (t !== null) d[n.slice(0, -5)] = t; } return d; };
  /** La primera vez trae la partida de la demo, si aquí no hay ninguna. Una sola vez: si luego se borra, no vuelve. */
  G.hereda = function (demo) {
    const marca = path.join(carpeta, 'demo.traida'), mia = fs.readdirSync(carpeta).some((n) => /^cesped_partida2\.(json|bak)$/.test(n)); if (fs.existsSync(marca)) return false;
    try { if (mia) { fs.writeFileSync(marca, ''); return false; } const l = fs.readdirSync(demo).filter((n) => /^[\w-]{1,60}\.json$/.test(n)), d = l.map((n) => [n, sano(path.join(demo, n)) || sano(path.join(demo, n.replace(/json$/, 'bak')))]).filter((q) => q[1] !== null); if (!d.some((q) => q[0] === 'cesped_partida2.json')) return false; for (const [n, t] of d) fs.writeFileSync(path.join(carpeta, n), t); fs.writeFileSync(marca, ''); return true; } catch (e) { return false; } // no hay demo
  };
  const aparta = (f) => { if (apartada.has(f)) return; apartada.add(f); if (sano(f) !== null) fs.copyFileSync(f, f.replace(/json$/, 'bak')); };
  /** Escribe y no vuelve hasta que está en el disco. texto null borra. */
  G.escribeYa = function (c, texto) {
    try { const f = archivo(c); pendiente.delete(c); if (texto === null) { fs.rmSync(f, { force: true }); return true; } aparta(f); const t = f + '.ya', d = fs.openSync(t, 'w'); try { fs.writeSync(d, texto); fs.fsyncSync(d); } finally { fs.closeSync(d); } fs.renameSync(t, f); return true; } catch (e) { console.error('No se pudo guardar ' + c + ':', e.message); return false; }
  };
  /** Lo deja para enseguida; si llega otro texto antes, solo se escribe el último. */
  G.escribe = (c, texto) => { pendiente.set(c, texto); if (!ocupado) vacia(); };
  async function vacia() {
    ocupado = true; while (pendiente.size) {
      const [c, texto] = pendiente.entries().next().value; pendiente.delete(c);
      try { const f = archivo(c), t = f + '.tmp'; aparta(f); const h = await fs.promises.open(t, 'w'); try { await h.writeFile(texto); await h.sync(); } finally { await h.close(); } if (!pendiente.has(c) && !viejo(c, texto)) fs.renameSync(t, f); } catch (e) { console.error('No se pudo guardar ' + c + ':', e.message); }
    } ocupado = false;
  }
  // si mientras tanto se escribió con prisa (al cerrar), lo de antes ya no vale
  const ultimo = new Map(), viejo = (c, t) => ultimo.has(c) && ultimo.get(c) !== t; const ya = G.escribeYa, luego = G.escribe;
  G.escribeYa = (c, t) => { ultimo.set(c, t); return ya(c, t); }; G.escribe = (c, t) => { ultimo.set(c, t); luego(c, t); };
  /** Al salir: escribe lo que quede. */
  G.acaba = () => { for (const [c, t] of [...pendiente]) G.escribeYa(c, t); };
  return G;
};
