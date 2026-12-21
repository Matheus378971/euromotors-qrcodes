import test from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/lib/csv.js';

const base = { unidade: 'jundiai', modelo: 'M235', slug: 'qr-m235',
  destino: 'https://a.com/x', ativo: true,
  criado_em: '2026-12-18T10:00:00Z', atualizado_em: '2026-12-18T11:00:00Z' };

test('cabeçalho e linha com permalink derivado', () => {
  const lines = toCsv([base]).split('\n');
  assert.equal(lines[0], 'unidade,modelo,slug,link permanente,destino,ativo,criado em,atualizado em');
  assert.ok(lines[1].includes('https://jundiai.bmw.euromotors.com.br/qr-m235'));
});
test('escapa aspas e vírgulas', () => {
  const out = toCsv([{ ...base, modelo: 'M2, "Gran"' }]).split('\n')[1];
  assert.equal(out.includes('"M2, ""Gran"""'), true);
});
test('lista vazia só tem cabeçalho', () => {
  assert.equal(toCsv([]).split('\n').length, 1);
});
