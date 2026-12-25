shader_type spatial;
// Vilanos que salen volando. Columnas de la matriz: de dónde sale · hacia dónde · cuándo y azar
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
void vertex() {
	vec3 de = MODEL_MATRIX[0].xyz, va = MODEL_MATRIX[1].xyz; float t = uT - MODEL_MATRIX[2].x, z = MODEL_MATRIX[2].y;
	if (t < 0.0 || t > 5.0) { VERTEX = vec3(0.0, 0.0, 9.0); }
	else { vec3 w = de + va * (1.0 - exp(-t * 2.2)) + vec3(t * 0.75, sin(t * 1.4 + z * 20.0) * 0.18 - t * 0.1 * z, t * 0.3), p = VERTEX * (1.0 - smoothstep(4.0, 5.0, t)) * 1.3; p.xy = gira(p.xy, sin(t * 1.7 + z * 30.0) * 0.5); p.xz = gira(p.xz, z * 40.0); VERTEX = (VIEW_MATRIX * vec4(w + p, 1.0)).xyz; }
}
void fragment() { ALBEDO = vec3(1.0, 0.99, 0.93) * (uLuzCielo.rgb * 0.8 + uLuzSol.rgb * 0.4); }
