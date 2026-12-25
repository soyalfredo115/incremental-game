/* PALETA — menos llamadas de dibujo: funde en una sola malla las piezas mates de un grupo aunque sean de
   colores distintos. El color, el brillo y si es madera van en cada vértice. Se mete dentro de U.funde. */
'use strict';
(function () {
  const U = K.U, funde = U.funde, roto = new THREE.Color(0x6d5a4c), hechos = new Map();
  /** Solo entran los materiales de U.mate, U.metal y U.madera sin nada especial. */
  const sirve = (m) => m.userData.paleta || (m.isMeshPhongMaterial && /^gasta/.test(m.customProgramCacheKey()) && !m.map && !m.transparent && !m.vertexColors && !m.flatShading && !m.polygonOffset && m.visible && m.depthWrite && m.blending === 1 && !m.emissive.getHex());
  /** Un material por cara vista y, si las piezas se oxidan (robots.js), uno por bicho: `oxido` es su uniforme. */
  function material(side, oxido) {
    const l = hechos.get(oxido) || hechos.set(oxido, {}).get(oxido); if (l[side]) return l[side];
    const m = l[side] = U.gasta(new THREE.MeshPhongMaterial({ side }), true), antes = m.onBeforeCompile; m.userData.paleta = true;
    m.onBeforeCompile = (s) => {
      antes(s); s.uniforms.uOxido = oxido || { value: 0 }; s.uniforms.uRoto = { value: roto };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aS; varying vec4 vC, vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aC; vS = aS;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC, vS; uniform float uOxido; uniform vec3 uRoto;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vC.rgb, uRoto, vS.w > 0.5 ? uOxido : 0.0);')
        .replace('vec2 av =', 'if (vC.w > 0.5) { vec2 av =').replace('mix(0.62, 1.3, ve);', 'mix(0.62, 1.3, ve); }')
        .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularColor = vS.rgb; material.specularShininess = fract(vS.w * 2.0) * 128.0;');
    }; m.customProgramCacheKey = () => 'paleta'; return m;
  }
  /** La geometría de una pieza, ya colocada y con su color en cada vértice. */
  function pieza(h) {
    h.updateMatrix(); const g = h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone(), m = h.material; U.veta(g);
    if (!m.userData.paleta) {
      const n = g.attributes.position.count, c = new Uint16Array(n * 4), s = new Uint16Array(n * 4), v = (x) => Math.round(U.lim(x, 0, 1) * 65535);
      const a = [v(m.color.r), v(m.color.g), v(m.color.b), /true/.test(m.customProgramCacheKey()) ? 65535 : 0], b = [v(m.specular.r), v(m.specular.g), v(m.specular.b), v(m.shininess / 256 + (m.userData.oxido ? 0.5 : 0))];
      for (let i = 0; i < n; i++) { c.set(a, i * 4); s.set(b, i * 4); } g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4, true));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aV', 'aC', 'aS'].includes(k)) g.deleteAttribute(k); return g.applyMatrix4(h.matrix);
  }
  function junta(g, vivas) {
    for (const h of g.children) if (h.isGroup) junta(h, vivas);
    const por = {}; for (const h of g.children) if (h.isMesh && !h.isInstancedMesh && !h.children.length && h.visible && !vivas.includes(h) && !Array.isArray(h.material) && sirve(h.material)) (por[h.material.side] = por[h.material.side] || []).push(h);
    for (const lado in por) {
      const l = por[lado]; if (l.length < 2) continue; const o = l.find((h) => h.material.userData.oxido), u = new THREE.Mesh(THREE.mergeGeometries(l.map(pieza)), material(+lado, o && o.material.userData.oxido));
      u.castShadow = l.some((h) => h.castShadow); u.receiveShadow = l.some((h) => h.receiveShadow); u.matrixAutoUpdate = false; g.remove(...l); g.add(u);
    }
  }
  /** Saca a `g` las piezas de sus grupos quietos (tuercas, muelas), para que U.funde las junte todas. Los de `vivos` se quedan. */
  U.aplana = function (g, vivos = []) {
    for (const h of [...g.children]) if (h.isGroup && !vivos.includes(h)) { U.aplana(h, vivos); h.updateMatrix(); for (const q of [...h.children]) { q.applyMatrix4(h.matrix); g.add(q); } g.remove(h); } return g;
  };
  U.funde = (g, vivas = []) => { funde(g, vivas); junta(g, vivas); return g; };
})();
