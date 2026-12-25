#include "comun.gdshaderinc"
// Color de una brizna: oscura en el pie, clara en la punta, alguna seca, y se enciende a contraluz.
// La sombra del sol se decide en light(), así que la luz va en dos partes: vSol (la que se puede tapar) y vCielo.
varying vec3 vSol;
varying vec3 vCielo;
varying float vD;
void tono(int c, vec3 d, vec3 n, float azar, vec3 v, float realce, out vec3 so, out vec3 ci) {
	vec4 pie = texelFetch(uPaleta, ivec2(c, 0), 0), punta = texelFetch(uPaleta, ivec2(c, 1), 0);
	vec3 q = mix(pie.rgb, punta.rgb, smoothstep(0.05, 1.0, d.x)); q = mix(q, vec3(0.62, 0.62, 0.10), step(0.88, d.z) * (0.25 + 0.5 * d.x)); q *= (0.80 + 0.4 * fract(d.z * 7.0)) * (0.85 + 0.3 * azar) * (d.y < 0.0 ? 0.88 : 1.0) * realce;
	vec3 m = normalize(n + vec3(0.0, 0.7, 0.0)); float k = mix(0.32, 1.12, d.x);
	so = q * uLuzSol.rgb * (max(dot(m, uSol.xyz), 0.0) * k + d.x * pow(max(dot(normalize(v), uSol.xyz), 0.0), 5.0) * 0.9);
	ci = q * cielito(m) * k + q * punta.a * d.x * d.x * (1.05 + 0.6 * sin(uT * 0.9 + azar * 6.0)); // alfa de la punta: los campos que lucen solos
}
