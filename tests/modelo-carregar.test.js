import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarArte, carregarLetras } from '../src/modelo/carregar.js';
import { clienteFalso } from './apoio/cliente-falso.js';
import { ARTE, LETRAS, rede, servirModelo } from './apoio/modelo.js';

const chaves = await servirModelo();

test('sem internet avisa e, quando ela volta, funciona', async () => {
  rede.fora = true;
  await assert.rejects(carregarArte(), /fetch/);
  await assert.rejects(carregarLetras(clienteFalso([], chaves)), /fetch/);
  rede.fora = false;
  assert.deepEqual(Buffer.from(await carregarArte()), Buffer.from(ARTE));
});

test('quem não tem a chave não abre as letras', async () => {
  await assert.rejects(carregarLetras(clienteFalso([], {})));
  await assert.rejects(carregarLetras(clienteFalso([], { letras: '00'.repeat(32) })));
});

test('com a chave do Supabase, abre as letras, e busca uma vez só', async () => {
  const c = clienteFalso([], chaves);
  assert.deepEqual(await carregarLetras(c), LETRAS);
  c.erro = { message: 'não era para buscar de novo' };
  assert.deepEqual(await carregarLetras(c), LETRAS);
});
