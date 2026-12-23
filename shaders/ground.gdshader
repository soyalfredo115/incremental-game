shader_type spatial;
render_mode specular_disabled;

#include "lawn_common.gdshaderinc"

uniform vec3 base_color : source_color;
uniform vec3 tip_color : source_color;
uniform vec3 cut_color : source_color;

varying vec2 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec4 cut = read_cut(v_world);
	// De lejos hay menos briznas: el suelo toma su color para que no se note.
	float far = smoothstep(12.0, 60.0, length(VERTEX));
	vec3 soil = mix(base_color, mix(base_color, tip_color, 0.55), far);
	ALBEDO = mix(soil, cut_color * 0.72 * (1.0 + 0.24 * stripe(cut)), cut.r);
	ROUGHNESS = 1.0;
}
