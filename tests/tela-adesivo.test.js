import test from 'node:test';
import assert from 'node:assert/strict';
import { abrir, baixados } from './apoio/tela.js';
import { clienteFalso, linha } from './apoio/cliente-falso.js';
import { renderAdesivo } from '../src/views/adesivo.js';
import { renderTrocar } from '../src/views/trocar.js';
import { rede, servirModelo } from './apoio/modelo.js';

const P = 'https://sjrp.bmw.euromotors.com.br/novos/bmw-serie-3';
const chaves = await servirModelo();
const S320 = linha({ id: 's320', unidade: 'riopreto', modelo: 'BMW 320 M Sport', slug: 'qr-bmw-320-m-sport', destino: P, destino_publicado: P });

test('mostra a página que o QR abre, sem histórico e sem apagar', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320]), { id: 's320' });
  assert.equal(t.achar('a', '/novos/bmw-serie-3').getAttribute('href'), P);
  assert.equal(t.achar('a', 'Trocar página').getAttribute('href'), '#/adesivo/s320/trocar');
  assert.match(t.texto(), /No ar.*Com o adesivo no carro, nunca apague a campanha correspondente no Alpes\.one/);
  assert.doesNotMatch(t.texto(), /Histórico|showroom|Apagar|Retirar/);
});

test('dá para rever os códigos de um adesivo que está no ar', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320]), { id: 's320' });
  assert.equal(t.achar('a', 'Ver os códigos').getAttribute('href'), '#/adesivo/s320/publicar');
});

test('baixa o QR em SVG para a gráfica', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320]), { id: 's320' });
  await t.clicar(t.achar('button', 'Só o QR, para a gráfica'));
  assert.equal(baixados[0].type, 'image/svg+xml');
  assert.match(await baixados[0].text(), /^<svg .*<path d="M4 4h1v1h-1z/);
});

test('faltando publicar, o próximo passo é continuar a publicação', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([{ ...S320, destino: `${P}-nova` }]), { id: 's320' });
  assert.match(t.texto(), /Falta publicar/);
  assert.equal(t.um('.corpo .bot:not(.vazio)').getAttribute('href'), '#/adesivo/s320/publicar');
});

test('trocar página grava a nova, mantém o QR e segue para publicar', async () => {
  const c = clienteFalso([S320]);
  const t = await abrir(renderTrocar, c, { id: 's320' });
  assert.match(t.texto(), /Hoje abre.*\/novos\/bmw-serie-3/);
  await t.digitar('#nova', 'https://sjrp.bmw.euromotors.com.br/oferta');
  await t.enviar();
  assert.deepEqual([c.banco[0].destino, c.banco[0].destino_publicado, c.banco[0].slug],
    ['https://sjrp.bmw.euromotors.com.br/oferta', P, 'qr-bmw-320-m-sport']);
  assert.equal(location.hash, '#/adesivo/s320/publicar');
});

test('trocar página recusa a que já abre hoje, a inválida e o próprio link', async () => {
  const c = clienteFalso([S320]);
  const t = await abrir(renderTrocar, c, { id: 's320' });
  for (const [v, aviso] of [[P, /já é a página que abre hoje/], ['sjrp.com', /https:\/\//],
    ['https://sjrp.bmw.euromotors.com.br/qr-bmw-320-m-sport', /link do próprio QR/]]) {
    await t.digitar('#nova', v);
    await t.enviar();
    assert.match(t.texto('[role=alert]'), aviso);
  }
  assert.equal(c.banco[0].destino, P);
});

test('desistir da troca: voltar para a página que já está publicada não pede para publicar', async () => {
  const c = clienteFalso([{ ...S320, destino: `${P}-nova` }]);
  const t = await abrir(renderTrocar, c, { id: 's320' });
  assert.equal(t.texto('.hoje'), 'Hoje abre sjrp.bmw.euromotors.com.br/novos/bmw-serie-3');
  await t.digitar('#nova', P);
  await t.enviar();
  assert.equal(c.banco[0].destino, P);
  assert.equal(location.hash, '#/adesivo/s320');
});

test('nome no adesivo já vem do modelo, pode mudar, e a prévia acompanha', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320], chaves), { id: 's320' });
  assert.equal(t.um('#nome').value, 'BMW 320 M Sport');
  const desenho = () => t.um('.previa .impresso').getAttribute('d');
  await t.esperar(desenho);
  const arte = t.um('.previa image');
  const antes = desenho();
  assert.ok(antes, 'a prévia mostra o nome');
  await t.digitar('#nome', 'BMW 320i');
  assert.ok(desenho() && desenho() !== antes);
  assert.equal(t.um('.previa image'), arte, 'a arte não é redesenhada a cada tecla');
  await t.digitar('#nome', '');
  assert.equal(desenho(), '', 'sem nome, sai só o QR');
});

test('baixa o adesivo pronto em PDF, com o nome escolhido', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320], chaves), { id: 's320' });
  await t.digitar('#nome', 'BMW 320i');
  await t.clicar(t.achar('button', 'Baixar adesivo pronto'));
  await t.esperar(() => baixados.length);
  assert.equal(baixados[0].type, 'application/pdf');
  const pdf = Buffer.from(await baixados[0].arrayBuffer()).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-') && pdf.includes(Buffer.from('BMW 320i', 'utf16le').swap16().toString('hex').toUpperCase()));
});

test('letra que a fonte não tem: avisa no campo e não baixa', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320], chaves), { id: 's320' });
  await t.esperar(() => t.um('.previa .impresso').getAttribute('d'));
  await t.digitar('#nome', 'BMW ★');
  assert.match(t.texto('#nome-erro'), /não tem “★”/);
  await t.clicar(t.achar('button', 'Baixar adesivo pronto'));
  assert.equal(baixados.length, 0);
  assert.equal(document.activeElement, t.um('#nome'));
});

test('as opções de baixar só o QR continuam', async () => {
  const t = await abrir(renderAdesivo, clienteFalso([S320], chaves), { id: 's320' });
  assert.deepEqual(t.todos('.cx.larga').map((b) => t.texto(b)),
    ['Baixar adesivo prontoPDF', 'Só o QR, para a gráficaSVG', 'Só o QR, para telaPNG']);
});
