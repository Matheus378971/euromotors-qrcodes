import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, suggestSlug, slugDigitado } from '../src/lib/slug.js';

test('suggestSlug', () => {
  assert.equal(suggestSlug('M235'), 'qr-m235');
  assert.equal(suggestSlug('X5 M Competição'), 'qr-x5-m-competicao');
});
test('sem modelo não há sugestão', () => {
  assert.equal(suggestSlug('  '), '');
});
test('slugify', () => {
  assert.equal(slugify('  Gran   Coupé! '), 'gran-coupe');
  assert.equal(slugify('a--b__c'), 'a-b-c');
});
test('slugDigitado arruma enquanto a pessoa digita, sem comer o hífen do fim', () => {
  assert.equal(slugDigitado('Oferta X1'), 'oferta-x1');
  assert.equal(slugDigitado('oferta-'), 'oferta-');
  assert.equal(slugDigitado('oferta '), 'oferta-');
  assert.equal(slugDigitado('-ação/'), 'acao-');
});
