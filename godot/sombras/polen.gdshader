shader_type spatial;
// Polen: siempre los mismos puntos, repetidos en un cubo de 26 m alrededor de la cámara.
render_mode unshaded, cull_disabled, depth_draw_never, skip_vertex_transform;
#include "comun.gdshaderinc"
varying float vA;
void vertex() {
	vec4 a = INSTANCE_CUSTOM; vec3 c = CAMERA_POSITION_WORLD, p = a.xyz * vec3(26.0, 9.0, 26.0) + vec3(uT * 0.35 + sin(uT * 0.5 + a.w * 30.0), sin(uT * 0.7 + a.w * 50.0) * 0.5, uT * 0.15 + cos(uT * 0.4 + a.w * 20.0));
	p.xz = c.xz + mod(p.xz - c.xz, 26.0) - 13.0; p.y = c.y + mod(p.y - c.y, 9.0) - 3.0; vec4 v = VIEW_MATRIX * vec4(p, 1.0); float d = -v.z; UV = VERTEX.xy;
	vA = (1.0 - smoothstep(8.0, 13.0, d)) * smoothstep(0.8, 2.2, d) * (0.5 + 0.5 * sin(uT * 1.3 + a.w * 60.0)); v.xy += VERTEX.xy * (0.012 + 0.016 * a.w); VERTEX = v.xyz;
}
void fragment() { ALBEDO = neutra(vec3(1.0, 0.95, 0.72)); ALPHA = (1.0 - smoothstep(0.2, 1.0, length(UV))) * vA * 0.75; }
