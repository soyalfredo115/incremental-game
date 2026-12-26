shader_type spatial;
// El puñado de hierba que se queda en el puño. CUSTOM1: más oscuro en la raíz. uCampo: de qué campo es.
render_mode unshaded, cull_disabled;
#include "comun.gdshaderinc"
instance uniform float uCampo = 0.0;
varying vec3 vC;
void vertex() { vC = pow(CUSTOM1.rgb, vec3(2.2)) * texelFetch(uPaleta, ivec2(int(uCampo + 0.5), 1), 0).rgb * 0.9; }
void fragment() { ALBEDO = vC; }
