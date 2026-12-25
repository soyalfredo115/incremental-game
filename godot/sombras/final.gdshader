shader_type spatial;
// Lo último que se le hace a la imagen: resplandor de lo que más luce, velo cálido hacia el sol, color, esquinas algo más
// oscuras y el paso de la luz sin tope a la pantalla. Es un cuadro delante de todo; lo transparente se dibuja después.
render_mode unshaded, depth_test_disabled, depth_draw_never, shadows_disabled, cull_disabled, skip_vertex_transform;
#include "comun.gdshaderinc"
uniform sampler2D uPantalla : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform vec3 uSolP = vec3(0.5, 1.5, 0.0); // dónde cae el sol en la pantalla y cuánto
uniform float uDentro = 0.0;               // en la cueva
uniform float uBrillo = 1.0;               // 0: sin resplandor, para equipos justos
void vertex() { POSITION = vec4(VERTEX.xy * 2.0, 1.0, 1.0); }
vec3 luce(vec2 uv, float n) { vec3 c = min(textureLod(uPantalla, uv, n).rgb, vec3(12.0)); float corte = mix(1.15, 0.75, uDentro), l = max(c.r, max(c.g, c.b)), s = clamp(l - corte + 0.35, 0.0, 0.7); c *= max(s * s / 1.4, l - corte) / max(l, 1e-4); return c / (1.0 + 0.25 * l); }
void fragment() {
	vec2 v = SCREEN_UV; vec3 c = textureLod(uPantalla, v, 0.0).rgb;
	if (uBrillo > 0.0) { vec3 r = vec3(0.0); for (int i = 1; i < 6; i++) { float n = float(i); vec2 o = exp2(n) / VIEWPORT_SIZE * 0.75; r += (luce(v + o * vec2(1.0, 0.4), n) + luce(v + o * vec2(-0.4, 1.0), n) + luce(v + o * vec2(-1.0, -0.4), n) + luce(v + o * vec2(0.4, -1.0), n)) * 0.25; } c += r * mix(0.34, 0.62, uDentro) * uBrillo; }
	vec2 d = (vec2(v.x, 1.0 - v.y) - uSolP.xy) * vec2(VIEWPORT_SIZE.x / VIEWPORT_SIZE.y, 1.0); c += uLuzSol.rgb * uSolP.z * (0.050 * exp(-dot(d, d) * 1.6) + 0.045 * exp(-dot(d, d) * 9.0));
	float l = dot(c, vec3(0.25, 0.65, 0.10)); c = mix(vec3(l), c, 1.07); c *= mix(vec3(0.95, 0.99, 1.07), vec3(1.045, 1.0, 0.94), smoothstep(0.02, 0.55, l)); c = max(c, 0.0) * (1.0 - 0.30 * smoothstep(0.42, 0.95, length((v - 0.5) * vec2(1.08, 1.0)) * 1.18));
	ALBEDO = neutra(c);
}
