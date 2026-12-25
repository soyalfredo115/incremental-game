/* ESCENARIO — lo que no se toca: cielo, terreno, caminos, montes, vallas y el granero (las plantas, en plantas.js).
   Aspecto pintado: verdes vivos, luz cálida, tierra a pinceladas y madera con veta. Todo está hecho con geometría, sin imágenes. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, E = K.Escenario = {}, u = {}, menudos = [], arboledas = []; let cielo, sol, cielito;
  const CAMINOS = [[0, 44, 0, 38, 1.4], [10, 36, 10, 24, 1.3], [10, 24, 0, 20, 1.3], [0, 20, 0, -8, 1.8], [0, 6, 26, 6, 1.7], [0, 2, -26, 10, 1.7], [0, 0, -16, -8, 1.6], [-16, -8, -16, -24, 1.6], [26, 6, 32, 2, 1.7], [32, 2, 56, 0, 1.7], [57, 0, 57, -24, 1.5], [57, -24, 60, -34, 1.6], [60, -34, 46, -37, 1.5], [46, -37, 44, -62, 1.6], [26, -62, 44, -62, 1.7], [-16, -24, -19.5, -28, 1.5], [-19.5, -28, -19.5, -57, 1.4], [-19.5, -57, 18, -60, 1.5], [18, -60, 26, -62, 1.6], [-26, 10, -74.5, 11, 1.6], [44, -62, 48, -65, 1.5], [48, -65, 222, -65, 1.6], [136, -65, 136, -145, 1.5], [48, -65, 48, -145, 1.5], [48, -145, 222, -145, 1.6], [-19.5, -57, -44, -57, 1.4], [-44, -57, -53, -62, 1.4], [-74.5, 11, -74.5, 58, 1.5], [-74.5, 58, -44, 58, 1.4]];

  function hazCielo(esc) {
    cielo = new THREE.Mesh(new THREE.SphereGeometry(680, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U.comun, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 uCenit, uRaso; uniform float uNubes; ${U.GLSL}
        float dado3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float ruido3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(1.0, 0.0); return mix(mix(mix(dado3(i), dado3(i + e.xyy), f.x), mix(dado3(i + e.yxy), dado3(i + e.xxy), f.x), f.y), mix(mix(dado3(i + e.yyx), dado3(i + e.xyx), f.x), mix(dado3(i + e.yxx), dado3(i + e.xxx), f.x), f.y), f.z); }
        // el valor absoluto de cada capa hace bultos redondos, de algodón
        float copo(vec3 p){ return 0.60 * ruido3(p) + 0.24 * abs(2.0 * ruido3(p * 2.7 + 5.0) - 1.0) + 0.11 * abs(2.0 * ruido3(p * 6.3 + 2.0) - 1.0) + 0.05 * ruido3(p * 17.0); }
        void main(){
          vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 c = mix(uRaso, uCenit, pow(smoothstep(0.0, 0.62, h), 0.62)); c = mix(c, uNiebla, smoothstep(0.10, 0.0, h) * 0.8);
          float s = max(dot(n, uSol), 0.0); c += vec3(1.0, 0.86, 0.55) * (pow(s, 30.0) * 0.28 + smoothstep(0.9970, 0.9985, s) * 2.0);
          // nubes pintadas: bordes redondos arriba, panza azulada y jirones
          vec3 q = vec3(n.x * 2.3, h * 5.2, n.z * 2.3) + vec3(uT * 0.0012 + 4.3, 2.0, 1.7); float m = copo(q) + 0.07 * smoothstep(0.50, 0.14, h), m2 = copo(q + vec3(uSol.x * 0.16, 0.26, uSol.z * 0.16));
          float nube = smoothstep(0.475, 0.555, m + (uNubes - 1.0) * 0.12) * smoothstep(0.03, 0.12, h) * smoothstep(0.95, 0.70, h), claro = smoothstep(-0.10, 0.10, m - m2), jiron = smoothstep(0.60, 0.80, ruido3(vec3(n.x * 3.0 + 9.0, h * 26.0, n.z * 3.0))) * smoothstep(0.34, 0.52, m) * smoothstep(0.08, 0.2, h) * 0.35;
          c = mix(c, vec3(0.86, 0.95, 1.0), jiron); c = mix(c, mix(vec3(0.50, 0.74, 0.92), vec3(1.0, 0.985, 0.95), claro), nube * 0.97);
          gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); cielo.frustumCulled = false; cielo.renderOrder = 100; esc.add(cielo);
  }

  function hazSuelo(esc) {
    const g = new THREE.PlaneGeometry(530, 500, 265, 250); g.rotateX(-Math.PI / 2); g.translate(M.LIM.cx, 0, M.LIM.cz); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, M.alto(p.getX(i), p.getZ(i)) - (M.campoEn(p.getX(i), p.getZ(i)) ? 0.02 : 0)); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial(); for (const k of ['uEst', 'uEst2', 'uEstK']) u[k] = U.comun[k]; u.uCampo = { value: M.campos.map((q) => new THREE.Vector4(q.cx, q.cz, (q.x1 - q.x0) / 2 + 0.45, (q.z1 - q.z0) / 2 + 0.45)) }; u.uPies = { value: K.Matas.pies }; u.uMos = { value: K.Mosaicos.pinta() }; u.uHoja = { value: K.Mosaicos.datos.map((d) => new THREE.Vector4(d.x, d.y, d.nx, d.nz)) }; u.uCam = { value: CAMINOS.map((c) => new THREE.Vector4(c[0], c[1], c[2], c[3])) }; u.uAn = { value: CAMINOS.map((c) => c[4]) }; u.uHorizonte = { value: 1e9 }; u.uBase = U.comun.uBase; u.uPunta = U.comun.uPunta;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vP; uniform float uHorizonte; uniform vec3 uBase[${M.campos.length}], uPunta[${M.campos.length}]; uniform vec4 uCampo[${M.campos.length}], uHoja[${M.campos.length}], uCam[${CAMINOS.length}]; uniform sampler2D uMos, uPies; uniform float uAn[${CAMINOS.length}];
        float dado(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
        ${U.CESPED}
        /* tierra a pinceladas anchas, con piedritas claras que dan su sombra */
        vec3 tierra(vec2 p, vec3 osc, vec3 cla, float cuantas){
          float a = ruido(p * 0.45), b = ruido(p * vec2(1.7, 1.2) + a * 3.0), d = ruido(p * vec2(5.0, 3.4) + b * 2.0), f = ruido(p * 24.0); vec3 c = mix(osc, cla, smoothstep(0.15, 0.85, 0.35 * a + 0.4 * b + 0.25 * d)); c *= 0.90 + 0.2 * smoothstep(0.35, 0.65, d) * (0.6 + 0.4 * f);
          for (int k = 0; k < 2; k++) { float e = k == 0 ? 0.95 : 0.42; vec2 g = p / e + float(k) * 17.3, i = floor(g), q = fract(g) - 0.5; float z = dado(i + 3.1); if (z > cuantas) continue; q -= (vec2(dado(i + 7.7), dado(i + 1.9)) - 0.5) * 0.55; float r = (0.06 + 0.10 * dado(i + 5.5)), an = dado(i) * 6.28; vec2 w = vec2(cos(an) * q.x - sin(an) * q.y, sin(an) * q.x + cos(an) * q.y) * vec2(1.0, 1.45); float l = length(w) + (ruido(w * 22.0 + i) - 0.5) * 0.03, s = length(w + vec2(0.035, 0.03)); c *= 1.0 - 0.5 * smoothstep(r * 1.35, r * 0.8, s); c = mix(c, mix(vec3(0.40, 0.29, 0.18), vec3(0.72, 0.58, 0.40), smoothstep(-r, r, -w.y)), smoothstep(r, r * 0.82, l)); } return c;
        }
        /* el mosaico que tapa la hierba: una baldosa por punto del dibujo, con su junta, su bisel y su desgaste */
        vec3 baldosas(vec2 v, vec2 lado, vec4 h, vec3 suelo, vec2 p){
          vec2 g = v * h.zw, i = floor(g), f = fract(g) - 0.5; float az = dado(i + h.xy), giro = (az - 0.5) * 0.14, px = max(fwidth(g.x), fwidth(g.y)); vec2 w = vec2(f.x - f.y * giro, f.y + f.x * giro); float b = max(abs(w.x), abs(w.y)), junta = 1.0 - smoothstep(0.41, 0.47, b);
          vec3 c = textureLod(uMos, (h.xy + (px > 1.0 ? g : i + 0.5)) / ${K.Mosaicos.ancho}.0, 0.0).rgb; c *= 0.80 + 0.32 * az; c *= 1.0 + 0.22 * smoothstep(0.30, 0.42, max(-w.x, -w.y)) - 0.22 * smoothstep(0.30, 0.42, max(w.x, w.y)); c *= 0.9 + 0.2 * ruido(p * 31.0);
          c = mix(vec3(0.105, 0.075, 0.05), c, mix(junta, 0.86, smoothstep(0.35, 1.1, px))); float polvo = smoothstep(0.62, 0.86, ruido(p * 0.8 + 7.0) * 0.65 + ruido(p * 4.3) * 0.35); c = mix(c, suelo, polvo * 0.75);
          return mix(c, suelo, step(0.985, dado(i + 91.7 + h.xy)));
        }
        vec3 terreno(vec2 p){
          float on = (ruido(p * 1.3) - 0.5) * 0.7 + (ruido(p * 5.0) - 0.5) * 0.3; vec3 c = cesped(p) * (0.78 + 0.3 * ruido(p * vec2(13.0, 8.0)));
          float d = 9.0; for (int i = 0; i < ${CAMINOS.length}; i++) { vec2 s = uCam[i].xy, v = uCam[i].zw - s, w = p - s; d = min(d, length(w - v * clamp(dot(w, v) / max(dot(v, v), 0.001), 0.0, 1.0)) - uAn[i]); }
          d = min(d, length((p - vec2(0.0, -2.0)) * vec2(0.8, 1.0)) - 7.0) + on; c = mix(c, tierra(p, vec3(0.30, 0.165, 0.085), vec3(0.50, 0.315, 0.18), 0.55), smoothstep(0.35, -0.35, d) * 0.96);
          float q = 9.0; for (int i = 0; i < ${M.campos.length}; i++) { vec2 e = abs(p - uCampo[i].xy) - uCampo[i].zw + 0.5; q = min(q, length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.5); }
          c = mix(c, tierra(p + 40.0, vec3(0.165, 0.070, 0.032), vec3(0.330, 0.160, 0.078), 0.34), smoothstep(0.12, -0.28, q + on * 0.6));
          if (p.x > -96.0 && p.x < -28.0 && p.y > 50.0 && p.y < 108.0) c = mix(c, tierra(p + 9.0, vec3(0.075, 0.075, 0.115), vec3(0.20, 0.19, 0.26), 0.7), smoothstep(-0.5, 0.6, min(min(p.x + 96.0, -28.0 - p.x), min(p.y - 50.0, 108.0 - p.y)) - 0.5));
          for (int i = 0; i < ${M.campos.length}; i++) { vec2 e = p - uCampo[i].xy, h = uCampo[i].zw - 0.45; if (abs(e.x) < h.x && abs(e.y) < h.y) { float pie = texture2D(uPies, (p - vec2(${M.LIM.x0}.0, ${M.LIM.z0}.0)) / vec2(${M.LIM.ancho}.0, ${M.LIM.fondo}.0)).r * 10.2;
            // más allá de donde se dibujan matas, lo plantado se pinta de su color
            float le = smoothstep(uHorizonte * 0.86, uHorizonte, distance(p, cameraPosition.xz)); if (le > 0.0) c = mix(c, mix(uBase[i], uPunta[i], 0.55 + 0.35 * ruido(p * vec2(1.1, 0.7))), le * smoothstep(0.25, 0.62, pie));
            return pie > 0.62 ? c : mix(baldosas((e + h) / (2.0 * h), 2.0 * h, uHoja[i], c, p), c, smoothstep(0.25, 0.62, pie + (ruido(p * 3.0) - 0.5) * 0.3)); } }
          return c;
        }`).replace('#include <color_fragment>', 'diffuseColor.rgb = terreno(vP);');
    };
    // en losas que comparten los vértices: solo se dibujan las que se ven
    const NX = 265, NZ = 250, LX = 53, LZ = 50; for (let b = 0; b < NZ; b += LZ) for (let a = 0; a < NX; a += LX) {
      const q = new THREE.BufferGeometry(), idx = [], n = [1e9, 1e9, 1e9], x = [-1e9, -1e9, -1e9]; for (const k of ['position', 'normal', 'uv']) q.setAttribute(k, g.attributes[k]);
      for (let j = b; j < b + LZ; j++) for (let i = a; i < a + LX; i++) { const o = j * (NX + 1) + i, d = o + NX + 1; idx.push(o, d, o + 1, d, d + 1, o + 1); for (const w of [o, d + 1]) for (let k = 0; k < 3; k++) { const v = p.array[w * 3 + k]; n[k] = Math.min(n[k], v); x[k] = Math.max(x[k], v); } }
      q.setIndex(idx); q.boundingSphere = new THREE.Sphere(new THREE.Vector3((n[0] + x[0]) / 2, (n[1] + x[1]) / 2, (n[2] + x[2]) / 2), Math.hypot(x[0] - n[0], x[1] - n[1], x[2] - n[2]) / 2 + 2); const s = new THREE.Mesh(q, m); s.receiveShadow = true; s.renderOrder = 90; esc.add(s);
    }
  }

  /** Peñas y mesetas: una bola a la que se le cortan caras planas. */
  E.pena = function (semilla, cortes, seg, alta = 1) {
    const g = U.bola(1, seg), p = g.attributes.position, rnd = U.azar(semilla), l = []; for (let i = 0; i < cortes; i++) { const a = rnd() * 6.283, y = alta > 1 ? (rnd() - 0.5) * 0.35 : U.mez(-0.2, 0.95, rnd()), k = Math.sqrt(1 - y * y); l.push([Math.cos(a) * k, y, Math.sin(a) * k, U.mez(0.6, 0.86, rnd())]); } if (alta > 1) l.push([0.06, 0.995, 0.05, 0.62]);
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let k = 0; k < 2; k++) for (const [a, b, c, d] of l) { const e = x * a + y * b + z * c - d; if (e > 0) { x -= a * e; y -= b * e; z -= c * e; } } p.setXYZ(i, x, y * alta, z); } g.computeVertexNormals(); return g;
  };
  const CASCADAS = [];
  function hazMontes(esc) {
    const rnd = U.azar(19), gris = U.color(0.50, 0.53, 0.58), gris2 = U.color(0.80, 0.80, 0.78), verde = U.color(0.44, 0.68, 0.16), partes = [];
    for (let i = 0; i < 24; i++) {
      const an = i / 24 * 6.283 + (rnd() - 0.5) * 0.14, d = U.mez(290, 390, rnd()), r = U.mez(30, 56, rnd()), alto = U.mez(32, 72, rnd()) * (i % 4 ? 1 : 1.6), n = 30, f = 9, l = [], cara = []; let a = 0; while (a < 6.283) { cara.push([a, U.mez(0.74, 1.1, rnd())]); a += U.mez(0.35, 0.85, rnd()); }
      // paredes a tajos y escalones: cada piso es un poco más estrecho y hay cornisas
      const radio = (b) => { let m = 9; for (const [c, q] of cara) { const k = Math.cos(b - c); if (k > 0.2) m = Math.min(m, q * 0.86 / k); } return Math.min(m, 1.25); }, p = [], pisos = [[0, 1.16], [0.2, 1.02], [0.24, 0.95], [0.5, 0.88], [0.55, 0.81], [0.82, 0.75], [0.86, 0.68], [0.98, 0.62], [1, 0.52], [1.02, 0]]; for (let j = 0; j <= f; j++) for (let k = 0; k <= n; k++) { const b = (k % n) / n * 6.283, [y, w] = pisos[j], q = radio(b) * w * r * (1 + 0.05 * Math.sin(b * 11 + j * 2.1)); p.push([Math.cos(b) * q, y * alto * (1 + 0.05 * Math.sin(b * 3 + i)) - 6, Math.sin(b) * q]); }
      for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) { const q = j * (n + 1) + k; for (const v of [q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2]) l.push(...p[v]); }
      if (i % 5 === 1) CASCADAS.push([an, d - radio(an + Math.PI) * r * 1.12, r * 0.34, alto * 0.86]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(l), 3)); g.computeVertexNormals(); const m = g.attributes.normal, c = new Float32Array(l.length); for (let k = 0; k < m.count; k++) { const q = Math.floor(k / 3), y = m.getY(k), t = gris.clone().lerp(gris2, 0.35 + 0.5 * Math.abs(Math.sin(Math.floor(q / 2) * 12.9))); if (y > 0.6) t.copy(verde).multiplyScalar(0.9 + 0.2 * Math.sin(q)); c.set([t.r, t.g, t.b], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(Math.cos(an) * d + M.LIM.cx, 0, Math.sin(an) * d + M.LIM.cz); partes.push(g);
    }
    const mt = new THREE.MeshLambertMaterial({ vertexColors: true }), m = new THREE.Mesh(THREE.mergeGeometries(partes), mt); mt.onBeforeCompile = (s) => { for (const k of ['uEst', 'uEst2', 'uEstK']) s.uniforms[k] = U.comun[k]; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + U.ESTACION).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = estacion(diffuseColor.rgb, 0.5);'); }; m.frustumCulled = false; esc.add(m);
  }

  /** Reparte copias por cuadros de `lado` metros: así solo se dibujan las que se ven. sitios: [x, z, …]; coloca(sitio, objeto, color, azar).
      lejos: metros a partir de los que ya no se dibuja. sencilla: figura que se pone más allá de cal.arboles. */
  function esparce(esc, geo, mat, sitios, coloca, sombra, lejos, lado = 48, sencilla = null) {
    const cuadros = new Map(), o = new THREE.Object3D(), c = new THREE.Color(), rnd = U.azar(sitios.length); for (const s of sitios) { const k = Math.floor(s[0] / lado) + ',' + Math.floor(s[1] / lado); (cuadros.get(k) || cuadros.set(k, []).get(k)).push(s); }
    for (const l of cuadros.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((s, i) => { coloca(s, o, c, rnd); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = sombra; m.computeBoundingSphere(); esc.add(m); if (lejos) menudos.push([m, lejos]); if (sencilla) arboledas.push([m, geo, sencilla]); }
  }

  /** Valla de troncos redondos por el borde de cada región, con hueco en las puertas. */
  function hazVallas(esc) {
    const vistos = new Set(), postes = [], largos = [], hueco = (x, z) => M.puertas.some((p) => Math.abs(x - p.x) < (p.dir === 'x' ? 2.4 : 0.5) && Math.abs(z - p.z) < (p.dir === 'x' ? 0.5 : 2.4));
    const tramo = (x0, z0, x1, z1) => { const c = (x0 + x1) + ',' + (z0 + z1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (vistos.has(c) || (M.enCueva(cx, cz, 0.5) || (cz === 50 && cx > -94 && cx < -30)) || hueco((x0 + x1) / 2, (z0 + z1) / 2)) return; vistos.add(c); for (const [x, z] of [[x0, z0], [x1, z1]]) if (!vistos.has(x + '_' + z)) { vistos.add(x + '_' + z); postes.push([x, z]); } largos.push([x0, z0, x1, z1]); };
    for (const r of M.regiones) { for (let x = r.x0; x < r.x1; x += 2) { tramo(x, r.z0, x + 2, r.z0); tramo(x, r.z1, x + 2, r.z1); } for (let z = r.z0; z < r.z1; z += 2) { tramo(r.x0, z, r.x0, z + 2); tramo(r.x1, z, r.x1, z + 2); } }
    const madera = U.mate(0xffffff, { veta: true }), a = U.color(0.66, 0.42, 0.25), b = U.color(0.48, 0.30, 0.18), rieles = []; for (const [x0, z0, x1, z1] of largos) for (const k of [0, 1, 2]) rieles.push([(x0 + x1) / 2, (z0 + z1) / 2, x0, z0, x1, z1, k]);
    const lisa = (x, y, z) => U.veta(new THREE.BoxGeometry(x, y, z)); // de lejos, sin cantos redondos
    esparce(esc, U.movil ? lisa(0.17, 1.35, 0.17) : U.veta(U.caja(0.17, 1.35, 0.17, 0.03, 1)), madera, postes, ([x, z], o, c, rnd) => { o.position.set(x, M.alto(x, z) + 0.5, z); o.rotation.set((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.1); c.copy(a).lerp(b, rnd() * 0.6); }, true, 0, 48, lisa(0.17, 1.35, 0.17));
    esparce(esc, U.movil ? lisa(1, 0.13, 0.05) : U.veta(U.caja(1, 0.13, 0.05, 0.015, 1)), madera, rieles, ([x, z, x0, z0, x1, z1, k], o, c, rnd) => { const h0 = M.alto(x0, z0), h1 = M.alto(x1, z1); o.position.set(x, (h0 + h1) / 2 + 0.32 + k * 0.34, z); o.rotation.set(0, -Math.atan2(z1 - z0, x1 - x0), Math.atan2(h1 - h0, 2) + (rnd() - 0.5) * 0.05, 'YZX'); o.scale.set(2.05, 1, 1); c.copy(a).lerp(b, rnd() * 0.7); }, true, 0, 48, lisa(1, 0.13, 0.05));
  }

  /** Reparte sitios fuera de las regiones (o dentro, lejos de campos y caminos). */
  const cercaCamino = (x, z, m) => CAMINOS.some(([a, b, c, d, w]) => { const vx = c - a, vz = d - b, t = U.lim(((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(x - a - vx * t, z - b - vz * t) < w + m; });
  const estorba = (x, z, m) => M.campoEn(x, z, m) || M.enCueva(x, z) || K.Gigantes.lista.some((g) => Math.hypot(g.x - x, g.z - z) < 2.6 + m) || cercaCamino(x, z, m) || (Math.abs(x) < 12 && z > -20 && z < 8) || Math.hypot(x - K.Cosas.MOLINO[0], z - K.Cosas.MOLINO[1]) < 4 + m || M.redondos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + m) || M.campos.some((q) => Math.hypot(q.lx - x, q.lz - z) < 3 + m || Math.hypot(q.px - x, q.pz - z) < 2 + m) || M.puertas.some((p) => Math.hypot(p.x - x, p.z - z) < 4 + m);
  Object.assign(E, { esparce, estorba, cercaCamino });

  function hazGranero(esc) {
    const luz = (c, e) => U.mate(c, { emissive: e, veta: true }), g = new THREE.Group(), rojo = luz(0xdca545, 0x4a3414), rojo2 = luz(0xcc9438, 0x422e10), crema = luz(0xeee6d2, 0x1c1b18), teja = luz(0x2b7a7c, 0x061416), madera = luz(0xc07c42, 0x20120a), oscuro = luz(0xa8713f, 0x20130a); // con algo de luz propia: dentro no se queda a oscuras
    g.position.set(0, 0, -12.5); g.scale.y = 1.22;
    const eje = Math.PI / 2, tablas = (w, h, x, z, ry) => { const n = Math.round(w / 0.62), p = new THREE.Group(); for (let i = 0; i < n; i++) U.pon(p, U.caja(w / n - 0.02, h, 0.16, 0.03, 2), i % 2 ? rojo : rojo2, -w / 2 + (i + 0.5) * w / n, h / 2, 0); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); };
    tablas(16, 4.2, 0, -4.5, 0); tablas(9, 4.2, -8, 0, Math.PI / 2); tablas(9, 4.2, 8, 0, Math.PI / 2); tablas(4, 4.2, -6, 4.5, 0); tablas(4, 4.2, 6, 4.5, 0);
    for (const [w, x, z, ry] of [[16, 0, -4.6, 0], [9, -8.1, 0, eje], [9, 8.1, 0, eje], [4, -6, 4.4, 0], [4, 6, 4.4, 0]]) U.pon(g, U.caja(w, 4.2, 0.03, 0.01, 1), rojo2, x, 2.1, z, 0, ry, 0); // forro: que no se vea el cielo por las rendijas
    for (const x of [-8, 8]) for (const z of [-4.5, 4.5]) U.pon(g, U.caja(0.42, 4.4, 0.42, 0.06), crema, x, 2.2, z); for (const x of [-4, 4]) U.pon(g, U.caja(0.36, 4.3, 0.36, 0.06), crema, x, 2.15, 4.5); U.pon(g, U.caja(8.36, 0.42, 0.42, 0.06), crema, 0, 4.3, 4.5); U.pon(g, U.caja(16.4, 0.3, 0.3, 0.05), crema, 0, 4.25, -4.5);
    // tejado a cuatro aguas quebradas y los dos triángulos de los lados
    const perfil = [[-4.9, 4.1], [-3.6, 6.5], [0, 8], [3.6, 6.5], [4.9, 4.1]]; for (let i = 0; i < 4; i++) { const [a, b] = perfil[i], [c, d] = perfil[i + 1], l = Math.hypot(c - a, d - b); const an = -Math.atan2(d - b, c - a), nf = 5, sube = i < 2 ? 1 : -1; for (let f = 0; f < nf; f++) for (let j = 0; j < 12; j++) { const t = (f + 0.5) / nf; U.pon(g, U.caja(17.4 / 12 - 0.02, 0.1, l / nf + 0.16, 0.02, 1), teja, -8.7 + (j + 0.5) * 17.4 / 12, U.mez(b, d, t) + 0.1 + ((j * 7 + f * 3) % 5) * 0.008, U.mez(a, c, t), an + sube * 0.09, 0, 0); } }
    const s = new THREE.Shape(); perfil.forEach(([z, y], i) => (i ? s.lineTo(z * 0.95, y - 0.05) : s.moveTo(z * 0.95, y - 0.05))); const tri = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); for (const x of [-7.95, 7.8]) U.pon(g, tri, rojo, x, 0, 0, 0, Math.PI / 2, 0).rotation.set(0, Math.PI / 2, 0);
    U.pon(g, U.cil(0.2, 17.5), crema, 0, 8.08, 0, 0, 0, Math.PI / 2); for (const x of [-4, 0, 4]) U.pon(g, U.caja(0.28, 0.28, 9, 0.05), madera, x, 4.35, 0);
    U.pon(g, U.caja(15.8, 0.12, 8.8, 0.02), oscuro, 0, 0.0, 0); // suelo
    // cartel con una mata encima de la entrada
    U.pon(g, U.caja(4.6, 1.5, 0.22, 0.2), madera, 0, 5.15, 4.75); U.pon(g, U.caja(4.2, 1.1, 0.24, 0.16), crema, 0, 5.15, 4.78); const hoja = U.mate(0x5da31f); for (let i = -3; i <= 3; i++) { const h = U.pon(g, new THREE.ConeGeometry(0.13, 0.85 - Math.abs(i) * 0.09, 10), hoja, i * 0.13, 5.12 + 0.02 - Math.abs(i) * 0.05, 4.95, 0, 0, -i * 0.2); h.scale.z = 0.5; }
    // balas de paja y cajas para dar vida
    const paja = U.mate(0xd2a640), cinta = U.mate(0x7a5230); for (const [x, z, y, r] of [[-9.6, 2.8, 0.55, 0.3], [-9.7, 1.2, 0.55, 0.1], [-9.6, 2, 1.62, 0.6], [9.7, 2.6, 0.55, -0.4]]) { const b = U.pon(g, new THREE.CylinderGeometry(0.56, 0.56, 1.15, 24), paja, x, y, z, 0, r, Math.PI / 2); for (const k of [-0.3, 0.3]) U.pon(b, U.cil(0.572, 0.07), cinta, 0, k, 0); }
    U.funde(U.sombrea(g)); esc.add(g);
    for (const w of [[-8.2, -17.2, 8.2, -16.8], [-8.2, -17, -7.8, -8], [7.8, -17, 8.2, -8], [-8.2, -8.2, -3.8, -7.8], [3.8, -8.2, 8.2, -7.8]]) M.muros.push({ x0: w[0], z0: w[1], x1: w[2], z1: w[3] }); M.redondos.push({ x: -9.6, z: -10.4, r: 1.2 }, { x: 9.7, z: -9.9, r: 0.8 });
  }

  /** Un farol colgado de un poste con brazo. giro: hacia dónde sale el brazo. */
  function farol(g, x, z, giro) {
    const f = new THREE.Group(), ma = U.madera(0xb06a34), mb = U.madera(0x7c4a28), hi = U.mate(0x3b3436), luz = new THREE.MeshBasicMaterial({ color: 0xffb03a }), pon = U.pon; f.position.set(x, M.alto(x, z) - 0.05, z); f.rotation.y = giro; pon(f, U.caja(0.17, 2.7, 0.17, 0.025, 1), ma, 0, 1.3, 0, 0, 0, 0.02); pon(f, U.caja(1.15, 0.14, 0.13, 0.025, 1), ma, 0.42, 2.52, 0, 0, 0, 0.07); pon(f, U.caja(0.6, 0.1, 0.1, 0.02, 1), mb, 0.25, 2.27, 0, 0, 0, 0.8); pon(f, U.cil(0.016, 0.2, 0.016, 6), hi, 0.86, 2.4, 0);
    pon(f, U.cil(0.03, 0.17, 0.19, 6), hi, 0.86, 2.23, 0); pon(f, U.cil(0.17, 0.03, 0.17, 6), hi, 0.86, 2.13, 0); pon(f, U.cil(0.13, 0.25, 0.09, 6), luz, 0.86, 2.0, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; pon(f, U.caja(0.022, 0.27, 0.022, 0.004, 1), hi, 0.86 + Math.cos(a) * 0.115, 2.0, Math.sin(a) * 0.115, Math.sin(a) * 0.15, 0, -Math.cos(a) * -0.15); } pon(f, U.cil(0.1, 0.05, 0.05, 6), hi, 0.86, 1.86, 0); g.add(f); M.redondos.push({ x, z, r: 0.18 });
  }
  /** Los faroles de las puertas. */
  function hazFaroles(esc) { const g = new THREE.Group(); for (const p of M.puertas) { const l = p.dir === 'x' ? [p.x + 2.9, p.z + 1.1] : [p.x + 1.1, p.z + 2.9]; farol(g, l[0], l[1], p.dir === 'x' ? Math.PI : Math.PI / 2); } for (const c of [...g.children]) U.funde(c); U.sombrea(g); U.funde(g); esc.add(g); }

  /** Vía de vagonetas por la Cantera: traviesas, raíles y dos vagonetas cargadas de hierba. */
  function hazVia(esc) {
    const z = 7.4, x0 = -76, x1 = -29, pon = U.pon, hierro = U.mate(0x4a4f5a, { shininess: 50, specular: 0x444444 }), ma = U.madera(0xb06a34), mb = U.madera(0x8a5430), trav = [], rail = []; for (let x = x0; x < x1; x += 0.62) trav.push([x, z]); for (let x = x0; x < x1; x++) for (const l of [-0.42, 0.42]) rail.push([x + 0.5, z + l]);
    esparce(esc, U.veta(U.caja(0.27, 0.1, 1.5, 0.02, 1)), ma, trav, ([x, w], o, c, rnd) => { o.position.set(x, M.alto(x, w) + 0.035, w + (rnd() - 0.5) * 0.12); o.rotation.set(0, (rnd() - 0.5) * 0.12, 0); const k = 0.75 + rnd() * 0.4; c.setRGB(k, k, k); }, true, 60);
    esparce(esc, U.veta(U.caja(1.03, 0.11, 0.07, 0.015, 1)), hierro, rail, ([x, w], o, c) => { const a = M.alto(x - 0.5, w), b = M.alto(x + 0.5, w); o.position.set(x, (a + b) / 2 + 0.135, w); o.rotation.set(0, 0, Math.atan2(b - a, 1)); c.setRGB(1, 1, 1); }, true, 60);
    for (const [x, lleno] of [[-60, true], [-34.5, false]]) {
      const g = new THREE.Group(), y = M.alto(x, z); g.position.set(x, y + 0.2, z); g.rotation.z = Math.atan2(M.alto(x + 0.6, z) - M.alto(x - 0.6, z), 1.2); for (const a of [-0.45, 0.45]) for (const l of [-0.42, 0.42]) { pon(g, U.cil(0.2, 0.07, 0.2, 18), hierro, a, 0.16, l, Math.PI / 2); pon(g, U.cil(0.23, 0.02, 0.23, 18), hierro, a, 0.16, l * 0.9, Math.PI / 2); pon(g, U.cil(0.05, 0.12, 0.05, 6), ma, a, 0.16, l * 1.08, Math.PI / 2); }
      pon(g, U.caja(1.5, 0.1, 0.8, 0.02, 1), mb, 0, 0.36, 0); for (let k = 0; k < 3; k++) { const e = 0.03 * k; for (const l of [-1, 1]) { pon(g, U.caja(1.5 + e * 2, 0.2, 0.06, 0.015, 1), k % 2 ? ma : mb, 0, 0.52 + k * 0.215, l * (0.42 + e), l * 0.12); pon(g, U.caja(0.06, 0.2, 0.84 + e * 2, 0.015, 1), k % 2 ? mb : ma, l * (0.74 + e), 0.52 + k * 0.215, 0, 0, 0, -l * 0.12); } } for (const a of [-0.78, 0.78]) for (const l of [-0.46, 0.46]) pon(g, U.caja(0.09, 0.7, 0.09, 0.015, 1), hierro, a, 0.74, l, Math.sign(l) * 0.12, 0, -Math.sign(a) * 0.12); for (const l of [-0.5, 0.5]) pon(g, U.caja(1.64, 0.06, 0.05, 0.01, 1), hierro, 0, 1.06, l);
      if (lleno) { const v = U.mate(0x6aa81a), v2 = U.mate(0x8cc63a), rnd = U.azar(5); pon(g, U.bola(0.7, 18), v, 0, 0.92, 0).scale.set(1.05, 0.42, 0.62); for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()); pon(g, new THREE.ConeGeometry(0.018, 0.42, 3), i % 2 ? v : v2, Math.cos(a) * d * 0.7, 1.14 - d * d * 0.16, Math.sin(a) * d * 0.4, (rnd() - 0.5) * 2.4, 0, (rnd() - 0.5) * 2.4); } }
      U.sombrea(g); U.funde(g); esc.add(g); M.redondos.push({ x, z, r: 0.95 });
    }
  }
  /** Cascadas en las paredes de tres montes. */
  function hazCascadas(esc) {
    const m = new THREE.ShaderMaterial({ uniforms: U.comun, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; varying float vD; void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vD = length(p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 q; varying float vD; ${U.GLSL} void main(){ float x = abs(q.x - 0.5) * 2.0, h = ruido(vec2(q.x * 14.0, q.y * 5.0 + uT * 0.7)) * 0.6 + ruido(vec2(q.x * 34.0, q.y * 9.0 + uT * 1.1)) * 0.4, a = smoothstep(1.0, 0.55, x + (h - 0.5) * 0.5) * smoothstep(1.0, 0.96, q.y); a = max(a, smoothstep(0.16, 0.0, q.y + (h - 0.5) * 0.16) * smoothstep(1.0, 0.3, x)); gl_FragColor = vec4(lejania(mix(vec3(0.42, 0.74, 0.92), vec3(1.0), smoothstep(0.3, 0.62, h)), vD * 0.8), a * 0.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    for (const [an, d, w, h] of CASCADAS) { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.position.set(Math.cos(an) * d + M.LIM.cx, h / 2 + 2, Math.sin(an) * d + M.LIM.cz); g.lookAt(M.LIM.cx, h / 2 + 2, M.LIM.cz); esc.add(g); }
  }

  E.monta = function (esc) {
    hazCielo(esc); hazSuelo(esc); hazMontes(esc); hazVallas(esc); K.Plantas.monta(esc); hazGranero(esc); hazFaroles(esc); hazVia(esc); hazCascadas(esc); K.Plantas.setos(esc); K.Cueva.monta(esc); K.Gigantes.monta(esc);
    const q = U.comun; cielito = new THREE.HemisphereLight(0xbfe4ff, 0x8a8f3a, 1.7); sol = new THREE.DirectionalLight(0xffe3a8, 4.6); esc.add(cielito, sol, sol.target); q.uLuzSol.value.copy(sol.color).multiplyScalar(sol.intensity / Math.PI); q.uLuzCielo.value.copy(cielito.color).multiplyScalar(cielito.intensity / Math.PI); q.uLuzSuelo.value.copy(cielito.groundColor).multiplyScalar(cielito.intensity / Math.PI);
    const c = sol.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 130; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; sol.shadow.radius = 3;
  };
  E.luces = () => ({ sol, cielito });
  E.calidad = (cal) => { if (!sol) return; const o = sol.shadow.camera; if (o.right !== cal.radio) { o.left = o.bottom = -cal.radio; o.right = o.top = cal.radio; o.updateProjectionMatrix(); } sol.castShadow = cal.sombra > 0; if (cal.sombra && sol.shadow.mapSize.x !== cal.sombra) { sol.shadow.mapSize.set(cal.sombra, cal.sombra); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } };
  /** El sol va con la cámara, a saltos, para que las sombras no tiemblen. */
  const frente = new THREE.Vector3();
  E.dibuja = function (cam) { u.uHorizonte.value = K.Rend.cal.horizonte; for (const [m, a, b] of arboledas) m.geometry = m.boundingSphere.center.distanceTo(cam.position) - m.boundingSphere.radius > K.Rend.cal.arboles ? b : a; for (const [m, l] of menudos) m.visible = m.boundingSphere.center.distanceTo(cam.position) < l * (U.movil ? K.Rend.cal.cosas : 1) + 20; cielo.position.copy(cam.position); const q = U.comun, mapa = sol.castShadow && sol.shadow.map; q.uSomK.value = mapa ? 1 : 0; if (mapa) { q.uSom.value = mapa.texture; q.uSomM.value = sol.shadow.matrix; } cam.getWorldDirection(frente); const x = Math.round((cam.position.x + frente.x * 14) / 2) * 2, z = Math.round((cam.position.z + frente.z * 14) / 2) * 2, y = M.alto(x, z); sol.target.position.set(x, y, z); sol.position.set(x, y, z).addScaledVector(U.comun.uSol.value, 60); };
})();
