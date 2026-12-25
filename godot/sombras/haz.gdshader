shader_type spatial;
// Haz de luz suave que sube de lo que hay que ver. Se borra hacia arriba y en los bordes.
render_mode unshaded, cull_disabled, depth_draw_never;
#include "comun.gdshaderinc"
uniform vec4 uColor = vec4(1.0);
void fragment() { float b = pow(abs(dot(normalize(NORMAL), VIEW)), 1.6), h = 1.0 - UV.y * 2.0; ALBEDO = neutra(uColor.rgb); ALPHA = uColor.a * b * (1.0 - h) * smoothstep(0.0, 0.12, h); }
