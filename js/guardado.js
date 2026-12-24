/* GUARDADO — la partida en este navegador: lo que se tiene y qué está cortado (un bit por celda). */
'use strict';
(function () {
  const C = K.Campo, J = K.Jugador, G = K.Guardado = {}, CLAVE = 'cesped_partida'; let reloj = 0;
  const aTexto = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
  G.guarda = function () {
    reloj = 0; const d = { v: 1, banco: C.banco, tiene: J.tiene, lleva: J.lleva, alcance: J.alcance, ritmo: J.ritmo, x: J.x, z: J.z, giro: J.giro, abiertas: C.zonas.filter((z) => z.abierta).map((z) => z.i), corte: {} };
    for (const z of C.zonas) if (z.cortadas) d.corte[z.i] = z.cortadas === z.total ? 'todo' : aTexto(C.lee(z)); try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; } catch (e) { return false; }
  };
  G.carga = function () {
    let d = null; try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* no hay o está rota: se empieza de nuevo */ } if (!d || d.v !== 1) return false;
    for (const z of C.zonas) z.abierta = d.abiertas.includes(z.i); for (const i in d.corte) { const t = d.corte[i]; C.pone(C.zonas[i], t === 'todo' ? null : Uint8Array.from(atob(t), (c) => c.charCodeAt(0))); }
    C.banco = d.banco; Object.assign(J, { tiene: d.tiene, alcance: d.alcance, ritmo: d.ritmo, x: d.x, z: d.z, giro: d.giro }); J.empuna(d.lleva); return true;
  };
  G.borra = () => { try { localStorage.removeItem(CLAVE); } catch (e) { /* no había */ } };
  G.anda = (dt) => { reloj += dt; if (reloj > 10) G.guarda(); };
})();
