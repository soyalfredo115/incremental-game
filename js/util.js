/* UTIL — cuentas sueltas, números con puntos y el código GLSL que comparten
   la hierba, el suelo y los recortes. Medidas en metros: x al este, z al sur, y arriba. */
'use strict';
(function () {
  const U = K.U = {};
  U.lim = (v, a, b) => Math.max(a, Math.min(b, v));
  U.mez = (a, b, t) => a + (b - a) * t;
  /** Acerca a → b de forma suave, igual a cualquier número de fotogramas por segundo. */
  U.sigue = (a, b, ritmo, dt) => a + (b - a) * (1 - Math.exp(-ritmo * dt));
  U.hacia = (a, b, paso) => (Math.abs(b - a) <= paso ? b : a + Math.sign(b - a) * paso);
  U.suave = (a, b, x) => { const t = U.lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.puntos = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  /** Azar con semilla: el mapa sale siempre igual. */
  U.azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  U.color = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

  U.metal = (color, brillo = 40, op) => new THREE.MeshPhongMaterial(Object.assign({ color, shininess: brillo, specular: brillo > 60 ? 0x777777 : 0x222222 }, op));
  U.cil = (r, h, r2 = r, n = 24) => new THREE.CylinderGeometry(r, r2, h, n);
  U.tubo = (p, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), n, r, 8);
  /** Pone una pieza dentro de un grupo. */
  U.pon = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); return q; };

  /** Lomas suaves. Tiene que dar lo mismo que altura() en U.GLSL. */
  U.loma = (x, z) => 1.15 * Math.sin(x * 0.035 + 1) * Math.cos(z * 0.042) + 0.45 * Math.sin(x * 0.083 + z * 0.061);

  /** Uniformes comunes: main.js los pone al día una vez y los leen todos los materiales. */
  U.comun = {
    uT: { value: 0 }, uCorte: { value: null }, uOrigen: { value: new THREE.Vector2() }, uTam: { value: new THREE.Vector2(1, 1) }, uZona: { value: new THREE.Vector2(1, 1) },
    uMira: { value: new THREE.Vector3(0, 0, 0) }, // sitio al que se apunta: x, z, radio
    uPod: { value: new THREE.Vector4(0, 0, 1, 0) }, // x, z, radio de corte, rumbo
    uNiebla: { value: new THREE.Color(0xcfe6ee) }, uLejos: { value: new THREE.Vector2(70, 270) }, uSol: { value: new THREE.Vector3(0.45, 0.62, -0.64).normalize() },
    uBase: { value: [] }, uPunta: { value: [] }, uSeca: { value: [] }, uSegada: { value: [] }, uAlto: { value: [] }, uFrente: { value: [] },
  };
  U.GLSL = `
    uniform float uT; uniform sampler2D uCorte; uniform vec2 uOrigen, uTam, uZona, uLejos; uniform vec4 uPod; uniform vec3 uMira; uniform vec3 uNiebla, uSol;
    float altura(vec2 p){ return 1.15 * sin(p.x * 0.035 + 1.0) * cos(p.y * 0.042) + 0.45 * sin(p.x * 0.083 + p.y * 0.061); }
    vec4 corte(vec2 p){ return textureLod(uCorte, (p - uOrigen) / uTam, 0.0); }
    float dado(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
    // sombras de nubes que cruzan el campo, y rachas de viento
    float nube(vec2 p){ vec2 q = p * 0.021 + vec2(uT * 0.022, uT * 0.013); return smoothstep(0.46, 0.68, ruido(q) * 0.7 + ruido(q * 2.7) * 0.3); }
    float racha(vec2 p){ return smoothstep(0.35, 0.8, ruido(p * vec2(0.13, 0.075) - vec2(uT * 0.75, uT * 0.28))); }
    // franjas de la siega: claras si la pasada va hacia el norte, oscuras si viene
    float franja(vec4 c){ return -(c.b * 2.0 - 1.0) * c.r; }
    // sombra de la podadora, sin mapa de sombras
    float sombra(vec2 p){ vec2 d = p - uPod.xy - vec2(-0.2, 0.28) * uPod.z; float s = sin(uPod.w), c = cos(uPod.w); d = vec2(c * d.x - s * d.y, s * d.x + c * d.y) / uPod.z; return 1.0 - (uPod.z < 0.35 ? 0.3 : 0.5) * smoothstep(1.25, 0.7, length(d * vec2(1.1, 0.8))); }
    // cerco claro en lo que se va a cortar
    float mira(vec2 p){ return uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.8, uMira.z * 1.05, distance(p, uMira.xy)) : 0.0; }
    vec3 lejania(vec3 c, float d){ return mix(c, uNiebla, smoothstep(uLejos.x, uLejos.y, d)); }
  `;
})();
