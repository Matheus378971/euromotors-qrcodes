import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir, copiados } from './apoio/tela.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';
import { renderPublicar } from '../src/views/publicar.js';
import { apagarAdesivo, criarAdesivo, marcarNoAr } from '../src/service/adesivos.js';

const IX3 = linha({ id: 'ix3', modelo: 'BMW iX3', slug: 'qr-bmw-ix3', destino: 'https://site.com.br/ix3?a=1&b=2' });
const HEADER = '<script>var e=document.documentElement;e.style.visibility="hidden";setTimeout(function(){e.style.visibility=""},6000);'
  + 'location.replace("https://site.com.br/ix3?a=1&b=2")</script><meta http-equiv="refresh" content="0;url=https://site.com.br/ix3?a=1&amp;b=2">';
const BODY = '<p>Redirecionando… <a href="https://site.com.br/ix3?a=1&amp;b=2">Clique aqui se não for redirecionado automaticamente</a></p>';
const tela = (a) => abrir(renderPublicar, clienteFalso([a]), { id: a.id });

test('códigos de Header e Body aparecem inteiros e copiar leva exatamente o que mostra', async () => {
  const t = await tela(IX3);
  assert.deepEqual(t.todos('.cod code').map((c) => c.textContent), [HEADER, BODY]);
  for (const b of t.todos('.guia button')) await t.clicar(b);
  assert.deepEqual(copiados, ['qr-bmw-ix3', HEADER, BODY]);
});

test('só o botão do passo da vez fica preto', async () => {
  const t = await tela(IX3);
  const pretos = () => t.todos('.corpo .bot:not(.vazio)');
  const ordem = [];
  for (let i = 0; i < 4; i++) {
    assert.equal(pretos().length, 1);
    ordem.push(pretos()[0]);
    if (i < 3) await t.clicar(pretos()[0]);
  }
  assert.deepEqual(ordem, [...t.todos('.guia .bot'), t.um('.corpo > .bot')]);
  assert.equal(ordem[3].getAttribute('href'), '#/adesivo/ix3/testar');
});

test('campanha nova: criar e personalizar a URL da Campanha com o link do QR, sem os avisos retirados', async () => {
  const t = await tela(IX3);
  const passos = t.todos('.guia li').map((l) => t.texto(l));
  assert.equal(passos.length, 4);
  assert.match(passos[0], /No Alpes\.one, em Jundiaí, clique em Criar e personalize a URL da Campanha com:.*qr-bmw-ix3/);
  assert.match(passos[3], /clique em Criar e sair/);
  assert.equal(t.um('.guia a'), null, 'sem botão Abrir');
  assert.doesNotMatch(t.texto('.guia'), /botão|No topo da página|Alterar/);
});

test('campanha que já existe: abrir a campanha e trocar os códigos', async () => {
  const t = await tela({ ...IX3, destino_publicado: 'https://site.com.br/antiga' });
  const passos = t.todos('.guia li').map((l) => t.texto(l));
  assert.equal(passos.length, 4);
  assert.match(passos[0], /No Alpes\.one, em Jundiaí, abra a campanha com a URL:.*qr-bmw-ix3/);
  assert.match(passos[1], /apague tudo de Header tags e cole/);
  assert.match(passos[2], /apague tudo de Body tags e cole/);
  assert.match(passos[3], /clique em Salvar e fechar/);
  assert.equal(t.um('.guia a'), null, 'sem botão Abrir');
  await t.clicar('.guia .bot');
  assert.deepEqual(copiados, ['qr-bmw-ix3']);
});

test('adesivo apagado e criado de novo: passo a passo de criar, com a URL para copiar', async () => {
  const c = clienteFalso([]);
  const x1 = { unidade: 'jundiai', modelo: 'BMW X1', slug: 'qr-bmw-x1', destino: 'https://site.com.br/x1' };
  await apagarAdesivo(c, await marcarNoAr(c, (await criarAdesivo(c, x1)).id, x1.destino));
  const t = await abrir(renderPublicar, c, { id: (await criarAdesivo(c, x1)).id });
  assert.match(t.texto('.guia li'), /clique em Criar e personalize a URL da Campanha com:.*qr-bmw-x1/);
  await t.clicar('.guia .bot');
  assert.deepEqual(copiados, ['qr-bmw-x1']);
});

test('refazer depois de um teste que falhou: abre a campanha já criada, do primeiro passo', async () => {
  let t = await tela(IX3);
  for (const b of t.todos('.guia .bot')) await t.clicar(b);
  const guardado = { ...sessionStorage };
  t = await abrir(async (raiz, o) => { Object.assign(sessionStorage, guardado); await renderPublicar(raiz, { ...o, refazer: true }); },
    clienteFalso([IX3]), { id: 'ix3' });
  assert.match(t.texto('.guia li'), /abra a campanha com a URL:.*qr-bmw-ix3/);
  assert.equal(t.todos('.guia li')[0].className, 'agora');
});

test('voltar para a tela continua do passo em que parou', async () => {
  let t = await tela(IX3);
  await t.clicar(t.todos('.guia .bot')[0]);
  await t.clicar(t.todos('.guia .bot')[1]);
  const guardado = { ...sessionStorage };
  const c = clienteFalso([IX3]);
  t = await abrir(async (raiz, o) => { Object.assign(sessionStorage, guardado); await renderPublicar(raiz, o); }, c, { id: 'ix3' });
  assert.deepEqual(t.todos('.guia li').map((l) => l.className.trim()).slice(0, 3), ['feito', 'feito', 'agora']);
});

test('adesivo que não existe mostra o aviso e o caminho de volta', async () => {
  const t = await abrir(renderPublicar, clienteFalso([]), { id: 'zzz' });
  assert.match(t.texto('[role=alert]'), /não existe ou foi apagado/);
  assert.equal(t.um('a').getAttribute('href'), '#/');
});
