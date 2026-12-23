import { el } from '../dom.js';
import { rotaDe } from '../rotas.js';
import { barras, comAdesivo, lado, mensagem, ocupar, palco, quem, recado, rico, unidadeDe } from '../pecas.js';
import { esquecerGuia } from '../guia.js';
import { paginaAntiga } from '../lib/situacao.js';
import { marcarNoAr } from '../service/adesivos.js';

export const renderTestar = (raiz, { client, id, ativo }) => comAdesivo(raiz, { client, id, ativo }, (a, link) => {
  const troca = paginaAntiga(a);
  const u = unidadeDe(a);
  const erro = el('p', { class: 'ajuda erro', role: 'alert' });

  const confirmar = () => ocupar([certo, sim], async () => {
    erro.textContent = '';
    try { await marcarNoAr(client, a.id, a.destino); } catch (e) { erro.textContent = mensagem(e); return; }
    esquecerGuia(a);
    location.hash = rotaDe(a);
    recado(troca ? 'Página trocada. O adesivo continua o mesmo.' : `${a.modelo} está no ar.`);
  });
  const negar = () => {
    confira.hidden = !confira.hidden;
    for (const b of [errado, nao]) b.setAttribute('aria-expanded', String(!confira.hidden));
  };
  const certo = el('button', { type: 'button', class: 'bot', onclick: confirmar }, 'Abriu certo');
  const errado = el('button', { type: 'button', class: 'liga', 'aria-expanded': 'false', onclick: negar }, 'Não abriu');
  const sim = el('button', { type: 'button', class: 'cx', onclick: confirmar }, 'Sim');
  const nao = el('button', { type: 'button', class: 'cx', 'aria-expanded': 'false', onclick: negar }, 'Não');
  const abrir = el('a', { class: 'bot', href: link, target: '_blank', rel: 'noopener', onclick: () => {
    abrir.classList.add('vazio');
    sim.classList.add('cheio');
  } }, 'Abrir link do QR');

  const conferir = troca
    ? [`A campanha **${a.slug}** está ativa em ${u.nome}.`, 'Os códigos antigos foram apagados antes de colar os novos.', 'No fim, você clicou em **Salvar e fechar**.']
    : [`A campanha foi criada em ${u.nome} e está ativa.`, `A **URL da Campanha** é **${a.slug}**, e nenhuma outra campanha usa a mesma.`, 'O código do **Header tags** foi colado inteiro.'];
  const confira = el('div', { class: 'cinzento confira', hidden: true }, el('p', {}, el('strong', {}, 'Confira no Alpes.one')),
    el('ol', {}, conferir.map((t) => el('li', {}, rico(t)))),
    el('a', { class: 'liga', href: rotaDe(a, 'refazer'), onclick: () => esquecerGuia(a) }, 'Voltar e copiar de novo'));

  palco(raiz, { titulo: `Testar ${a.modelo}`, classe: 'grande', topo: quem(a), ...lado(a, link),
    corpo: el('div', { class: 'corpo teste' }, barras(3, a),
      el('div', { class: 'so-pc' }, el('h2', {}, 'Leia o QR com o celular'),
        el('p', {}, troca ? 'Tem que abrir a página nova.' : `Tem que abrir direto a página do ${a.modelo} no site.`),
        el('div', { class: 'linha' }, certo, errado)),
      el('div', { class: 'so-cel' }, el('h2', {}, 'Abra o link do QR'), el('p', {}, 'É o mesmo que apontar a câmera para o adesivo.'), abrir,
        el('p', { class: 'pergunta' }, troca ? 'Caiu na página nova?' : `Caiu direto na página do ${a.modelo}?`),
        el('div', { class: 'duas' }, sim, nao)),
      erro, confira) });
});
