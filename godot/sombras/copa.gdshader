shader_type spatial;
// Hojas de árboles y setos: dibujos recortados que se mecen. Las que se ven de canto desaparecen, para que no hagan rayas.
render_mode ambient_light_disabled, cull_disabled, specular_disabled;
#include "comun.gdshaderinc"
uniform sampler2D uDibujo : filter_linear_mipmap_anisotropic; // ya en lineal: Modelos._hojas
varying float vTr;
varying vec3 vN;
varying vec3 vC;
void vertex() {
	vTr = fract(MODEL_MATRIX[3].x * 0.37 + MODEL_MATRIX[3].z * 0.21); float f = VERTEX.x * 1.3 + VERTEX.z + MODEL_MATRIX[3].x; VERTEX += vec3(sin(uT * 1.6 + f), sin(uT * 2.3 + f * 1.7) * 0.6, cos(uT * 1.3 + f)) * 0.035 * smoothstep(0.0, 4.0, VERTEX.y);
	vN = NORMAL; vC = pow(CUSTOM1.rgb, vec3(2.2)) * pow(COLOR.rgb, vec3(2.2)); vN = normalize((MODEL_NORMAL_MATRIX * NORMAL));
}
void fragment() {
	vec4 h = texture(uDibujo, UV); float lod = log2(max(length(dFdx(UV)), length(dFdy(UV))) * 256.0); h.rgb /= max(h.a, 0.05);
	float a = h.a * (1.0 + max(lod, 0.0) * 0.13) * smoothstep(0.08, 0.38, abs(dot(normalize(cross(dFdx(VERTEX), dFdy(VERTEX))), normalize(VERTEX)))); if (a < 0.42) { discard; }
	vec3 n = normalize(vN); NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz); ALBEDO = estacion(vC * h.rgb, vTr); EMISSION = ALBEDO * cielito(n); FOG = lejania(-VERTEX.z, 1.0);
}
#include "luz.gdshaderinc"
