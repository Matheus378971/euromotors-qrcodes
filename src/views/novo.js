import { el } from '../dom.js';
import { UNIDADES } from '../config.js';
import { criarAdesivo } from '../service/adesivos.js';
import { suggestSlug } from '../lib/slug.js';
import { buildPermalink } from '../lib/permalink.js';

export function renderNovo(raiz, client) {
  const unidade = el('select', {}, Object.entries(UNIDADES).map(([k, u]) => el('option', { value: k }, u.nome)));
  const modelo = el('input', { required: true });
  const slug = el('input', { required: true });
  const destino = el('input', { type: 'url', required: true, placeholder: 'https://…' });
  const link = el('p', { class: 'permalink' });
  const erro = el('p', { class: 'erro', role: 'alert' });
  let slugManual = false;

  const atualizar = () => {
    const u = UNIDADES[unidade.value];
    link.textContent = u && slug.value ? `Link permanente: ${buildPermalink(u.dominio, slug.value)}` : '';
  };
  modelo.addEventListener('input', () => { if (!slugManual) slug.value = suggestSlug(modelo.value); atualizar(); });
  slug.addEventListener('input', () => { slugManual = true; atualizar(); });
  unidade.addEventListener('change', atualizar);

  const form = el('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      erro.textContent = '';
      try {
        const a = await criarAdesivo(client, {
          unidade: unidade.value, modelo: modelo.value.trim(), slug: slug.value.trim(), destino: destino.value.trim() });
        location.hash = `#/adesivo/${encodeURIComponent(a.id)}`;
      } catch (err) { erro.textContent = err.message; }
    },
  },
  el('label', {}, 'Unidade', unidade), el('label', {}, 'Modelo', modelo),
  el('label', {}, 'Link (slug)', slug), link,
  el('label', {}, 'Destino (página do carro no site)', destino),
  el('button', { type: 'submit' }, 'Salvar'), erro);
  raiz.append(el('section', { class: 'cartao' }, el('h1', {}, 'Novo adesivo'), form));
  atualizar();
}
