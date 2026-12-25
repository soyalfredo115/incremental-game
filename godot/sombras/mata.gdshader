shader_type spatial;
// Las matas en pie de un trozo de 12 × 12 m. Todas las copias son iguales: cada una lee su sitio en uSitio y lo que le ha
// pasado en uEstado, por el número que le toca. Cortar una mata es cambiar un punto de ese dibujo.
render_mode cull_disabled, ambient_light_disabled, specular_disabled, skip_vertex_transform;
#include "hierba.gdshaderinc"
uniform sampler2DArray uSitio : filter_nearest, repeat_disable;
uniform sampler2DArray uEstado : filter_nearest, repeat_disable; // w: 0 en pie, hasta 0,98 según los tirones que lleva, 1 suelta, 2 fuera
instance uniform int uCapa;
instance uniform vec2 uCentro;
void vertex() {
	ivec3 u = ivec3(INSTANCE_ID % 64, INSTANCE_ID / 64, uCapa); vec4 s = texelFetch(uSitio, u, 0); float e = texelFetch(uEstado, u, 0).w;
	if (e >= 0.99 || s.w < 0.01) { VERTEX = vec3(0.0, 0.0, 9.0); vSol = vCielo = vec3(0.0); vD = 0.0; }
	else {
		vec2 r = uCentro + s.xy; vec3 raiz = vec3(r.x, alto(r), r.y), dt = CUSTOM0.xyz; int c = int(s.w); float talla = mix(0.84, 1.2, fract(s.w)), azar = fract(float(INSTANCE_ID) * 0.6180339 + s.z), g = s.z * 6.2832;
		vec3 p = VERTEX * talla, n = NORMAL; p.xz = gira(p.xz, g); n.xz = gira(n.xz, g); float h = dt.x, b = h * h;
		float v = racha(r), onda = sin(uT * 2.2 + r.x * 0.9 + r.y * 0.6); p.xz += (vec2(0.8, 0.35) * v * 0.13 + vec2(0.7, 0.3) * onda * 0.03) * b;
		vec2 l = r - uJug.xy; float d = max(length(l), 0.001), a = smoothstep(0.75, 0.2, d) * uJug.z; p.xz += l / d * a * 0.3 * b; p.y *= 1.0 - a * 0.35;
		vec2 lt = r - uTopo.xy; float et = smoothstep(0.95, 0.1, length(lt)) * uTopo.z; p.xz += (normalize(lt + 0.001) * 0.22 + vec2(sin(uT * 43.0 + r.x * 9.0), cos(uT * 37.0 + r.y * 9.0)) * 0.09) * et * b; p.y *= 1.0 + et * 0.12 * sin(uT * 31.0 + r.x * 7.0);
		float t = distance(r, uTira.xy) < uTira.w ? uTira.z : 0.0; p.y *= 1.0 + 0.5 * t; p.xz *= 1.0 - 0.45 * t * (0.4 + h); p.xz += gira(vec2(sin(uT * 60.0) * 0.015 * t, 0.0), g);
		p.xz += vec2(0.10, -0.06) * e * b; p.y *= 1.0 - 0.15 * e; // a medio arrancar queda torcida
		vec3 w = raiz + p; float m = uMira.w < 0.5 && uMira.z > 0.0 ? 1.0 - smoothstep(uMira.z * 0.92, uMira.z, distance(r, uMira.xy)) : 0.0;
		tono(c, dt, n, azar, w - CAMERA_POSITION_WORLD, 1.0 + 0.45 * m * (0.35 + h) + 0.4 * t, vSol, vCielo); vD = distance(w, CAMERA_POSITION_WORLD); VERTEX = (VIEW_MATRIX * vec4(w, 1.0)).xyz;
	}
	NORMAL = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
}
void fragment() { ALBEDO = vec3(1.0); EMISSION = vCielo; FOG = lejania(vD, 0.9); }
void light() { DIFFUSE_LIGHT += vSol * ATTENUATION; }
