import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4184', '--strictPort'], {
  cwd: '/workspace/lensforaday/site-v3',
  stdio: 'ignore',
});

await new Promise((r) => setTimeout(r, 1500));
const U = 'http://127.0.0.1:4184/';
const UTM_QS = 'utm_source=meta&utm_medium=paid_social&utm_campaign=lfd_roma_test_v1&utm_content=adset1__ad1&utm_term=feed';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});

const fbRequests = [];
const pageErrors = [];
const debugLogs = [];

try {
  const pg = await browser.newPage();
  await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  pg.on('request', (req) => {
    if (req.url().includes('facebook.net') || req.url().includes('facebook.com/tr')) fbRequests.push(req.url());
  });
  pg.on('pageerror', (e) => pageErrors.push(e.message));
  pg.on('console', (msg) => {
    const t = msg.text();
    if (t.includes('LensForADay Pixel Debug')) debugLogs.push(t);
  });

  // 1. Land on index.html with UTMs + debug=1 BEFORE consent
  await pg.goto(U + '?' + UTM_QS + '&debug=1', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 300));

  const preConsent = await pg.evaluate(() => ({
    fbq: typeof window.fbq,
    dispatched: window.LFD_DISPATCHED || [],
    utmStored: JSON.parse(sessionStorage.getItem('lfd_utm_v1') || '{}'),
    modelHref: document.querySelector('a[data-select-model="wayfarer-gen2"]')?.getAttribute('href'),
    hiddenSource: document.querySelector('#quote-form input[name="utm_source"]')?.value,
    hiddenTerm: document.querySelector('#quote-form input[name="utm_term"]')?.value,
    overflow390: document.documentElement.scrollWidth > window.innerWidth,
  }));

  assert.equal(fbRequests.length, 0, 'Nessuna richiesta Meta Pixel prima del consenso');
  assert.equal(preConsent.fbq, 'undefined', 'fbq non caricato prima del consenso');
  assert.equal(preConsent.dispatched.length, 0, 'Nessun evento marketing prima del consenso');
  assert.equal(preConsent.utmStored.utm_source, 'meta');
  assert.equal(preConsent.utmStored.utm_campaign, 'lfd_roma_test_v1');
  assert.equal(preConsent.utmStored.utm_content, 'adset1__ad1');
  assert.equal(preConsent.utmStored.utm_term, 'feed');
  assert.ok(preConsent.modelHref.includes('model=wayfarer-gen2'), 'Preserva ?model=');
  assert.ok(preConsent.modelHref.includes('utm_source=meta') && preConsent.modelHref.includes('utm_term=feed'), 'Appende UTM al link prenota');
  assert.equal(preConsent.hiddenSource, 'meta', 'Campo hidden utm_source popolato');
  assert.equal(preConsent.hiddenTerm, 'feed', 'Campo hidden utm_term popolato');
  assert.equal(preConsent.overflow390, false, 'Zero overflow 390px su index');
  assert.ok(debugLogs.length > 0, 'Debug log presente con ?debug=1');

  // 2. Accept consent -> PageView 1x, ViewContent 1x (zero network calls because metaPixelId is empty)
  await pg.click('[data-consent="accept"]');
  await new Promise((r) => setTimeout(r, 300));

  const postConsent = await pg.evaluate(() => window.LFD_DISPATCHED || []);
  const count = (arr, name) => arr.filter((e) => e.eventName === name).length;
  assert.equal(fbRequests.length, 0, 'Zero richieste di rete con metaPixelId vuoto');
  assert.equal(count(postConsent, 'PageView'), 1, 'PageView parte esattamente 1 volta');
  assert.equal(count(postConsent, 'ViewContent'), 1, 'ViewContent su index parte esattamente 1 volta');
  assert.equal(count(postConsent, 'InitiateCheckout'), 0, 'Nessun InitiateCheckout su index');

  // 3. Submit #quote-form -> Contact 1x + Lead_B2B 1x, NO Lead, UTMs in payload
  await pg.type('#quote-form input[name="company"]', 'Acme Roma Srl');
  await pg.type('#quote-form input[name="email"]', 'test@acmeroma.it');
  await pg.click('#quote-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 450));

  const afterQuote = await pg.evaluate(() => ({
    dispatched: window.LFD_DISPATCHED || [],
    submissions: window.LFD_SUBMISSIONS || [],
  }));
  assert.equal(count(afterQuote.dispatched, 'Contact'), 1, 'Contact parte 1 volta su #quote-form');
  assert.equal(count(afterQuote.dispatched, 'Lead_B2B'), 1, 'Lead_B2B parte 1 volta su #quote-form');
  assert.equal(count(afterQuote.dispatched, 'Lead'), 0, '#quote-form NON spara Lead');
  assert.equal(afterQuote.submissions[0].utm_source, 'meta');
  assert.equal(afterQuote.submissions[0].utm_campaign, 'lfd_roma_test_v1');
  assert.equal(afterQuote.submissions[0].utm_content, 'adset1__ad1');
  assert.equal(afterQuote.submissions[0].utm_term, 'feed');

  // 4. Navigate to prodotti.html WITHOUT UTMs in URL -> UTMs persist from sessionStorage
  await pg.goto(U + 'prodotti.html', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 250));
  await pg.click('[data-filter="gen3"]');
  await new Promise((r) => setTimeout(r, 200));

  const prodCheck = await pg.evaluate(() => ({
    dispatched: window.LFD_DISPATCHED || [],
    aviatorHref: document.querySelector('a[data-select-model="aviator-gen3"]')?.getAttribute('href'),
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
  assert.equal(count(prodCheck.dispatched, 'PageView'), 1, 'PageView 1x su prodotti');
  assert.equal(count(prodCheck.dispatched, 'ViewContent'), 1, 'ViewContent 1x su prodotti (filtro non duplica)');
  assert.ok(prodCheck.aviatorHref.includes('model=aviator-gen3') && prodCheck.aviatorHref.includes('utm_campaign=lfd_roma_test_v1'));
  assert.equal(prodCheck.overflow, false, 'Zero overflow 390px su prodotti');

  // 5. Open prenota.html?per=evento&kit=wedding&model=aviator-gen3 -> InitiateCheckout 1x with content_category=evento
  await pg.goto(U + 'prenota.html?per=evento&kit=wedding&model=aviator-gen3', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 250));

  // Complete all 5 steps to submit booking
  await pg.click('#btn-next'); // step 1 -> 2
  await new Promise((r) => setTimeout(r, 150));
  // Pick 2 valid calendar days (3 days total)
  const validDates = await pg.evaluate(() => [...document.querySelectorAll('#calendar .cal-day:not([disabled])')].slice(0, 3).map((b) => b.dataset.date));
  await pg.click('[data-date="' + validDates[0] + '"]');
  await pg.click('[data-date="' + validDates[2] + '"]');
  await pg.click('#btn-next'); // step 2 -> 3
  await new Promise((r) => setTimeout(r, 150));
  await pg.click('#btn-next'); // step 3 -> 4
  await new Promise((r) => setTimeout(r, 150));
  await pg.type('#first-name', 'Mario');
  await pg.type('#last-name', 'Rossi');
  await pg.type('#email', 'mario@esempio.it');
  await pg.type('#phone', '+39 333 1234567');
  await pg.type('#address', 'Via Roma 10');
  await pg.type('#cap', '00100');
  await pg.type('#city', 'Roma');
  await pg.type('#province', 'RM');
  await pg.click('#btn-next'); // step 4 -> 5
  await new Promise((r) => setTimeout(r, 150));
  await pg.click('#terms');
  await pg.click('#btn-next'); // submit -> step 6
  await new Promise((r) => setTimeout(r, 500));

  const bookCheck = await pg.evaluate(() => ({
    dispatched: window.LFD_DISPATCHED || [],
    submissions: window.LFD_SUBMISSIONS || [],
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));

  const icEvents = bookCheck.dispatched.filter((e) => e.eventName === 'InitiateCheckout');
  const leadEvents = bookCheck.dispatched.filter((e) => e.eventName === 'Lead');
  assert.equal(count(bookCheck.dispatched, 'PageView'), 1, 'PageView 1x su prenota');
  assert.equal(icEvents.length, 1, 'InitiateCheckout 1x sola su prenota (mai sui cambi step)');
  assert.equal(icEvents[0].payload.content_category, 'evento', 'content_category = evento per Wedding Kit');
  assert.equal(leadEvents.length, 1, 'Lead 1x all invio pre-prenotazione');
  assert.equal(leadEvents[0].payload.value, 129, 'Lead value = 129 per Wedding Kit');
  assert.equal(leadEvents[0].payload.currency, 'EUR', 'Lead currency = EUR');
  assert.equal(bookCheck.submissions[0].utm_source, 'meta', 'UTM nel payload pre-prenotazione');
  assert.equal(bookCheck.submissions[0].utm_campaign, 'lfd_roma_test_v1');
  assert.equal(bookCheck.submissions[0].utm_term, 'feed');
  assert.equal(bookCheck.overflow, false, 'Zero overflow 390px su prenota');

  // 6. Quick 360px overflow check on index & prenota
  await pg.setViewport({ width: 360, height: 780, deviceScaleFactor: 2 });
  await pg.goto(U, { waitUntil: 'networkidle0' });
  const ov360 = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(ov360, false, 'Zero overflow 360px su index');

  assert.equal(pageErrors.length, 0, 'Zero errori JS: ' + pageErrors.join('; '));
  console.log('ALL E2E TRACKING & UTM CHECKS PASSED ✓');
  console.log('DEBUG_LOGS_SAMPLE:', debugLogs.slice(0, 2));
} finally {
  await browser.close();
  srv.kill();
}
