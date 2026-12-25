shader_type spatial;
// El remolino de hojas del otoño.
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
instance uniform vec4 uSitio = vec4(0.0); // dónde está y, en w, cuánto se ve
varying vec3 vC;
void vertex() {
	vec4 i = INSTANCE_CUSTOM; float h = fract(i.x + uT * (0.10 + 0.16 * i.y)), r = mix(0.45, 2.1, h * h) * (0.75 + 0.5 * i.z), a = i.w * 6.283 + uT * (5.5 - 2.6 * h), b = uT * (4.0 + 5.0 * i.y) + i.z * 9.0;
	vec3 c = uSitio.xyz + vec3(cos(a) * r + sin(uT * 2.0 + h * 4.0) * 0.35 * h, h * 5.2, sin(a) * r + cos(uT * 1.7 + h * 4.0) * 0.35 * h), p = VERTEX * 0.115 * uSitio.w * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.75, 1.0, h)); p.xy = gira(p.xy, b); p.yz = gira(p.yz, b * 0.7);
	vC = ilumina(mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.62, 0.05), i.z), vec3(0.0, 1.0, 0.0), 0.9); VERTEX = (VIEW_MATRIX * vec4(c + p, 1.0)).xyz;
}
void fragment() { ALBEDO = vC; }
