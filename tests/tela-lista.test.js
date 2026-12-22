import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir, baixados } from './apoio/tela.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';
import { renderLista } from '../src/views/lista.js';

const X5 = linha({ id: 'x5', unidade: 'riopreto', modelo: 'BMW X5', slug: 'qr-bmw-x5', destino: 'https://sjrp.com/x5', destino_publicado: 'https://sjrp.com/x5', criado_em: '2026-12-01T00:00:00Z' });
const IX3 = linha({ id: 'ix3', modelo: 'BMW iX3', slug: 'qr-bmw-ix3', destino: 'https://jundiai.com/ix3', criado_em: '2026-12-02T00:00:00Z' });
const nomes = (t) => t.todos('.itens .nome a').map((a) => t.texto(a));

test('o que está no ar abre a própria página; o que falta publicar abre o passo a passo', async () => {
  const t = await abrir(renderLista, clienteFalso([X5, IX3]));
  assert.deepEqual(t.todos('.itens .nome a').map((a) => [t.texto(a), a.getAttribute('href')]),
    [['BMW iX3', '#/adesivo/ix3/publicar'], ['BMW X5', '#/adesivo/x5']]);
  assert.equal(t.achar('.itens li', 'BMW X5').querySelector('.acao').getAttribute('href'), '#/adesivo/x5/trocar');
});

test('aviso do topo mostra o que falta publicar e some quando não falta nada', async () => {
  let t = await abrir(renderLista, clienteFalso([X5, IX3]));
  assert.match(t.texto('.falta'), /Falta publicar o BMW iX3.*O QR de Jundiaí só funciona depois disso/);
  assert.equal(t.um('.falta a').getAttribute('href'), '#/adesivo/ix3/publicar');
  t = await abrir(renderLista, clienteFalso([X5]));
  assert.equal(t.um('.falta'), null);
});

test('página trocada e ainda não publicada: avisa que o QR continua na antiga', async () => {
  const t = await abrir(renderLista, clienteFalso([{ ...X5, destino: 'https://sjrp.com/x5-2027' }]));
  assert.match(t.texto('.falta'), /Falta publicar a página nova do BMW X5.*Até lá, o QR continua abrindo a antiga/);
});

test('lixeira avisa para retirar os códigos da campanha daquele QR e cancelar não apaga', async () => {
  const c = clienteFalso([X5, IX3]);
  const t = await abrir(renderLista, c);
  await t.clicar('[aria-label="Apagar BMW X5"]');
  assert.equal(t.um('dialog').open, true);
  assert.match(t.texto('dialog'), /Apagar BMW X5\?.*retire também os códigos de Header tags e Body tags da campanha qr-bmw-x5 no Alpes\.one/);
  assert.equal(t.um('dialog a'), null, 'só Cancelar e Apagar');
  await t.clicar(t.achar('dialog button', 'Cancelar'));
  assert.equal(t.um('dialog'), null);
  assert.equal(c.banco.every((a) => a.ativo), true);
});

test('apagar tira da lista e das contas; desfazer devolve no mesmo lugar', async () => {
  const c = clienteFalso([X5, IX3]);
  const t = await abrir(renderLista, c);
  await t.clicar('[aria-label="Apagar BMW iX3"]');
  await t.clicar(t.achar('dialog button', 'Apagar'));
  assert.deepEqual(nomes(t), ['BMW X5']);
  assert.match(t.texto('.chips'), /Todos \(1\).*Jundiaí \(0\)/);
  assert.equal(t.um('.falta'), null);
  assert.equal(c.banco.find((a) => a.id === 'ix3').ativo, false);
  assert.match(t.texto('.recado'), /BMW iX3 apagado/);
  assert.equal(document.activeElement, t.um('h1'), 'quem usa teclado não fica perdido');
  await t.clicar(t.achar('.recado button', 'Desfazer'));
  assert.deepEqual(nomes(t), ['BMW iX3', 'BMW X5']);
  assert.equal(t.um('.recado'), null);
});

test('clicar duas vezes em Desfazer devolve o adesivo uma vez só', async () => {
  const t = await abrir(renderLista, clienteFalso([X5, IX3]));
  await t.clicar('[aria-label="Apagar BMW X5"]');
  await t.clicar(t.achar('dialog button', 'Apagar'));
  const desfazer = t.achar('.recado button', 'Desfazer');
  await Promise.all([t.clicar(desfazer), t.clicar(desfazer)]);
  assert.deepEqual(nomes(t), ['BMW iX3', 'BMW X5']);
  assert.match(t.texto('.chips'), /Todos \(2\)/);
});

test('se o banco recusar, o adesivo continua na lista e aparece o motivo', async () => {
  const c = clienteFalso([X5]);
  const t = await abrir(renderLista, c);
  await t.clicar('[aria-label="Apagar BMW X5"]');
  c.erro = { message: 'TypeError: Failed to fetch' };
  await t.clicar(t.achar('dialog button', 'Apagar'));
  assert.deepEqual(nomes(t), ['BMW X5']);
  assert.match(t.texto('dialog [role=alert]'), /Confira a internet e tente de novo/);
});

test('filtro por unidade e busca por modelo ou link', async () => {
  const t = await abrir(renderLista, clienteFalso([X5, IX3]));
  await t.clicar(t.achar('.chips button', 'Rio Preto'));
  assert.deepEqual(nomes(t), ['BMW X5']);
  assert.equal(t.achar('.chips button', 'Rio Preto').getAttribute('aria-pressed'), 'true');
  await t.clicar(t.achar('.chips button', 'Todos'));
  await t.digitar('[type=search]', 'IX3');
  assert.deepEqual(nomes(t), ['BMW iX3']);
  await t.digitar('[type=search]', 'qr-bmw-x5');
  assert.deepEqual(nomes(t), ['BMW X5']);
  await t.digitar('[type=search]', 'zzz');
  assert.match(t.texto(), /Nenhum adesivo encontrado/);
});

test('planilha leva todos os adesivos, mesmo com filtro ligado', async () => {
  const t = await abrir(renderLista, clienteFalso([X5, IX3]));
  await t.clicar(t.achar('.chips button', 'Rio Preto'));
  await t.clicar(t.achar('button', 'Baixar planilha'));
  const csv = await baixados[0].text();
  assert.ok(csv.includes('BMW iX3') && csv.includes('BMW X5'));
});

test('sem adesivos, convida a criar; sem conexão, deixa tentar de novo', async () => {
  let t = await abrir(renderLista, clienteFalso([]));
  assert.match(t.texto(), /Nenhum adesivo ainda. Crie o primeiro em Novo\./);
  const c = clienteFalso([X5]);
  c.erro = { message: 'TypeError: Failed to fetch' };
  t = await abrir(renderLista, c);
  assert.match(t.texto('[role=alert]'), /Confira a internet e tente de novo/);
  c.erro = null;
  await t.clicar(t.achar('button', 'Tentar de novo'));
  assert.deepEqual(nomes(t), ['BMW X5']);
});
