import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const OUT='/workspace/lensforaday/screens-v3';
const srv=spawn('npx',['vite','preview','--host','127.0.0.1','--port','4185','--strictPort'],{cwd:'/workspace/lensforaday/site-v3',stdio:'ignore'});
await new Promise(r=>setTimeout(r,1500));
const U='http://127.0.0.1:4185/';
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--hide-scrollbars']});
const errs=[];
try{
for (const [w,h,s] of [[390,844,2],[360,780,2],[1440,900,1]]) for (const path of ['','prodotti.html','prenota.html?model=wayfarer-gen2']){
 const p=await br.newPage(); p.on('pageerror',e=>errs.push(e.message));
 await p.setViewport({width:w,height:h,deviceScaleFactor:s});
 await p.goto(U+path,{waitUntil:'networkidle0'});
 await p.evaluate(()=>{document.querySelector('[data-consent="reject"]')?.click();document.querySelectorAll('.reveal').forEach(e=>e.classList.add('is-in'));});
 await new Promise(r=>setTimeout(r,250));
 const a=await p.evaluate(()=>{const hi=document.querySelector('.header-inner');const m=document.querySelector('.lfd-mark')?.getBoundingClientRect();const kids=[...hi.children].filter(c=>getComputedStyle(c).display!=='none').map(c=>c.getBoundingClientRect());let ov=false;for(let i=1;i<kids.length;i++) if(kids[i].left<kids[i-1].right-1) ov=true;return {overflow:document.documentElement.scrollWidth>innerWidth,mark:m?Math.round(m.width)+'x'+Math.round(m.height)+'@'+Math.round(m.top):null,headerOverlap:ov,headerH:Math.round(hi.getBoundingClientRect().height)}});
 console.log(w,path||'index',JSON.stringify(a));
 if(w===390&&path===''){
  await p.screenshot({path:OUT+'/home-mobile-390-fold-brand.png'});
  await p.evaluate(async()=>{document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));document.querySelectorAll('.site-header,.mobile-cta').forEach(e=>e.style.visibility='hidden')});
  const el=await p.$('#noleggio-o-acquisto'); await el.screenshot({path:OUT+'/prezzi-ancoraggio-mobile-390.png'});
  const f=await p.$('.final-cta'); await f.screenshot({path:OUT+'/cta-finale-navy-mobile-390.png'});
 }
 if(w===360&&path==='') await p.screenshot({path:OUT+'/home-mobile-360-fold-brand.png'});
 if(w===1440&&path==='') await p.screenshot({path:OUT+'/home-desktop-1440-fold-brand.png'});
 await p.close();
}
console.log('ERRORS',errs);
}finally{await br.close();srv.kill();}
