/* UTIL — cuentas sueltas, números con puntos y el código GLSL que comparten
   las matas, el suelo y el cielo. Medidas en metros: x al este, z al sur, y arriba. */
'use strict';
(function () {
  const U = K.U = {};
  U.movil = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  /** Vueltas de una curva: en el teléfono, algo más de la mitad. */
  const vueltas = (n, menos = 6) => (U.movil ? Math.max(Math.min(n, menos), Math.round(n * 0.55)) : n);
  U.lim = (v, a, b) => Math.max(a, Math.min(b, v));
  U.mez = (a, b, t) => a + (b - a) * t;
  /** Acerca a → b de forma suave, igual a cualquier número de fotogramas por segundo. */
  U.sigue = (a, b, ritmo, dt) => a + (b - a) * (1 - Math.exp(-ritmo * dt));
  U.hacia = (a, b, paso) => (Math.abs(b - a) <= paso ? b : a + Math.sign(b - a) * paso);
  U.suave = (a, b, x) => { const t = U.lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** Monedas para leer de un vistazo: 950, 12.400, 1,25 M. */
  U.monedas = (n) => { n = Math.floor(n + 1e-6); for (const [d, s] of [[1e12, ' B'], [1e9, ' G'], [1e6, ' M']]) if (n >= d) return (Math.floor(n / d * 100) / 100).toLocaleString(K.Idioma.id, { maximumFractionDigits: 2 }) + s; return U.puntos(n); };
  U.puntos = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, K.Idioma.id === 'es' ? '.' : ',');
  /** Azar con semilla: el mapa sale siempre igual. */
  U.azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  U.color = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

  U.metal = (color, brillo = 40, op) => U.gasta(new THREE.MeshPhongMaterial(Object.assign({ color, shininess: Math.min(brillo, 60), specular: brillo > 60 ? 0x4a4a4a : 0x141414 }, op)));
  U.cil = (r, h, r2 = r, n = 24) => new THREE.CylinderGeometry(r, r2, h, vueltas(n));
  U.tubo = (p, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), vueltas(n, 10), r, U.movil ? 5 : 8);
  /** Pone una pieza dentro de un grupo. */
  U.pon = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(U.veta(geo), m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); return q; };

  /* Casi todo el mundo usa este material: mate, con manchas y desgaste para que nada parezca plástico.
     veta: dibujo de la madera a lo largo de cada pieza (la dirección la guarda U.pon en aV). */
  const GASTE = `varying vec3 vObj; varying vec4 vV;
    float dadoG(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruidoG(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dadoG(i), dadoG(i + vec2(1.0, 0.0)), f.x), mix(dadoG(i + vec2(0.0, 1.0)), dadoG(i + vec2(1.0, 1.0)), f.x), f.y); }`;
  U.gasta = function (m, veta = false) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aV; varying vec3 vObj; varying vec4 vV;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vObj = position; vV = vec4(aV, 0.0);
        #ifdef USE_INSTANCING
          vV.w = dot(instanceMatrix[3].xz, vec2(3.7, 9.1));
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GASTE).replace('#include <color_fragment>', `#include <color_fragment>
        vec3 qg = vObj + vV.w; float mg = 0.5 * ruidoG(qg.xz * 2.3 + qg.y * 1.9) + 0.3 * ruidoG(qg.xy * 9.0 + qg.z * 7.0) + 0.2 * ruidoG(qg.zy * 34.0 + qg.x * 21.0); diffuseColor.rgb *= mix(0.72, 1.2, mg);
        ${veta ? 'vec2 av = vec2((vV.x + vV.y * 1.7) * 26.0 + vV.w, vV.z * 1.1 + vV.w * 3.0); av.x += ruidoG(av.yx * vec2(1.6, 0.25)) * 1.6; float ve = 0.6 * ruidoG(av) + 0.4 * ruidoG(av * vec2(4.0, 2.4)); diffuseColor.rgb *= mix(0.62, 1.3, ve);' : ''}`);
    }; m.customProgramCacheKey = () => 'gasta' + veta; return m;
  };
  const mates = {}, mate = (color, { veta, ...op } = {}) => U.gasta(new THREE.MeshPhongMaterial(Object.assign({ color, shininess: 12, specular: 0x0d0d0d }, op)), veta);
  U.mate = (color, op) => (op ? mate(color, op) : (mates[color] = mates[color] || mate(color))); // sin `op` se comparte: no se le cambia nada
  U.madera = (color) => (mates['m' + color] = mates['m' + color] || mate(color, { veta: true }));
  /** Apunta en cada vértice su sitio dentro de la pieza, con el lado largo en la z: por ahí corre la veta. */
  U.veta = (g) => { if (g.attributes.aV) return g; g.computeBoundingBox(); const b = g.boundingBox, l = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], e = [0, 1, 2].sort((i, j) => l[i] - l[j]), p = g.attributes.position, v = new Float32Array(p.count * 3), az = Math.random() * 40; for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = p.array[i * 3 + e[k]] + az; g.setAttribute('aV', new THREE.BufferAttribute(v, 3)); return g; };
  /** Funde las piezas sueltas de cada grupo que tengan el mismo material: menos llamadas de dibujo.
      Las de `vivas` (las que se mueven o se esconden por su cuenta) no se tocan. */
  U.funde = function (g, vivas = []) {
    for (const h of [...g.children]) if (h.isGroup) U.funde(h, vivas); else if (h.isMesh && h.children.length && !vivas.includes(h)) { const q = new THREE.Group(); q.position.copy(h.position); q.rotation.copy(h.rotation); q.scale.copy(h.scale); g.add(q); q.add(...h.children); U.funde(q, vivas); }
    const por = new Map(); for (const h of g.children) if (h.isMesh && !h.children.length && !vivas.includes(h) && !h.material.transparent) (por.get(h.material) || por.set(h.material, []).get(h.material)).push(h);
    for (const [m, l] of por) { if (l.length < 2) continue; const ge = l.map((h) => { h.updateMatrix(); const q = h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'aV') q.deleteAttribute(k); U.veta(q); q.applyMatrix4(h.matrix); return q; }), u = new THREE.Mesh(THREE.mergeGeometries(ge), m); u.castShadow = l[0].castShadow; u.receiveShadow = l[0].receiveShadow; for (const h of l) g.remove(h); g.add(u); }
    return g;
  };
  U.caja = (x, y, z, r = 0.05, n = 3) => new THREE.RoundedBoxGeometry(x, y, z, U.movil ? 1 : n, Math.min(r, x / 2, y / 2, z / 2));
  U.bola = (r, n = 24) => new THREE.SphereGeometry(r, vueltas(n, 8), Math.max(U.movil ? 5 : 8, vueltas(n, 8) >> 1));
  /** Todo lo que cuelga de `g` da y recibe sombra. */
  U.sombrea = (g) => { g.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); return g; };
  /** Tiñe una geometría entera (o según la altura, si `f` es una función) para poder fundir varias en una. */
  U.tinte = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = typeof f === 'function' ? f(p.getX(i), p.getY(i), p.getZ(i)) : f; c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

  /** Uniformes comunes: main.js los pone al día una vez y los leen todos los materiales. */
  U.comun = {
    uT: { value: 0 },
    uJug: { value: new THREE.Vector3() }, // x, z y cuánto aparta las matas
    uTira: { value: new THREE.Vector4(0, 0, 0, 0) }, // x, z de la mata agarrada y cuánto se estira
    uEst: { value: new THREE.Color(1, 1, 1) }, uEst2: { value: new THREE.Color(1, 1, 1) }, uEstK: { value: 0 }, uCae: { value: 0 }, uCenit: { value: new THREE.Color() }, uRaso: { value: new THREE.Color() }, uNubes: { value: 1 }, // estaciones.js
    uTopo: { value: new THREE.Vector3() }, // x, z y cuánto agita la hierba el topo
    uMira: { value: new THREE.Vector4(0, 0, 0, 0) }, // x, z, radio de lo que se va a coger; w: 1 si son sueltas
    uNiebla: { value: new THREE.Color(0.50, 0.78, 0.92) }, uLejos: { value: new THREE.Vector2(35, 520) }, uSol: { value: new THREE.Vector3(0.62, 0.56, 0.42).normalize() },
    // la misma luz que las lámparas de la escena (escenario.js), para que la hierba y el resto casen
    uLuzSol: { value: new THREE.Color() }, uLuzCielo: { value: new THREE.Color() }, uLuzSuelo: { value: new THREE.Color() },
    uSom: { value: null }, uSomM: { value: new THREE.Matrix4() }, uSomK: { value: 0 }, // sombras de la escena sobre la hierba
    uBase: { value: [] }, uPunta: { value: [] },
  };
  /* césped corto: lo usan el terreno y las briznas de prado.js, y por eso casan. Necesita ruido() */
  U.ESTACION = `uniform vec3 uEst, uEst2; uniform float uEstK; /* lleva lo verde al tinte de la estación; b elige entre los dos tintes */
    vec3 estacion(vec3 c, float b){ float v = clamp((c.g - 0.5 * (c.r + c.b)) / max(c.g, 0.001) * 2.6, 0.0, 1.0); return mix(c, mix(uEst, uEst2, b) * dot(c, vec3(0.35, 0.55, 0.1)), uEstK * v); }`;
  U.CESPED = U.ESTACION + `vec3 cesped(vec2 p){ float a = ruido(p * 0.07), b = ruido(p * 0.4 + 9.0); vec3 c = mix(vec3(0.052, 0.250, 0.006), vec3(0.200, 0.460, 0.012), smoothstep(0.2, 0.8, 0.5 * a + 0.5 * b)); return estacion(mix(c, vec3(0.330, 0.480, 0.020), smoothstep(0.55, 0.85, ruido(p * 0.17 + 30.0)) * 0.6), b); }`;
  U.GLSL = `
    #include <packing>
    uniform float uT; uniform vec2 uLejos; uniform vec3 uJug, uTopo; uniform vec4 uTira, uMira; uniform vec3 uNiebla, uSol, uLuzSol, uLuzCielo, uLuzSuelo; uniform sampler2D uSom; uniform mat4 uSomM; uniform float uSomK;
    float dado(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
    float racha(vec2 p){ return smoothstep(0.35, 0.8, ruido(p * vec2(0.13, 0.075) - vec2(uT * 0.75, uT * 0.28))); }
    vec3 ilumina(vec3 a, vec3 n, float s){ return a * (uLuzSol * max(dot(n, uSol), 0.0) * s + mix(uLuzSuelo, uLuzCielo, n.y * 0.5 + 0.5)); }
    /* 1 al sol, 0 a la sombra; se mira una vez por mata */
    float solDa(vec3 w){ if (uSomK < 0.5) return 1.0; vec4 q = uSomM * vec4(w, 1.0); vec3 p = q.xyz / q.w; if (p.x < 0.01 || p.x > 0.99 || p.y < 0.01 || p.y > 0.99) return 1.0; float s = 0.0; for (int i = 0; i < 4; i++) s += step(p.z - 0.004, unpackRGBAToDepth(textureLod(uSom, p.xy + (vec2(i / 2, i - i / 2 * 2) - 0.5) * 0.004, 0.0))); return s * 0.25; }
    ${U.CESPED}
    vec3 lejania(vec3 c, float d){ return mix(c, uNiebla, smoothstep(uLejos.x, uLejos.y, d) * 0.9); }
  `;
})();
