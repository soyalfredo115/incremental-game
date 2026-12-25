/* Robot que juega solo y sin dibujar, para medir cuánto dura la partida: node tools/robot.js [horas de juego] [estación de salida, 0 a 9] [demo].
   No descansa ni apunta mal, así que sus tiempos son un mínimo. Escribe cada compra y cada campo vacío con su minuto. */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const g=await b.newPage({viewport:{width:160,height:90}});g.on('pageerror',e=>console.log('ERR',e.message));
await g.goto('file://'+require('path').resolve(__dirname,'../index.html')+'?prueba=1&calidad=minima'+(process.argv.includes('demo')?'&demo=1':''));await g.waitForFunction('K.listo',null,{timeout:60000});
console.log(await g.evaluate((HORAS)=>{document.getElementById('jugar').click();const J=K.Jugador,I=K.Entrada,C=K.Cosas,E=K.Eco,Q=K.Matas,M=K.Mapa,R=K.Robots;I.lee=()=>{};for(const o of[J.oye,C.oye,R.oye,K.Gigantes.oye,K.Clima.oye])for(const k in o)o[k]=()=>{};E.oye.compra=()=>{};
const out=[],T0=performance.now();let t=0,ro=0,ganR=0;const min=()=>(t/60).toFixed(1);const di=s=>out.push(min()+' '+s+'  ['+Math.floor(E.monedas)+' mon, '+E.porMata().toFixed(1)+'/mata, moch '+J.cabe()+', cos '+E.val('cosecha')+']');
E.oye.campo=q=>di('VACIO '+q.nombre);const v=E.vende;let porRobot=0;R.oye.vende=g=>{porRobot+=g};
let recoge=false,plan=null,atasco=0,ux=0,uz=0;
const ir=(x,z,cerca)=>{const d=Math.hypot(x-J.x,z-J.z);if(d<cerca){I.mz=0;return true}J.giro=Math.atan2(-(x-J.x),-(z-J.z));I.mz=1;I.corre=true;return false};
// ir a otra region por las puertas (grafo)
const lados=[['jardin','patio',0],['patio','huerto',1],['patio','claro',2],['patio','cantera',3],['claro','pradera',4],['huerto','pradera',5],[M.puertas[6].de||'claro','laberinto',6],['cantera','cueva',7]];
const ruta=(a,b)=>{const c=[[a,[]]],v={[a]:1};while(c.length){const[n,p]=c.shift();if(n===b)return p;for(const[x,y,k]of lados){if(!M.puertas[k].abierta)continue;const o=x===n?y:y===n?x:null;if(o&&!v[o]){v[o]=1;c.push([o,[...p,k]])}}}return null};
const viaja=(x,z,cerca)=>{const a=M.regionEn(J.x,J.z),b=M.regionEn(x,z);if(a&&b&&a!==b){const p=ruta(a.id,b.id);if(!p)return false;const g=M.puertas[p[0]],s=g.dir==='x'?[0,(J.z<g.z?1.6:-1.6)]:[(J.x<g.x?1.6:-1.6),0];if(ir(g.x-s[0],g.z-s[1],.5)||g._c){g._c=!ir(g.x+s[0],g.z+s[1],.5)}return false}return ir(x,z,cerca)};
const S0=(+HORAS[1]||0);if(S0){for(const q of M.campos)q.premiado=true;M.puertas[0].abierta=true;for(const r of R.lista)E.tiene[r.tipo]=true;for(const h of K.Herramientas.lista)E.tiene[h.id]=true;for(const m of E.lista)if(m.id==='mantener')E.nivel[m.id]=m.tope;for(let i=0;i<30;i++)E.cuenta.figuras.push(i);E.temporada=2**S0;for(let s=0;s<S0;s++)E.semillas+=24+6*s;E.pide();J.x=9;J.z=-3;for(let k=0;k<40;k++)for(const q of E.raices)if(E.precioRaiz(q.id)<=E.semillas)E.planta(q.id)}const dt=1/20;let sig=0,dig=0,visC=0;
while(t<HORAS[0]*3600&&performance.now()-T0<540000){t+=dt;K.U.comun.uT.value=t;I.usa=false;I.mx=0;I.mz=0;I.corre=false;I.gx=I.gy=0;J.cabeceo=-.9;
 // compras
 if(t>sig){sig=t+2;const acces=r=>M.puertas.some(p=>p.abierta&&p.a===r);
  const u=K.Herramientas.lista.find(h=>!E.tiene[h.id]&&!K.Demo.falta(h.id));if(u&&M.puertas[0].abierta&&E.monedas>=u.precio){E.monedas-=u.precio;E.tiene[u.id]=true;di('compra '+u.nombre)}
  for(const e of C.EMBUDOS)if(!e.abierto&&acces(e.id)&&E.monedas>=E.coste(e)){E.monedas-=E.coste(e);e.abierto=true;di('embudo '+e.id)}
  const r=R.lista.find(r=>!r.bien&&acces(r.region.id));if(r&&E.monedas>=E.coste(r)*1.1){E.monedas-=E.coste(r);r.bien=true;E.tiene[r.tipo]=true;di('robot '+r.tipo+' '+r.region.id)}
  const meta=Math.min(u&&M.puertas[0].abierta?u.precio:1e9,r?E.coste(r):1e9);
  for(let k=0;k<6;k++){let m=null,mp=1e18;for(const q of E.lista){if(!E.visible(q)||q.id==='salto'||q.id==='fuente')continue;const p=E.precio(q.id);if(p<mp){mp=p;m=q}}if(m&&(mp<=E.monedas*(meta<1e9?.5:1)||mp<meta*.06&&mp<=E.monedas))E.compra(m.id);else break}
  for(const p of M.puertas)if(!p.abierta&&M.campos[p.llave].llave&&!K.Demo.cierra(p)){p.abierta=true;M.campos[p.llave].llave=2;di('abre '+p.nombre)}
  for(const g of K.Gigantes.lista)if(K.Gigantes.falta(g)&&(g.region.id==='patio'?M.puertas[0].abierta:acces(g.region.id))&&J.fuerza()*40>=K.Gigantes.vida(g)){t+=K.Gigantes.vida(g)/J.fuerza()/2+8;while(K.Gigantes.falta(g)){g.golpe=0;K.Gigantes.toca(g.x,g.z,1)}di('gigante '+g.region.id)}for(const q of E.raices)if(E.precioRaiz(q.id)<=E.semillas)E.planta(q.id);
  if(K.Demo.acabada()){di('FIN DE LA DEMO');break}
  if(E.acabado()){di('FIN '+E.vuelta()+' semillas '+E.semillasSiguiente()+' figuras '+E.cuenta.figuras.length+' topos '+E.cuenta.topos+' dientes '+E.cuenta.dientes+' cadena '+E.cuenta.cadena);if(1)break;E.nuevaTemporada();for(let k=0;k<40;k++)for(const q of E.raices)if(E.precioRaiz(q.id)<=E.semillas)E.planta(q.id)}}
 const aq=(M.regionEn(J.x,J.z)||{}).id||'patio',f=M.campos.filter(q=>!q.hecho&&(q.plantadas||q.sueltas)&&ruta(aq,q.region)).sort((a,b)=>a.dura-b.dura)[0]||null;
 const emb=()=>C.EMBUDOS.filter(e=>e.abierto&&ruta((M.regionEn(J.x,J.z)||{}).id,e.id)).sort((a,b)=>Math.hypot(a.x-J.x,a.z-J.z)-Math.hypot(b.x-J.x,b.z-J.z))[0];
 if(plan==='vende'||J.hueco()<1||(!f&&J.carga.n)){plan='vende';const e=emb();if(e&&viaja(e.x,e.z,4.5)&&!J.echa&&J.carga.n)C.lista.find(c=>c.embudo===e).usa();if(!J.carga.n)plan=null}
 else if(f){const tie=E.tiene;let id='mano',x,z;const lleno=f.sueltas>Math.min(1100,J.cabe()*1.3)||!f.plantadas;
  const F=E.val('fuerza')+E.premio('fuerza'),manosMejor=E.val('cosecha')*E.val('rapidez')*2/Math.ceil(f.dura/F);
  if(tie.cortacesped)id='cortacesped';else if(f.sueltas&&(recoge||lleno)){recoge=f.sueltas>8;id=tie.aspiradora?'aspiradora':tie.rastrillo?'rastrillo':'mano'}else id=tie.petardos?'petardos':tie.guadana&&manosMejor<14?'guadana':'mano';
  if(J.def.id!==id)J.empuna(id);const est=id==='cortacesped'||id==='mano'?-1:(id==='aspiradora'||id==='rastrillo')?1:0;
  const cerca=(e)=>{const l=Q.masCercanas(J.x,J.z,6,e,1);if(l.length&&Q.campo[l[0]]===f.i)return l[0];const e2=e<0?(f.plantadas?0:1):e;for(let k=0;k<f.total;k++){const i=f.primera+(f.busca[e2]+k)%f.total;if(Q.estado[i]===e2){f.busca[e2]=i-f.primera;return i}}return -1};
  const i=cerca(est);if(i>=0){const rango={mano:1.6,guadana:1.3,rastrillo:1.7,aspiradora:2.2,petardos:4.6,cortacesped:.6}[id];const d=Math.hypot(Q.x[i]-J.x,Q.z[i]-J.z);J.giro=Math.atan2(-(Q.x[i]-J.x),-(Q.z[i]-J.z));if(viaja(Q.x[i],Q.z[i],rango)||id==='cortacesped'){J.cabeceo=-Math.atan2(1.55,Math.max(.6,d));if(id==='petardos')J.cabeceo=-Math.atan2(1.3,Math.max(.8,d))+d*.029-.12;I.usa=true}if(!E.nivel.mantener&&id==='mano'&&I.usa&&!J.golpeando)I.clic=true}}
 else if(C.balas.length){const b=C.balas[0];if(viaja(b.x,b.z,1.2)&&J.bala())J.cogeBala(J.bala())}
 if(Math.hypot(J.x-ux,J.z-uz)<.02&&I.mz){atasco+=dt;if(atasco>.6){for(let k=1;k<30;k++){const x=J.x+J.fx()*k*.7,z=J.z+J.fz()*k*.7;const p=M.mueve(x,z,x,z);if(M.libre(x,z)&&Math.hypot(p[0]-x,p[1]-z)<.01){J.x=x;J.z=z;break}}atasco=0}}else atasco=Math.max(0,atasco-dt*.3);ux=J.x;uz=J.z;
 J.anda(dt);R.anda(dt);E.anda(dt);K.Sorpresas.anda(dt);K.Hallazgos.anda(dt);K.Gigantes.anda(dt);K.Clima.anda(dt);if(t-dig>1200){dig=t;di('  ...')}}
out.push(JSON.stringify({f:M.campos.map(q=>[q.plantadas,q.sueltas,q.llevan,q.vendidas]).slice(0,4),bal:C.balas.length,meta:J.meta,g:J.golpeando,p:J.pasada,mz:I.mz,car:J.carga.n,lib:M.libre(J.x,J.z),re:recoge}));di('ultimo x'+J.x.toFixed(0)+' z'+J.z.toFixed(0)+' '+J.def.id+' '+plan);out.push('robots ganaron '+Math.floor(porRobot)+' de '+Math.floor(E.ganadas));for(const q of M.campos){const c=q.plantadas+q.sueltas+(q.llevan||0)+q.vendidas;if(c!==q.total)out.push('DESCUADRE '+q.nombre+' '+c)}return out.join("\n")},[+process.argv[2]||6,process.argv[3]]));await b.close()})()
