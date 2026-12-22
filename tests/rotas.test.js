import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretar } from '../src/rotas.js';

test('cada endereço abre a sua tela', () => {
  assert.deepEqual(interpretar(''), { tela: 'lista' });
  assert.deepEqual(interpretar('#/'), { tela: 'lista' });
  assert.deepEqual(interpretar('#/login'), { tela: 'login' });
  assert.deepEqual(interpretar('#/novo'), { tela: 'novo' });
  assert.deepEqual(interpretar('#/adesivo/a%20b'), { tela: 'adesivo', id: 'a b' });
  for (const tela of ['publicar', 'refazer', 'testar', 'trocar'])
    assert.deepEqual(interpretar(`#/adesivo/a1/${tela}`), { tela, id: 'a1' });
});
test('endereço desconhecido não abre nada', () => {
  for (const h of ['#/outra', '#/adesivo/', '#/adesivo/a1/apagar', '#/adesivo/%E0%A4%A']) assert.equal(interpretar(h), null, h);
});
