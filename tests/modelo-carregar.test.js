import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarArte, carregarLetras } from '../src/modelo/carregar.js';
import { clienteFalso } from './apoio/cliente-falso.js';
import { ARTE, LETRAS, rede } from './apoio/modelo.js';

test('sem internet avisa e, quando ela volta, funciona', async () => {
  rede.fora = true;
  await assert.rejects(carregarArte(), /fetch/);
  rede.fora = false;
  assert.deepEqual(Buffer.from(await carregarArte()), Buffer.from(ARTE));
});

test('sem as letras no Supabase, avisa', async () => {
  await assert.rejects(carregarLetras(clienteFalso([], {})));
});

test('as letras vêm do Supabase, e são buscadas uma vez só', async () => {
  const c = clienteFalso([], { adesivo: LETRAS });
  assert.deepEqual(await carregarLetras(c), LETRAS);
  c.erro = { message: 'não era para buscar de novo' };
  assert.deepEqual(await carregarLetras(c), LETRAS);
});
