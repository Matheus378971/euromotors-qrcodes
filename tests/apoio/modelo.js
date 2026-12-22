// Letras de mentira (cada uma é um retângulo) no lugar da fonte de verdade, que não fica no repositório,
// e os arquivos do modelo servidos como o site serve.
import { readFileSync } from 'node:fs';

const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéçã0123456789-./';
export const LETRAS = {
  letras: { ' ': [250, ''], ...Object.fromEntries([...alfabeto].map((c) => [c, [600, 'M50 0L550 0L550 700L50 700Z']])) },
  pares: { AV: -100 },
};
export const ARTE = new Uint8Array(readFileSync(new URL('../../src/modelo/arte.jpg', import.meta.url)));

const hex = (b) => Buffer.from(b).toString('hex');
export async function cifrar(dados) {
  const [chave, inicio] = [crypto.getRandomValues(new Uint8Array(32)), crypto.getRandomValues(new Uint8Array(12))];
  const k = await crypto.subtle.importKey('raw', chave, 'AES-GCM', false, ['encrypt']);
  const corpo = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: inicio }, k, new TextEncoder().encode(JSON.stringify(dados)));
  return { chave: hex(chave), arquivo: Buffer.concat([inicio, Buffer.from(corpo)]) };
}

// Troca o fetch: devolve a arte de verdade e as letras de mentira. `rede.fora = true` simula a internet caída.
export const rede = { fora: false };
export async function servirModelo() {
  const { chave, arquivo } = await cifrar(LETRAS);
  globalThis.fetch = async (url) => {
    if (rede.fora) throw new TypeError('Failed to fetch');
    if (String(url).endsWith('/arte.jpg')) return new Response(ARTE);
    if (String(url).endsWith('/letras.bin')) return new Response(arquivo);
    return new Response('', { status: 404 });
  };
  return { letras: chave };
}
