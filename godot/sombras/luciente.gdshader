shader_type spatial;
// Lo que luce por sí mismo: ojos, faroles, llaves.
render_mode unshaded, cull_disabled;
#include "comun.gdshaderinc"
uniform vec3 uColor = vec3(1.0);
void fragment() { ALBEDO = uColor; FOG = lejania(-VERTEX.z, 1.0); }
