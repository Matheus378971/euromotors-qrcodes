import test from 'node:test';
import assert from 'node:assert/strict';
import { erroPagina, linkCurto, partesDoLink } from '../src/lib/pagina.js';

const QR = 'https://jundiai.bmw.euromotors.com.br/qr-bmw-x1';

test('aceita a página do carro e recusa o que não é um endereço completo', () => {
  assert.equal(erroPagina(' https://site.com.br/x1?a=1 ', QR), '');
  for (const v of ['', 'site.com.br', 'http://site.com.br/x1', 'https://bmw', 'https://site.com.br/"x"', null])
    assert.match(erroPagina(v, QR), /começando com https:\/\//, String(v));
});
test('recusa o link do próprio QR, com ou sem barra no fim', () => {
  assert.match(erroPagina(`${QR}/`, QR), /link do próprio QR/);
  assert.equal(erroPagina(QR, ''), '');
});
test('separa o site do resto do endereço', () => {
  assert.deepEqual(partesDoLink('https://site.com.br/novos/x1?a=1#b'), ['site.com.br', '/novos/x1?a=1#b']);
  assert.deepEqual(partesDoLink('https://site.com.br'), ['site.com.br', '/']);
});
test('na lista, o site só aparece quando não é o da unidade', () => {
  assert.equal(linkCurto('https://site.com.br/x1', 'site.com.br'), '/x1');
  assert.equal(linkCurto('https://outro.com.br/x1', 'site.com.br'), 'outro.com.br/x1');
});
