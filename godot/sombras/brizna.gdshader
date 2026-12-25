shader_type spatial;
// Briznas que saltan al cortar. Columnas de la matriz: de dónde sale · hacia dónde · cuándo, campo y azar
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
varying vec3 vC;
void vertex() {
	vec3 k = MODEL_MATRIX[2].xyz; float t = uT - k.x, z = k.z; vC = vec3(0.0);
	if (t < 0.0 || t > 0.95) { VERTEX = vec3(0.0, 0.0, 9.0); }
	else { vec3 p = VERTEX * vec3(0.022, 0.17, 1.0) * (1.0 - smoothstep(0.6, 0.95, t)); p.xy = gira(p.xy, t * (6.0 + 9.0 * z) + z * 40.0); p.xz = gira(p.xz, z * 20.0); vec3 w = MODEL_MATRIX[0].xyz + MODEL_MATRIX[1].xyz * t * (1.0 - 0.3 * t) + vec3(0.0, -4.6 * t * t, 0.0) + p; vC = texelFetch(uPaleta, ivec2(int(k.y + 0.5), 1), 0).rgb * (0.9 + 0.7 * z); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz; }
}
void fragment() { ALBEDO = vC; }
