import puppeteer from 'puppeteer-core';
const out='/workspace/lensforaday/screenshots-v2'; const U='http://127.0.0.1:4179/';
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--hide-scrollbars']});
const prep=async(pg)=>{await pg.evaluate(()=>document.querySelector('[data-consent="reject"]')?.click());
 await pg.evaluate(async()=>{document.querySelectorAll('.reveal').forEach(e=>e.classList.add('is-visible','visible','in'));document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');for(let y=0;y<document.body.scrollHeight;y+=600){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}window.scrollTo(0,0);});
 await new Promise(r=>setTimeout(r,800));};
for (const [w,n,s] of [[390,'index-mobile-390',2],[1440,'index-desktop-1440',1],[768,'index-tablet-768',1]]){
 const pg=await br.newPage(); await pg.setViewport({width:w,height:900,deviceScaleFactor:s});
 await pg.goto(U,{waitUntil:'networkidle0'}); await prep(pg);
 const ov=await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth); console.log(n,'overflow',ov);
 await pg.screenshot({path:out+'/'+n+'.png',fullPage:true});}
const bk=await br.newPage(); await bk.setViewport({width:390,height:844,deviceScaleFactor:2});
await bk.goto(U+'prenota.html',{waitUntil:'networkidle0'}); await prep(bk);
await bk.click('[data-audience="privato"]').catch(()=>{}); await bk.click('#btn-next'); await new Promise(r=>setTimeout(r,300));
let dd=await bk.$$('.cal-day:not(.is-disabled)'); await dd[2].click(); dd=await bk.$$('.cal-day:not(.is-disabled)'); await dd[4].click(); await new Promise(r=>setTimeout(r,200));
await bk.click('#btn-next'); await new Promise(r=>setTimeout(r,300));
await bk.click('[data-model="gen1"]').catch(e=>console.log('click',e.message));
await new Promise(r=>setTimeout(r,300));
console.log('active', await bk.evaluate(()=>[...document.querySelectorAll('[data-model]')].map(b=>b.dataset.model+':'+(b.getAttribute('aria-pressed')||b.className)).join(' ')));
await bk.screenshot({path:out+'/booking-step3-modello-mobile.png',fullPage:true});
await br.close();