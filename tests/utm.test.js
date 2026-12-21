import test from 'node:test';
import assert from 'node:assert/strict';
import { appendUtmToUrl, captureUtm, getUtm } from '../src/js/utm.js';
import { resolvePlanValue } from '../src/js/pricing.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('captureUtm salva i 5 parametri e non sovrascrive con valori vuoti', () => {
  const st = makeStorage();
  const first = captureUtm(
    '?utm_source=meta&utm_medium=paid_social&utm_campaign=lfd_roma_test_v1&utm_content=adset1__ad1&utm_term=feed',
    st,
  );
  assert.equal(first.utm_source, 'meta');
  assert.equal(first.utm_medium, 'paid_social');
  assert.equal(first.utm_campaign, 'lfd_roma_test_v1');
  assert.equal(first.utm_content, 'adset1__ad1');
  assert.equal(first.utm_term, 'feed');

  // Subsequent navigation without UTMs or with empty values must keep stored UTMs
  const second = captureUtm('?utm_source=&model=wayfarer-gen2', st);
  assert.deepEqual(second, first);
  assert.deepEqual(getUtm(st), first);
});

test('appendUtmToUrl preserva ?model= e ?v= sui link verso prenota.html', () => {
  const utm = {
    utm_source: 'meta',
    utm_medium: 'paid_social',
    utm_campaign: 'lfd_roma_test_v1',
    utm_content: 'adset1__ad1',
    utm_term: 'feed',
  };
  const out = appendUtmToUrl('./prenota.html?model=wayfarer-gen2&v=b', utm, 'https://luca-tamborino-frisari.github.io/lensforaday/');
  assert.ok(out.startsWith('./prenota.html?'));
  const p = new URLSearchParams(out.split('?')[1]);
  assert.equal(p.get('model'), 'wayfarer-gen2');
  assert.equal(p.get('v'), 'b');
  assert.equal(p.get('utm_source'), 'meta');
  assert.equal(p.get('utm_campaign'), 'lfd_roma_test_v1');
  assert.equal(p.get('utm_term'), 'feed');
});

test('resolvePlanValue restituisce il piano atteso (35, 59, 79, 129, 249)', () => {
  assert.equal(resolvePlanValue({ audience: 'privato' }, { days: 3 }), 35);
  assert.equal(resolvePlanValue({ audience: 'privato' }, { days: 7 }), 59);
  assert.equal(resolvePlanValue({ audience: 'evento', eventKind: 'festa' }, { days: 3 }), 79);
  assert.equal(resolvePlanValue({ audience: 'evento', eventKind: 'matrimonio' }, { days: 3 }), 129);
  assert.equal(resolvePlanValue({ audience: 'azienda' }, { days: 3 }), 249);
});
