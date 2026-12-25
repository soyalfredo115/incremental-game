/* Dibuja el icono y las pantallas de carga de Android y iPhone. Uso: node icono.js . (necesita Playwright) */
const { chromium } = require('playwright');
const hoja=(x,y,h,w,b,c1,c2,i)=>`<linearGradient id="g${i}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><path d="M${x-w} ${y} C${x-w*.9} ${y-h*.45} ${x+b*.35-w*.3} ${y-h*.8} ${x+b} ${y-h} C${x+b*.55+w*.9} ${y-h*.7} ${x+w*1.1} ${y-h*.4} ${x+w} ${y} Z" fill="url(#g${i})"/><path d="M${x} ${y-10} C${x+w*.1} ${y-h*.45} ${x+b*.5} ${y-h*.75} ${x+b*.93} ${y-h*.96}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="${w*.16}" stroke-linecap="round"/>`;
const espejo=(x,y,h,w,b,...c)=>b<0?`<g transform="translate(${2*x} 0) scale(-1 1)">${hoja(x,y,h,w,-b,...c)}</g>`:hoja(x,y,h,w,b,...c);
const mata=()=>{const l=[[-150,330,46,-190],[150,350,46,200],[-90,450,50,-110],[95,470,50,125],[-45,540,52,-40],[45,560,54,50],[0,600,56,8],[-190,220,38,-150],[195,230,38,160]];const o=[7,8,0,1,2,3,4,5,6];return o.map((k,i)=>{const [x,h,w,b]=l[k];const cl=i/8;return espejo(512+x*.95,812,h*1.18,w*1.22,b*1.25,`hsl(${108-cl*8} 62% ${20+cl*8}%)`,`hsl(${88-cl*8} 68% ${42+cl*18}%)`,i)}).join('')};
const suelo=`<ellipse cx="512" cy="836" rx="372" ry="78" fill="#5a3519"/><ellipse cx="512" cy="820" rx="338" ry="62" fill="#7c4a24"/>`;
const fondo=`<radialGradient id="c" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#d9f4ff"/><stop offset=".45" stop-color="#6fcdf0"/><stop offset="1" stop-color="#1583bd"/></radialGradient><rect width="1024" height="1024" fill="url(#c)"/>${Array.from({length:12},(_,i)=>`<path d="M512 560 L${512+1100*Math.cos(i*.5236-.09)} ${560+1100*Math.sin(i*.5236-.09)} L${512+1100*Math.cos(i*.5236+.09)} ${560+1100*Math.sin(i*.5236+.09)}Z" fill="#fff" opacity=".16"/>`).join('')}<path d="M0 730 Q260 610 560 690 T1024 660 V1024 H0Z" fill="#7cc22f"/><path d="M0 800 Q300 720 640 780 T1024 760 V1024 H0Z" fill="#4f9a1c"/>`;
const svg=(d,vb='0 0 1024 1024')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="100%" height="100%" style="display:block" preserveAspectRatio="xMidYMid slice">${d}</svg>`;
const R=process.argv[2]+'/', A=R+'android/app/src/main/res/', I=R+'ios/App/App/Assets.xcassets/', fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
const foto=async(f,w,h,html,tr=false)=>{await p.setViewportSize({width:w,height:h});await p.setContent(`<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:transparent">${html}</body>`);await p.screenshot({path:f,omitBackground:tr});};
const todo=svg(fondo+suelo+mata());
await foto(I+'AppIcon.appiconset/AppIcon-512@2x.png',1024,1024,todo);
await foto(R+'icono-tienda-512.png',512,512,todo);
const D={mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4};
for(const [d,k] of Object.entries(D)){const n=48*k,f=108*k;
 await foto(A+`mipmap-${d}/ic_launcher.png`,n,n,`<div style="width:100%;height:100%;border-radius:22%;overflow:hidden">${todo}</div>`,true);
 await foto(A+`mipmap-${d}/ic_launcher_round.png`,n,n,`<div style="width:100%;height:100%;border-radius:50%;overflow:hidden">${todo}</div>`,true);
 // icono adaptable: el dibujo cabe en los 66 de 108 centrales
 await foto(A+`mipmap-${d}/ic_launcher_foreground.png`,f,f,svg(suelo+mata(),'-290 -240 1604 1604'),true);
 await foto(A+`mipmap-${d}/ic_launcher_fondo.png`,f,f,svg(fondo,'0 0 1024 1024'));}
const carga=(w,h)=>`<div style="width:100%;height:100%;background:#bfe6f7;display:grid;place-items:center"><div style="width:${Math.min(w,h)*.42}px;height:${Math.min(w,h)*.42}px">${svg(suelo+mata(),'80 60 864 864')}</div></div>`;
for(const f of ['splash-2732x2732','splash-2732x2732-1','splash-2732x2732-2']) await foto(I+`Splash.imageset/${f}.png`,2732,2732,carga(2000,2000));
await b.close();})();
