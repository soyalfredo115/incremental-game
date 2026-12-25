shader_type spatial;
// Cielo pintado: del raso al cenit, el sol y nubes de algodón con la panza azulada. Es una bola que va con la cámara.
render_mode unshaded, cull_disabled, shadows_disabled; // sin depth_draw_never: pasaría a dibujarse con lo transparente, después de final
#include "comun.gdshaderinc"
global uniform vec4 uCenit;
global uniform vec4 uRaso; // w: cuántas nubes
varying vec3 d;
// el valor absoluto de cada capa hace bultos redondos
float copo(vec3 p) { return 0.60 * ruido3(p) + 0.24 * abs(2.0 * ruido3(p * 2.7 + 5.0) - 1.0) + 0.11 * abs(2.0 * ruido3(p * 6.3 + 2.0) - 1.0) + 0.05 * ruido3(p * 17.0); }
void vertex() { d = VERTEX; }
void fragment() {
	vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 c = mix(uRaso.rgb, uCenit.rgb, pow(smoothstep(0.0, 0.62, h), 0.62)); c = mix(c, uNiebla.rgb, smoothstep(0.10, 0.0, h) * 0.8);
	float s = max(dot(n, uSol.xyz), 0.0); c += vec3(1.0, 0.86, 0.55) * (pow(s, 30.0) * 0.28 + smoothstep(0.9970, 0.9985, s) * 2.0);
	vec3 q = vec3(n.x * 2.3, h * 5.2, n.z * 2.3) + vec3(uT * 0.0012 + 4.3, 2.0, 1.7); float m = copo(q) + 0.07 * smoothstep(0.50, 0.14, h), m2 = copo(q + vec3(uSol.x * 0.16, 0.26, uSol.z * 0.16));
	float nube = smoothstep(0.475, 0.555, m + (uRaso.w - 1.0) * 0.12) * smoothstep(0.03, 0.12, h) * smoothstep(0.95, 0.70, h), claro = smoothstep(-0.10, 0.10, m - m2), jiron = smoothstep(0.60, 0.80, ruido3(vec3(n.x * 3.0 + 9.0, h * 26.0, n.z * 3.0))) * smoothstep(0.34, 0.52, m) * smoothstep(0.08, 0.2, h) * 0.35;
	c = mix(c, vec3(0.86, 0.95, 1.0), jiron); ALBEDO = mix(c, mix(vec3(0.50, 0.74, 0.92), vec3(1.0, 0.985, 0.95), claro), nube * 0.97);
}
