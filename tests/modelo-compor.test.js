import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { compor, letraQueFalta, limparNome, PAGINA } from '../src/modelo/compor.js';
import { LETRAS } from './apoio/modelo.js';

const link = 'https://jundiai.bmw.euromotors.com.br/qr-bmw-m235-xdrive-gran-coupe';
const perto = (a, b, folga = 0.05) => assert.ok(Math.abs(a - b) <= folga, `${a} longe de ${b}`);
// Caixa (esquerda, topo, direita, base) de tudo o que foi desenhado.
const caixa = (pontos) => [Math.min(...pontos.map((p) => p[0])), Math.min(...pontos.map((p) => p[1])),
  Math.max(...pontos.map((p) => p[0])), Math.max(...pontos.map((p) => p[1]))];
const doNome = (nome) => caixa(compor({ link, nome, letras: LETRAS }).tracos.flatMap(([, ...v]) => v.length ? [v.slice(-2)] : []));

test('página do tamanho do modelo: 9,7 por 13,75 cm', () => {
  perto(PAGINA[0] / 72 * 2.54, 9.7, 0.01);
  perto(PAGINA[1] / 72 * 2.54, 13.75, 0.01);
});

test('QR no lugar e no tamanho do modelo, e abre o link do adesivo', () => {
  const { modulos } = compor({ link, nome: 'X', letras: LETRAS });
  const [x0, y0, x1, y1] = caixa(modulos.flatMap(([x, y, l, a]) => [[x, y], [x + l, y + a]]));
  [[x0, 38.772], [y0, 116.881], [x1 - x0, 196.823], [y1 - y0, 196.823]].forEach(([a, b]) => perto(a, b));
  const k = 4;
  const [w, h] = PAGINA.map((v) => Math.ceil(v * k));
  const px = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const [x, y, l, a] of modulos)
    for (let j = Math.round(y * k); j < Math.round((y + a) * k); j++)
      for (let i = Math.round(x * k); i < Math.round((x + l) * k); i++) px.set([0, 0, 0], (j * w + i) * 4);
  assert.equal(jsQR(px, w, h)?.data, link);
});

test('nome centralizado com o QR, no tamanho e na altura do modelo', () => {
  const [x0, y0, x1, y1] = doNome('BMW X1');
  perto((x0 + x1) / 2, 137.184);
  perto(y1, 354);
  perto(y1 - y0, 14); // 700 milésimos de 20 pontos
});

test('nome comprido diminui para caber; muito comprido vai para duas linhas', () => {
  const altura = ([, y0, , y1]) => y1 - y0;
  const umaLinha = doNome('BMW M235 xDrive Gran Coupé'); // em 20 pontos, passaria da largura
  assert.ok(altura(umaLinha) < 14 && altura(umaLinha) > 9.8);
  const duas = doNome('BMW M235 xDrive Gran Coupé Edition Especial');
  assert.ok(altura(duas) > 20, 'duas linhas');
});

test('em duas linhas, a quebra deixa as duas parecidas', () => {
  const porLinha = {};
  for (const [traco, , y] of compor({ link, nome: 'BMW 3 Touring 330e M Sport LCI Jundiai', letras: LETRAS }).tracos)
    if (traco === 'M') porLinha[y] = (porLinha[y] ?? 0) + 1;
  assert.deepEqual(Object.values(porLinha), [15, 16]); // BMW 3 Touring 330e | M Sport LCI Jundiai
});

test('o nome nunca encosta no QR nem sai da área do modelo', () => {
  const texto = 'BMW M235 xDrive Gran Coupé Edition Especial Showroom Jundiai 2027';
  for (let n = 1; n <= 60; n++) {
    const nome = limparNome(texto.slice(0, n));
    const [x0, y0, x1, y1] = doNome(nome);
    assert.ok(x0 >= 18 && x1 <= 256.4 && y0 >= 337.5 && y1 <= 372, `${nome}: ${[x0, y0, x1, y1]}`);
  }
  const [x0, , x1] = doNome('W'.repeat(60)); // sem espaço para quebrar: diminui até caber
  assert.ok(x0 >= 18 && x1 <= 256.4);
});

test('aplica o ajuste de espaço da fonte entre as letras', () => {
  const largura = (nome) => { const [x0, , x1] = doNome(nome); return x1 - x0; };
  perto(largura('AB') - largura('AV'), 2); // 100 milésimos de 20 pontos
});

test('aponta a letra que a fonte não tem e limpa espaços sobrando', () => {
  assert.equal(letraQueFalta('BMW X1', LETRAS), '');
  assert.equal(letraQueFalta('BMW 🚗 X1', LETRAS), '🚗');
  assert.equal(limparNome('  BMW   X1 '), 'BMW X1');
  assert.equal(limparNome('Coupe\u0301'), 'Coupé');
});

test('sem nome, sai só a arte e o QR', () => {
  assert.deepEqual(compor({ link, nome: '', letras: LETRAS }).tracos, []);
  assert.deepEqual(compor({ link, nome: 'BMW X1', letras: null }).tracos, []);
});
