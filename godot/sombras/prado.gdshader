shader_type spatial;
// La hierba corta de adorno: una baldosa de 6 m con 400 briznas repartidas al azar; donde uPrado es negro (campos, caminos) no sale.
render_mode cull_disabled, ambient_light_disabled, specular_disabled, skip_vertex_transform;
#include "hierba.gdshaderinc"
uniform sampler2D uPrado : filter_linear, repeat_disable;
uniform float uRadio = 32.0;
void vertex() {
	vec2 o = MODEL_MATRIX[3].xz, i = vec2(float(INSTANCE_ID % 20), float(INSTANCE_ID / 20)), k0 = o + i; vec4 z = vec4(dado(k0 + 0.13), dado(k0 + 7.7), dado(k0 + 3.1), dado(k0 + 5.9)); vec2 r = o + (i + z.xy) * 0.3;
	vec3 raiz = vec3(r.x, alto(r) - 0.015, r.y); float k = smoothstep(uRadio, uRadio * 0.72, distance(raiz, CAMERA_POSITION_WORLD));
	if (k <= 0.0 || textureLod(uPrado, (r + vec2(152.0, 298.0)) / vec2(440.0, 452.0), 0.0).r < 0.6) { VERTEX = vec3(0.0, 0.0, 9.0); vSol = vCielo = vec3(0.0); vD = 0.0; }
	else {
		bool mancha = sin(r.x * 0.7 + 1.3) * sin(r.y * 0.8) > 0.55; float alta = mix(0.22, mancha ? 0.62 : 0.40, z.z), a = z.w * 6.2832; vec3 d = CUSTOM0.xyz, p = VERTEX * vec3(0.95, alta * k, 0.95), n = NORMAL; p.xz = gira(p.xz, a); n.xz = gira(n.xz, a);
		float h = d.x, v = racha(r); p.xz += (vec2(0.8, 0.35) * v * 0.07 + 0.015 * sin(uT * 2.1 + r.x + r.y)) * h * h * k; float e = smoothstep(0.7, 0.15, distance(r, uJug.xy)) * uJug.z; p.y *= 1.0 - 0.6 * e;
		vec3 w = raiz + p, q = cesped(w.xz) * mix(0.55, 1.45, h) * (0.85 + 0.3 * fract(d.z * 7.0)); q = mix(q, vec3(0.42, 0.50, 0.03), step(0.9, d.z) * h * 0.6); vec3 m = normalize(n * 0.5 + vec3(0.0, 1.0, 0.0));
		vSol = q * uLuzSol.rgb * (max(dot(m, uSol.xyz), 0.0) + h * pow(max(dot(normalize(w - CAMERA_POSITION_WORLD), uSol.xyz), 0.0), 5.0) * 0.8); vCielo = q * cielito(m); vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
	NORMAL = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
}
void fragment() { ALBEDO = vec3(1.0); EMISSION = vCielo; FOG = lejania(vD, 0.9); }
void light() { DIFFUSE_LIGHT += vSol * ATTENUATION; }
