import test from 'node:test';
import assert from 'node:assert/strict';
import {
  criarAdesivo, listarAdesivos, obterAdesivo, alterarDestino, marcarNoAr, apagarAdesivo, desfazerApagar,
  SlugDuplicadoError, SlugInvalidoError, AdesivoNaoEncontradoError,
} from '../src/service/adesivos.js';
import { DestinoInvalidoError } from '../src/lib/redirect.js';
import { DestinoApontaParaSiMesmoError } from '../src/lib/destino-proprio.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';

const novo = { unidade: 'jundiai', modelo: 'M235', slug: 'qr-m235', destino: 'https://a.com/x' };
const VELHA = 'https://a.com/velha';

test('criarAdesivo grava os campos e o adesivo nasce faltando publicar', async () => {
  const c = clienteFalso();
  const a = await criarAdesivo(c, novo);
  assert.equal(c.banco.length, 1);
  assert.deepEqual({ unidade: a.unidade, modelo: a.modelo, slug: a.slug, destino: a.destino }, novo);
  assert.equal(a.destino_publicado, null);
});

test('criarAdesivo recusa página inválida, link inválido e o próprio link, sem gravar nada', async () => {
  const c = clienteFalso();
  await assert.rejects(criarAdesivo(c, { ...novo, destino: 'javascript:alert(1)' }), DestinoInvalidoError);
  for (const slug of ['', 'qr-', 'QR-M235', 'qr m235', '-a', 'a--b', 'a-'])
    await assert.rejects(criarAdesivo(c, { ...novo, slug }), SlugInvalidoError, slug);
  for (const destino of ['https://jundiai.bmw.euromotors.com.br/qr-m235', 'https://jundiai.bmw.euromotors.com.br/qr-m235/?x=1'])
    await assert.rejects(criarAdesivo(c, { ...novo, destino }), DestinoApontaParaSiMesmoError);
  assert.equal(c.banco.length, 0);
});

test('criarAdesivo recusa link que já está em uso na unidade, mas aceita na outra', async () => {
  const c = clienteFalso([linha({ id: 'a', ...novo })]);
  await assert.rejects(criarAdesivo(c, { ...novo, modelo: 'Outro' }), SlugDuplicadoError);
  assert.equal(c.banco[0].modelo, 'M235');
  await criarAdesivo(c, { ...novo, unidade: 'riopreto' });
  assert.equal(c.banco.length, 2);
});

test('criar com o link de um adesivo apagado traz o mesmo de volta, com os dados novos', async () => {
  const c = clienteFalso([linha({ id: 'a', ...novo, destino: VELHA, destino_publicado: '', ativo: false })]);
  const a = await criarAdesivo(c, { ...novo, modelo: 'M235i' });
  assert.equal(c.banco.length, 1);
  assert.deepEqual([a.id, a.modelo, a.destino, a.ativo, a.destino_publicado], ['a', 'M235i', novo.destino, true, '']);
});

test('erro desconhecido do banco é relançado com a mensagem original', async () => {
  const c = clienteFalso();
  c.erro = { code: '42501', message: 'permission denied' };
  await assert.rejects(criarAdesivo(c, novo), { message: 'permission denied' });
});

test('listarAdesivos traz do mais novo para o mais antigo e esconde os apagados', async () => {
  const c = clienteFalso([
    linha({ id: 'velho', slug: 'a', criado_em: '2026-01-01T00:00:00Z' }),
    linha({ id: 'apagado', slug: 'b', criado_em: '2026-02-01T00:00:00Z', ativo: false }),
    linha({ id: 'novo', slug: 'c', criado_em: '2026-03-01T00:00:00Z' })]);
  assert.deepEqual((await listarAdesivos(c)).map((a) => a.id), ['novo', 'velho']);
});

test('obterAdesivo avisa em português quando não existe, foi apagado ou o endereço está errado', async () => {
  const c = clienteFalso([linha({ id: 'a' }), linha({ id: 'b', slug: 'b', ativo: false })]);
  assert.equal((await obterAdesivo(c, 'a')).id, 'a');
  await assert.rejects(obterAdesivo(c, 'b'), AdesivoNaoEncontradoError);
  await assert.rejects(obterAdesivo(c, 'zzz'), AdesivoNaoEncontradoError);
  c.erro = { code: '22P02', message: 'invalid input syntax for type uuid' };
  await assert.rejects(obterAdesivo(c, 'não-é-id'), AdesivoNaoEncontradoError);
});

test('alterarDestino muda só a página do adesivo certo e ele volta a faltar publicar', async () => {
  const c = clienteFalso([linha({ id: 'a', destino: VELHA, destino_publicado: VELHA }), linha({ id: 'b', slug: 'b', destino: VELHA })]);
  const a = await alterarDestino(c, 'a', 'https://a.com/nova');
  assert.deepEqual([a.destino, a.destino_publicado], ['https://a.com/nova', VELHA]);
  assert.equal(c.banco[1].destino, VELHA);
});

test('alterarDestino recusa página inválida e o próprio link', async () => {
  const c = clienteFalso([linha({ id: 'a', destino: VELHA })]);
  await assert.rejects(alterarDestino(c, 'a', 'http://inseguro.com'), DestinoInvalidoError);
  await assert.rejects(alterarDestino(c, 'a', 'https://jundiai.bmw.euromotors.com.br/qr-m235/',
    'https://jundiai.bmw.euromotors.com.br/qr-m235'), DestinoApontaParaSiMesmoError);
  assert.equal(c.banco[0].destino, VELHA);
});

test('marcarNoAr registra a página que os códigos abrem agora', async () => {
  const c = clienteFalso([linha({ id: 'a', destino: 'https://a.com/x' })]);
  const a = await marcarNoAr(c, 'a', 'https://a.com/x');
  assert.equal(a.destino_publicado, 'https://a.com/x');
});

test('apagar esconde o adesivo e desfazer devolve do jeito que estava', async () => {
  const c = clienteFalso([linha({ id: 'a', destino: 'https://a.com/x', destino_publicado: 'https://a.com/x' })]);
  const [antes] = await listarAdesivos(c);
  await apagarAdesivo(c, antes);
  assert.deepEqual(await listarAdesivos(c), []);
  assert.equal(c.banco[0].destino_publicado, '', 'os códigos saem da campanha junto');
  await desfazerApagar(c, antes);
  assert.deepEqual(await listarAdesivos(c), [antes]);
});

test('apagar adesivo sem campanha continua sem campanha', async () => {
  const c = clienteFalso([linha({ id: 'a', destino_publicado: null })]);
  await apagarAdesivo(c, c.banco[0]);
  assert.equal(c.banco[0].destino_publicado, null);
});
