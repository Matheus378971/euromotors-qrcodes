import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRedirect, DestinoInvalidoError } from '../src/lib/redirect.js';

test('escapa & e gera header/body', () => {
  const { header, body } = buildRedirect('https://a.com/p?x=1&y=2');
  assert.ok(header.endsWith('<meta http-equiv="refresh" content="0;url=https://a.com/p?x=1&amp;y=2">'));
  assert.match(body, /<a href="https:\/\/a\.com\/p\?x=1&amp;y=2">/);
  assert.match(body, /Clique aqui/);
});
// Roda o script da linha com um navegador de mentira e devolve o que ele fez.
function rodarScript(destino) {
  const js = buildRedirect(destino).header.match(/^<script>(.*)<\/script><meta /)[1];
  const estilo = {}; const idas = []; const timers = [];
  new Function('document', 'location', 'setTimeout', js)(
    { documentElement: { style: estilo } }, { replace: (u) => idas.push(u) }, (f) => timers.push(f));
  return { estilo, idas, timers };
}
test('script redireciona na hora, com & sem escape, e esconde a campanha', () => {
  const { estilo, idas, timers } = rodarScript("https://a.com/p?x=1&y='2'\\3");
  assert.deepEqual(idas, [new URL("https://a.com/p?x=1&y='2'\\3").href]);
  assert.equal(estilo.visibility, 'hidden');
  timers[0](); // se o destino não abrir, a página e o link de contingência voltam a aparecer
  assert.equal(estilo.visibility, '');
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
