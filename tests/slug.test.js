import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, suggestSlug } from '../src/lib/slug.js';

test('suggestSlug', () => {
  assert.equal(suggestSlug('M235'), 'qr-m235');
  assert.equal(suggestSlug('X5 M Competição'), 'qr-x5-m-competicao');
});
test('slugify', () => {
  assert.equal(slugify('  Gran   Coupé! '), 'gran-coupe');
  assert.equal(slugify('a--b__c'), 'a-b-c');
});
