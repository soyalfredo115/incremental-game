shader_type spatial;
// El chorro de sol del verano.
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;
#include "comun.gdshaderinc"
instance uniform float uK = 0.0;
void fragment() { float b = pow(abs(dot(normalize(NORMAL), VIEW)), 1.3), h = 1.0 - UV.y * 2.0, r = 0.65 + 0.35 * sin(UV.x * 50.0 + uT * 0.4) * sin(UV.x * 23.0 - uT * 0.3); ALBEDO = vec3(1.0, 0.72, 0.28); ALPHA = b * r * 0.26 * uK * (1.0 - h) * smoothstep(0.0, 0.05, h); }
