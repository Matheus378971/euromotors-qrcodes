import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from './apoio/tela.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';
import { renderTestar } from '../src/views/testar.js';
import { renderPublicar } from '../src/views/publicar.js';

const IX3 = linha({ id: 'ix3', modelo: 'BMW iX3', slug: 'qr-bmw-ix3', destino: 'https://site.com.br/ix3' });

test('abriu certo: marca a página publicada, avisa e abre a página do adesivo', async () => {
  const c = clienteFalso([IX3]);
  const t = await abrir(renderTestar, c, { id: 'ix3' });
  await t.clicar(t.achar('button', 'Abriu certo'));
  assert.equal(c.banco[0].destino_publicado, 'https://site.com.br/ix3');
  assert.equal(location.hash, '#/adesivo/ix3');
  assert.match(t.texto('.recado'), /BMW iX3 está no ar/);
});

test('no celular, abrir o link do QR vem antes de responder', async () => {
  const t = await abrir(renderTestar, clienteFalso([IX3]), { id: 'ix3' });
  const link = t.achar('a', 'Abrir link do QR');
  assert.equal(link.getAttribute('href'), 'https://jundiai.bmw.euromotors.com.br/qr-bmw-ix3');
  assert.ok(!link.classList.contains('vazio') && !t.achar('button', 'Sim').classList.contains('cheio'));
  await t.clicar(link);
  assert.ok(link.classList.contains('vazio') && t.achar('button', 'Sim').classList.contains('cheio'));
});

test('não abriu: diz o que conferir e não marca nada', async () => {
  const c = clienteFalso([IX3]);
  const t = await abrir(renderTestar, c, { id: 'ix3' });
  assert.equal(t.um('.confira').hidden, true);
  await t.clicar(t.achar('button', 'Não abriu'));
  assert.equal(t.um('.confira').hidden, false);
  assert.match(t.texto('.confira'), /criada em Jundiaí e está ativa.*qr-bmw-ix3, e nenhuma outra campanha usa a mesma.*Header tags/);
  assert.equal(c.banco[0].destino_publicado, null);
});

test('voltar para copiar de novo leva a refazer, porque a campanha já foi criada', async () => {
  const t = await abrir(renderTestar, clienteFalso([IX3]), { id: 'ix3' });
  assert.equal(t.achar('.confira a', 'Voltar e copiar de novo').getAttribute('href'), '#/adesivo/ix3/refazer');
});

test('trocou a página e não abriu: voltar recomeça os passos, em vez de mostrar tudo feito', async () => {
  const o = { client: clienteFalso([{ ...IX3, destino_publicado: 'https://site.com.br/antiga' }]), id: 'ix3', ativo: () => true };
  const t = await abrir(renderPublicar, o.client, o);
  for (const b of t.todos('.guia button')) await t.clicar(b);
  assert.equal(t.todos('.guia .feito').length, 3);
  await renderTestar(t.um('main'), o);
  await t.clicar(t.achar('.confira a', 'Voltar e copiar de novo'));
  await renderPublicar(t.um('main'), { ...o, refazer: true });
  assert.equal(t.todos('.guia .feito').length, 0);
});

test('página trocada: pede a página nova e, se abrir certo, avisa que o adesivo continua o mesmo', async () => {
  const c = clienteFalso([{ ...IX3, destino_publicado: 'https://site.com.br/antiga' }]);
  const t = await abrir(renderTestar, c, { id: 'ix3' });
  assert.match(t.texto(), /Tem que abrir a página nova/);
  await t.clicar(t.achar('button', 'Sim'));
  assert.equal(c.banco[0].destino_publicado, 'https://site.com.br/ix3');
  assert.match(t.texto('.recado'), /O adesivo continua o mesmo/);
});

test('sem internet na confirmação: avisa, não troca de tela e deixa tentar de novo', async () => {
  const c = clienteFalso([IX3]);
  const t = await abrir(renderTestar, c, { id: 'ix3' });
  c.erro = { message: 'TypeError: Failed to fetch' };
  await t.clicar(t.achar('button', 'Abriu certo'));
  assert.match(t.texto('[role=alert]'), /Confira a internet/);
  assert.equal(location.hash, '');
  assert.equal(t.achar('button', 'Abriu certo').disabled, false);
});
