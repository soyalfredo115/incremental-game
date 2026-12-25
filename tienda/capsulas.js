const {chromium}=require('playwright');const fs=require('fs');
// nombre: [toma, ancho, alto, logo(1|2|0), ancho relativo, cx, cy, ext]
const S='salida/';const L=[
['capsulas/header_capsule','header',920,430,2,.5,.29,.47],['capsulas/small_capsule','small',462,174,2,.68,.355,.5],['capsulas/main_capsule','main',1232,706,2,.53,.31,.38],['capsulas/vertical_capsule','vertical',748,896,2,.88,.5,.27],
['biblioteca/library_capsule','library',600,900,2,.92,.5,.24],['biblioteca/library_header','header',920,430,2,.5,.29,.47],['biblioteca/library_hero','hero',3840,1240,0],['iconos/icono-1024','icono',1024,1024,0],['iconos/community_icon_184','icono',184,184,0],['tienda/page_background','fondo',1438,810,0]];
(async()=>{const n=await chromium.launch(),p=await n.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto('file://'+__dirname+'/logo.html');for(const d of ['capsulas','biblioteca','iconos','tienda','logo'])fs.mkdirSync(S+d,{recursive:true});
const u=f=>'data:image/'+(f.endsWith('png')?'png':'jpeg')+';base64,'+fs.readFileSync(f).toString('base64');
const guarda=async(o,d)=>fs.writeFileSync(S+o,Buffer.from(d.split(',')[1],'base64'));
for(const [o,t,w,h,l,aw,cx,cy] of L){const png=o.startsWith('iconos');const d=await p.evaluate(async([img,lo,w,h,aw,cx,cy,t,png])=>{const car=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});
 const I=await car(img),S=I.width/w>1.2?2:1,W=w*S,H=h*S,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(I,0,0,W,H);
 const R=azar(5),mn=Math.min(W,H);
 if(t!='fondo'){ // luz cálida de la izquierda y bordes hondos
  g.globalCompositeOperation='soft-light';let q=g.createRadialGradient(W*.12,0,0,W*.12,0,Math.max(W,H)*.9);q.addColorStop(0,'rgba(255,240,170,.75)');q.addColorStop(1,'rgba(255,240,170,0)');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='multiply';q=g.createLinearGradient(0,H*.72,0,H);q.addColorStop(0,'rgba(20,70,40,0)');q.addColorStop(1,'rgba(20,70,40,.45)');g.fillStyle=q;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  // briznas que saltan del cortacésped
  const T={header:[.77,.66],small:[.82,.64],main:[.74,.72],vertical:[.55,.73],library:[.55,.74],hero:[.63,.66],icono:[.5,.55]}[t],f={hero:1,icono:.9}[t]||1;
  for(let i=0;i<(w<200?0:70);i++){const a=-Math.PI*(.02+R()*.96),r=mn*(.16+.42*Math.pow(R(),.8))*f,x=T[0]*W+Math.cos(a)*r*1.15,y=T[1]*H+Math.sin(a)*r*.95,k=mn*(.012+.02*R());g.save();g.translate(x,y);g.rotate(R()*6.28);const v=g.createLinearGradient(-k,0,k,0);v.addColorStop(0,['#2f8f22','#58b526'][i%2]);v.addColorStop(1,['#c9f24d','#9ade34'][i%2]);g.fillStyle=v;g.beginPath();g.moveTo(-k,0);g.quadraticCurveTo(0,-k*.42,k,-k*.1);g.quadraticCurveTo(0,k*.12,-k,0);g.fill();g.restore()}
 }
 if(t=='fondo'){g.fillStyle='rgba(12,38,26,.72)';g.fillRect(0,0,W,H)}
 if(lo){const O=await car(lo),lw=W*aw,lh=lw*O.height/O.width;g.save();g.shadowColor='rgba(6,40,30,.45)';g.shadowBlur=lh*.06;g.shadowOffsetY=lh*.02;g.drawImage(O,W*cx-lw/2,H*cy-lh/2,lw,lh);g.restore()}
 const z=document.createElement('canvas');z.width=w;z.height=h;const e=z.getContext('2d');e.imageSmoothingQuality='high';e.drawImage(c,0,0,w,h);return z.toDataURL(png?'image/png':'image/jpeg',.94)},[u('k_'+t+'.jpg'),l?u('logo-2lineas.png'):null,w,h,aw,cx,cy,t,png]);await guarda(o+(png?'.png':'.jpg'),d)}
for(const [f,o,w] of [['logo-1linea.png','logo-1linea.png',2560],['logo-2lineas.png','logo-2lineas.png',2400],['logo-2lineas.png','../biblioteca/library_logo.png',1280]]){const d=await p.evaluate(async([s,w])=>{const i=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});const c=document.createElement('canvas');c.width=w;c.height=Math.round(w*i.height/i.width);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);return c.toDataURL()},[u(f),w]);await guarda('logo/'+o,d)}
await n.close()})()
