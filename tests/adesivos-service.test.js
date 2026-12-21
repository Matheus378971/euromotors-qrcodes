import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  criarAdesivo, listarAdesivos, alterarDestino, definirAtivo,
  SlugDuplicadoError, SlugInvalidoError,
} from '../src/service/adesivos.js';
import { DestinoInvalidoError } from '../src/lib/redirect.js';
import { DestinoApontaParaSiMesmoError } from '../src/lib/destino-proprio.js';

// Cliente falso: registra as chamadas encadeadas e resolve com `resultado`.
function fakeClient(resultado = { data: null, error: null }) {
  const calls = [];
  const builder = new Proxy({}, {
    get(_, nome) {
      if (nome === 'then') return (ok) => ok(resultado);
      return (...args) => { calls.push([nome, ...args]); return builder; };
    },
  });
  return { calls, from: (t) => { calls.push(['from', t]); return builder; } };
}

const ok = { unidade: 'jundiai', modelo: 'M235', slug: 'qr-m235', destino: 'https://a.com/x' };

test('criarAdesivo rejeita destino inválido sem chamar o cliente', async () => {
  const c = fakeClient();
  await assert.rejects(() => criarAdesivo(c, { ...ok, destino: 'javascript:alert(1)' }), DestinoInvalidoError);
  assert.equal(c.calls.length, 0);
});

test('criarAdesivo rejeita slug inválido sem chamar o cliente', async () => {
  for (const slug of ['', 'qr-', 'QR-M235', 'qr m235', '-a', 'a--b', 'a-']) {
    const c = fakeClient();
    await assert.rejects(() => criarAdesivo(c, { ...ok, slug }), SlugInvalidoError, slug);
    assert.equal(c.calls.length, 0);
  }
});

test('criarAdesivo insere os campos e devolve a linha', async () => {
  const linha = { id: '1', ...ok, ativo: true };
  const c = fakeClient({ data: linha, error: null });
  const r = await criarAdesivo(c, ok);
  assert.deepEqual(r, linha);
  assert.deepEqual(c.calls[0], ['from', 'adesivos']);
  assert.deepEqual(c.calls[1], ['insert', ok]);
});

test('violação de unicidade (23505) vira SlugDuplicadoError', async () => {
  const c = fakeClient({ data: null, error: { code: '23505', message: 'duplicate key' } });
  await assert.rejects(() => criarAdesivo(c, ok), (e) => {
    assert.ok(e instanceof SlugDuplicadoError);
    assert.equal(e.message, 'Já existe um adesivo com esse link nesta unidade');
    return true;
  });
});

test('outro erro do Supabase é relançado com a mensagem original', async () => {
  const c = fakeClient({ data: null, error: { code: '42501', message: 'permission denied' } });
  await assert.rejects(() => criarAdesivo(c, ok), (e) => {
    assert.ok(!(e instanceof SlugDuplicadoError));
    assert.equal(e.message, 'permission denied');
    return true;
  });
});

test('alterarDestino valida o destino antes de enviar', async () => {
  const c = fakeClient();
  await assert.rejects(() => alterarDestino(c, 'abc', 'http://inseguro.com'), DestinoInvalidoError);
  assert.equal(c.calls.length, 0);
});

test('alterarDestino atualiza só o destino do id informado', async () => {
  const c = fakeClient({ data: { id: 'abc' }, error: null });
  await alterarDestino(c, 'abc', 'https://novo.com/p');
  assert.deepEqual(c.calls.find((x) => x[0] === 'update'), ['update', { destino: 'https://novo.com/p' }]);
  assert.deepEqual(c.calls.find((x) => x[0] === 'eq'), ['eq', 'id', 'abc']);
});

test('definirAtivo atualiza só ativo', async () => {
  const c = fakeClient({ data: { id: 'abc' }, error: null });
  await definirAtivo(c, 'abc', false);
  assert.deepEqual(c.calls.find((x) => x[0] === 'update'), ['update', { ativo: false }]);
  assert.deepEqual(c.calls.find((x) => x[0] === 'eq'), ['eq', 'id', 'abc']);
});

test('listarAdesivos ordena por criado_em desc e filtra por modelo ou slug', async () => {
  const c = fakeClient({ data: [{ id: '1' }], error: null });
  const r = await listarAdesivos(c, { busca: 'm235', unidade: 'jundiai' });
  assert.deepEqual(r, [{ id: '1' }]);
  assert.deepEqual(c.calls.find((x) => x[0] === 'order'), ['order', 'criado_em', { ascending: false }]);
  assert.deepEqual(c.calls.find((x) => x[0] === 'or'), ['or', 'modelo.ilike.%m235%,slug.ilike.%m235%']);
  assert.deepEqual(c.calls.find((x) => x[0] === 'eq'), ['eq', 'unidade', 'jundiai']);
});

test('listarAdesivos remove %, vírgula e parênteses da busca; sem filtros não chama or/eq', async () => {
  const c = fakeClient({ data: [], error: null });
  await listarAdesivos(c, { busca: 'a%,(b)' });
  assert.deepEqual(c.calls.find((x) => x[0] === 'or'), ['or', 'modelo.ilike.%ab%,slug.ilike.%ab%']);
  const d = fakeClient({ data: [], error: null });
  await listarAdesivos(d);
  assert.ok(!d.calls.some((x) => x[0] === 'or' || x[0] === 'eq'));
});

test('index.html referencia app.js e styles.css por caminho relativo', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /src=["']\.\/src\/app\.js["']/);
  assert.match(html, /href=["']\.\/src\/styles\.css["']/);
});

test('criarAdesivo rejeita destino igual ao próprio link permanente', async () => {
  const c = fakeClient();
  for (const d of ['https://jundiai.bmw.euromotors.com.br/qr-m235', 'https://jundiai.bmw.euromotors.com.br/qr-m235/?x=1'])
    await assert.rejects(() => criarAdesivo(c, { ...ok, destino: d }), DestinoApontaParaSiMesmoError);
  assert.equal(c.calls.length, 0);
});

test('alterarDestino rejeita destino igual ao link permanente informado', async () => {
  const c = fakeClient();
  await assert.rejects(() => alterarDestino(c, 'abc', 'https://jundiai.bmw.euromotors.com.br/qr-m235/',
    'https://jundiai.bmw.euromotors.com.br/qr-m235'), DestinoApontaParaSiMesmoError);
  assert.equal(c.calls.length, 0);
});
