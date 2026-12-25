shader_type spatial;
// Mariposas que dan vueltas sobre las flores.
render_mode unshaded, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
varying vec3 vC;
varying float vD;
void vertex() {
	float z = INSTANCE_CUSTOM.w, t = uT * (0.35 + 0.2 * z) + z * 60.0; vec3 c = MODEL_MATRIX[3].xyz + vec3(sin(t) * 2.4 + sin(t * 2.7) * 0.7, sin(t * 3.1) * 0.35 + sin(uT * 7.0 + z * 9.0) * 0.06, cos(t * 0.8) * 2.4), e = vec3(cos(t) * 2.4 + cos(t * 2.7) * 1.9, 0.0, -sin(t * 0.8) * 1.9);
	float a = atan(e.x, e.z), b = sin(uT * 17.0 + z * 40.0) * 1.05 + 0.25, k = fract(z * 7.0); UV = VERTEX.xz; vec3 p = vec3(VERTEX.x * cos(b), abs(VERTEX.x) * sin(b), -VERTEX.z) * 0.05; p.xz = gira(p.xz, -a); vec3 w = c + p;
	vC = k < 0.4 ? vec3(0.95, 0.42, 0.06) : k < 0.7 ? vec3(0.95, 0.88, 0.55) : vec3(0.25, 0.55, 0.95); vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
}
void fragment() { float o = max(smoothstep(0.62, 0.8, length(UV * vec2(0.85, 1.0))), 1.0 - smoothstep(0.04, 0.1, abs(UV.x))); ALBEDO = mix(vC, vec3(0.05, 0.03, 0.03), o); FOG = lejania(vD, 0.9); }
