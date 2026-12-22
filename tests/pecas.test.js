import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from './apoio/tela.js';
import { campo, mensagem, recado } from '../src/pecas.js';
import { SlugDuplicadoError } from '../src/service/adesivos.js';

const vazia = () => {};

test('mensagens de erro dizem o que fazer', () => {
  for (const m of ['TypeError: Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.'])
    assert.match(mensagem(new Error(m)), /Confira a internet e tente de novo/);
  assert.match(mensagem(new Error('JWT expired')), /Saia e entre de novo/);
  assert.equal(mensagem(new SlugDuplicadoError('Já existe.')), 'Já existe.');
  assert.match(mensagem(new Error('algo estranho')), /Tente de novo.*algo estranho/);
});

test('recado continua na tela para onde a ação levou e some na próxima', async () => {
  const t = await abrir(vazia, null);
  location.hash = '#/adesivo/a1';
  recado('Pronto.');
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(t.texto('.recado'), 'Pronto.');
  location.hash = '#/';
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(t.um('.recado'), null);
});

test('campo: o erro toma o lugar da dica e some quando a pessoa corrige', async () => {
  const c = campo({ id: 'x', rotulo: 'Página', dica: 'Copie do site.' });
  const t = await abrir((raiz) => raiz.append(c.no), null);
  c.erro('Faltou.');
  assert.equal(t.texto('[role=alert]'), 'Faltou.');
  assert.equal(t.um('#x').getAttribute('aria-invalid'), 'true');
  assert.equal(t.um('.ajuda:not(.erro)').hidden, true);
  await t.digitar('#x', 'a');
  assert.equal(t.texto('[role=alert]'), '');
  assert.equal(t.um('#x').hasAttribute('aria-invalid'), false);
  assert.equal(t.um('.ajuda:not(.erro)').hidden, false);
});
