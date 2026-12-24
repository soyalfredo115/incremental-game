/* ESCENARIO — cielo, suelo con lomas, vallas entre zonas, árboles y los letreros
   con el nombre y el precio de cada zona cerrada. */
'use strict';
(function () {
  const U = K.U, C = K.Campo, E = K.Escenario = {}; let cielo, vallas = [], letreros = [];
  /** Altura del terreno; lejos del mapa se levantan colinas para cerrar el horizonte. */
  E.altura = (x, z) => { const f = Math.max(Math.abs(x) - C.x1, Math.abs(z) - C.z1); return U.loma(x, z) + U.suave(25, 190, f) * (13 + 9 * Math.sin(x * 0.021 + z * 0.013) + 6 * Math.sin(z * 0.034 - x * 0.017)); };

  function hazCielo(esc) {
    cielo = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U.comun, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; ${U.GLSL} void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 c = mix(uNiebla, vec3(0.10, 0.36, 0.78), pow(h, 0.55));
        float s = max(dot(n, uSol), 0.0); c += vec3(1.0, 0.82, 0.5) * (pow(s, 24.0) * 0.25 + smoothstep(0.9988, 0.9993, s));
        vec2 q = n.xz / (h + 0.16) * 1.5 + uT * 0.006; float m = ruido(q) * 0.55 + ruido(q * 2.1 + 7.0) * 0.28 + ruido(q * 4.3 + 3.0) * 0.17; c = mix(c, vec3(1.0, 0.99, 0.96), smoothstep(0.52, 0.66, m) * smoothstep(0.02, 0.22, h) * 0.9);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); cielo.frustumCulled = false; cielo.renderOrder = 100; esc.add(cielo);
  }

  function hazSuelo(esc) {
    const g = new THREE.PlaneGeometry(720, 720, 160, 160); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, E.altura(p.getX(i), p.getZ(i)));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U.comun, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 w; ${U.GLSL} uniform vec3 uBase[6], uPunta[6], uSegada[6];
        void main(){ vec2 p = w.xz; float d = distance(w, cameraPosition), t = 0.85 + 0.3 * ruido(p * 0.35); vec3 c;
          vec2 q = (p - uOrigen) / uZona; if (q.x > 0.0 && q.y > 0.0 && q.x < 3.0 && q.y < 2.0) {
            int z = int(q.y) * 3 + int(q.x); vec4 k = corte(p);
            // de lejos quedan menos briznas: el suelo toma su color y no se nota
            c = mix(uBase[z] * 0.8, mix(uBase[z], uPunta[z], 0.55), smoothstep(10.0, 60.0, d)); c = mix(c, uSegada[z] * 0.74 * (1.0 + 0.22 * franja(k)) * t, k.r) * sombra(p);
          } else c = mix(vec3(0.17, 0.36, 0.07), vec3(0.30, 0.48, 0.10), ruido(p * 0.09)) * t;
          gl_FragColor = vec4(lejania(c * (1.0 - 0.36 * nube(p)), d), 1.0);
        #include <colorspace_fragment>
        }` })); m.renderOrder = 99; m.frustumCulled = false; esc.add(m);
  }

  /** Postes puntiagudos y dos travesaños que siguen el terreno. */
  function valla(esc, x0, z0, x1, z1, a, b) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.42), rnd = U.azar(x0 * 7 + z0 * 13 + n), piezas = new THREE.InstancedMesh(E.tabla, E.madera, n + 1), largos = new THREE.InstancedMesh(E.travesano, E.madera, n), o = new THREE.Object3D(), g = -Math.atan2(z1 - z0, x1 - x0), at = (t) => { const x = U.mez(x0, x1, t), z = U.mez(z0, z1, t); return [x, U.loma(x, z), z]; };
    for (let i = 0; i <= n; i++) { o.position.set(...at(i / n)); o.rotation.set(0, g, (rnd() - 0.5) * 0.07); o.scale.set(1, U.mez(0.93, 1.07, rnd()), 1); o.updateMatrix(); piezas.setMatrixAt(i, o.matrix); }
    const m = n >> 1; let k = 0; for (let i = 0; i < m; i++) for (const y of [0.34, 0.78]) { const p = at(i / m), q = at((i + 1) / m); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + y, (p[2] + q[2]) / 2); o.rotation.set(0, g, Math.asin((q[1] - p[1]) / (l / m))); o.scale.set(l / m + 0.02, 1, 1); o.updateMatrix(); if (k < n) largos.setMatrixAt(k++, o.matrix); }
    largos.count = k; const r = new THREE.Group(); r.add(piezas, largos); esc.add(r); vallas.push({ r, a, b, t: -1 });
  }
  function hazVallas(esc) {
    const s = new THREE.Shape(); s.moveTo(-0.085, 0); s.lineTo(0.085, 0); s.lineTo(0.085, 0.95); s.lineTo(0, 1.1); s.lineTo(-0.085, 0.95); E.tabla = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }); E.travesano = new THREE.BoxGeometry(1, 0.1, 0.05); E.travesano.translate(0, 0, -0.03); E.madera = new THREE.MeshLambertMaterial({ color: 0xf6efe0 });
    C.zonas.forEach((z, i) => { const col = i % C.COLS, der = col < C.COLS - 1 ? C.zonas[i + 1] : null, aba = C.zonas[i + C.COLS] || null; valla(esc, z.x1, z.z0, z.x1, z.z1, z, der); valla(esc, z.x0, z.z1, z.x1, z.z1, z, aba); if (!col) valla(esc, z.x0, z.z0, z.x0, z.z1, z, null); if (i < C.COLS) valla(esc, z.x0, z.z0, z.x1, z.z0, z, null); });
  }

  function hazArboles(esc) {
    const rnd = U.azar(11), partes = [], pinta = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, q = f(y); for (let j = 0; j < 3; j++) c.set([q.r, q.g, q.b], (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); partes.push(g); };
    const corteza = U.color(0.42, 0.29, 0.18), a = U.color(0.13, 0.36, 0.13), b = U.color(0.45, 0.66, 0.20);
    const tr = new THREE.CylinderGeometry(0.2, 0.42, 3.4, 7, 3); tr.translate(0, 1.6, 0); pinta(tr, () => corteza);
    for (const [x, y, z, r] of [[0, 4.6, 0, 1.9], [1.4, 3.9, 0.4, 1.25], [-1.3, 4.1, -0.5, 1.3], [0.2, 3.8, 1.3, 1.2], [-0.3, 5.9, -0.2, 1.25]]) { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.13 * Math.sin(p.getX(i) * 5.1 + y) * Math.sin(p.getZ(i) * 4.7 + x) + 0.08 * Math.sin(p.getY(i) * 6.3); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * 0.86 + y, p.getZ(i) * k + z); } pinta(g, (h) => a.clone().lerp(b, U.lim((h - 2.9) / 3.8 + (rnd() - 0.5) * 0.16, 0, 1))); }
    const sitios = []; for (let i = 0; i < 1500 && sitios.length < 210; i++) { const an = rnd() * 6.283, d = Math.pow(rnd(), 1.6) * 95 + 6, x = Math.cos(an) * (C.x1 + 60), z = Math.sin(an) * (C.z1 + 90), k = Math.min(1, (C.x1 + d) / Math.abs(x), (C.z1 + d) / Math.abs(z)), px = Math.abs(x) * k > Math.abs(z) * k * C.x1 / C.z1 ? Math.sign(x) * (C.x1 + d) : x * k, pz = px === x * k ? Math.sign(z) * (C.z1 + d) : z * k; if (sitios.every((s) => Math.hypot(s[0] - px, s[1] - pz) > 6)) sitios.push([px, pz]); }
    const m = new THREE.InstancedMesh(THREE.mergeGeometries(partes), new THREE.MeshLambertMaterial({ vertexColors: true }), sitios.length), o = new THREE.Object3D(), c = new THREE.Color();
    sitios.forEach(([x, z], i) => { const s = U.mez(0.8, 1.6, rnd()); o.position.set(x, E.altura(x, z) - 0.15, z); o.rotation.y = rnd() * 6.283; o.scale.set(s, s * U.mez(0.85, 1.25, rnd()), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(U.mez(0.82, 1.2, rnd()), 1, U.mez(0.75, 1, rnd()))); }); m.frustumCulled = false; esc.add(m);
  }

  E.monta = function (esc) {
    hazCielo(esc); hazSuelo(esc); hazVallas(esc); hazArboles(esc); for (const v of vallas) if (v.b && v.a.abierta && v.b.abierta) v.r.visible = false; // ya abiertas en la partida guardada
    const caja = document.getElementById('letreros'); letreros = C.zonas.map((z) => { const d = document.createElement('div'); d.append(document.createElement('strong'), document.createElement('span')); d.firstChild.textContent = z.nombre; caja.append(d); return { z, d, p: new THREE.Vector3((z.x0 + z.x1) / 2, 6, (z.z0 + z.z1) / 2) }; });
  };
  E.abre = (z) => { for (const v of vallas) if (v.b && v.a.abierta && v.b.abierta && v.r.visible && v.t < 0 && (v.a === z || v.b === z)) v.t = 0; };
  E.anda = (dt) => { for (const v of vallas) if (v.t >= 0 && v.r.visible) { v.t += dt / 0.8; const t = Math.min(1, v.t); v.r.position.y = -1.6 * t * t * (2.7 * t - 1.7); if (t >= 1) v.r.visible = false; } };
  const p = new THREE.Vector3();
  E.dibuja = function (cam, ver) {
    cielo.position.copy(cam.position); const precio = U.puntos(C.precio());
    for (const l of letreros) {
      p.copy(l.p).project(cam); const si = ver && !l.z.abierta && p.z < 1 && Math.abs(p.x) < 1.1; l.d.hidden = !si; if (!si) continue;
      const d = l.p.distanceTo(cam.position), s = U.lim(44 / d, 0.8, 1.5); l.d.lastChild.textContent = precio; l.d.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%) scale(${s.toFixed(3)})`;
    }
  };
})();
