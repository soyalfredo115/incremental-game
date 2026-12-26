shader_type spatial;
// Rayo de luz que marca las últimas matas de un campo. La matriz trae el sitio y, en la escala, lo ancho que es.
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, skip_vertex_transform;
#include "comun.gdshaderinc"
varying float vA;
void vertex() {
	vec3 w = MODEL_MATRIX[3].xyz; vec2 d = CAMERA_POSITION_WORLD.xz - w.xz; float l = max(length(d), 0.01); vA = smoothstep(0.6, 2.4, l) * (0.8 + 0.2 * sin(uT * 2.6 + w.x * 3.0));
	w.xz += vec2(d.y, -d.x) / l * VERTEX.x * MODEL_MATRIX[0].x * (1.0 + l * 0.012); w.y += VERTEX.y * (3.2 + l * 0.05); UV = VERTEX.xy; VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
}
void fragment() { float c = 1.0 - abs(UV.x), k = vA * pow(max(1.0 - UV.y, 0.0), 1.6) * (0.35 * c * c + 0.65 * smoothstep(0.72, 1.0, c)); ALBEDO = neutra(vec3(1.0, 0.80, 0.34) * k * 0.75); ALPHA = k; }
