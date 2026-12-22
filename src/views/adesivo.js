import { baixar, el } from '../dom.js';
import { icone } from '../icones.js';
import { rotaDe } from '../rotas.js';
import { campo, comAdesivo, enderecoImpresso, lado, mensagem, nomeUnidade, ocupar, palco, situacao, unidadeDe, volta } from '../pecas.js';
import { noAr, paginaAntiga } from '../lib/situacao.js';
import { partesDoLink } from '../lib/pagina.js';
import { qrPngBlob, qrSvg } from '../lib/qr.js';
import { carregarArte, carregarLetras } from '../modelo/carregar.js';
import { letraQueFalta, limparNome } from '../modelo/compor.js';
import { adesivoPdf } from '../modelo/pdf.js';
import { adesivoSvg, contornoDoNome } from '../modelo/previa.js';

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
  const botaoDeBaixar = (rotulo, tipo, gerar) => {
    const botao = el('button', { type: 'button', class: 'cx larga', onclick: () => ocupar([botao], async () => {
      erro.textContent = '';
      try {
        const blob = await gerar();
        if (blob) baixar(blob, `${arquivo}.${tipo.toLowerCase()}`);
      } catch (e) { erro.textContent = mensagem(e); }
    }) }, el('span', {}, rotulo), el('span', {}, tipo));
    return botao;
  };

  // Adesivo no modelo: o nome vem do carro, pode mudar, e a prévia acompanha.
  let letras = null;
  const nome = campo({ id: 'nome', rotulo: 'Nome no adesivo', value: a.modelo, maxlength: 60, dica: 'Vem do modelo. Mude se quiser outro texto impresso.' });
  const previas = ['so-pc', 'so-cel'].map((onde) => el('div', { class: `previa ${onde}`, role: 'img' }));
  for (const p of previas) p.innerHTML = adesivoSvg({ link, nome: '', letras });
  const escrito = () => limparNome(nome.entrada.value);
  function atualizar() {
    const falta = letras ? letraQueFalta(escrito(), letras) : '';
    nome.erro(falta && `A fonte do adesivo não tem “${falta}”.`);
    for (const p of previas) {
      p.setAttribute('aria-label', `Adesivo pronto: ${escrito() || 'sem nome'}`);
      p.querySelector('.impresso').setAttribute('d', contornoDoNome({ link, nome: falta ? '' : escrito(), letras }));
    }
    return !falta;
  }
  async function gerarPdf() {
    letras = await carregarLetras(client);
    if (!atualizar()) { nome.entrada.focus(); return null; }
    return new Blob([adesivoPdf({ link, nome: escrito(), letras, arte: await carregarArte() })], { type: 'application/pdf' });
  }
  nome.entrada.addEventListener('input', atualizar);
  atualizar();
  carregarLetras(client).then((l) => { letras = l; atualizar(); }, () => { /* o botão de baixar avisa */ });

  const { qr } = lado(a, link);
  qr.classList.add('so-cel');
  palco(raiz, { titulo: a.modelo, classe: 'junto', qr: [previas[0], qr], rotulo: 'Adesivo',
    topo: [volta(), el('h1', {}, a.modelo), el('div', { class: 'linha' }, el('span', {}, nomeUnidade(unidadeDe(a))), situacao(publicado))],
    corpo: el('div', { class: 'corpo' },
      antiga && pagina('Quem lê o QR ainda cai aqui', antiga),
      pagina(publicado ? 'Quem lê o QR cai aqui' : antiga ? 'Depois de publicar, vai cair aqui' : 'Depois de publicar, quem lê o QR cai aqui', a.destino),
      el('div', { class: 'linha' }, publicado
        ? [el('a', { class: 'bot', href: rotaDe(a, 'trocar') }, 'Trocar página'), el('a', { class: 'liga', href: rotaDe(a, 'publicar') }, 'Ver os códigos')]
        : [el('a', { class: 'bot', href: rotaDe(a, 'publicar') }, 'Continuar'), el('a', { class: 'liga', href: rotaDe(a, 'trocar') }, 'Trocar página')]),
      nome.no),
    extra: el('div', { class: 'extra' }, previas[1], el('div', { class: 'so-pc' }, enderecoImpresso(link)),
      el('div', { class: 'pilha' },
        botaoDeBaixar('Baixar adesivo pronto', 'PDF', gerarPdf),
        botaoDeBaixar('Só o QR, para a gráfica', 'SVG', () => new Blob([qrSvg(link)], { type: 'image/svg+xml' })),
        botaoDeBaixar('Só o QR, para tela', 'PNG', () => qrPngBlob(link, 1000)), erro),
      el('div', { class: 'nota' }, icone('cadeado'),
        el('p', {}, 'Com o adesivo no carro, nunca apague a campanha correspondente no Alpes.one.'))) });
});
