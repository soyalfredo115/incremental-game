# Escribe k.json: una toma por formato de Steam. Cada una es giro, cámara, punto de mira, campo de visión y corrimiento de lente.
import json
prep = """window.A=K.Mapa.alto;const U=K.U;if(!window.mo){window.sx=z=>136+Math.sin((z+172)/11)*7*Math.min(1,(-172-z)/14);quita((x,z)=>z<-171&&z>-239&&Math.abs(x-sx(z))<1.25);
const b=K.Bichos.haz('segador');window.mo=b.g;U.sombrea(mo);K.escena().add(mo);mo.scale.setScalar(1.6);b.cabeza.rotation.set(.1,-.12,-.08);b.tijeras.forEach((t,i)=>t.rotation.y=(i?-1:1)*.42);b.llave.rotation.y=.9;b.ojos.forEach(o=>{const p=new THREE.Mesh(U.bola(.034,14),new THREE.MeshBasicMaterial({color:0x1d1214}));p.position.copy(o.position).add(new THREE.Vector3(-Math.sign(o.position.x)*.008+.0,.004,-.056));o.parent.add(p);const q=new THREE.Mesh(U.bola(.012,8),new THREE.MeshBasicMaterial({color:0xffffff}));q.position.copy(p.position).add(new THREE.Vector3(-.012,.018,-.026));o.parent.add(q)});
const m=K.Molinos.haz(true);window.mu=m.g||m;(m.aspas||{rotation:{}}).rotation.z=.35;U.sombrea(mu);K.escena().add(mu);}
mo.position.set(136,A(136,-172)-.05,-172);mo.rotation.y=Math.PI+%s;const y0=A(136,-172);mira([%s,y0+%s,%s],[%s,y0+%s,%s],%s);
mu.position.set(%s,A(%s,%s),%s);mu.rotation.y=%s;
const c=K.camara();c.aspect=innerWidth/innerHeight;c.setViewOffset(innerWidth,innerHeight,innerWidth*%s,innerHeight*%s,innerWidth,innerHeight);"""
F = {  # ancho, alto, giro, cámara, mira, campo, molino (x, z, giro), corrimiento
    'header': (1840, 860, .12, 134.6, 1.65, -167.8, 136, .75, -172, 40, 144.5, -187, -.3, -.27, -.17),
    'small': (1386, 522, .12, 134.6, 1.65, -167.8, 136, .75, -172, 38, 146, -189, -.3, -.31, -.12),
    'main': (1848, 1059, .12, 134.6, 1.7, -167.6, 136, .75, -172, 47, 144.5, -187, -.3, -.24, -.2),
    'vertical': (1496, 1792, .1, 134.6, 1.8, -167.3, 136, .75, -172, 56, 143, -189, -.3, 0, -.23),
    'library': (1200, 1800, .1, 134.6, 1.8, -167.3, 136, .75, -172, 60, 142, -189, -.3, 0, -.24),
    'hero': (3840, 1240, .12, 134.6, 1.65, -167.4, 136, .75, -172, 40, 147, -188, -.3, -.1, -.15),
    'icono': (1024, 1024, .12, 135, 1.35, -167.7, 135.95, .78, -172, 35, 190, -200, 0, 0, 0),
    'fondo': (1438, 810, 0, 120, 5, -160, 124, 3.5, -180, 55, 112, -205, .2, 0, 0),
}
json.dump([dict(w=v[0], h=v[1], o=f'k_{n}.jpg', c=prep % (v[2:10] + (v[10], v[10], v[11], v[11], v[12]) + v[13:])) for n, v in F.items()], open('k.json', 'w'))
