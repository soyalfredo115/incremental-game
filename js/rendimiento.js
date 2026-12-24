/* RENDIMIENTO — con cuánto detalle y cuántos puntos se dibujan. Igual que en Abismo:
   cuatro niveles y un vigilante que baja la resolución, y luego el nivel, si no va fluido.
   V.cal es siempre el mismo objeto; para ver un nivel: ?calidad=media */
'use strict';
(function () {
  const U = K.U, V = K.Rend = {};
  V.movil = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  V.ORDEN = ['minima', 'baja', 'media', 'alta'];
  /* px: puntos por punto de pantalla, como mucho; mp: millones de puntos por imagen, como mucho;
     cerca y medio: metros hasta los que las matas llevan todas las hojas, y la mitad; lejos: hasta donde se dibuja una de cada 4, y luego una de cada 16; sombra: tamaño del mapa de sombras (0, sin sombras);
     prado: metros hasta los que se ve la hierba corta del suelo */
  const NIV = {
    minima: { px: 0.8, mp: 0.6, cerca: 0.01, medio: 7, lejos: 34, sombra: 0, prado: 9 },
    baja: { px: 1, mp: 1, cerca: 2, medio: 14, lejos: 55, sombra: 1024, prado: 15 },
    media: { px: 1.25, mp: 2, cerca: 7, medio: 26, lejos: 85, sombra: 2048, prado: 23 },
    alta: { px: 2, mp: 3.7, cerca: 13, medio: 42, lejos: 120, sombra: 2048, prado: 32 },
  };
  const cal = V.cal = {};
  V.fps = 0; V.escala = 1; V.nivel = V.movil ? 1 : 2; V.elegida = 'auto'; V.programa = V.integrada = false;
  const pedida = new URLSearchParams(location.search).get('calidad');
  V.elige = (c) => { V.elegida = NIV[c] ? c : 'auto'; V.escala = 1; V.olvida(); V.calcula(); };
  V.ahora = () => (V.elegida === 'auto' ? V.ORDEN[V.nivel] : V.elegida);
  V.calcula = () => Object.assign(cal, NIV[V.ahora()]);
  V.razon = (w, h) => Math.min(window.devicePixelRatio || 1, cal.px, Math.sqrt(cal.mp * 1e6 / (w * h))) * V.escala;

  /** Mira con qué tarjeta se dibuja para empezar por un nivel razonable. */
  V.conoce = (gl) => {
    let n = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { /* sin nombre no pasa nada */ }
    V.programa = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(n);
    V.integrada = !V.programa && /intel|radeon\(tm\) (r\d|vega|graphics)|vega \d+ graphics|radeon graphics|adreno|mali|powervr/i.test(n) && !/arc\(tm\) [ab]\d/i.test(n);
    V.nivel = V.programa ? 0 : V.movil || V.integrada ? 1 : 2; V.elige(pedida || V.elegida);
  };

  let T = [], suma = 0, espera = 0, bien = 0, techo = 3;
  V.olvida = () => { T = []; suma = 0; espera = 1; bien = 0; techo = 3; };
  /** ms: lo que tardó el fotograma. Mira la mediana de cada medio segundo. cambia() aplica lo nuevo. */
  V.anota = (ms, cambia) => {
    if (ms > 900) { T = []; suma = 0; return; } // la pestaña estuvo tapada
    T.push(ms); suma += ms; if (suma < 500 || T.length < 8) return;
    T.sort((a, b) => a - b); const m = T[T.length >> 1], dt = suma / 1000; V.fps = Math.round(T.length / dt); T = []; suma = 0;
    if (espera > 0) { espera -= dt; return; }
    if (m > 21) {
      bien = 0;
      if (V.escala > 0.75) V.escala = U.lim(V.escala * Math.sqrt(15 / m), 0.7, V.escala - 0.06);
      else if (V.elegida === 'auto' && V.nivel > 0) { techo = V.nivel - 1; V.nivel--; V.escala = 1; } else return;
      V.calcula(); cambia(); espera = 0.6;
    } else if (m < 17.5) {
      bien += dt; if (bien < 6) return; bien = 0;
      if (V.escala < 1) V.escala = Math.min(1, V.escala + 0.1); else if (V.elegida === 'auto' && V.nivel < Math.min(techo, V.movil ? 2 : 3)) V.nivel++; else return;
      V.calcula(); cambia(); espera = 0.6;
    }
  };
  V.consejo = () => (V.programa ? 'Tu navegador está dibujando sin la tarjeta gráfica y por eso irá muy lento. En Chrome o Edge abre Configuración, Sistema, activa la aceleración de gráficos y reinicia el navegador.' : '');
})();
