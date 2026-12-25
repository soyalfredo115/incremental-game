/* CLIMA — lo propio de cada estación, siempre cerca del jugador y de uno en uno:
     verano     un claro de sol que dora un corro de hierba: arrancarla ahí paga cinco veces más
     otoño      un remolino de hojas que cruza el campo y deja la hierba suelta a su paso
     invierno   un corro helado: al tocarlo se rompe entero y prende al de al lado
   La primavera, que es la primera, ya tiene bastante con los dientes de león y el topo. */
'use strict';
(function () {
  const U = K.U, M = K.Mapa, Q = K.Matas, E = K.Eco, J = K.Jugador, S = K.Clima = { oye: { sol() {}, remolino() {}, hielo() {} } }, TAU = 6.283;
  const sol = S.sol = { vivo: false, x: 0, z: 0, r: 3.2, t: 0, oro: 0 }, rem = S.remolino = { vivo: false, x: 0, z: 0, vx: 0, vz: 0, t: 0, debe: 0 }, hielos = S.hielos = []; let espera = 14; const HIELOS = 5, POR = 26;

  /** Un sitio con hierba por delante del jugador, en su misma región. */
  function sitio(d0, d1, r) {
    const reg = M.regionEn(J.x, J.z); if (!reg || reg.id === 'cueva') return null; for (let k = 0; k < 16; k++) { const a = J.giro + (Math.random() - 0.5) * 2.2, d = U.mez(d0, d1, Math.random()), x = J.x - Math.sin(a) * d, z = J.z - Math.cos(a) * d, q = M.campoEn(x, z, -1); if (!q || q.r !== reg || q.hay) continue; let n = 0; Q.cerca(x, z, r, Q.PLANTADA, () => n++); if (n > r * r * 25) return { x, z, q }; } return null;
  }
  S.suelta = function (que = K.Estaciones.cual()) {
    if (que === 1) { const p = sitio(5, 11, sol.r); if (!p) return false; Object.assign(sol, p, { vivo: true, t: 0, dura: 34, oro: 0 }); S.oye.sol('sale', sol); return true; }
    if (que === 2) { const p = sitio(7, 13, 2); if (!p) return false; const a = J.giro + (Math.random() < 0.5 ? 1 : -1) * U.mez(0.9, 1.9, Math.random()), v = 2.6; Object.assign(rem, { vivo: true, t: 0, vx: -Math.sin(a) * v, vz: -Math.cos(a) * v, debe: 0 }); rem.x = p.x - rem.vx * 2.5; rem.z = p.z - rem.vz * 2.5; S.oye.remolino('sale', rem); return true; }
    if (que === 3) { const p = sitio(4, 9, 2); if (!p) return false; hielos.length = 0; let a = Math.random() * TAU, { x, z } = p; for (let i = 0; i < HIELOS; i++) { if (M.campoEn(x, z, -0.8) === p.q) hielos.push({ x, z, t: -i * 0.18, mecha: 0, roto: 0 }); a += (Math.random() - 0.5) * 1.5; x += Math.cos(a) * 3; z += Math.sin(a) * 3; } S.oye.hielo('sale', p); return hielos.length > 0; }
    return false;
  };
  const F = () => 250;
  /** Suelta toda la hierba en pie de ese corro. */
  function afloja(x, z, r, sube, gira) { const l = []; Q.cerca(x, z, r, Q.PLANTADA, (i) => l.push(i)); let k = 0; for (const i of l) if (Q.tiron(i, F())) { const a = Math.atan2(Q.z[i] - z, Q.x[i] - x) + gira + (Math.random() - 0.5), d = r * (0.3 + 0.8 * Math.random()); Q.suelta(i, x + Math.cos(a) * d, z + Math.sin(a) * d); k++; } return k; }
  /* lo que se arranca dentro del claro de sol paga aparte y en el momento */
  const tiron = Q.tiron; Q.tiron = (i, f) => { const si = tiron(i, f); if (si && sol.vivo && sol.t < sol.dura && Math.hypot(Q.x[i] - sol.x, Q.z[i] - sol.z) < sol.r) sol.oro += M.campos[Q.campo[i]].vale * E.porMata() * 4; return si; };

  S.toca = (x, z, r) => { for (const h of hielos) if (!h.roto && !h.mecha && h.t > 0.4 && Math.hypot(h.x - x, h.z - z) < r + 1.7) h.mecha = 0.02; };
  S.anda = function (dt) {
    const hay = sol.vivo || rem.vivo || hielos.length; if (!hay && K.Estaciones.cual() > 0 && (espera -= dt) <= 0) espera = S.suelta() ? U.mez(22, 45, Math.random()) : 5;
    if (sol.vivo) { sol.t += dt; if (sol.oro > 0) { const g = Math.round(sol.oro); sol.oro = 0; E.monedas += g; E.ganadas += g; S.oye.sol('paga', sol, g); } if (sol.t > sol.dura - 3) { /* se va apagando */ } if (sol.t > sol.dura) sol.vivo = false; }
    if (rem.vivo) { rem.t += dt; const q = M.regionEn(rem.x, rem.z); rem.x += (rem.vx + Math.sin(rem.t * 1.7) * 1.1) * dt; rem.z += (rem.vz + Math.cos(rem.t * 1.3) * 1.1) * dt; rem.debe += dt; if (rem.debe > 0.09) { rem.debe = 0; const k = afloja(rem.x, rem.z, 1.75, 1, 1.3); if (k) S.oye.remolino('siega', rem, k); } if (rem.t > 9 || (rem.t > 5 && !q)) { rem.vivo = false; S.oye.remolino('va', rem); } }
    for (const h of hielos) { h.t += dt; if (h.mecha > 0 && (h.mecha -= dt) <= 0) { h.roto = 0.001; const k = afloja(h.x, h.z, 1.9, 1, 0); S.oye.hielo('rompe', h, k, hielos.filter((o) => o.roto).length); for (const o of hielos) if (!o.roto && !o.mecha && Math.hypot(o.x - h.x, o.z - h.z) < 4.4) o.mecha = 0.14; } if (h.roto) h.roto += dt; }
    if (hielos.length && hielos.every((h) => h.roto > 1.2 || (!h.roto && h.t > 60))) hielos.length = 0;
  };
  S.quita = () => { sol.vivo = rem.vivo = false; hielos.length = 0; espera = 14; };

  /* =================================================================== dibujo */
  let haz, corro, hojas, hielo, iH; const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  S.monta = function (esc) {
    const malla = (g, vs, fs, op) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({ uV: { value: new THREE.Vector4() } }, U.comun), vertexShader: vs, fragmentShader: fs + FIN, transparent: true, depthWrite: false, side: THREE.DoubleSide }, op))); m.frustumCulled = false; m.visible = false; esc.add(m); return m; };
    haz = malla(U.cil(2.2, 16, 3.3, 40), 'varying vec2 v; varying float b; void main(){ v = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); b = pow(abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))), 1.3); gl_Position = projectionMatrix * p; }', 'uniform vec4 uV; uniform float uT; varying vec2 v; varying float b; void main(){ float r = 0.65 + 0.35 * sin(v.x * 50.0 + uT * 0.4) * sin(v.x * 23.0 - uT * 0.3); gl_FragColor = vec4(vec3(1.5, 1.05, 0.38), b * r * 0.30 * uV.x * (1.0 - v.y) * smoothstep(0.0, 0.05, v.y));', { blending: 2 });
    const c = new THREE.CircleGeometry(1, 48); c.rotateX(-Math.PI / 2); corro = malla(c, 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', 'uniform vec4 uV; varying vec2 v; void main(){ float d = length(v); gl_FragColor = vec4(vec3(1.0, 0.62, 0.12) * uV.x * 0.55 * smoothstep(1.0, 0.75, d), 1.0);', { blending: 2, depthTest: true });
    { const n = U.movil ? 130 : 260, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 0.5, 0.25, 0, -0.5, 0.25, 1, 0, 0, 0, -0.5, 0.25, 0, 0.5, 0.25]), 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
      hojas = malla(g, `attribute vec4 iA; uniform vec4 uV; varying vec3 vC; ${U.GLSL} void main(){ float h = fract(iA.x + uT * (0.10 + 0.16 * iA.y)), r = mix(0.45, 2.1, h * h) * (0.75 + 0.5 * iA.z), a = iA.w * 6.283 + uT * (5.5 - 2.6 * h), y = h * 5.2; vec3 c = uV.xyz + vec3(cos(a) * r + sin(uT * 2.0 + h * 4.0) * 0.35 * h, y, sin(a) * r + cos(uT * 1.7 + h * 4.0) * 0.35 * h); float b = uT * (4.0 + 5.0 * iA.y) + iA.z * 9.0; vec3 p = position * 0.115 * uV.w * smoothstep(0.0, 0.1, h) * smoothstep(1.0, 0.75, h); p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy; p.yz = mat2(cos(b * 0.7), sin(b * 0.7), -sin(b * 0.7), cos(b * 0.7)) * p.yz; vC = ilumina(mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.62, 0.05), iA.z), vec3(0.0, 1.0, 0.0), 0.9); gl_Position = projectionMatrix * viewMatrix * vec4(c + p, 1.0); }`, 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);', { transparent: false, depthWrite: true }); }
    { const rnd = U.azar(12), l = []; for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28, g = new THREE.ConeGeometry(0.11 * k, 0.95 * k, 5); g.translate(0, 0.42 * k, 0); g.rotateZ((i ? 0.45 : 0.05) * (i % 2 ? 1 : -1)); g.rotateY(i * 2.1); l.push(g); } const u = THREE.mergeGeometries(l).toNonIndexed(); u.computeVertexNormals(); const n = HIELOS * POR, g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, u.attributes[k]); iH = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); iH.setUsage(THREE.DynamicDrawUsage); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const d = Math.sqrt((i % POR + 0.5) / POR) * 1.75, o = (i % POR) * 2.4; a.set([Math.cos(o) * d, Math.sin(o) * d, rnd(), rnd()], i * 4); } g.setAttribute('iH', iH); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
      hielo = malla(g, `attribute vec4 iH, iA; varying vec3 vC; ${U.GLSL} void main(){ if (iH.w <= 0.0 && iH.w > -0.001) { gl_Position = vec4(2.0); return; } float roto = max(-iH.w, 0.0), s = iH.w > 0.0 ? iH.w : max(0.0, 1.0 - roto * 0.9), an = iA.w * 6.283; vec3 p = position * s * (0.6 + 0.7 * iA.z), n = normal; p.xz = mat2(cos(an), sin(an), -sin(an), cos(an)) * p.xz; n.xz = mat2(cos(an), sin(an), -sin(an), cos(an)) * n.xz; float g = roto * (7.0 + iA.z * 9.0); p.xy = mat2(cos(g), sin(g), -sin(g), cos(g)) * p.xy; vec3 w = iH.xyz + vec3(iA.x, 0.0, iA.y) * (1.0 + roto * (1.2 + iA.w)) + vec3(0.0, roto * (4.2 + iA.z * 2.5) - 7.0 * roto * roto, 0.0) + p, v = normalize(cameraPosition - w); float f = pow(1.0 - abs(dot(n, v)), 2.0); vC = ilumina(vec3(0.30, 0.66, 0.92), n, 1.0) + vec3(0.55, 0.85, 1.1) * f * 0.8 + vec3(1.6) * pow(max(dot(reflect(-v, n), uSol), 0.0), 24.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 0.86);', { side: 0 }); }
  };
  S.dibuja = function () {
    haz.visible = corro.visible = sol.vivo; if (sol.vivo) { const y = M.alto(sol.x, sol.z), k = U.suave(0, 1.2, sol.t) * U.suave(sol.dura, sol.dura - 3, sol.t); haz.position.set(sol.x + 0.9, y + 7.9, sol.z); corro.position.set(sol.x, y + 0.42, sol.z); corro.scale.setScalar(sol.r); haz.material.uniforms.uV.value.x = corro.material.uniforms.uV.value.x = k; }
    hojas.visible = rem.vivo; if (rem.vivo) hojas.material.uniforms.uV.value.set(rem.x, M.alto(rem.x, rem.z), rem.z, U.suave(0, 0.8, rem.t) * U.suave(9, 8, rem.t));
    hielo.visible = hielos.length > 0; if (hielo.visible) { const a = iH.array; for (let j = 0; j < HIELOS; j++) { const h = hielos[j], w = !h ? 0 : h.roto ? -h.roto : Math.max(0, U.suave(0, 0.5, h.t) + (h.mecha ? 0.15 : 0)), y = h ? M.alto(h.x, h.z) : 0; for (let i = 0; i < POR; i++) a.set([h ? h.x : 0, y, h ? h.z : 0, w], (j * POR + i) * 4); } iH.needsUpdate = true; }
  };
})();
