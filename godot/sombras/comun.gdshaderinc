// Lo que comparten todos los sombreadores: ruido, viento, luz, colores de la estación y altura del suelo.
// Los números que empiezan por u están en Ajustes del proyecto → Globales de sombreador y los pone guiones/luz.gd.
global uniform float uT;
global uniform vec4 uJug;   // x, z del jugador y cuánto aparta la hierba
global uniform vec4 uTopo;  // x, z y cuánto agita la hierba el topo
global uniform vec4 uTira;  // x, z de la mata agarrada, cuánto se estira y radio
global uniform vec4 uMira;  // x, z, radio de lo que se va a coger; w: 1 si son sueltas
global uniform vec4 uNiebla;
global uniform vec4 uSol;
global uniform vec4 uLuzSol;
global uniform vec4 uLuzCielo;
global uniform vec4 uLuzSuelo;
global uniform vec4 uEst;   // tintes de la estación; w: cuánto
global uniform vec4 uEst2;
global uniform sampler2D uAlturas : filter_nearest, repeat_disable;  // una altura por metro
global uniform sampler2D uPaleta : filter_nearest, repeat_disable;   // color de cada campo: fila 0 el pie, fila 1 la punta

const vec2 ALTURAS_0 = vec2(-202.0, -322.0);

float dado(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dado(i), dado(i + vec2(1.0, 0.0)), f.x), mix(dado(i + vec2(0.0, 1.0)), dado(i + vec2(1.0, 1.0)), f.x), f.y); }
float dado3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float ruido3(vec3 p) {
	vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(1.0, 0.0);
	return mix(mix(mix(dado3(i), dado3(i + e.xyy), f.x), mix(dado3(i + e.yxy), dado3(i + e.xxy), f.x), f.y), mix(mix(dado3(i + e.yyx), dado3(i + e.xyx), f.x), mix(dado3(i + e.yxx), dado3(i + e.xxx), f.x), f.y), f.z);
}
float racha(vec2 p) { return smoothstep(0.35, 0.8, ruido(p * vec2(0.13, 0.075) - vec2(uT * 0.75, uT * 0.28))); }
vec2 gira(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

vec3 cielito(vec3 n) { return mix(uLuzSuelo.rgb, uLuzCielo.rgb, n.y * 0.5 + 0.5); }
vec3 ilumina(vec3 c, vec3 n, float sol) { return c * (uLuzSol.rgb * max(dot(n, uSol.xyz), 0.0) * sol + cielito(n)); } // para lo pequeño que no recibe sombras
vec4 lejania(float d, float tope) { return vec4(uNiebla.rgb, smoothstep(35.0, 520.0, d) * tope); }

// lleva lo verde al tinte de la estación; b elige entre los dos tintes
vec3 estacion(vec3 c, float b) { float v = clamp((c.g - 0.5 * (c.r + c.b)) / max(c.g, 0.001) * 2.6, 0.0, 1.0); return mix(c, mix(uEst.rgb, uEst2.rgb, b) * dot(c, vec3(0.35, 0.55, 0.1)), uEst.w * v); }
vec3 cesped(vec2 p) {
	float a = ruido(p * 0.07), b = ruido(p * 0.4 + 9.0); vec3 c = mix(vec3(0.052, 0.250, 0.006), vec3(0.200, 0.460, 0.012), smoothstep(0.2, 0.8, 0.5 * a + 0.5 * b));
	return estacion(mix(c, vec3(0.330, 0.480, 0.020), smoothstep(0.55, 0.85, ruido(p * 0.17 + 30.0)) * 0.6), b);
}
float alto(vec2 p) {
	vec2 q = clamp(p - ALTURAS_0, vec2(0.0), vec2(529.9, 499.9)), f = fract(q); ivec2 i = ivec2(q);
	return mix(mix(texelFetch(uAlturas, i, 0).r, texelFetch(uAlturas, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uAlturas, i + ivec2(0, 1), 0).r, texelFetch(uAlturas, i + ivec2(1, 1), 0).r, f.x), f.y);
}
// de luz sin tope a lo que enseña la pantalla, sin virar los colores. La imagen entera lo recibe en final.gdshader;
// lo transparente se dibuja después y se lo aplica él mismo
vec3 neutra(vec3 c) {
	float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); const float S = 0.76; if (p < S) { return c; }
	float d = 1.0 - S, n = 1.0 - d * d / (p + d - S); c *= n / p; float g = 1.0 - 1.0 / (0.15 * (p - n) + 1.0); return mix(c, vec3(n), g);
}
