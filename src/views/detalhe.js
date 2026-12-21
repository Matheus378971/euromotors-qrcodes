import { el, baixar } from '../dom.js';
import { UNIDADES } from '../config.js';
import { obterAdesivo, listarHistorico, alterarDestino, definirAtivo } from '../service/adesivos.js';
import { buildRedirect } from '../lib/redirect.js';
import { permalinkSeguro } from '../lib/unidade.js';
import { qrSvg, qrPngBlob } from '../lib/qr.js';

function blocoCopiar(titulo, instrucao, texto) {
  const area = el('textarea', { readonly: true, rows: 3 });
  area.value = texto;
  const botao = el('button', { type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(texto); botao.textContent = 'Copiado!'; }
    catch { area.select(); botao.textContent = 'Selecionado: use Ctrl+C'; }
  } }, 'Copiar');
  return el('div', { class: 'bloco' }, el('h3', {}, titulo), el('p', {}, instrucao), area, botao);
}

function fmtData(s) { return s ? new Date(s).toLocaleString('pt-BR') : ''; }

export async function renderDetalhe(raiz, client, id, ativo = () => true) {
  const falha = (msg) => {
    if (!ativo()) return;
    const p = el('p', { class: 'erro', role: 'alert' });
    p.textContent = msg;
    raiz.replaceChildren(p, el('a', { href: '#/' }, 'Voltar'));
  };
  try {
    await montar();
  } catch (e) {
    falha(e?.message || 'Não foi possível carregar o adesivo.');
  }

  async function montar() {
  if (ativo()) raiz.append(el('p', {}, 'Carregando…'));
  let a;
  a = await obterAdesivo(client, id);
  if (!ativo()) return;

  const permalink = permalinkSeguro(a.unidade, a.slug);
  if (!permalink) {
    throw new Error(`Unidade desconhecida na configuração: ${a.unidade}. Cadastre o domínio em src/config.js.`);
  }
  const sufixo = `${a.slug}-${a.unidade}`;
  const erro = el('p', { class: 'erro', role: 'alert' });
  // Erro do formulário de destino fica logo abaixo do botão (o `erro` da página fica no fim).
  const erroDestino = el('p', { class: 'erro', role: 'alert' });
  const sec = el('section', {});

  const preview = el('div', { class: 'qr' });
  preview.innerHTML = qrSvg(permalink);
  const baixarPng = el('button', { type: 'button', onclick: async () => {
    try { baixar(await qrPngBlob(permalink, 1000), `qr-${sufixo}.png`); } catch (e) { erro.textContent = e.message; } } }, 'Baixar PNG');
  const baixarSvg = el('button', { type: 'button', onclick: () =>
    baixar(new Blob([qrSvg(permalink)], { type: 'image/svg+xml' }), `qr-${sufixo}.svg`) }, 'Baixar SVG');

  const blocos = el('div', {});
  function desenharBlocos(destino) {
    const r = buildRedirect(destino);
    blocos.replaceChildren(
      el('h2', {}, 'Cole no Alpes.one'),
      blocoCopiar('Header tags', 'Cole no campo Header tags da aba Tags da campanha.', r.header),
      blocoCopiar('Body tags', 'Cole no campo Body tags da aba Tags da campanha.', r.body));
  }

  const novo = el('input', { type: 'url', required: true, placeholder: 'https://…' });
  const previa = el('pre', { class: 'previa' });
  novo.addEventListener('input', () => {
    try { const r = buildRedirect(novo.value); previa.textContent = `${r.header}\n${r.body}`; erroDestino.textContent = ''; }
    catch (e) { previa.textContent = ''; erroDestino.textContent = novo.value ? e.message : ''; }
  });
  const destinoAtual = el('p', {}, 'Destino atual: ', el('code', {}, a.destino));
  const historico = el('ul', { class: 'historico' });
  async function carregarHistorico() {
    try {
      const h = await listarHistorico(client, a.id);
      historico.replaceChildren(...(h.length ? h.map((x) => el('li', {},
        `${fmtData(x.alterado_em)}: ${x.destino_anterior ?? '(início)'} → ${x.destino_novo}`))
        : [el('li', {}, 'Nenhuma alteração de destino ainda.')]));
    } catch (e) { historico.replaceChildren(el('li', { class: 'erro' }, e.message)); }
  }

  const situacao = el('strong', {}, a.ativo ? 'Ativo' : 'Inativo');
  const alternar = el('button', { type: 'button', onclick: async () => {
    erro.textContent = '';
    try { a = await definirAtivo(client, a.id, !a.ativo); } catch (e) { erro.textContent = e.message; return; }
    situacao.textContent = a.ativo ? 'Ativo' : 'Inativo';
    alternar.textContent = a.ativo ? 'Desativar' : 'Ativar';
  } }, a.ativo ? 'Desativar' : 'Ativar');

  const form = el('form', { onsubmit: async (e) => {
    e.preventDefault(); erroDestino.textContent = '';
    try {
      a = await alterarDestino(client, a.id, novo.value.trim(), permalink);
      destinoAtual.replaceChildren('Destino atual: ', el('code', {}, a.destino));
      desenharBlocos(a.destino);
      novo.value = ''; previa.textContent = '';
      await carregarHistorico();
    } catch (err) { erroDestino.textContent = err.message; }
  } }, el('label', {}, 'Novo destino (página do carro no site)', novo),
  el('p', {}, 'Linha nova (Header tags e Body tags):'), previa,
  el('button', { type: 'submit' }, 'Salvar novo destino'), erroDestino);

  desenharBlocos(a.destino);
  sec.append(
    el('a', { href: '#/' }, '← Voltar'),
    el('h1', {}, a.modelo),
    el('p', {}, UNIDADES[a.unidade]?.nome ?? a.unidade, ' · ', situacao),
    el('p', { class: 'permalink' }, 'Link permanente: ', el('a', { href: permalink }, permalink)),
    preview, el('div', { class: 'barra' }, baixarPng, baixarSvg),
    el('p', { class: 'aviso' }, 'Não exclua nem desative esta campanha no Alpes.one enquanto o adesivo estiver colado'),
    blocos,
    el('h2', {}, 'Alterar destino'), destinoAtual, form,
    el('h2', {}, 'Histórico'), historico,
    el('h2', {}, 'Situação do adesivo'), alternar, erro);
  if (!ativo()) return;
  raiz.replaceChildren(sec);
  carregarHistorico();
  }
}
