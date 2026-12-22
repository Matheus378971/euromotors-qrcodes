import test from 'node:test';
import assert from 'node:assert/strict';
import { adesivoPdf } from '../src/modelo/pdf.js';
import { adesivoSvg } from '../src/modelo/previa.js';
import { ARTE, LETRAS } from './apoio/modelo.js';

const pedido = { link: 'https://jundiai.bmw.euromotors.com.br/qr-bmw-x1', nome: 'BMW Coupé', letras: LETRAS };
const pdf = Buffer.from(adesivoPdf({ ...pedido, arte: ARTE }));
const texto = pdf.toString('latin1');

test('PDF de uma página, no tamanho do modelo, com a arte sem perder qualidade', () => {
  assert.match(texto, /^%PDF-1\.4\n/);
  assert.match(texto, /\/MediaBox \[0 0 275 389\.75\]/);
  assert.match(texto, /\/Count 1\b/);
  assert.match(texto, /\/Width 842 \/Height 1191/);
  assert.ok(pdf.includes(Buffer.from(ARTE)), 'JPEG copiado byte a byte');
  assert.match(texto, /%%EOF\n$/);
});

test('PDF bem formado: o índice aponta para cada objeto e os tamanhos batem', () => {
  const inicio = Number(texto.match(/startxref\n(\d+)\n/)[1]);
  assert.equal(texto.slice(inicio, inicio + 4), 'xref');
  const linhas = texto.slice(inicio).match(/\d{10} \d{5} [nf] \n/g);
  assert.equal(linhas.length, Number(texto.match(/\/Size (\d+)/)[1]));
  linhas.slice(1).forEach((l, i) => assert.ok(texto.startsWith(`${i + 1} 0 obj\n`, Number(l.slice(0, 10))), `objeto ${i + 1}`));
  for (const m of texto.matchAll(/\/Length (\d+)[^>]*>>\nstream\n/g))
    assert.equal(texto.slice(m.index + m[0].length + Number(m[1])).slice(0, 10), '\nendstream');
});

test('QR e nome em curvas, em preto puro: a gráfica não precisa da fonte', () => {
  assert.doesNotMatch(texto, /\/Font|\bBT\b|\bTj\b/);
  assert.match(texto, /\n0 g\n/);
  assert.match(texto, /\n0\.435 g\n/);
});

test('título do arquivo aceita acento', () => {
  const [, hex] = texto.match(/\/Title <FEFF([0-9A-F]+)>/);
  assert.equal(Buffer.from(hex, 'hex').swap16().toString('utf16le'), 'BMW Coupé');
});

test('a prévia usa as mesmas medidas do PDF', () => {
  const svg = adesivoSvg(pedido);
  assert.match(svg, /viewBox="0 0 275 389\.75"/);
  assert.match(svg, /<image href="[^"]*\/modelo\/arte\.jpg" x="-0\.633" y="-0\.15" width="275\.633" height="389\.887"/);
  const [, x, y] = svg.match(/class="impresso" fill="#6f6f6f" d="M([\d.]+) ([\d.]+)/);
  assert.ok(texto.includes(`\n${x} ${y} m\n`), 'primeiro ponto do nome igual nos dois');
});
