shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
#include "comun.gdshaderinc"
uniform vec4 uColor = vec4(1.0);
void fragment() { ALBEDO = neutra(uColor.rgb); ALPHA = uColor.a; }
