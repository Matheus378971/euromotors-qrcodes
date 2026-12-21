import { el, baixar } from '../dom.js';
import { UNIDADES } from '../config.js';
import { listarAdesivos } from '../service/adesivos.js';
import { permalinkSeguro } from '../lib/unidade.js';
import { toCsv } from '../lib/csv.js';

export function renderLista(raiz, client, ativo = () => true) {
  const busca = el('input', { type: 'search', placeholder: 'Buscar por modelo ou link' });
  const unidade = el('select', {}, el('option', { value: '' }, 'Todas as unidades'),
    Object.entries(UNIDADES).map(([k, u]) => el('option', { value: k }, u.nome)));
  const msg = el('p', { class: 'erro', role: 'alert' });
  const corpo = el('tbody');
  let atuais = [];
  const exportar = el('button', { type: 'button', onclick: () =>
    baixar(new Blob([toCsv(atuais)], { type: 'text/csv;charset=utf-8' }), 'adesivos.csv') }, 'Exportar CSV');

  async function carregar() {
    msg.textContent = '';
    try {
      atuais = await listarAdesivos(client, { busca: busca.value, unidade: unidade.value });
    } catch (e) { if (ativo()) msg.textContent = e.message; return; }
    if (!ativo()) return;
    corpo.replaceChildren(...atuais.map((a) => el('tr', { class: a.ativo ? '' : 'inativo' },
      el('td', {}, el('a', { href: `#/adesivo/${encodeURIComponent(a.id)}` }, a.modelo)),
      el('td', {}, UNIDADES[a.unidade]?.nome ?? a.unidade),
      el('td', {}, a.slug),
      el('td', {}, a.ativo ? 'Ativo' : 'Inativo'))));
    if (!atuais.length) corpo.append(el('tr', {}, el('td', { colspan: 4 }, 'Nenhum adesivo encontrado.')));
  }
  let t;
  busca.addEventListener('input', () => { clearTimeout(t); t = setTimeout(carregar, 250); });
  unidade.addEventListener('change', carregar);

  raiz.append(el('section', {}, el('h1', {}, 'Adesivos'),
    el('div', { class: 'barra' }, busca, unidade, exportar, el('a', { class: 'botao', href: '#/novo' }, 'Novo adesivo')),
    msg,
    el('table', {}, el('thead', {}, el('tr', {}, ['Modelo', 'Unidade', 'Link', 'Situação'].map((h) => el('th', {}, h)))), corpo)));
  carregar();
}
