import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_MODELS, formatSelectedModel, parseModelParam } from '../src/js/catalog.js';

test('catalogo ha 6 modelli fino a Gen 3 senza Display o Audio', () => {
  assert.equal(CATALOG_MODELS.length, 6);
  for (const m of CATALOG_MODELS) {
    assert.ok(!/display|audio/i.test(m.name));
  }
});

test('parseModelParam riconosce slug completi e generazioni', () => {
  const w2 = parseModelParam('wayfarer-gen2');
  assert.equal(w2.gen, 'gen2');
  assert.equal(w2.frame, 'wayfarer');
  const a3 = parseModelParam('aviator-gen3');
  assert.equal(a3.gen, 'gen3');
  assert.equal(a3.frame, 'aviator');
  const shortG3 = parseModelParam('gen3');
  assert.equal(shortG3.gen, 'gen3');
  assert.equal(shortG3.frame, 'wayfarer');
  assert.equal(parseModelParam('nonexistent'), null);
});

test('formatSelectedModel formatta correttamente modello e montatura', () => {
  assert.equal(formatSelectedModel('gen2', 'skyler'), 'Ray-Ban Meta Skyler (Gen 2)');
  assert.equal(formatSelectedModel('gen3', 'aviator'), 'Ray-Ban Meta Aviator (Gen 3)');
});
