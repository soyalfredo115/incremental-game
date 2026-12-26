shader_type spatial;
// La manga de franela: cuadros con los pliegues de la malla.
render_mode ambient_light_disabled, cull_disabled;
#include "comun.gdshaderinc"
uniform sampler2D uDibujo : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying flat float vLado; // la mano izquierda es la derecha en un espejo: ahí las caras van al revés
void vertex() { vLado = sign(determinant(mat3(MODEL_MATRIX))); }
void fragment() { NORMAL *= vLado; vec3 c = texture(uDibujo, UV).rgb; ALBEDO = c; EMISSION = c * cielito((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); FOG = lejania(-VERTEX.z, 1.0); }
void light() { DIFFUSE_LIGHT += uLuzSol.rgb * max(dot(NORMAL, LIGHT), 0.0) * ATTENUATION; }
