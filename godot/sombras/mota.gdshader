shader_type spatial;
// Motas de luz que flotan en la cueva.
render_mode unshaded, cull_disabled, depth_draw_never, skip_vertex_transform;
#include "comun.gdshaderinc"
varying float vA;
void vertex() {
	float z = INSTANCE_CUSTOM.w; vec3 p = MODEL_MATRIX[3].xyz + vec3(sin(uT * 0.31 + z * 40.0) * 1.6, sin(uT * 0.47 + z * 70.0) * 0.7, cos(uT * 0.27 + z * 55.0) * 1.6); vec4 v = VIEW_MATRIX * vec4(p, 1.0); UV = VERTEX.xy; vA = max(0.45 + 0.55 * sin(uT * 1.6 + z * 90.0), 0.0); v.xy += VERTEX.xy * (0.05 + 0.05 * z); VERTEX = v.xyz;
}
void fragment() { float d = length(UV), k = 1.0 - smoothstep(0.0, 1.0, d); ALBEDO = neutra(vec3(0.45, 1.5, 1.3) * (0.7 + 1.5 * (1.0 - smoothstep(0.1, 0.35, d)))); ALPHA = k * k * vA; }
