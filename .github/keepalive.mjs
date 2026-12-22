// Evita que o projeto gratuito do Supabase pause por inatividade: chama registrar_keepalive().
// O endereço e a chave pública vêm do próprio app (src/config.js); não há nada para configurar no GitHub.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../src/config.js';

const base = (process.env.SUPABASE_URL || SUPABASE_URL).replace(/\/+$/, '');
const r = await fetch(`${base}/rest/v1/rpc/registrar_keepalive`, {
  method: 'POST',
  headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
  body: '{}',
  signal: AbortSignal.timeout(30_000),
});
console.log(`Status HTTP: ${r.status}`);
if (r.status !== 204) {
  console.error(`Keep-alive falhou: esperado 204, recebido ${r.status}.`);
  process.exit(1);
}
