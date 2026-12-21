import test from 'node:test';
import assert from 'node:assert/strict';
import { apontaParaProprioLink } from '../src/lib/destino-proprio.js';

const LINK = 'https://jundiai.bmw.euromotors.com.br/qr-m235';

test('detecta o próprio link, com ou sem barra final, query e hash', () => {
  for (const d of [LINK, LINK + '/', LINK + '?a=1', LINK + '#x', LINK + '/?a=1#x',
    'https://JUNDIAI.bmw.euromotors.com.br/qr-m235', '  ' + LINK + '  '])
    assert.equal(apontaParaProprioLink(d, LINK), true, d);
});

test('não confunde páginas diferentes', () => {
  for (const d of ['https://jundiai.bmw.euromotors.com.br/qr-m235-b',
    'https://jundiai.bmw.euromotors.com.br/qr-m235/extra',
    'https://jundiai.bmw.euromotors.com.br/',
    'https://outro.com.br/qr-m235',
    'https://jundiai.bmw.euromotors.com.br/carros/m235'])
    assert.equal(apontaParaProprioLink(d, LINK), false, d);
});

test('entrada inválida ou sem link permanente devolve false', () => {
  assert.equal(apontaParaProprioLink('não é url', LINK), false);
  assert.equal(apontaParaProprioLink(LINK, null), false);
});
