/* Capturas de la página de Steam: juego de verdad, con marcador, a 1920 × 1080, en inglés y en español.
   Uso: node capturas.js [en|es] [01 02…]   Salen en salida/capturas/<idioma>/ */
const { chromium } = require('playwright'); const fs = require('fs');
const args = process.argv.slice(2), idiomas = args.filter((a) => a === 'en' || a === 'es'), pide = args.filter((a) => /^\d/.test(a));
const AYUDA = `document.getElementById('jugar').click();var J=K.Jugador,I=K.Entrada,E=K.Eco,Q=K.Matas,M=K.Mapa,C=K.Cosas,R=K.Robots,S=K.Sorpresas,quiere={};I.lee=()=>{};I.pulsa=a=>{const v=quiere[a];quiere[a]=false;return !!v};
var va=s=>{for(let i=0;i<s*60;i++)K.paso(1/60)},pon=(x,z,g,c)=>{J.x=x;J.z=z;J.giro=g;J.cabeceo=c},quita=(f)=>{for(let i=0;i<Q.x.length;i++)if(Q.estado[i]===Q.PLANTADA&&f(Q.x[i],Q.z[i],Q.campo[i])){const c=Q.coge(i);M.campos[c].vendidas++}},tiene=(...a)=>a.forEach(k=>{E.tiene[k]=true}),estacion=t=>{E.temporada=t;K.Estaciones.pon(true)};
M.puertas.forEach(q=>q.abierta=true);S.topo.espera=1e9;document.head.insertAdjacentHTML('beforeend','<style>#medallas{display:none!important}</style>');E.nivel.mochila=9;`;
const T = {
  '01-pradera': `tiene('guadana','rastrillo','cortacesped');E.monedas=48210;J.empuna('cortacesped');pon(124,-160,.12,-.17);quita((x,z,c)=>c===11&&z>-206&&z<-157.5&&Math.abs(x-(120.3-Math.sin((z+160)/8)*3.2))<1.9);I.mz=1;I.usa=true;va(1.1)`,
  '02-a-mano': `E.nivel.mochila=0;E.monedas=36;quita((x,z,c)=>!c&&z>32.6);pon(1,33.6,0,-.34);va(.3);I.clic=I.usa=true;va(.3)`,
  '06-dientes': `tiene('guadana');E.monedas=61200;J.empuna('guadana');const ds=S.dientes.filter(d=>d.z<-160).map(d=>[d,S.dientes.filter(o=>o!==d&&Math.hypot(o.x-d.x,o.z-d.z)<9).length]).sort((a,b)=>b[1]-a[1])[0][0],v=S.dientes.filter(o=>Math.hypot(o.x-ds.x,o.z-ds.z)<9),cx=v.reduce((a,o)=>a+o.x,0)/v.length,cz=v.reduce((a,o)=>a+o.z,0)/v.length,z1=v.sort((a,b)=>b.z-a.z)[0];pon(cx-1.6,z1.z+4.6,-.05,.03);va(.2);K.pinta();S.toca(z1.x,z1.z,.3);va(.24)`,
  '03-cueva': `tiene('guadana','rastrillo');E.monedas=402600;J.empuna('guadana');pon(-79,61,-2.35,-.1);quita((x,z,c)=>M.campos[c].region==='cueva'&&Math.abs((z-61)-(x+79)*.8)<2.2&&x<-66);va(.4);I.usa=true;va(.5)`,
  '04-bichos': `E.monedas=12650;tiene('guadana');J.empuna('mano');C.EMBUDOS[2].abierto=true;R.lista.slice(0,3).forEach(r=>{r.bien=true;r.bienVe=1});quita((x,z,c)=>c===1&&z<13.5);pon(50.5,13.5,-.75,-.2);va(14);const [a,b,c]=R.lista;a.x=52.2;a.z=10.2;a.giro=2.7;b.x=55;b.z=9.4;b.giro=2.2;c.x=57.6;c.z=7.4;c.giro=1.2;b.carga.n=60;c.balas=[1,2,3].map(()=>({carga:E.carga()}));K.R_=1`,
  '05-mosaico': `tiene('guadana','rastrillo');E.monedas=30400;J.empuna('rastrillo');quita((x,z,c)=>c===8&&!(x<-62&&z<24));pon(-39,40,.9,-.3);va(.4)`,
  '07-otono': `estacion(4);tiene('guadana');E.monedas=8800;J.empuna('guadana');pon(6,-28.5,.3,-.14);quita((x,z,c)=>c===5&&Math.abs(x-6+(z+28)*.3)<1.6&&z>-37);va(.3);I.usa=true;va(.5)`,
  '08-invierno': `estacion(8);tiene('guadana','rastrillo','cortacesped');E.monedas=734000;J.empuna('cortacesped');pon(86,-112,-.5,-.18);quita((x,z,c)=>c===12&&z<-110&&z>-140&&Math.abs(x-(84-(z+112)*.62+Math.sin(z/5)*1.2))<1.8);I.mz=1;I.usa=true;va(1.2)`,
  '09-gigante': `E.monedas=840;const g=K.Gigantes.lista[0];pon(g.x+.3,g.z+3.4,.05,.02);g.sube=.6;va(.3);I.clic=I.usa=true;va(.35)`,
  '10-laberinto': `tiene('guadana','rastrillo');E.monedas=94100;J.empuna('guadana');let mej=[0];const hay=(x,z)=>{let n=0;Q.cerca(x,z,.45,Q.PLANTADA,()=>n++);return n>0};for(let i=0;i<Q.x.length;i+=23)if(Q.campo[i]===15)for(let a=0;a<4;a++){const g=a*Math.PI/2;let d=0;while(d<40&&hay(Q.x[i]-Math.sin(g)*d,Q.z[i]-Math.cos(g)*d))d+=.6;if(d>mej[0]&&d<26&&hay(Q.x[i]-Math.cos(g)*.7,Q.z[i]+Math.sin(g)*.7)&&hay(Q.x[i]+Math.cos(g)*.7,Q.z[i]-Math.sin(g)*.7))mej=[d,Q.x[i],Q.z[i],g]}pon(mej[1],mej[2],mej[3],-.1);va(.3);I.usa=true;va(.55);window.donde=mej`,
  '11-mejoras': `tiene('guadana','rastrillo','cortacesped');E.monedas=9850;Object.assign(E.nivel,{mantener:1,mochila:4});pon(14,-28,.3,-.1);va(.2);quiere.mejoras=true;va(.2)`,
};
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const id of idiomas.length ? idiomas : ['en', 'es']) {
    const sale = `${__dirname}/salida/capturas/${id}/`; fs.mkdirSync(sale, { recursive: true });
    for (const k in T) {
      if (pide.length && !pide.includes(k.slice(0, 2))) continue;
      const p = await nav.newPage({ viewport: { width: 1920, height: 1080 }, locale: id === 'en' ? 'en-US' : 'es-ES' }); p.on('pageerror', (e) => console.log(k, 'ERROR', e.message));
      await p.goto('file://' + __dirname + '/../index.html?prueba=1&calidad=alta'); await p.waitForFunction('window.K&&K.listo', null, { timeout: 60000 }); await p.evaluate((a) => (0, eval)(a), AYUDA);
      const texto = await p.evaluate((c) => { (0, eval)('(()=>{' + c + '})()'); K.pinta(); K.pinta(); const m = document.getElementById('mundo'), i = new Image(); i.src = m.toDataURL('image/jpeg', 0.96); i.style = 'position:fixed;inset:0;width:100%;height:100%;z-index:0'; m.replaceWith(i); return i.decode().then(() => K.Idioma.id); }, T[k]);
      await p.screenshot({ path: sale + k + '.jpg', type: 'jpeg', quality: 94 }); await p.close(); console.log(k, texto);
    }
  }
  await nav.close();
})();
