import test from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/lib/csv.js';
import { linha } from './apoio/cliente-falso.js';

const X5 = linha({ unidade: 'riopreto', modelo: 'BMW X5', slug: 'qr-bmw-x5', destino: 'https://a.com/x5',
  destino_publicado: 'https://a.com/x5', criado_em: '2026-12-22T01:30:00Z' });

test('planilha abre certa no Excel em português: acentos, ponto e vírgula e data do Brasil', () => {
  assert.equal(toCsv([X5, { ...X5, unidade: 'jundiai', destino_publicado: null }]),
    '\ufeffUnidade;Modelo;Link do QR;Página que abre;Situação;Criado em\r\n' +
    'São José do Rio Preto;BMW X5;https://sjrp.bmw.euromotors.com.br/qr-bmw-x5;https://a.com/x5;No ar;21/12/2026\r\n' +
    'Jundiaí;BMW X5;https://jundiai.bmw.euromotors.com.br/qr-bmw-x5;https://a.com/x5;Falta publicar;21/12/2026');
});
test('escapa aspas e ponto e vírgula', () => {
  assert.ok(toCsv([{ ...X5, modelo: 'M2; "Gran"' }]).includes(';"M2; ""Gran""";'));
});
test('lista vazia só tem cabeçalho', () => {
  assert.equal(toCsv([]).split('\r\n').length, 1);
});
