shader_type spatial;
render_mode cull_disabled, world_vertex_coords, specular_disabled;

#include "lawn_common.gdshaderinc"

uniform vec3 base_color : source_color = vec3(0.07, 0.22, 0.05);
uniform vec3 tip_color : source_color = vec3(0.36, 0.62, 0.14);
uniform vec3 dry_color : source_color = vec3(0.62, 0.68, 0.20);
uniform vec3 cut_color : source_color = vec3(0.50, 0.80, 0.26);
// Las flores usan el color de sus vértices en lugar del degradado verde.
uniform bool use_vertex_color = false;
uniform float stubble : hint_range(0.0, 1.0) = 0.24;
uniform float wind_strength = 0.09;
uniform float height_scale = 1.0;
global uniform vec3 mower_position;
global uniform float push_radius;
// Frente de la ola con la que vuelve a crecer el césped, en metros desde el centro.
uniform float grow_front = 1000.0;

varying float v_height;
varying float v_cut;
varying float v_stripe;
varying float v_tint;

void vertex() {
	vec3 root = MODEL_MATRIX[3].xyz;
	vec4 cut = read_cut(root.xz);
	float grown = smoothstep(0.0, 2.5, grow_front - distance(root.xz, zone_origin + zone_size * 0.5));
	float standing = (1.0 - step(0.5, cut.r)) * grown;

	v_height = UV.y;
	v_cut = 1.0 - standing;
	v_stripe = stripe(cut);
	v_tint = 0.5 + 0.5 * sin(root.x * 0.9 + sin(root.z * 0.7) * 2.0) * cos(root.z * 0.55);

	float bend = UV.y * UV.y;
	VERTEX.y *= mix(stubble, height_scale, standing);

	float gust = sin(TIME * 1.7 + root.x * 0.8 + root.z * 0.5) + 0.5 * sin(TIME * 3.9 + root.x * 2.3);
	VERTEX.xz += vec2(0.8, 0.4) * gust * wind_strength * bend * standing;

	// El césped de pie se aparta de la podadora.
	vec2 away = root.xz - mower_position.xz;
	float dist = max(length(away), 0.001);
	float push = smoothstep(push_radius, push_radius * 0.4, dist) * standing;
	VERTEX.xz += away / dist * push * 0.28 * bend;
	VERTEX.y -= push * 0.12 * bend;

	// El césped cortado queda peinado en la dirección de la pasada.
	VERTEX.xz += (cut.gb * 2.0 - 1.0) * 0.06 * bend * cut.r;
}

void fragment() {
	vec3 tip = mix(tip_color, dry_color, v_tint * 0.55);
	vec3 tall = mix(base_color, tip, v_height);
	vec3 mown = mix(base_color * 1.7, cut_color, 0.35 + 0.65 * v_height);
	mown *= 1.0 + 0.24 * v_stripe;
	vec3 color = mix(tall, mown, v_cut);
	if (use_vertex_color) {
		color = COLOR.rgb;
	}
	ALBEDO = color;
	ROUGHNESS = 1.0;
	// Normal hacia arriba: la luz queda suave y uniforme, sin ruido entre briznas.
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
}
