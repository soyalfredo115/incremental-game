shader_type spatial;
render_mode ambient_light_disabled, specular_disabled, shadows_disabled;
#include "comun.gdshaderinc"
varying vec3 vC;
void vertex() { vC = pow(CUSTOM1.rgb, vec3(2.2)); }
void fragment() { ALBEDO = estacion(vC, 0.5); EMISSION = ALBEDO * cielito((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); FOG = lejania(-VERTEX.z, 1.0); }
#include "luz.gdshaderinc"
