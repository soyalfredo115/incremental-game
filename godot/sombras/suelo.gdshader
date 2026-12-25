shader_type spatial;
// El terreno: césped corto, caminos de tierra, la tierra de cada campo y, donde ya está segado, el mosaico que tapaba la hierba.
render_mode ambient_light_disabled, specular_disabled;
#include "comun.gdshaderinc"
const int CAMPOS = 17;
const int CAMINOS = 29;
uniform vec4 uCampo[CAMPOS];   // centro y medio lado
uniform vec4 uHoja[CAMPOS];    // sitio y tamaño de su mosaico en el pliego
uniform vec4 uCam[CAMINOS];    // de dónde a dónde va cada camino
uniform float uAncho[CAMINOS];
uniform sampler2D uMosaicos : source_color, filter_linear, repeat_disable;
uniform sampler2D uPies : filter_linear, repeat_disable; // matas en pie en cada metro
varying vec2 vP;
vec3 tierra(vec2 p, vec3 osc, vec3 cla, float cuantas) { // a pinceladas anchas, con piedritas claras que dan su sombra
	float a = ruido(p * 0.45), b = ruido(p * vec2(1.7, 1.2) + a * 3.0), d = ruido(p * vec2(5.0, 3.4) + b * 2.0), f = ruido(p * 24.0); vec3 c = mix(osc, cla, smoothstep(0.15, 0.85, 0.35 * a + 0.4 * b + 0.25 * d)); c *= 0.90 + 0.2 * smoothstep(0.35, 0.65, d) * (0.6 + 0.4 * f);
	for (int k = 0; k < 2; k++) {
		vec2 g = p / (k == 0 ? 0.95 : 0.42) + float(k) * 17.3, i = floor(g), q = fract(g) - 0.5; if (dado(i + 3.1) > cuantas) { continue; }
		q -= (vec2(dado(i + 7.7), dado(i + 1.9)) - 0.5) * 0.55; float r = 0.06 + 0.10 * dado(i + 5.5); vec2 w = gira(q, dado(i) * 6.28) * vec2(1.0, 1.45); float l = length(w) + (ruido(w * 22.0 + i) - 0.5) * 0.03, s = length(w + vec2(0.035, 0.03));
		c *= 1.0 - 0.5 * smoothstep(r * 1.35, r * 0.8, s); c = mix(c, mix(vec3(0.40, 0.29, 0.18), vec3(0.72, 0.58, 0.40), smoothstep(-r, r, -w.y)), smoothstep(r, r * 0.82, l));
	}
	return c;
}
vec3 baldosas(vec2 v, vec4 h, vec3 suelo, vec2 p) { // una baldosa por punto del dibujo, con su junta, su bisel y su desgaste
	vec2 g = v * h.zw, i = floor(g), f = fract(g) - 0.5; float az = dado(i + h.xy), giro = (az - 0.5) * 0.14, px = max(fwidth(g.x), fwidth(g.y)); vec2 w = vec2(f.x - f.y * giro, f.y + f.x * giro); float b = max(abs(w.x), abs(w.y)), junta = 1.0 - smoothstep(0.41, 0.47, b);
	vec3 c = textureLod(uMosaicos, (h.xy + (px > 1.0 ? g : i + 0.5)) / 1280.0, 0.0).rgb; c *= 0.80 + 0.32 * az; c *= 1.0 + 0.22 * smoothstep(0.30, 0.42, max(-w.x, -w.y)) - 0.22 * smoothstep(0.30, 0.42, max(w.x, w.y)); c *= 0.9 + 0.2 * ruido(p * 31.0);
	c = mix(vec3(0.105, 0.075, 0.05), c, mix(junta, 0.86, smoothstep(0.35, 1.1, px))); c = mix(c, suelo, smoothstep(0.62, 0.86, ruido(p * 0.8 + 7.0) * 0.65 + ruido(p * 4.3) * 0.35) * 0.75); return mix(c, suelo, step(0.985, dado(i + 91.7 + h.xy)));
}
vec3 terreno(vec2 p) {
	float on = (ruido(p * 1.3) - 0.5) * 0.7 + (ruido(p * 5.0) - 0.5) * 0.3, d = 9.0, q = 9.0; vec3 c = cesped(p) * (0.78 + 0.3 * ruido(p * vec2(13.0, 8.0)));
	for (int i = 0; i < CAMINOS; i++) { vec2 s = uCam[i].xy, v = uCam[i].zw - s, w = p - s; d = min(d, length(w - v * clamp(dot(w, v) / max(dot(v, v), 0.001), 0.0, 1.0)) - uAncho[i]); }
	d = min(d, length((p - vec2(0.0, -2.0)) * vec2(0.8, 1.0)) - 7.0) + on; if (d < 0.35) { c = mix(c, tierra(p, vec3(0.30, 0.165, 0.085), vec3(0.50, 0.315, 0.18), 0.55), smoothstep(0.35, -0.35, d) * 0.96); }
	for (int i = 0; i < CAMPOS; i++) { vec2 e = abs(p - uCampo[i].xy) - uCampo[i].zw + 0.5; q = min(q, length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.5); }
	q += on * 0.6; if (q < 0.12) { c = mix(c, tierra(p + 40.0, vec3(0.165, 0.070, 0.032), vec3(0.330, 0.160, 0.078), 0.34), smoothstep(0.12, -0.28, q)); }
	if (p.x > -96.0 && p.x < -28.0 && p.y > 50.0 && p.y < 108.0) { c = mix(c, tierra(p + 9.0, vec3(0.075, 0.075, 0.115), vec3(0.20, 0.19, 0.26), 0.7), smoothstep(-0.5, 0.6, min(min(p.x + 96.0, -28.0 - p.x), min(p.y - 50.0, 108.0 - p.y)) - 0.5)); }
	for (int i = 0; i < CAMPOS; i++) {
		vec2 e = p - uCampo[i].xy, h = uCampo[i].zw - 0.45; if (abs(e.x) >= h.x || abs(e.y) >= h.y) { continue; }
		float pie = textureLod(uPies, (p - vec2(-106.0, -252.0)) / vec2(348.0, 360.0), 0.0).r * 10.2; return pie > 0.62 ? c : mix(baldosas((e + h) / (2.0 * h), uHoja[i], c, p), c, smoothstep(0.25, 0.62, pie + (ruido(p * 3.0) - 0.5) * 0.3));
	}
	return c;
}
void vertex() { vP = VERTEX.xz; }
void fragment() { ALBEDO = terreno(vP); EMISSION = ALBEDO * cielito((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); FOG = lejania(-VERTEX.z, 1.0); }
#include "luz.gdshaderinc"
