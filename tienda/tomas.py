import json
prep="window.A=K.Mapa.alto;if(!window.mo){window.sx=z=>136+Math.sin((z+172)/11)*7*Math.min(1,(-172-z)/14);quita((x,z)=>z<-171.3&&z>-239&&Math.abs(x-sx(z))<1.25);window.mo=K.Herramientas.muestra('cortacesped');K.escena().add(mo);mo.scale.setScalar(1.3);}mo.position.set(136,A(136,-172)-.78,-172);mo.rotation.y=Math.PI+%s;const y0=A(136,-172);mira([%s,y0+%s,%s],[%s,y0+%s,%s],%s);const c=K.camara();c.aspect=innerWidth/innerHeight;c.setViewOffset(innerWidth,innerHeight,innerWidth*%s,innerHeight*%s,innerWidth,innerHeight);"
F={'header':(1840,860,(.5,134.6,1.75,-167.8,136.0,.75,-172,40,-.27,-.2)),
'small':(1386,522,(.5,134.6,1.75,-167.8,136.0,.75,-172,40,-.32,-.14)),
'main':(1848,1059,(.5,134.6,1.8,-167.6,136.0,.75,-172,48,-.24,-.24)),
'vertical':(1496,1792,(.5,134.6,1.9,-167.3,136.0,.75,-172,58,-.05,-.25)),
'library':(1200,1800,(.5,134.6,1.9,-167.3,136.0,.75,-172,62,-.05,-.26)),
'hero':(3840,1240,(.5,134.6,1.75,-167.4,136.0,.75,-172,40,-.13,-.17)),
'icono':(1024,1024,(.5,134.9,1.6,-168.3,136.0,.6,-172,34,0,0)),
'fondo':(1438,810,(0,120,5,-160,124,3.5,-180,55,0,0))}
json.dump([dict(w=w,h=h,o=f'k_{n}.jpg',c=prep%tuple(p)) for n,(w,h,p) in F.items()],open('k.json','w'))
