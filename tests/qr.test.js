import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { buildPermalink } from '../src/lib/permalink.js';
import { UNIDADES } from '../src/config.js';
import { qrMatrix, qrSvg, rasterize } from '../src/lib/qr.js';

const decodifica = (texto, pixels) => {
  const { data, width, height } = rasterize(qrMatrix(texto), pixels);
  return jsQR(data, width, height)?.data;
};

const url = buildPermalink('jundiai.bmw.euromotors.com.br', 'qr-m235');

test('SVG começa com <svg e é determinístico', () => {
  assert.match(qrSvg(url), /^<svg/);
  assert.equal(qrSvg(url), qrSvg(url));
  assert.match(qrSvg(url), /crispEdges/);
});

test('rasterizado a 1000px decodifica de volta o permalink', () => {
  const r = rasterize(qrMatrix(url), 1000);
  assert.equal(r.width, 1000);
  assert.equal(r.height, 1000);
  assert.equal(decodifica(url, 1000), url);
});

test('também decodifica em tamanho pequeno', () => {
  assert.equal(decodifica(url, 300), url);
});

test('URL longa com query string faz o round-trip', () => {
  const longa = 'https://exemplo.com.br/estoque/novos?' + 'modelo=bmw-x1&cor=azul%20escuro&utm_source=qr&'.repeat(6) + 'fim=ok';
  assert.ok(longa.length > 200);
  assert.equal(decodifica(longa, 1000), longa);
});

test('pixels insuficientes lança erro claro; o mínimo ainda decodifica', () => {
  const m = qrMatrix(url);
  const n = m.length;
  assert.throws(() => rasterize(m, n + 7), /pixels insuficientes para o QR: mínimo \d+/);
  const { data, width, height } = rasterize(m, n + 8);
  assert.equal(jsQR(data, width, height)?.data, url);
});

test('trocar o destino não muda o QR: depende só do permalink', () => {
  const base = { unidade: 'jundiai', slug: 'qr-m235' };
  const a = { ...base, destino: 'https://jundiai.bmw.euromotors.com.br/novos/bmw-m235-xdrive-gran-coupe' };
  const b = { ...base, destino: 'https://jundiai.bmw.euromotors.com.br/novos/novo-endereco-m235' };
  const outro = { ...base, slug: 'qr-x5' };
  const link = (x) => buildPermalink(UNIDADES[x.unidade].dominio, x.slug);
  assert.equal(link(a), link(b));
  assert.equal(qrSvg(link(a)), qrSvg(link(b)));
  assert.notEqual(qrSvg(link(a)), qrSvg(link(outro)));
});
