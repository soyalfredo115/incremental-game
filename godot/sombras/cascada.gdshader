shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
#include "comun.gdshaderinc"
void fragment() {
	float x = abs(UV.x - 0.5) * 2.0, h = ruido(vec2(UV.x * 14.0, UV.y * 5.0 + uT * 0.7)) * 0.6 + ruido(vec2(UV.x * 34.0, UV.y * 9.0 + uT * 1.1)) * 0.4, a = smoothstep(1.0, 0.55, x + (h - 0.5) * 0.5) * smoothstep(1.0, 0.96, UV.y); a = max(a, smoothstep(0.16, 0.0, UV.y + (h - 0.5) * 0.16) * smoothstep(1.0, 0.3, x));
	vec4 n = lejania(length(VERTEX) * 0.8, 0.9); ALBEDO = neutra(mix(mix(vec3(0.42, 0.74, 0.92), vec3(1.0), smoothstep(0.3, 0.62, h)), n.rgb, n.a)); ALPHA = a * 0.95;
}
