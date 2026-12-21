import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote, rentalDays } from '../src/js/pricing.js';

test('weekend privato 3 giorni', () => {
  const quote = calculateQuote({
    audience: 'privato',
    startDate: '2026-06-12',
    endDate: '2026-06-14',
    pairs: 1,
    model: 'gen2',
    addons: {},
  });
  assert.equal(rentalDays('2026-06-12', '2026-06-14'), 3);
  assert.equal(quote.total, 35);
  assert.equal(quote.deposit, 150);
});

test('settimana piu giorni extra', () => {
  const quote = calculateQuote({
    audience: 'privato',
    startDate: '2026-06-01',
    endDate: '2026-06-09',
    pairs: 1,
    model: 'gen2',
    addons: {},
  });
  assert.equal(quote.days, 9);
  assert.equal(quote.total, 59 + 24);
});

test('wedding kit', () => {
  const quote = calculateQuote({
    audience: 'evento',
    eventKind: 'matrimonio',
    startDate: '2026-07-10',
    endDate: '2026-07-12',
    pairs: 3,
    model: 'gen2',
    addons: {},
  });
  assert.equal(quote.kit, 'Wedding Kit');
  assert.equal(quote.total, 129);
});

test('protezione e gen3', () => {
  const quote = calculateQuote({
    audience: 'privato',
    startDate: '2026-06-12',
    endDate: '2026-06-13',
    pairs: 1,
    model: 'gen3',
    addons: { protection: true },
  });
  assert.equal(quote.total, 35 + 12 + 9);
});
