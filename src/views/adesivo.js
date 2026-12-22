import { baixar, el } from '../dom.js';
import { icone } from '../icones.js';
import { rotaDe } from '../rotas.js';
import { comAdesivo, enderecoImpresso, lado, mensagem, nomeUnidade, palco, situacao, unidadeDe, volta } from '../pecas.js';
import { noAr, paginaAntiga } from '../lib/situacao.js';
import { partesDoLink } from '../lib/pagina.js';
import { qrPngBlob, qrSvg } from '../lib/qr.js';

function pagina(titulo, link) {
  const [site, resto] = partesDoLink(link);
  return el('div', { class: 'destino' }, el('h2', {}, titulo),
    el('a', { href: link, target: '_blank', rel: 'noopener' }, el('span', { class: 'cinza' }, site), el('strong', {}, resto)));
}

export const renderAdesivo = (raiz, { client, id, ativo }) => comAdesivo(raiz, { client, id, ativo }, (a, link) => {
  const publicado = noAr(a);
  const antiga = paginaAntiga(a);
  const arquivo = `${a.slug}-${a.unidade}`;
  const erro = el('p', { class: 'ajuda', role: 'alert' });
  const botaoDeBaixar = (rotulo, tipo, gerar) => el('button', { type: 'button', class: 'cx larga', onclick: async () => {
    erro.textContent = '';
    try { baixar(await gerar(), `${arquivo}.${tipo.toLowerCase()}`); } catch (e) { erro.textContent = mensagem(e); }
  } }, el('span', {}, rotulo), el('span', {}, tipo));

  palco(raiz, { titulo: a.modelo, classe: 'junto', qr: lado(a, link).qr,
    topo: [volta(), el('h1', {}, a.modelo), el('div', { class: 'linha' }, el('span', {}, nomeUnidade(unidadeDe(a))), situacao(publicado))],
    corpo: el('div', { class: 'corpo' },
      antiga && pagina('Quem lê o QR ainda cai aqui', antiga),
      pagina(publicado ? 'Quem lê o QR cai aqui' : antiga ? 'Depois de publicar, vai cair aqui' : 'Depois de publicar, quem lê o QR cai aqui', a.destino),
      el('div', { class: 'linha' }, publicado
        ? [el('a', { class: 'bot', href: rotaDe(a, 'trocar') }, 'Trocar página'), el('a', { class: 'liga', href: rotaDe(a, 'publicar') }, 'Ver os códigos')]
        : [el('a', { class: 'bot', href: rotaDe(a, 'publicar') }, 'Continuar'), el('a', { class: 'liga', href: rotaDe(a, 'trocar') }, 'Trocar página')])),
    extra: el('div', { class: 'extra' }, el('div', { class: 'so-pc' }, enderecoImpresso(link)),
      el('div', { class: 'pilha' },
        botaoDeBaixar('Baixar para a gráfica', 'SVG', () => new Blob([qrSvg(link)], { type: 'image/svg+xml' })),
        botaoDeBaixar('Baixar para tela', 'PNG', () => qrPngBlob(link, 1000)), erro),
      el('div', { class: 'nota' }, icone('cadeado'),
        el('p', {}, 'Com o adesivo no carro, nunca apague a campanha correspondente no Alpes.one.'))) });
});
