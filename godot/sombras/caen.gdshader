shader_type spatial;
// Hojas en otoño (uCae 1) y nieve en invierno (uCae 2), en una caja alrededor de la cámara.
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
global uniform float uCae;
varying vec3 vC;
void vertex() {
	vec4 a = INSTANCE_CUSTOM; vC = vec3(0.0); UV = VERTEX.xy;
	if (uCae < 0.5 || (uCae < 1.5 && a.w > 0.28)) { VERTEX = vec3(0.0, 0.0, 9.0); }
	else {
		float nieve = step(1.5, uCae), v = mix(0.55, 0.95, nieve) * (0.7 + 0.6 * a.w * (1.0 + nieve)); vec3 L = vec3(30.0, 14.0, 30.0), c = CAMERA_POSITION_WORLD, p = a.xyz * L + vec3(uT * 0.7 + sin(uT * 0.9 + a.w * 80.0) * 0.8, -uT * v, uT * 0.3 + cos(uT * 0.7 + a.w * 50.0) * 0.8);
		p.xz = c.xz + mod(p.xz - c.xz, L.xz) - L.xz * 0.5; p.y = c.y - 3.0 + mod(p.y - c.y + 3.0, L.y); float d = distance(p, c), k = smoothstep(0.7, 1.6, d) * (1.0 - smoothstep(12.0, 15.0, d));
		if (nieve > 0.5) { vec4 w = VIEW_MATRIX * vec4(p, 1.0); w.xy += VERTEX.xy * vec2(1.0, 1.6) * (0.016 + 0.016 * a.x) * k; VERTEX = w.xyz; vC = vec3(1.0); }
		else { vec3 o = VERTEX * 0.085 * k; o.yz = gira(o.yz, sin(uT * 1.7 + a.y * 30.0) * 0.9); o.xz = gira(o.xz, uT * (1.4 + a.w * 3.0) + a.x * 40.0); vC = ilumina(mix(vec3(0.85, 0.20, 0.03), vec3(0.95, 0.55, 0.05), fract(a.w * 31.0)), vec3(0.0, 1.0, 0.0), 0.8); VERTEX = (VIEW_MATRIX * vec4(p + o, 1.0)).xyz; }
	}
}
void fragment() { if (uCae > 1.5 && length(UV * vec2(1.0, 1.7)) > 0.62) { discard; } ALBEDO = vC; }
