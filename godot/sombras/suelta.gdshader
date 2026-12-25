shader_type spatial;
// Las matas sueltas de un trozo: tumbadas donde han caído, con el salto desde donde estaban plantadas. Mismos dibujos que mata.gdshader.
render_mode cull_disabled, ambient_light_disabled, specular_disabled, skip_vertex_transform;
#include "hierba.gdshaderinc"
uniform sampler2DArray uSitio : filter_nearest, repeat_disable;
uniform sampler2DArray uEstado : filter_nearest, repeat_disable; // x, z (con lo que salta: ver Matas._junta), cuándo saltó, 1 si está suelta
instance uniform int uCapa;
instance uniform vec2 uCentro;
void vertex() {
	ivec3 u = ivec3(INSTANCE_ID % 64, INSTANCE_ID / 64, uCapa); vec4 s = texelFetch(uSitio, u, 0), e = texelFetch(uEstado, u, 0);
	if (abs(e.w - 1.0) > 0.005 || s.w < 0.01) { VERTEX = vec3(0.0, 0.0, 9.0); vSol = vCielo = vec3(0.0); vD = 0.0; }
	else {
		vec2 q = floor(e.xy / 256.0), r = uCentro + (q - 32768.0) * 0.01, r0 = r + (e.xy - q * 256.0 - 128.0) * 0.1; float az = fract(float(INSTANCE_ID) * 0.6180339 + s.z), t = clamp((uT - e.z) / 0.55, 0.0, 1.0), aire = 4.0 * t * (1.0 - t), a = 1.42 + aire * 1.2 + (1.0 - t) * 5.0, g = s.z * 6.2832 + 1.7;
		vec3 p = VERTEX * mix(0.84, 1.2, fract(s.w)) * 0.92, n = NORMAL; p.yz = gira(p.yz, a); n.yz = gira(n.yz, a); p.xz = gira(p.xz, g); n.xz = gira(n.xz, g);
		vec3 w = mix(vec3(r0.x, alto(r0), r0.y), vec3(r.x, alto(r), r.y), t) + p; w.y += 0.05 + 0.05 * fract(az * 7.0) + aire * 0.75;
		float m = uMira.w > 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(r, uMira.xy)) : 0.0;
		tono(int(s.w), CUSTOM0.xyz, n, az, w - CAMERA_POSITION_WORLD, 1.06 * (1.0 + 0.4 * m), vSol, vCielo); vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
	NORMAL = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
}
void fragment() { ALBEDO = vec3(1.0); EMISSION = vCielo; FOG = lejania(vD, 0.9); }
void light() { DIFFUSE_LIGHT += vSol * ATTENUATION; }
