import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { UNIDADES } from '../src/config.js';
import { prepararInstalacao } from '../src/instalar.js';

const raiz = new URL('../', import.meta.url);
const html = fs.readFileSync(new URL('index.html', raiz), 'utf8');

test('manifesto: index aponta para ele, abre na raiz do painel e os ícones têm o tamanho declarado', () => {
  const href = html.match(/<link rel="manifest" href="([^"]+)"/)[1];
  const url = new URL(href, raiz);
  const m = JSON.parse(fs.readFileSync(url, 'utf8'));
  assert.equal(new URL(m.start_url, url).href, raiz.href);
  assert.equal(new URL(m.scope, url).href, raiz.href);
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) {
    const png = fs.readFileSync(new URL(i.src, url));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, i.sizes);
  }
  assert.ok(m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512'));
});

test('botão de instalar só aparece com o convite do navegador e o usa uma vez', async () => {
  const janela = new EventTarget();
  const botao = Object.assign(new EventTarget(), { hidden: true });
  prepararInstalacao(botao, janela);
  let vezes = 0;
  const convite = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { vezes++; } });
  janela.dispatchEvent(convite);
  assert.equal(botao.hidden, false);
  botao.dispatchEvent(new Event('click'));
  botao.dispatchEvent(new Event('click'));
  assert.equal(vezes, 1);
  assert.equal(botao.hidden, true);
});

test('UNIDADES tem São José do Rio Preto', () => {
  assert.equal(UNIDADES.riopreto.dominio, 'sjrp.bmw.euromotors.com.br');
});

test('cabeçalho não repete o "Novo adesivo" da lista', () => {
  assert.doesNotMatch(html, /Novo adesivo/);
});
