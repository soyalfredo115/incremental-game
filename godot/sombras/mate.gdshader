shader_type spatial;
// Casi todo lo que hay en el mundo: mate, con manchas y desgaste para que nada parezca plástico, y con veta si es madera.
// CUSTOM0: sitio dentro de la pieza (la veta corre a lo largo de z). CUSTOM1: color, y en alfa si es madera.
// CUSTOM2: color del brillo, y en alfa su dureza (0 a 127) más 128 si la pieza se oxida.
render_mode ambient_light_disabled, cull_back;
#include "comun.gdshaderinc"
uniform bool uMancha = true;
uniform bool uCopias = false; // copias de un MultiMesh: cada una con sus manchas
uniform vec3 uEmi = vec3(0.0);
instance uniform float uOxido = 0.0;
varying vec3 vObj;
varying vec4 vV;
varying vec4 vC;
varying vec4 vS;
void vertex() { vObj = VERTEX; vV = vec4(CUSTOM0.xyz, uCopias ? dot(MODEL_MATRIX[3].xz, vec2(3.7, 9.1)) : 0.0); vC = vec4(pow(CUSTOM1.rgb, vec3(2.2)) * pow(COLOR.rgb, vec3(2.2)), CUSTOM1.a); vS = vec4(pow(CUSTOM2.rgb, vec3(2.2)), CUSTOM2.a * 255.0); }
void fragment() {
	vec3 c = mix(vC.rgb, vec3(0.153, 0.102, 0.072), vS.w > 127.5 ? uOxido : 0.0);
	if (uMancha) {
		vec3 q = vObj + vV.w; c *= mix(0.72, 1.2, 0.5 * ruido(q.xz * 2.3 + q.y * 1.9) + 0.3 * ruido(q.xy * 9.0 + q.z * 7.0) + 0.2 * ruido(q.zy * 34.0 + q.x * 21.0));
		if (vC.w > 0.5) { vec2 a = vec2((vV.x + vV.y * 1.7) * 26.0 + vV.w, vV.z * 1.1 + vV.w * 3.0); a.x += ruido(a.yx * vec2(1.6, 0.25)) * 1.6; c *= mix(0.62, 1.3, 0.6 * ruido(a) + 0.4 * ruido(a * vec2(4.0, 2.4))); }
	}
	ALBEDO = c; EMISSION = c * cielito((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz) + uEmi; FOG = lejania(-VERTEX.z, 1.0);
}
void light() {
	float nl = max(dot(NORMAL, LIGHT), 0.0), dura = mod(vS.w, 128.0); vec3 h = normalize(VIEW + LIGHT), sol = uLuzSol.rgb * nl * ATTENUATION; DIFFUSE_LIGHT += sol;
	SPECULAR_LIGHT += sol * mix(vS.rgb, vec3(1.0), pow(1.0 - clamp(dot(VIEW, h), 0.0, 1.0), 5.0)) * 0.25 * (dura * 0.5 + 1.0) * pow(max(dot(NORMAL, h), 0.0), max(dura, 0.001));
}
