import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';

const out = '/tmp/lfd-shots';
await mkdir(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});

async function shot(page, name) {
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false });
}

async function acceptCookies(page) {
  await page.evaluate(() => {
    document.querySelector('[data-consent="reject"]')?.click();
  });
  await new Promise((r) => setTimeout(r, 250));
}

const mobile = await browser.newPage();
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await mobile.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0' });
await acceptCookies(mobile);
await shot(mobile, 'landing-mobile-hero');
await mobile.evaluate(() => window.scrollTo(0, 980));
await new Promise((r) => setTimeout(r, 500));
await shot(mobile, 'landing-mobile-mid');
await mobile.evaluate(() => document.querySelector('#prezzi')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 500));
await shot(mobile, 'landing-mobile-prezzi');

const desktop = await browser.newPage();
await desktop.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await desktop.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0' });
await acceptCookies(desktop);
await shot(desktop, 'landing-desktop-hero');
await desktop.evaluate(() => document.querySelector('#come-funziona')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 300));
await shot(desktop, 'landing-desktop-steps');
await desktop.evaluate(() => document.querySelector('#prezzi')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 300));
await shot(desktop, 'landing-desktop-prezzi');
await desktop.evaluate(() => document.querySelector('#aziende')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 300));
await shot(desktop, 'landing-desktop-aziende');
await desktop.evaluate(() => document.querySelector('#eventi')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 300));
await shot(desktop, 'landing-desktop-eventi');

const book = await browser.newPage();
await book.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await book.goto('http://127.0.0.1:4173/prenota.html', { waitUntil: 'networkidle0' });
await acceptCookies(book);
await shot(book, 'booking-mobile-step1');

await book.click('[data-audience="evento"]');
await shot(book, 'booking-mobile-step1-evento');
await book.click('#btn-next');
await new Promise((r) => setTimeout(r, 250));
await shot(book, 'booking-mobile-step2');

const days = await book.$$('.cal-day:not(.is-disabled)');
if (days[2]) await days[2].click();
const days2 = await book.$$('.cal-day:not(.is-disabled)');
if (days2[4]) await days2[4].click();
await new Promise((r) => setTimeout(r, 200));
await shot(book, 'booking-mobile-step2-dates');

await book.click('#btn-next');
await new Promise((r) => setTimeout(r, 250));
await shot(book, 'booking-mobile-step3');

await book.click('#btn-next');
await new Promise((r) => setTimeout(r, 250));
await book.type('#first-name', 'Giulia');
await book.type('#last-name', 'Bianchi');
await book.type('#email', 'giulia@example.com');
await book.type('#phone', '3331234567');
await book.type('#address', 'Via Roma 10');
await book.type('#cap', '20121');
await book.type('#city', 'Milano');
await book.type('#province', 'MI');
await shot(book, 'booking-mobile-step4');

await book.click('#btn-next');
await new Promise((r) => setTimeout(r, 250));
await shot(book, 'booking-mobile-step5');
await book.click('#terms');
await book.click('#btn-next');
await new Promise((r) => setTimeout(r, 700));
await shot(book, 'booking-mobile-step6');

const errors = [];
book.on('pageerror', (err) => errors.push(String(err)));
console.log(JSON.stringify({ errors, out }, null, 2));
await browser.close();
