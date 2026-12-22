// Peças usadas por mais de uma tela.
import { el, preencher } from './dom.js';
import { icone } from './icones.js';
import { rotaDe } from './rotas.js';
import { ALPES_CAMPANHAS, UNIDADES } from './config.js';
import { qrSvg } from './lib/qr.js';
import { permalinkSeguro } from './lib/unidade.js';
import { partesDoLink } from './lib/pagina.js';
import { paginaAntiga } from './lib/situacao.js';
import { AdesivoNaoEncontradoError, obterAdesivo } from './service/adesivos.js';

// Textos que mudam entre computador e celular (o estilo mostra só um deles).
export const pc = (...f) => el('span', { class: 'so-pc' }, f);
export const cel = (...f) => el('span', { class: 'so-cel' }, f);

// '**Criar**' vira negrito.
export const rico = (texto) => texto.split('**').map((t, i) => (i % 2 ? el('strong', {}, t) : t));

export const unidadeDe = (a) => UNIDADES[a.unidade] ?? { nome: a.unidade, curto: a.unidade };
export const nomeUnidade = (u) => (u.nome === u.curto ? u.nome : [pc(u.nome), cel(u.curto)]);

export const volta = (href = '#/', rotulo = 'Adesivos') => el('a', { class: 'liga volta', href }, icone('volta'), rotulo);
export const abrirAlpes = (attrs, ...rotulo) =>
  el('a', { href: ALPES_CAMPANHAS, target: '_blank', rel: 'noopener', ...attrs }, rotulo);

export const situacao = (publicado) => (publicado
  ? el('span', { class: 'situ' }, icone('noAr'), 'No ar')
  : el('span', { class: 'tarja corte' }, 'Falta publicar'));

export const semResposta = (e) => /fetch|network|load failed/i.test(e?.message);

export function mensagem(e) {
  const m = e?.message ?? '';
  if (semResposta(e)) return 'Sem resposta do servidor. Confira a internet e tente de novo.';
  if (/jwt/i.test(m)) return 'Seu acesso expirou. Saia e entre de novo.';
  if (e?.name && !/^(Type|Reference|Syntax)?Error$/.test(e.name)) return m; // erros do painel já explicam o que fazer
  return `Não deu certo. Tente de novo em instantes. (${m})`;
}

export function montar(raiz, classe, titulo, ...filhos) {
  raiz.className = classe;
  document.title = `${titulo} | Euro Motors`;
  return preencher(raiz, filhos);
}

// Busca os dados e desenha. A tela anterior fica até lá; se demorar, aparece "Carregando…".
export async function carregar(raiz, ativo, buscar, desenhar, comVolta = true) {
  const espera = setTimeout(() => { if (ativo()) montar(raiz, 'lista', 'Carregando', el('p', { class: 'nada' }, 'Carregando…')); }, 400);
  try {
    const dados = await buscar();
    if (ativo()) desenhar(dados);
  } catch (e) {
    if (!ativo()) return;
    montar(raiz, 'lista', 'Aviso', comVolta && volta(), el('p', { class: 'nada', role: 'alert' }, mensagem(e)),
      !(e instanceof AdesivoNaoEncontradoError)
        && el('button', { type: 'button', class: 'cx', onclick: () => carregar(raiz, ativo, buscar, desenhar, comVolta) }, 'Tentar de novo'));
  } finally { clearTimeout(espera); }
}

export function comAdesivo(raiz, { client, id, ativo }, desenhar) {
  return carregar(raiz, ativo, () => obterAdesivo(client, id), (a) => {
    const link = permalinkSeguro(a.unidade, a.slug);
    if (!link) throw new Error(`unidade ${a.unidade} não está em src/config.js`);
    desenhar(a, link);
  });
}

// Impede o clique repetido. Se a ação levou para outra tela, os botões não voltam.
export async function ocupar(botoes, gravar) {
  const tela = location.hash;
  botoes.forEach((b) => { b.disabled = true; });
  try { await gravar(); } finally { if (location.hash === tela) botoes.forEach((b) => { b.disabled = false; }); }
}

// Aviso no rodapé. Vale para a tela em que apareceu; sem ação para tomar, some sozinho.
export function recado(texto, acao, aoClicar) {
  const lugar = document.getElementById('avisos') ?? document.body.appendChild(el('div', { id: 'avisos', role: 'status' }));
  const tela = location.hash;
  const botao = acao && el('button', { type: 'button', class: 'liga', onclick: () => ocupar([botao], aoClicar) }, acao);
  const n = el('div', { class: 'recado' }, el('span', {}, texto), botao);
  const sair = () => { if (location.hash !== tela) fechar(); };
  const fechar = () => { n.remove(); window.removeEventListener('hashchange', sair); };
  window.addEventListener('hashchange', sair);
  if (!acao) setTimeout(fechar, 6000).unref?.();
  preencher(lugar, n);
  return fechar;
}

// Campo com rótulo, dica e erro. `em` envolve a entrada (prefixo do link, botão de mostrar a senha).
export function campo({ id, rotulo, dica, em = (n) => n, ...attrs }) {
  const entrada = el('input', { id, type: 'text', autocomplete: 'off', 'aria-describedby': `${id}-dica ${id}-erro`, ...attrs });
  const linhaDica = el('p', { class: 'ajuda', id: `${id}-dica` }, dica);
  const linhaErro = el('p', { class: 'ajuda erro', id: `${id}-erro`, role: 'alert' });
  const erro = (texto = '') => {
    linhaErro.textContent = texto;
    linhaDica.hidden = !!texto;
    if (texto) entrada.setAttribute('aria-invalid', 'true');
    else entrada.removeAttribute('aria-invalid');
  };
  entrada.addEventListener('input', () => erro());
  return { entrada, erro, no: el('div', { class: 'campo' }, el('label', { for: id }, rotulo), em(entrada), linhaDica, linhaErro) };
}

// Leva a pessoa ao primeiro campo com erro; devolve se havia algum.
export function focarErro(form) {
  const ruim = form.querySelector('[aria-invalid]');
  ruim?.focus();
  return !!ruim;
}

export function figuraQr(link, rotulo) {
  const n = el('div', { class: 'qr', role: 'img', 'aria-label': rotulo });
  n.innerHTML = qrSvg(link);
  return n;
}

export const enderecoImpresso = (link) => {
  const [site, resto] = partesDoLink(link);
  return el('p', { class: 'perma' }, site, el('br'), el('strong', {}, resto));
};

// Lado branco: o que a pessoa faz. Lado preto: o que vai impresso.
export function palco(raiz, { titulo, classe = '', topo, corpo, qr, extra, rotulo = 'QR do adesivo' }) {
  montar(raiz, `palco ${classe}`.trim(), titulo,
    el('section', { class: 'branco' }, el('div', { class: 'id' }, topo), corpo),
    el('section', { class: 'preto', 'aria-label': rotulo }, qr, extra));
}

export const lado = (a, link) => ({
  qr: figuraQr(link, `QR code do ${a.modelo} de ${unidadeDe(a).nome}`),
  extra: el('div', { class: 'extra so-pc' }, enderecoImpresso(link)),
});

export const quem = (a) => [volta(), el('h1', {}, a.modelo), el('p', {}, nomeUnidade(unidadeDe(a)))];

// As três barras do topo. Etapa feita volta para a tela dela.
export function barras(atual, a, troca = a && paginaAntiga(a)) {
  const etapas = troca
    ? [['Página', 'trocar'], ['Publicar', 'publicar'], ['Testar']]
    : [['Criar', ''], ['Publicar', 'publicar'], ['Testar']];
  return el('ol', { class: 'barras', 'aria-label': 'Etapas' }, etapas.map(([nome, etapa], i) => {
    const n = i + 1;
    if (n < atual) return el('li', { class: 'feito' }, icone('feito'), el('a', { href: rotaDe(a, etapa) }, nome));
    return el('li', n === atual ? { class: 'agora', 'aria-current': 'step' } : {}, el('span', {}, nome));
  }));
}
