shader_type spatial;
// Los picos del corro helado. Columnas de la matriz: sitio en el corro y azar · más azar y cuánto ha crecido (si es negativo, segundos roto) · nada · centro
render_mode unshaded, cull_back, skip_vertex_transform;
#include "comun.gdshaderinc"
varying vec3 vC;
void vertex() {
	vec4 a = vec4(MODEL_MATRIX[0].xyz, MODEL_MATRIX[1].x); float q = MODEL_MATRIX[1].y; vC = vec3(0.0);
	if (abs(q) < 0.0005) { VERTEX = vec3(0.0, 0.0, 9.0); }
	else {
		float roto = max(-q, 0.0), s = q > 0.0 ? q : max(0.0, 1.0 - roto * 0.9), an = a.w * 6.283; vec3 p = VERTEX * s * (0.6 + 0.7 * a.z), n = NORMAL; p.xz = gira(p.xz, an); n.xz = gira(n.xz, an); p.xy = gira(p.xy, roto * (7.0 + a.z * 9.0));
		vec3 w = MODEL_MATRIX[3].xyz + vec3(a.x, 0.0, a.y) * (1.0 + roto * (1.2 + a.w)) + vec3(0.0, roto * (4.2 + a.z * 2.5) - 7.0 * roto * roto, 0.0) + p, v = normalize(CAMERA_POSITION_WORLD - w);
		vC = ilumina(vec3(0.30, 0.66, 0.92), n, 1.0) + vec3(0.55, 0.85, 1.1) * pow(1.0 - abs(dot(n, v)), 2.0) * 0.8 + vec3(1.6) * pow(max(dot(reflect(-v, n), uSol.xyz), 0.0), 24.0); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
}
void fragment() { ALBEDO = vC; }
