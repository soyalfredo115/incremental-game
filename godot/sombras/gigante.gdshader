shader_type spatial;
// La mata gigante: briznas anchas que tiemblan y se estiran con cada tirón (uGolpe).
render_mode ambient_light_disabled, specular_disabled, cull_disabled;
#include "comun.gdshaderinc"
uniform vec3 uA;
uniform vec3 uB;
uniform float uLuce = 0.0;
instance uniform float uGolpe = 0.0;
varying vec3 vSol;
varying vec3 vCielo;
void vertex() {
	vec3 d = CUSTOM0.xyz; float h = d.x; VERTEX.y *= 1.0 + 0.30 * uGolpe; VERTEX.xz *= 1.0 - 0.45 * uGolpe * (1.0 - h * 0.4); VERTEX.xz += (vec2(sin(uT * 1.1 + d.z * 20.0), cos(uT * 0.9 + d.z * 31.0)) * 0.07 + vec2(sin(uT * 47.0), cos(uT * 41.0)) * 0.10 * uGolpe) * h * h * 2.0;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz, n = normalize(MODEL_NORMAL_MATRIX * NORMAL), q = mix(uA, uB, pow(h, 0.8)) * (0.72 + 0.5 * d.z) * (abs(d.y) < 0.5 ? 1.22 : 0.92); q = mix(estacion(q, d.z), q, step(0.01, uLuce)); float k = mix(0.42, 1.1, h);
	vSol = q * uLuzSol.rgb * (max(dot(n, uSol.xyz), 0.0) * k + h * pow(max(dot(normalize(w - CAMERA_POSITION_WORLD), uSol.xyz), 0.0), 4.0) * 0.8); vCielo = q * cielito(n) * k + q * uLuce * h;
}
void fragment() { ALBEDO = vec3(1.0); EMISSION = vCielo; FOG = lejania(-VERTEX.z, 0.9); }
void light() { DIFFUSE_LIGHT += vSol * ATTENUATION; }
