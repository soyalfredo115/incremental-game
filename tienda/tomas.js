const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const nav=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const jobs=JSON.parse(fs.readFileSync(process.argv[2]));
let p=null,wh='';
for(const j of jobs){const k=j.w+'x'+j.h+(j.nuevo||'');
 if(k!==wh){if(p)await p.close();p=await nav.newPage({viewport:{width:j.w,height:j.h}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+__dirname+'/../index.html?prueba=1&calidad='+(j.cal||'alta'));await p.waitForFunction('window.K&&K.listo',null,{timeout:120000});wh=k;
 await p.evaluate(()=>{K.UI.empezado=true;K.jugando=false;document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style&&(e.style.display='none'));window.quita=f=>{let n=0;for(let i=0;i<K.Matas.x.length;i++)if(K.Matas.estado[i]!==K.Matas.FUERA&&f(K.Matas.x[i],K.Matas.z[i])){K.Matas.coge(i);n++}return n};window.mira=(a,b,fov)=>{const c=K.camara();c.position.set(...a);c.up.set(0,1,0);c.fov=fov;c.updateProjectionMatrix();c.lookAt(...b)};});}
 const t=Date.now();const r=await p.evaluate(c=>{const v=(0,eval)('(()=>{'+c+'})()');K.pinta();K.pinta();return [v,document.getElementById('mundo').toDataURL('image/jpeg',.95)]},j.c);
 fs.writeFileSync(j.o,Buffer.from(r[1].split(',')[1],'base64'));console.log(j.o,r[0],Date.now()-t,'ms');}
await nav.close()})()
