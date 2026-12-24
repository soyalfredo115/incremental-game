/* UTIL — cuentas sueltas, números con puntos y el código GLSL que comparten
   las matas, el suelo y el cielo. Medidas en metros: x al este, z al sur, y arriba. */
'use strict';
(function () {
  const U = K.U = {};
  U.lim = (v, a, b) => Math.max(a, Math.min(b, v));
  U.mez = (a, b, t) => a + (b - a) * t;
  /** Acerca a → b de forma suave, igual a cualquier número de fotogramas por segundo. */
  U.sigue = (a, b, ritmo, dt) => a + (b - a) * (1 - Math.exp(-ritmo * dt));
  U.hacia = (a, b, paso) => (Math.abs(b - a) <= paso ? b : a + Math.sign(b - a) * paso);
  U.suave = (a, b, x) => { const t = U.lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** Monedas para leer de un vistazo: 950, 12.400, 1,25 M. */
  U.monedas = (n) => { n = Math.floor(n + 1e-6); for (const [d, s] of [[1e12, ' B'], [1e6, ' M']]) if (n >= d) return (Math.floor(n / d * 100) / 100).toLocaleString('es', { maximumFractionDigits: 2 }) + s; return U.puntos(n); };
  U.puntos = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  /** Azar con semilla: el mapa sale siempre igual. */
  U.azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  U.color = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

  U.metal = (color, brillo = 40, op) => new THREE.MeshPhongMaterial(Object.assign({ color, shininess: brillo, specular: brillo > 60 ? 0x777777 : 0x222222 }, op));
  U.cil = (r, h, r2 = r, n = 24) => new THREE.CylinderGeometry(r, r2, h, n);
  U.tubo = (p, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), n, r, 8);
  /** Pone una pieza dentro de un grupo. */
  U.pon = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); return q; };

  /** Plástico suave, como de juguete: casi todo el mundo está hecho de esto. */
  const mates = {}, mate = (color, op) => new THREE.MeshPhongMaterial(Object.assign({ color, shininess: 28, specular: 0x1c1c1c }, op));
  U.mate = (color, op) => (op ? mate(color, op) : (mates[color] = mates[color] || mate(color))); // sin `op` se comparte: no se le cambia nada
  /** Funde las piezas sueltas de cada grupo que tengan el mismo material: menos llamadas de dibujo.
      Las de `vivas` (las que se mueven o se esconden por su cuenta) no se tocan. */
  U.funde = function (g, vivas = []) {
    for (const h of [...g.children]) if (h.isGroup) U.funde(h, vivas); else if (h.isMesh && h.children.length && !vivas.includes(h)) { const q = new THREE.Group(); q.position.copy(h.position); q.rotation.copy(h.rotation); q.scale.copy(h.scale); g.add(q); q.add(...h.children); U.funde(q, vivas); }
    const por = new Map(); for (const h of g.children) if (h.isMesh && !h.children.length && !vivas.includes(h) && !h.material.transparent) (por.get(h.material) || por.set(h.material, []).get(h.material)).push(h);
    for (const [m, l] of por) { if (l.length < 2) continue; const ge = l.map((h) => { h.updateMatrix(); const q = h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(h.matrix); return q; }), u = new THREE.Mesh(THREE.mergeGeometries(ge), m); u.castShadow = l[0].castShadow; u.receiveShadow = l[0].receiveShadow; for (const h of l) g.remove(h); g.add(u); }
    return g;
  };
  U.caja = (x, y, z, r = 0.05, n = 3) => new THREE.RoundedBoxGeometry(x, y, z, n, Math.min(r, x / 2, y / 2, z / 2));
  U.bola = (r, n = 24) => new THREE.SphereGeometry(r, n, Math.max(8, n >> 1));
  /** Todo lo que cuelga de `g` da y recibe sombra. */
  U.sombrea = (g) => { g.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); return g; };
  /** Tiñe una geometría entera (o según la altura, si `f` es una función) para poder fundir varias en una. */
  U.tinte = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = typeof f === 'function' ? f(p.getX(i), p.getY(i), p.getZ(i)) : f; c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

  /** Uniformes comunes: main.js los pone al día una vez y los leen todos los materiales. */
  U.comun = {
    uT: { value: 0 },
    uJug: { value: new THREE.Vector3() }, // x, z y cuánto aparta las matas
    uTira: { value: new THREE.Vector4(0, 0, 0, 0) }, // x, z de la mata agarrada y cuánto se estira
    uMira: { value: new THREE.Vector4(0, 0, 0, 0) }, // x, z, radio de lo que se va a coger; w: 1 si son sueltas
    uNiebla: { value: new THREE.Color(0xbfe6f7) }, uLejos: { value: new THREE.Vector2(70, 330) }, uSol: { value: new THREE.Vector3(0.5, 0.72, 0.42).normalize() },
    uBase: { value: [] }, uPunta: { value: [] },
  };
  U.GLSL = `
    uniform float uT; uniform vec2 uLejos; uniform vec3 uJug; uniform vec4 uTira, uMira; uniform vec3 uNiebla, uSol;
    float dado(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
    float racha(vec2 p){ return smoothstep(0.35, 0.8, ruido(p * vec2(0.13, 0.075) - vec2(uT * 0.75, uT * 0.28))); }
    vec3 lejania(vec3 c, float d){ return mix(c, uNiebla, smoothstep(uLejos.x, uLejos.y, d)); }
  `;
})();
