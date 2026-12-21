import test from 'node:test';
import assert from 'node:assert/strict';
import { criarGuardaRender } from '../src/lib/guarda-render.js';
import { permalinkSeguro } from '../src/lib/unidade.js';

test('primeiro ativo é verdadeiro logo após iniciar()', () => {
  const g = criarGuardaRender();
  assert.equal(g.iniciar()(), true);
});

test('segundo iniciar() desativa o primeiro', () => {
  const g = criarGuardaRender();
  const a = g.iniciar(); const b = g.iniciar();
  assert.equal(a(), false);
  assert.equal(b(), true);
});

test('três chamadas intercaladas: só a última fica ativa', () => {
  const g = criarGuardaRender();
  const a = g.iniciar(); const b = g.iniciar(); const c = g.iniciar();
  assert.deepEqual([a(), b(), c()], [false, false, true]);
});

test('permalinkSeguro devolve o link ou null para unidade desconhecida', () => {
  const un = { jundiai: { dominio: 'j.exemplo.com' } };
  assert.equal(permalinkSeguro('jundiai', 'qr-a', un), 'https://j.exemplo.com/qr-a');
  assert.equal(permalinkSeguro('riopreto', 'qr-a', un), null);
  assert.equal(permalinkSeguro('toString', 'qr-a', un), null);
});
