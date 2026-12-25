shader_type spatial;
// Estrella de cuatro puntas que delata lo que está escondido.
render_mode unshaded, cull_disabled, depth_draw_never;
instance uniform float uK = 0.0;
void fragment() { vec2 p = abs(UV * 2.0 - 1.0); float d = pow(p.x, 0.5) + pow(p.y, 0.5); ALBEDO = vec3(1.0, 0.95, 0.70); ALPHA = uK * (1.0 - smoothstep(0.82, 1.0, d)); }
