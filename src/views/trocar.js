import { el } from '../dom.js';
import { rotaDe } from '../rotas.js';
import { barras, campo, comAdesivo, focarErro, lado, mensagem, nomeUnidade, ocupar, palco, unidadeDe, volta } from '../pecas.js';
import { alterarDestino } from '../service/adesivos.js';
import { noAr, paginaAntiga } from '../lib/situacao.js';
import { erroPagina, partesDoLink } from '../lib/pagina.js';

export const renderTrocar = (raiz, { client, id, ativo }) => comAdesivo(raiz, { client, id, ativo }, (a, link) => {
  const publicado = noAr(a);
  const [site, resto] = partesDoLink(paginaAntiga(a) ?? a.destino);
  const nova = campo({ id: 'nova', rotulo: 'Vai abrir', type: 'url', placeholder: 'https://', dica: 'Abra o carro no site da unidade e copie o endereço.' });
  const erro = el('p', { class: 'ajuda erro', role: 'alert' });
  const botao = el('button', { type: 'submit', class: 'bot' }, 'Salvar página');

  const corpo = el('form', { class: 'corpo', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    erro.textContent = '';
    const pagina = nova.entrada.value.trim();
    nova.erro(erroPagina(pagina, link) || (publicado && pagina === a.destino ? 'Essa já é a página que abre hoje.' : ''));
    if (focarErro(corpo)) return undefined;
    return ocupar([botao], async () => {
      try {
        const salvo = await alterarDestino(client, a.id, pagina, link);
        location.hash = rotaDe(salvo, noAr(salvo) ? '' : 'publicar'); // voltou para a que já está publicada: nada a fazer
      } catch (falha) { erro.textContent = mensagem(falha); }
    });
  } },
  el('h1', { class: 'so-cel' }, 'Trocar página'), barras(1, a, true),
  el('div', { class: 'hoje' }, el('span', {}, publicado || paginaAntiga(a) ? 'Hoje abre' : 'Página escolhida'), ' ',
    el('span', { class: 'cinza' }, site, el('wbr'), resto)),
  nova.no, el('p', { class: 'cinzento' }, 'O adesivo continua o mesmo. O QR só abre a página nova depois de publicar.'), erro, botao);

  palco(raiz, { titulo: `Trocar página do ${a.modelo}`, corpo, qr: lado(a, link).qr,
    topo: [el('span', { class: 'so-pc' }, volta(rotaDe(a), a.modelo)), el('span', { class: 'so-cel' }, volta(rotaDe(a), 'Voltar')),
      el('h1', { class: 'so-pc' }, 'Trocar página'), el('h2', { class: 'so-cel' }, a.modelo), el('p', { class: 'so-cel' }, nomeUnidade(unidadeDe(a)))],
    extra: el('div', { class: 'extra so-pc' }, el('h2', {}, 'O adesivo continua o mesmo'),
      el('p', {}, 'Não precisa imprimir nem colar de novo. Só muda a página que ele abre.')) });
});
