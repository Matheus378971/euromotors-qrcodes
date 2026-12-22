import { el, preencher } from '../dom.js';
import { icone } from '../icones.js';
import { UNIDADES } from '../config.js';
import { rotaDe } from '../rotas.js';
import { barras, campo, enderecoImpresso, focarErro, mensagem, nomeUnidade, ocupar, palco, volta } from '../pecas.js';
import { esquecerGuia } from '../guia.js';
import { criarAdesivo, SlugDuplicadoError } from '../service/adesivos.js';
import { slugDigitado, slugify, suggestSlug } from '../lib/slug.js';
import { buildPermalink } from '../lib/permalink.js';
import { erroPagina } from '../lib/pagina.js';
import { qrSvg } from '../lib/qr.js';

export function renderNovo(raiz, { client }) {
  let unidade = Object.keys(UNIDADES)[0];
  let personalizada = false; // até a pessoa mexer, a URL acompanha o modelo

  const dominio = el('span', { class: 'dominio' });
  const modelo = campo({ id: 'modelo', rotulo: 'Modelo do carro', placeholder: 'BMW iX3' });
  const url = campo({ id: 'url', rotulo: 'URL do QR code', placeholder: 'qr-bmw-ix3', inputmode: 'url', autocapitalize: 'none', spellcheck: 'false',
    em: (n) => el('div', { class: 'prefixo' }, dominio, n) });
  const destino = campo({ id: 'destino', rotulo: 'Página do carro no site', type: 'url', placeholder: 'https://',
    dica: 'Abra o carro no site da unidade e copie o endereço.' });
  const botao = el('button', { type: 'submit', class: 'bot' }, 'Criar adesivo');
  const erro = el('p', { class: 'ajuda erro', role: 'alert' });

  const qr = el('div', { class: 'qr', role: 'img' });
  const nomePc = el('h2');
  const nomeCel = el('h2', { class: 'so-cel' });
  const finalCel = el('p', { class: 'so-cel perma' });
  const impresso = el('div');

  const link = () => {
    const slug = slugify(url.entrada.value);
    return slug && buildPermalink(UNIDADES[unidade].dominio, slug);
  };

  function atualizar() {
    if (!personalizada) url.entrada.value = suggestSlug(modelo.entrada.value);
    url.erro();
    dominio.textContent = `${UNIDADES[unidade].dominio}/`;
    nomePc.textContent = nomeCel.textContent = modelo.entrada.value.trim();
    const l = link();
    finalCel.textContent = l && `/${slugify(url.entrada.value)}`;
    preencher(impresso, l && enderecoImpresso(l));
    qr.setAttribute('aria-label', l ? 'Prévia do QR code' : 'O QR aparece aqui');
    if (l) qr.innerHTML = qrSvg(l);
    else preencher(qr, el('p', {}, 'Digite o modelo para ver o QR.'));
  }

  modelo.entrada.addEventListener('input', atualizar);
  url.entrada.addEventListener('input', () => {
    const antesDoCursor = slugDigitado(url.entrada.value.slice(0, url.entrada.selectionStart));
    const certo = slugDigitado(url.entrada.value);
    if (certo !== url.entrada.value) {
      url.entrada.value = certo;
      url.entrada.setSelectionRange(antesDoCursor.length, antesDoCursor.length);
    }
    personalizada = true;
    atualizar();
  });
  const terminar = () => {
    url.entrada.value = slugify(url.entrada.value);
    if (url.entrada.value) return;
    personalizada = false; // campo vazio volta a acompanhar o modelo
    atualizar();
  };
  url.entrada.addEventListener('change', terminar);
  url.entrada.addEventListener('blur', terminar);

  const corpo = el('form', { class: 'corpo', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    erro.textContent = '';
    terminar();
    const dados = { unidade, modelo: modelo.entrada.value.trim(), slug: url.entrada.value, destino: destino.entrada.value.trim() };
    modelo.erro(dados.modelo ? '' : 'Escreva o modelo do carro.');
    url.erro(dados.slug || !dados.modelo ? '' : 'Escreva o final da URL.');
    destino.erro(erroPagina(dados.destino, link()));
    if (focarErro(corpo)) return undefined;
    return ocupar([botao], async () => {
      try {
        const a = await criarAdesivo(client, dados);
        esquecerGuia(a);
        location.hash = rotaDe(a, 'publicar');
      } catch (falha) {
        if (!(falha instanceof SlugDuplicadoError)) { erro.textContent = mensagem(falha); return; }
        url.erro(`Já existe um adesivo com esse link em ${UNIDADES[unidade].nome}. Mude o final da URL.`);
        focarErro(corpo);
      }
    });
  } },
  el('h1', { class: 'so-cel' }, 'Novo adesivo'), barras(1),
  el('fieldset', {}, el('legend', {}, 'Unidade'), el('div', { class: 'radios' }, Object.entries(UNIDADES).map(([chave, u]) =>
    el('label', {}, el('input', { type: 'radio', name: 'unidade', value: chave, checked: chave === unidade,
      onchange: () => { unidade = chave; atualizar(); } }), el('span', {}, nomeUnidade(u)))))),
  modelo.no, url.no, destino.no,
  el('p', { class: 'so-cel peq' }, 'O QR vai impresso no carro. Depois de criar, ele não muda.'), erro, botao);

  atualizar();
  palco(raiz, { titulo: 'Novo adesivo', topo: [volta(), el('h1', { class: 'so-pc' }, 'Novo adesivo'), nomeCel, finalCel], corpo, qr,
    rotulo: 'Prévia do QR',
    extra: el('div', { class: 'extra so-pc' }, el('div', { class: 'pilha' }, nomePc, impresso),
      el('div', { class: 'nota' }, icone('cadeado'), el('p', {}, 'Este link vai impresso no carro. Depois de criar, ele não muda mais.'))) });
}
