/* BRILLO — lo último que se le hace a la imagen: el resplandor de lo que más luce, un velo cálido hacia el sol y las esquinas
   algo más oscuras. La escena se dibuja con toda su luz en un lienzo aparte, se difumina a tamaños cada vez menores y se suma.
   Los niveles de calidad sin `brillo` (rendimiento.js), y los equipos que no saben hacerlo, dibujan directo en pantalla. */
'use strict';
(function () {
  const U = K.U, B = K.Brillo = {}, NIVELES = 5; let G, tela, pasos = [], quad, cam, baja, sube, junta, puede = false; const sol = new THREE.Vector3(), tam = new THREE.Vector2();
  const V = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', mat = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v; ' + f, depthTest: false, depthWrite: false, toneMapped: false });
  const lienzo = (w, h, op) => new THREE.WebGLRenderTarget(w, h, Object.assign({ type: 1016, depthBuffer: false }, op)); // 1016: números de coma flotante cortos

  B.monta = function (g) {
    G = g; G.info.autoReset = false; puede = !!(G.extensions.get('EXT_color_buffer_float') || G.extensions.get('EXT_color_buffer_half_float')); cam = new THREE.PerspectiveCamera(); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
    baja = mat({ t: { value: null }, p: { value: new THREE.Vector2() }, corte: { value: 0 } }, `uniform sampler2D t; uniform vec2 p; uniform float corte;
      vec3 q(vec2 o){ vec3 c = min(texture2D(t, v + o * p).rgb, vec3(12.0)); if (corte > 0.0) { float l = max(c.r, max(c.g, c.b)), s = clamp(l - corte + 0.35, 0.0, 0.7); c *= max(s * s / 1.4, l - corte) / max(l, 1e-4); c /= 1.0 + 0.25 * l; } return c; }
      void main(){ gl_FragColor = vec4(q(vec2(0.0)) * 0.25 + (q(vec2(-1.0, -1.0)) + q(vec2(1.0, -1.0)) + q(vec2(-1.0, 1.0)) + q(vec2(1.0, 1.0))) * 0.125 + (q(vec2(-1.7, 0.0)) + q(vec2(1.7, 0.0)) + q(vec2(0.0, -1.7)) + q(vec2(0.0, 1.7))) * 0.0625, 1.0); }`);
    sube = mat({ t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }, 'uniform sampler2D t; uniform vec2 p; uniform float k; vec3 q(float x, float y){ return texture2D(t, v + vec2(x, y) * p).rgb; } void main(){ gl_FragColor = vec4((q(0.0, 0.0) * 4.0 + (q(-1.0, 0.0) + q(1.0, 0.0) + q(0.0, -1.0) + q(0.0, 1.0)) * 2.0 + q(-1.0, -1.0) + q(1.0, -1.0) + q(-1.0, 1.0) + q(1.0, 1.0)) / 16.0 * k, 1.0); }'); sube.blending = 2; // sumar
    junta = mat({ t: { value: null }, b: { value: null }, uSolP: { value: new THREE.Vector3() }, uLuzSol: U.comun.uLuzSol, uAsp: { value: 1 }, uDentro: { value: 0 } }, `uniform sampler2D t, b; uniform vec3 uSolP, uLuzSol; uniform float uAsp, uDentro;
      void main(){ vec3 c = texture2D(t, v).rgb, r = texture2D(b, v).rgb; c += r * mix(0.34, 0.62, uDentro);
        vec2 d = (v - uSolP.xy) * vec2(uAsp, 1.0); c += uLuzSol * uSolP.z * (0.050 * exp(-dot(d, d) * 1.6) + 0.045 * exp(-dot(d, d) * 9.0)); // velo hacia el sol
        float l = dot(c, vec3(0.25, 0.65, 0.10)); c = mix(vec3(l), c, 1.07); c *= mix(vec3(0.95, 0.99, 1.07), vec3(1.045, 1.0, 0.94), smoothstep(0.02, 0.55, l)); c = max(c, 0.0) * (1.0 - 0.30 * smoothstep(0.42, 0.95, length((v - 0.5) * vec2(1.08, 1.0)) * 1.18));
        gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`); junta.toneMapped = true;
  };
  const pasa = (m, a) => { quad.material = m; G.setRenderTarget(a); G.render(quad, cam); };
  function mide() { G.getDrawingBufferSize(tam); if (tela && tela.width === tam.x && tela.height === tam.y) return; B.suelta(); tela = lienzo(tam.x, tam.y, { depthBuffer: true, samples: 4 }); let w = tam.x, h = tam.y; for (let i = 0; i < NIVELES; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); pasos.push(lienzo(w, h)); } }
  /** Devuelve la memoria de los lienzos. */
  B.suelta = () => { if (tela) tela.dispose(); tela = null; for (const p of pasos) p.dispose(); pasos = []; };
  B.puede = () => puede;
  B.pinta = function (esc, camara, si, dentro = 0) {
    G.info.reset(); if (!si || !puede) { if (tela) B.suelta(); G.setRenderTarget(null); G.render(esc, camara); return; }
    mide(); G.setRenderTarget(tela); G.render(esc, camara); const som = G.shadowMap.autoUpdate, limpia = G.autoClear; G.shadowMap.autoUpdate = false; G.autoClear = false;
    let de = tela; for (let i = 0; i < NIVELES; i++) { baja.uniforms.t.value = de.texture; baja.uniforms.p.value.set(1 / de.width, 1 / de.height); baja.uniforms.corte.value = i ? 0 : U.mez(1.15, 0.75, dentro); pasa(baja, pasos[i]); de = pasos[i]; }
    for (let i = NIVELES - 1; i > 0; i--) { sube.uniforms.t.value = pasos[i].texture; sube.uniforms.p.value.set(1 / pasos[i].width, 1 / pasos[i].height); pasa(sube, pasos[i - 1]); }
    sol.copy(U.comun.uSol.value).transformDirection(camara.matrixWorldInverse); const u = junta.uniforms, z = -sol.z; if (z > 0.02) { sol.multiplyScalar(50).applyMatrix4(camara.projectionMatrix); u.uSolP.value.set(sol.x * 0.5 + 0.5, sol.y * 0.5 + 0.5, U.suave(0.02, 0.45, z)); } else u.uSolP.value.set(0.5, 1.5, 0);
    u.t.value = tela.texture; u.b.value = pasos[0].texture; u.uAsp.value = camara.aspect; u.uDentro.value = dentro; pasa(junta, null); G.autoClear = limpia; G.shadowMap.autoUpdate = som;
  };
})();
