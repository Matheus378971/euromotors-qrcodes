// O painel inteiro com a biblioteca de verdade do Supabase (vendor/) e um servidor de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './apoio/tela.js';

document.body.innerHTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
globalThis.self = globalThis;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: window.localStorage });
globalThis.BroadcastChannel = undefined; // o do Node não deixa o teste terminar

const json = (status, corpo) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
const semRede = () => { throw new TypeError('Failed to fetch'); };
const servidor = {
  '/auth/v1/token': () => json(200, { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user: { id: 'u' } }),
  '/auth/v1/logout': () => new Response(null, { status: 204 }),
  '/rest/v1/rpc/registrar_keepalive': () => new Response(null, { status: 204 }),
  '/rest/v1/adesivos': () => json(200, []),
};
globalThis.fetch = async (url) => servidor[new URL(url).pathname]();

const um = (s) => document.querySelector(s);
const texto = (s) => um(s)?.textContent.trim();
const enviar = () => um('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
async function ate(pronto) {
  for (let i = 0; i < 200 && !pronto(); i++) await new Promise((ok) => setTimeout(ok, 10));
  assert.ok(pronto(), `não aconteceu: ${pronto}`);
}

await import('../src/app.js');

test('sem ter entrado, abre na tela de entrar', async () => {
  await ate(() => um('#email'));
  assert.equal(location.hash, '#/login');
});

test('senha errada fala da senha; servidor com problema, não', async () => {
  const certo = servidor['/auth/v1/token'];
  servidor['/auth/v1/token'] = () => json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
  enviar();
  await ate(() => texto('#senha-erro') === 'E-mail ou senha incorretos.');
  for (const resposta of [new Response('fora do ar', { status: 503 }), json(500, { msg: 'unexpected' }), json(429, { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' })]) {
    servidor['/auth/v1/token'] = () => resposta;
    enviar();
    await ate(() => /Não deu para entrar agora/.test(texto('form')));
    assert.doesNotMatch(texto('form'), /senha incorretos/, `status ${resposta.status}`);
  }
  servidor['/auth/v1/token'] = certo;
});

test('sair sem internet avisa e continua no painel; com internet, sai', async () => {
  enviar();
  await ate(() => location.hash === '#/' && !um('#topo').hidden);
  const certo = servidor['/auth/v1/logout'];
  servidor['/auth/v1/logout'] = semRede;
  um('#sair').click();
  await ate(() => /Você continua conectado/.test(texto('#avisos')));
  assert.equal(location.hash, '#/');
  servidor['/auth/v1/logout'] = certo;
  um('#sair').click();
  await ate(() => um('#email') && um('#topo').hidden);
});
