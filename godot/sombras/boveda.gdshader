shader_type spatial;
// El cerro de la cueva: por fuera, piedra con vetas y hierba en lo llano; por dentro, la misma piedra más fría.
render_mode ambient_light_disabled, specular_disabled, cull_disabled;
#include "comun.gdshaderinc"
varying vec3 vO;
varying vec3 vNo;
varying vec3 vC;
void vertex() { vO = VERTEX; vNo = NORMAL; vC = pow(CUSTOM1.rgb, vec3(2.2)); }
void fragment() {
	float g = ruido3(vO * 0.55), h = ruido3(vO * 2.6 + 9.0), f = ruido3(vO * vec3(6.0, 14.0, 6.0)), capa = ruido3(vec3(vO.x * 0.12, vO.y * 1.5 + g * 1.6, vO.z * 0.12)), ll = abs(normalize(vNo).y);
	vec3 r = mix(vec3(0.34, 0.30, 0.28), vec3(0.86, 0.75, 0.60), 0.45 * capa + 0.35 * g + 0.2 * h) * mix(0.78, 1.15, f), c = vC; r *= mix(0.55, 1.0, smoothstep(0.18, 0.34, abs(capa - 0.5) * 2.0 + h * 0.3));
	if (FRONT_FACING) { c *= mix(r, estacion(mix(vec3(0.10, 0.30, 0.03), vec3(0.30, 0.55, 0.05), h * 0.6 + f * 0.4), g), smoothstep(0.34, 0.52, ll + (g - 0.5) * 0.45 + (h - 0.5) * 0.25)); }
	else { c *= vec3(dot(r, vec3(0.33))) * vec3(0.68, 0.72, 0.9); }
	ALBEDO = c; EMISSION = c * cielito((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); FOG = lejania(-VERTEX.z, 1.0);
}
#include "luz.gdshaderinc"
