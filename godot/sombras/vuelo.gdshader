shader_type spatial;
// Matas que vuelan de un sitio a otro. Cada copia trae sus datos en las columnas de su matriz:
// de dónde sale · a dónde va · arco, campo y azar · cuándo empieza, cuánto dura y tamaño al llegar
render_mode cull_disabled, ambient_light_disabled, specular_disabled, skip_vertex_transform;
#include "hierba.gdshaderinc"
void vertex() {
	vec3 de = MODEL_MATRIX[0].xyz, a1 = MODEL_MATRIX[1].xyz, q = MODEL_MATRIX[2].xyz, k = MODEL_MATRIX[3].xyz; float t = (uT - k.x) / max(k.y, 0.01);
	if (t < 0.0 || t > 1.0) { VERTEX = vec3(0.0, 0.0, 9.0); vSol = vCielo = vec3(0.0); vD = 0.0; }
	else {
		vec3 p = VERTEX * mix(0.95, k.z, t), n = NORMAL; float a = q.z * 6.0 + t * 9.0; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, q.z * 40.0);
		vec3 w = mix(de, a1, t * t * (3.0 - 2.0 * t)) + p; w.y += 4.0 * t * (1.0 - t) * q.x; tono(int(q.y + 0.5), CUSTOM0.xyz, n, q.z, w - CAMERA_POSITION_WORLD, 1.08, vSol, vCielo); vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
	NORMAL = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
}
void fragment() { ALBEDO = vec3(1.0); EMISSION = vCielo; FOG = lejania(vD, 0.9); }
void light() { DIFFUSE_LIGHT += vSol * ATTENUATION; }
