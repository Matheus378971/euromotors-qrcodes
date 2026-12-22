import { UNIDADES } from '../config.js';
import { permalinkSeguro } from './unidade.js';
import { noAr } from './situacao.js';

const COLUNAS = ['Unidade', 'Modelo', 'Link do QR', 'Página que abre', 'Situação', 'Criado em'];
const data = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' });

function cell(v) {
  const s = String(v ?? '');
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// O Excel em português separa colunas por ponto e vírgula e só lê os acentos com a marca \ufeff no começo.
export function toCsv(adesivos) {
  const linhas = adesivos.map((a) => [UNIDADES[a.unidade]?.nome ?? a.unidade, a.modelo, permalinkSeguro(a.unidade, a.slug),
    a.destino, noAr(a) ? 'No ar' : 'Falta publicar', data.format(new Date(a.criado_em))]);
  return '\ufeff' + [COLUNAS, ...linhas].map((l) => l.map(cell).join(';')).join('\r\n');
}
