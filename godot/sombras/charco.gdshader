shader_type spatial;
// Charcos de luz en el suelo de la cueva. Dato de cada copia: radio y color.
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;
#include "comun.gdshaderinc"
varying vec3 vC;
void vertex() { float c = INSTANCE_CUSTOM.y; vC = (c < 0.5 ? vec3(1.0, 0.45, 0.10) : c < 1.5 ? vec3(0.08, 0.65, 0.85) : c < 2.5 ? vec3(0.60, 0.16, 0.80) : vec3(0.15, 0.28, 0.95)) * (0.34 + 0.05 * sin(uT * 1.3 + MODEL_MATRIX[3].x)); VERTEX.xz *= INSTANCE_CUSTOM.x; }
void fragment() { float k = max(0.0, 1.0 - length(UV * 2.0 - 1.0)); ALBEDO = vC; ALPHA = k * k; }
