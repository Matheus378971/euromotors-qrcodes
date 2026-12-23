import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from './apoio/tela.js';
import { renderLogin } from '../src/views/login.js';

const cliente = (erro) => ({ rpc: async () => {}, auth: { signInWithPassword: async ({ email, password }) => ({ error: erro || !email || !password ? { status: 400, message: 'Invalid login credentials' } : null }) } });

test('mostrar senha revela e esconde de novo', async () => {
  const t = await abrir(renderLogin, cliente(), { configurado: true, aoEntrar() {} });
  assert.equal(t.um('#senha').type, 'password');
  await t.clicar(t.achar('button', 'Mostrar'));
  assert.equal(t.um('#senha').type, 'text');
  await t.clicar(t.achar('button', 'Ocultar'));
  assert.equal(t.um('#senha').type, 'password');
});

test('entra com e-mail e senha certos; com errados, avisa e não entra', async () => {
  let entrou = 0;
  let t = await abrir(renderLogin, cliente(true), { configurado: true, aoEntrar: () => { entrou++; } });
  await t.enviar();
  assert.ok(t.achar('.campo [role=alert]', 'E-mail ou senha incorretos'));
  assert.equal(document.activeElement, t.um('#senha'));
  assert.equal(entrou, 0);
  t = await abrir(renderLogin, cliente(), { configurado: true, aoEntrar: () => { entrou++; } });
  await t.digitar('#email', ' a@b.com ');
  await t.digitar('#senha', 'x');
  await t.enviar();
  assert.equal(entrou, 1);
});

test('sem internet, o aviso é sobre a conexão, não sobre a senha', async () => {
  const semRede = { auth: { signInWithPassword: async () => ({ error: { message: 'Failed to fetch' } }) } };
  const t = await abrir(renderLogin, semRede, { configurado: true, aoEntrar() { throw new Error('não era para entrar'); } });
  await t.enviar();
  assert.ok(t.achar('[role=alert]', 'Confira a internet'));
  assert.equal(t.um('#senha').hasAttribute('aria-invalid'), false);
});
