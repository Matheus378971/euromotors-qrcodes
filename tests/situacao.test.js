import test from 'node:test';
import assert from 'node:assert/strict';
import { noAr, campanhaExiste, paginaAntiga } from '../src/lib/situacao.js';

const A = 'https://a.com/nova';
const casos = [
  // o que está publicado, no ar?, campanha existe?, página antiga que o QR ainda abre
  ['campanha ainda não criada', null, false, false, null],
  ['campanha sem os códigos', '', false, true, null],
  ['códigos abrem a página antiga', 'https://a.com/velha', false, true, 'https://a.com/velha'],
  ['códigos abrem a página certa', A, true, true, null],
];
for (const [nome, destino_publicado, ar, existe, antiga] of casos) {
  test(nome, () => {
    const a = { destino: A, destino_publicado };
    assert.deepEqual([noAr(a), campanhaExiste(a), paginaAntiga(a)], [ar, existe, antiga]);
  });
}
