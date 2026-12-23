// Datos que comparten el césped, las flores y el suelo. Los rellena zone.gd.
// cut_map: R = cortado (0 de pie, 1 cortado), GB = dirección en la que pasó la podadora.
uniform sampler2D cut_map : filter_linear, repeat_disable;
uniform vec2 zone_origin;
uniform vec2 zone_size = vec2(60.0, 48.0);

vec4 read_cut(vec2 world_xz) {
	return textureLod(cut_map, (world_xz - zone_origin) / zone_size, 0.0);
}

// Franjas claras y oscuras según la pasada vaya hacia el fondo o hacia la cámara.
float stripe(vec4 cut) {
	return -(cut.b * 2.0 - 1.0) * cut.r;
}
