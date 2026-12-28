// Letras de mentira (cada uma é um retângulo) no lugar da fonte de verdade, que não fica no repositório,
// e a arte do modelo servida como o site serve.
import { readFileSync } from 'node:fs';

const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéçã0123456789-./';
export const LETRAS = {
  letras: { ' ': [250, ''], ...Object.fromEntries([...alfabeto].map((c) => [c, [600, 'M50 0L550 0L550 700L50 700Z']])) },
  pares: { AV: -100 },
};
export const ARTE = new Uint8Array(readFileSync(new URL('../../src/modelo/arte.jpg', import.meta.url)));

// Troca o fetch: devolve a arte de verdade. `rede.fora = true` simula a internet caída.
export const rede = { fora: false };
globalThis.fetch = async (url) => {
  if (rede.fora) throw new TypeError('Failed to fetch');
  return String(url).endsWith('/arte.jpg') ? new Response(ARTE) : new Response('', { status: 404 });
};
