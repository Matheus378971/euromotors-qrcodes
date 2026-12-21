import { UNIDADES } from '../config.js';
import { buildPermalink } from './permalink.js';

const COLUNAS = ['unidade', 'modelo', 'slug', 'link permanente', 'destino', 'ativo', 'criado em', 'atualizado em'];

function cell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(adesivos) {
  const rows = adesivos.map((a) => {
    const un = UNIDADES[a.unidade];
    const link = un ? buildPermalink(un.dominio, a.slug) : '';
    return [a.unidade, a.modelo, a.slug, link, a.destino,
      a.ativo ? 'sim' : 'não', a.criado_em, a.atualizado_em];
  });
  return [COLUNAS, ...rows].map((r) => r.map(cell).join(',')).join('\n');
}
