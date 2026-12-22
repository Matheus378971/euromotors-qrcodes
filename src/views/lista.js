import { baixar, el, preencher } from '../dom.js';
import { icone } from '../icones.js';
import { UNIDADES } from '../config.js';
import { rotaDe } from '../rotas.js';
import { abrirAlpes, carregar, mensagem, montar, nomeUnidade, ocupar, pc, recado, rico, situacao, unidadeDe } from '../pecas.js';
import { apagarAdesivo, desfazerApagar, listarAdesivos } from '../service/adesivos.js';
import { noAr, paginaAntiga } from '../lib/situacao.js';
import { linkCurto } from '../lib/pagina.js';
import { permalinkSeguro } from '../lib/unidade.js';
import { qrSvg } from '../lib/qr.js';
import { slugify } from '../lib/slug.js';
import { toCsv } from '../lib/csv.js';

function linha(a, aoApagar) {
  const u = unidadeDe(a);
  const link = permalinkSeguro(a.unidade, a.slug);
  const publicado = noAr(a);
  const miniatura = el('span', { class: 'thumb' });
  if (link) miniatura.innerHTML = qrSvg(link).replace('<svg ', '<svg aria-hidden="true" ');
  return el('li', { class: 'it' }, miniatura,
    el('div', { class: 'nome' }, el('a', { class: 'syn', href: rotaDe(a, publicado ? '' : 'publicar') }, a.modelo, icone('abre')),
      el('span', { class: 'cinza' }, a.slug)),
    el('div', { class: 'dados' }, el('span', {}, nomeUnidade(u)),
      el('span', { class: 'pagina' }, linkCurto(paginaAntiga(a) ?? a.destino, u.dominio)), el('span', {}, situacao(publicado))),
    el('a', { class: 'liga acao', href: rotaDe(a, publicado ? 'trocar' : 'publicar') }, publicado ? 'Trocar página' : 'Continuar'),
    el('button', { type: 'button', class: 'lixo', title: 'Apagar', 'aria-label': `Apagar ${a.modelo}`, onclick: () => aoApagar(a) }, icone('lixeira')));
}

// Pergunta antes de apagar e lembra de retirar os códigos da campanha. `depois` roda com a janela já fechada.
function perguntar(a, apagar, depois) {
  const erro = el('p', { class: 'ajuda erro', role: 'alert' });
  const sim = el('button', { type: 'button', class: 'bot perigo', onclick: () => ocupar([sim], async () => {
    try { await apagar(); } catch (e) { erro.textContent = mensagem(e); return; }
    janela.close();
    depois();
  }) }, 'Apagar');
  const janela = el('dialog', { 'aria-labelledby': 'apagar-titulo', onclose: () => janela.remove(),
    onclick: (e) => { if (e.target === janela) janela.close(); } },
  el('div', { class: 'caixa' }, el('h2', { id: 'apagar-titulo' }, `Apagar ${a.modelo}?`),
    el('div', { class: 'aviso corte' }, a.destino_publicado
      ? [el('p', {}, rico(`Ao apagar este QR, retire também os códigos de **Header tags** e **Body tags** da campanha **${a.slug}** no Alpes.one.`)),
        el('p', {}, 'Sem isso, o adesivo impresso continua abrindo a página do carro.')]
      : el('p', {}, rico(`Se você já criou a campanha **${a.slug}** no Alpes.one, retire também os códigos de **Header tags** e **Body tags**.`)),
    abrirAlpes({ class: 'liga' }, 'Abrir Alpes.one')),
    erro,
    el('div', { class: 'acoes' }, el('button', { type: 'button', class: 'cx', autofocus: true, onclick: () => janela.close() }, 'Cancelar'), sim)));
  document.body.append(janela);
  janela.showModal();
}

function faixaDoQueFalta(a) {
  const troca = paginaAntiga(a);
  return el('section', { class: 'entre falta corte', 'aria-label': 'O que falta fazer' },
    el('div', {}, el('h2', {}, `Falta publicar ${troca ? 'a página nova do' : 'o'} ${a.modelo}`),
      el('p', {}, troca ? 'Até lá, o QR continua abrindo a antiga.' : `O QR de ${unidadeDe(a).nome} só funciona depois disso.`)),
    el('a', { class: 'bot', href: rotaDe(a, 'publicar') }, 'Continuar'));
}

export const renderLista = (raiz, { client, ativo }) => carregar(raiz, ativo, () => listarAdesivos(client), (todos) => {
  let filtro = '';
  const linhas = new Map(todos.map((a) => [a, linha(a, aoApagar)]));
  const titulo = el('h1', { tabindex: -1 }, 'Adesivos');
  const falta = el('div');
  const itens = el('ul', { class: 'itens' });
  const vazia = el('p', { class: 'nada' });
  const busca = el('input', { type: 'search', placeholder: 'Buscar modelo', 'aria-label': 'Buscar adesivo', oninput: desenhar });
  const botoes = [['', { nome: 'Todos', curto: 'Todos' }], ...Object.entries(UNIDADES)].map(([chave, u]) => {
    const conta = el('span');
    const n = el('button', { type: 'button', onclick: () => { filtro = chave; desenhar(); } }, nomeUnidade(u), ' ', conta);
    return { chave, conta, n };
  });
  const filtros = el('div', { class: 'entre filtros' },
    el('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar por unidade' }, botoes.map((b) => b.n)),
    el('div', { class: 'busca' }, icone('lupa'), busca));
  const colunas = el('div', { class: 'colunas', 'aria-hidden': 'true' },
    ['Adesivo', 'Unidade', 'Página que abre', 'Situação'].map((c) => el('span', {}, c)));
  const planilha = el('div', { class: 'planilha' }, el('button', { type: 'button', class: 'liga', onclick: () =>
    baixar(new Blob([toCsv(todos)], { type: 'text/csv;charset=utf-8' }), 'adesivos.csv') }, 'Baixar planilha com todos os adesivos'));

  function desenhar() {
    const palavras = slugify(busca.value).split('-');
    const visiveis = todos.filter((a) => (!filtro || a.unidade === filtro)
      && palavras.every((p) => slugify(`${a.modelo} ${a.slug}`).includes(p)));
    const pendente = todos.find((a) => !noAr(a));
    preencher(falta, pendente && faixaDoQueFalta(pendente));
    for (const { chave, conta, n } of botoes) {
      conta.textContent = `(${todos.filter((a) => !chave || a.unidade === chave).length})`;
      n.setAttribute('aria-pressed', String(chave === filtro));
    }
    preencher(itens, visiveis.map((a) => linhas.get(a)));
    preencher(vazia, rico(todos.length ? 'Nenhum adesivo encontrado.' : 'Nenhum adesivo ainda. Crie o primeiro em **Novo**.'));
    colunas.hidden = itens.hidden = !visiveis.length;
    vazia.hidden = !!visiveis.length;
    filtros.hidden = planilha.hidden = !todos.length;
  }

  function aoApagar(a) {
    perguntar(a, () => apagarAdesivo(client, a), () => {
      const lugar = todos.indexOf(a);
      todos.splice(lugar, 1);
      desenhar();
      const desfazer = async () => {
        try { await desfazerApagar(client, a); } catch (e) { fechar = recado(mensagem(e), 'Desfazer', desfazer); return; }
        fechar();
        todos.splice(lugar, 0, a);
        desenhar();
      };
      let fechar = recado(`${a.modelo} apagado.`, 'Desfazer', desfazer);
      titulo.focus({ preventScroll: true });
    });
  }

  desenhar();
  montar(raiz, 'lista', 'Adesivos',
    el('div', { class: 'entre cab' }, titulo, el('a', { class: 'novo', href: '#/novo' }, 'Novo', pc(' adesivo'))),
    falta, filtros, el('div', {}, colunas, itens, vazia), planilha);
}, false);
