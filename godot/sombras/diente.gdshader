shader_type spatial;
// Dientes de león gigantes: el tallo y, con uBola, la bola de vilanos. Dato de cada copia: alto y cuánto ha crecido.
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
uniform bool uBola = false;
varying vec3 vC;
varying float vD;
vec3 punta(vec3 a, float h) { float t = uT * 1.3 + a.x * 0.7 + a.z * 0.5; vec2 v = vec2(0.8, 0.35) * (racha(a.xz) * 0.30 + 0.09 * sin(t)) + 0.05 * vec2(cos(t * 1.7), sin(t * 1.4)); return vec3(v.x, -0.35 * dot(v, v), v.y) * h; }
void vertex() {
	vec3 a = MODEL_MATRIX[3].xyz, w; float alt = INSTANCE_CUSTOM.x, k = INSTANCE_CUSTOM.y;
	if (k < (uBola ? 0.3 : 0.01)) { VERTEX = vec3(0.0, 0.0, 9.0); vC = vec3(0.0); vD = 0.0; }
	else {
		if (uBola) { w = a + vec3(0.0, alt * k, 0.0) + punta(a, alt) * k + VERTEX * (0.3 + 0.7 * smoothstep(0.3, 1.0, k)) * 1.15; vC = mix(vec3(0.50, 0.52, 0.42), vec3(1.0, 0.99, 0.93), UV.x) * (uLuzCielo.rgb * 0.95 + uLuzSol.rgb * 0.42); }
		else { float h = VERTEX.y + 0.5; w = a + vec3(VERTEX.x, h * alt * k, VERTEX.z) + punta(a, alt) * h * h * k; vC = ilumina(mix(vec3(0.10, 0.26, 0.03), vec3(0.42, 0.52, 0.10), h), NORMAL, 0.85); }
		vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
}
void fragment() { ALBEDO = vC; FOG = lejania(vD, 0.9); }
