import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRedirect, DestinoInvalidoError } from '../src/lib/redirect.js';

test('escapa & e gera header/body', () => {
  const { header, body } = buildRedirect('https://a.com/p?x=1&y=2');
  assert.equal(header, '<meta http-equiv="refresh" content="0;url=https://a.com/p?x=1&amp;y=2">');
  assert.match(body, /<a href="https:\/\/a\.com\/p\?x=1&amp;y=2">/);
  assert.match(body, /Clique aqui/);
});
test('rejeita não-https e injeção', () => {
  assert.throws(() => buildRedirect('javascript:alert(1)'), DestinoInvalidoError);
  assert.throws(() => buildRedirect('http://a.com'), DestinoInvalidoError);
  assert.throws(() => buildRedirect('https://a.com/"><script>'), DestinoInvalidoError);
  assert.throws(() => buildRedirect('https://a.com/<b>'), DestinoInvalidoError);
  assert.throws(() => buildRedirect('não é url'), DestinoInvalidoError);
  assert.throws(() => buildRedirect(''), DestinoInvalidoError);
});
test('preserva acentos e espaços como a URL normalizada', () => {
  const { header } = buildRedirect('https://a.com/ação x');
  assert.ok(!header.includes(' x'));
  assert.ok(header.includes('https://a.com/'));
});
