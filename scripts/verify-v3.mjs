import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const OUT = '/workspace/lensforaday/screens-v3';
fs.mkdirSync(OUT, { recursive: true });

const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4183', '--strictPort'], {
  cwd: '/workspace/lensforaday/site-v3',
  stdio: 'ignore',
});

await new Promise((r) => setTimeout(r, 1500));
const U = 'http://127.0.0.1:4183/';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});

const errors = [];

async function prep(pg, dismissConsent = true) {
  if (dismissConsent) {
    await pg.evaluate(() => document.querySelector('[data-consent="reject"]')?.click());
  }
  await pg.evaluate(async () => {
    document.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-in'));
    document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; });
    await Promise.all([...document.images].map((img) => img.complete ? null : new Promise((res) => { img.onload = res; img.onerror = res; })));
  });
  await new Promise((r) => setTimeout(r, 300));
}

async function audit(pg, label) {
  const res = await pg.evaluate(() => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    const brokenImgs = [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
    const smallBtns = [...document.querySelectorAll('a.btn, button.btn, button.filter-pill, button.choice')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height < 42;
    }).map((el) => el.textContent.trim().slice(0, 25) + ':' + Math.round(el.getBoundingClientRect().height));
    return { overflow, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, brokenImgs, smallBtns };
  });
  console.log('AUDIT', label, JSON.stringify(res));
}

try {
  // 1. Home Mobile 390x844
  const p1 = await browser.newPage();
  p1.on('pageerror', (e) => errors.push('home390: ' + e.message));
  await p1.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p1.goto(U, { waitUntil: 'networkidle0' });
  await prep(p1);
  await audit(p1, 'home-390');
  await p1.screenshot({ path: OUT + '/home-mobile-390-fold.png', fullPage: false });
  await p1.screenshot({ path: OUT + '/home-mobile-390.png', fullPage: true });
  const h1A = await p1.evaluate(() => document.querySelector('[data-hero-title]')?.textContent?.trim());

  // 1b. Home Mobile 390 Variant B check
  await p1.goto(U + '?v=b', { waitUntil: 'networkidle0' });
  await prep(p1);
  const h1B = await p1.evaluate(() => document.querySelector('[data-hero-title]')?.textContent?.trim());
  console.log('HERO_VARIANTS', { A: h1A, B: h1B });

  // 2. Home Mobile 360x780
  const p360 = await browser.newPage();
  p360.on('pageerror', (e) => errors.push('home360: ' + e.message));
  await p360.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
  await p360.goto(U, { waitUntil: 'networkidle0' });
  await prep(p360);
  await audit(p360, 'home-360');
  await p360.screenshot({ path: OUT + '/home-mobile-360-fold.png', fullPage: false });

  // 3. Home Desktop 1440x900
  const pDesk = await browser.newPage();
  pDesk.on('pageerror', (e) => errors.push('home1440: ' + e.message));
  await pDesk.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await pDesk.goto(U, { waitUntil: 'networkidle0' });
  await prep(pDesk);
  await audit(pDesk, 'home-1440');
  await pDesk.screenshot({ path: OUT + '/home-desktop-1440-fold.png', fullPage: false });

  // 4. Prodotti Mobile 390x844 + 360x780 + 1440x900
  const pProd = await browser.newPage();
  pProd.on('pageerror', (e) => errors.push('prod390: ' + e.message));
  await pProd.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await pProd.goto(U + 'prodotti.html', { waitUntil: 'networkidle0' });
  await prep(pProd);
  await audit(pProd, 'prodotti-390');
  await pProd.screenshot({ path: OUT + '/prodotti-mobile-390.png', fullPage: true });
  await pProd.click('[data-filter="gen3"]');
  await new Promise((r) => setTimeout(r, 200));
  const gen3Count = await pProd.evaluate(() => document.querySelectorAll('.product-card').length);
  console.log('PRODOTTI_FILTER_GEN3_COUNT', gen3Count);

  await pProd.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
  await pProd.click('[data-filter="all"]');
  await new Promise((r) => setTimeout(r, 200));
  await audit(pProd, 'prodotti-360');

  await pProd.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await new Promise((r) => setTimeout(r, 200));
  await audit(pProd, 'prodotti-1440');

  // 5. Prenota with ?model=aviator-gen3 preselected (390x844 + 360x780)
  const pBook = await browser.newPage();
  pBook.on('pageerror', (e) => errors.push('prenota390: ' + e.message));
  await pBook.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await pBook.goto(U + 'prenota.html?model=aviator-gen3', { waitUntil: 'networkidle0' });
  await prep(pBook);
  await audit(pBook, 'prenota-390-step1');
  const bannerText = await pBook.evaluate(() => document.querySelector('#selected-model-banner')?.textContent?.replace(/\s+/g, ' ').trim());
  await pBook.screenshot({ path: OUT + '/prenota-preselected-mobile-390.png', fullPage: true });

  // Click Cambia to jump to step 3 and verify Gen 3 + Aviator are preselected
  await pBook.click('[data-jump-model]');
  await new Promise((r) => setTimeout(r, 300));
  await audit(pBook, 'prenota-390-step3');
  const step3Check = await pBook.evaluate(() => ({
    model: document.querySelector('[data-model].is-selected')?.dataset?.model,
    frame: document.querySelector('[data-frame].is-selected')?.dataset?.frame,
    summaryModel: document.querySelector('.summary-model')?.textContent?.trim(),
  }));
  console.log('PRENOTA_PRESELECT', { bannerText, step3Check });
  await pBook.screenshot({ path: OUT + '/prenota-step3-preselected-mobile-390.png', fullPage: true });

  await pBook.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
  await new Promise((r) => setTimeout(r, 200));
  await audit(pBook, 'prenota-360-step3');

  console.log('PAGE_ERRORS', errors.length, errors);
} finally {
  await browser.close();
  srv.kill();
}
