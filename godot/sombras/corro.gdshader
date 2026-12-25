shader_type spatial;
// El corro de hierba dorada bajo el chorro de sol.
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;
instance uniform float uK = 0.0;
void fragment() { ALBEDO = vec3(1.0, 0.62, 0.12); ALPHA = uK * 0.35 * (1.0 - smoothstep(0.75, 1.0, length(UV * 2.0 - 1.0))); }
