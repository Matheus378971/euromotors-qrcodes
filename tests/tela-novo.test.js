import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from './apoio/tela.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';
import { renderNovo } from '../src/views/novo.js';
import { montarGuia } from '../src/guia.js';

const URL_QR = '#url';
const preencher = async (t, { modelo = 'BMW X1', destino = 'https://site.com.br/x1' } = {}) => {
  await t.digitar('#modelo', modelo);
  await t.digitar('#destino', destino);
};

test('campo da URL fica aberto e acompanha o modelo até a pessoa personalizar', async () => {
  const t = await abrir(renderNovo, clienteFalso());
  assert.match(t.texto(t.um(URL_QR).closest('.campo')), /URL do QR code.*jundiai\.bmw\.euromotors\.com\.br\//);
  await t.digitar('#modelo', 'BMW X1');
  assert.equal(t.um(URL_QR).value, 'qr-bmw-x1');
  await t.digitar(URL_QR, 'Oferta X1');
  assert.equal(t.um(URL_QR).value, 'oferta-x1');
  await t.digitar('#modelo', 'BMW X1 2027');
  assert.equal(t.um(URL_QR).value, 'oferta-x1');
  assert.match(t.texto('.preto'), /\/oferta-x1/);
});

test('apagar a URL personalizada volta a seguir o modelo', async () => {
  const t = await abrir(renderNovo, clienteFalso());
  await t.digitar('#modelo', 'BMW X1');
  await t.digitar(URL_QR, '');
  await t.sair(URL_QR);
  assert.equal(t.um(URL_QR).value, 'qr-bmw-x1');
});

test('trocar a unidade troca o endereço do QR', async () => {
  const t = await abrir(renderNovo, clienteFalso());
  await t.digitar('#modelo', 'BMW X1');
  const rio = t.um('[name=unidade][value=riopreto]');
  rio.checked = true;
  await t.sair('[name=unidade][value=riopreto]');
  assert.match(t.texto('.preto'), /sjrp\.bmw\.euromotors\.com\.br\s?\/qr-bmw-x1/);
});

test('criar grava a URL personalizada e segue para publicar', async () => {
  const c = clienteFalso();
  const t = await abrir(renderNovo, c);
  await preencher(t);
  await t.digitar(URL_QR, 'oferta-x1-');
  await t.enviar();
  assert.deepEqual([c.banco[0].modelo, c.banco[0].slug, c.banco[0].destino, c.banco[0].unidade],
    ['BMW X1', 'oferta-x1', 'https://site.com.br/x1', 'jundiai']);
  assert.equal(location.hash, `#/adesivo/${c.banco[0].id}/publicar`);
  assert.equal(t.um('[type=submit]').disabled, true, 'clique duplo não cria outro enquanto a próxima tela abre');
});

test('cada erro aparece no próprio campo e nada é gravado', async () => {
  const c = clienteFalso([linha({ id: 'a', slug: 'qr-bmw-x5' })]);
  const t = await abrir(renderNovo, c);
  const erro = (s) => t.texto(t.um(s).closest('.campo').querySelector('[role=alert]'));
  await t.enviar();
  assert.match(erro('#modelo'), /modelo do carro/);
  assert.match(erro('#destino'), /https:\/\//);
  await preencher(t, { modelo: 'BMW X5', destino: 'www.site.com' });
  await t.enviar();
  assert.match(erro('#destino'), /https:\/\//);
  await t.digitar('#destino', 'https://jundiai.bmw.euromotors.com.br/qr-bmw-x5');
  await t.enviar();
  assert.match(erro('#destino'), /link do próprio QR/);
  await t.digitar('#destino', 'https://site.com.br/x5');
  await t.enviar();
  assert.match(erro(URL_QR), /Já existe um adesivo com esse link/);
  assert.equal(c.banco.length, 1);
  assert.equal(location.hash, '');
  assert.equal(t.um('[type=submit]').disabled, false);
});

test('criar de novo um adesivo apagado recomeça o passo a passo, mesmo que ele tenha ficado pela metade', async () => {
  const apagado = linha({ id: 'x1', modelo: 'BMW X1', slug: 'qr-bmw-x1', destino: 'https://site.com.br/x1', ativo: false });
  const t = await abrir(renderNovo, clienteFalso([apagado]));
  const guia = () => montarGuia(apagado, 'criar', [{ texto: 'x', copia: { valor: 'x', visivel: document.body, oque: 'x' } }], document.createElement('a'))[0];
  await t.clicar(guia().querySelector('button'));
  assert.equal(guia().querySelector('li').className, 'feito');
  await preencher(t);
  await t.enviar();
  assert.equal(location.hash, '#/adesivo/x1/publicar');
  assert.equal(guia().querySelector('li').className, 'agora');
});
