import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { SUPABASE_ANON_KEY } from '../src/config.js';

const SCRIPT = fileURLToPath(new URL('../.github/keepalive.mjs', import.meta.url));

// Roda a rotina de verdade contra um servidor local que responde `status`.
async function rodar(status) {
  const pedidos = [];
  const servidor = http.createServer((req, res) => {
    pedidos.push({ metodo: req.method, caminho: req.url, chave: req.headers.apikey, autorizacao: req.headers.authorization });
    res.writeHead(status).end();
  }).listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const p = spawn(process.execPath, [SCRIPT], { env: { ...process.env, SUPABASE_URL: `http://127.0.0.1:${servidor.address().port}/` } });
  const [codigo] = await once(p, 'exit');
  servidor.close();
  return { codigo, pedidos };
}

test('keep-alive chama a função com a chave pública do próprio app, sem depender de variáveis do GitHub', async () => {
  const { codigo, pedidos } = await rodar(204);
  assert.equal(codigo, 0);
  assert.deepEqual(pedidos, [{ metodo: 'POST', caminho: '/rest/v1/rpc/registrar_keepalive', chave: SUPABASE_ANON_KEY, autorizacao: undefined }]);
});

test('keep-alive acusa erro quando o Supabase não responde 204', async () => {
  assert.equal((await rodar(401)).codigo, 1);
});
