shader_type spatial;
// Bola de fuego: nace blanca, pasa por amarillo y naranja y se deshace a jirones.
render_mode unshaded, depth_draw_never;
#include "comun.gdshaderinc"
instance uniform float uK = 0.0; // de 0 a 1, lo que lleva
instance uniform float uS = 0.0;
instance uniform float uC = 0.0; // 1: la del centro, más clara
varying vec3 o;
void vertex() { o = VERTEX; VERTEX *= 1.0 + 0.10 * sin(o.x * 5.0 + uS) + 0.10 * sin(o.y * 6.0 + uS * 2.0 + uK * 3.0) + 0.08 * sin(o.z * 7.0 + uS); }
void fragment() {
	float b = abs(dot(normalize(NORMAL), VIEW)), r = 0.6 * ruido3(o * 2.6 + uS) + 0.4 * ruido3(o * 6.0 - uS + uK * 2.0), h = clamp(b * 0.75 + r * 0.55 + uC * 0.35 - uK * 0.85, 0.0, 1.0); vec3 q = mix(vec3(0.75, 0.07, 0.01), vec3(1.25, 0.24, 0.01), smoothstep(0.05, 0.4, h)); q = mix(q, vec3(1.55, 0.66, 0.03), smoothstep(0.35, 0.65, h)); q = mix(q, vec3(2.4, 1.75, 0.5), smoothstep(0.78, 1.0, h));
	ALBEDO = neutra(q); ALPHA = smoothstep(0.12, 0.62, b + (r - 0.5) * 0.7) * smoothstep(uK * 1.15 - 0.28, uK * 1.15, r * 0.75 + 0.25 * b);
}
