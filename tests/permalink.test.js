import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPermalink } from '../src/lib/permalink.js';
import { UNIDADES } from '../src/config.js';

test('buildPermalink', () => {
  assert.equal(buildPermalink('jundiai.bmw.euromotors.com.br', 'qr-m235'),
    'https://jundiai.bmw.euromotors.com.br/qr-m235');
});
test('UNIDADES tem jundiai', () => {
  assert.equal(UNIDADES.jundiai.dominio, 'jundiai.bmw.euromotors.com.br');
});
