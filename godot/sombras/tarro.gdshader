shader_type canvas_item;
// El tarro de la mochila: se llena de verde de abajo arriba.
uniform float uK = 0.0;
uniform float uLlena = 0.0;
void fragment() {
	vec2 p = UV * 2.0 - 1.0; float r = length(p), f = fwidth(r), nivel = 1.0 - uK + 0.012 * sin(UV.x * 14.0 + TIME * 2.5) * step(0.02, uK) * step(uK, 0.98);
	vec3 c = mix(vec3(0.055, 0.204, 0.22), mix(vec3(0.61, 0.80, 0.20), vec3(0.31, 0.56, 0.11), clamp((UV.y - nivel) / max(uK, 0.01), 0.0, 1.0)), smoothstep(-0.008, 0.008, UV.y - nivel)); float a = mix(0.88, 1.0, step(nivel, UV.y)), borde = smoothstep(0.905 - f, 0.905, r);
	COLOR = vec4(mix(c, mix(vec3(0.992, 0.953, 0.863), vec3(1.0, 0.56, 0.42), uLlena), borde), max(a, borde) * (1.0 - smoothstep(1.0 - f, 1.0, r)));
}
