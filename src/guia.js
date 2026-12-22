// Passo a passo do Alpes.one: só o botão da vez fica preto, e o que já foi feito continua marcado ao voltar.
import { el, preencher } from './dom.js';
import { icone } from './icones.js';
import { cel, pc, rico } from './pecas.js';

const chaveDe = (a, jeito) => `guia:${jeito}:${a.id}:${a.destino}`;
const memoria = {
  ler(chave) { try { return Number(sessionStorage.getItem(chave)) || 0; } catch { return 0; } },
  gravar(chave, n) { try { sessionStorage.setItem(chave, n); } catch { /* sem memória, a guia só não lembra */ } },
};

export function esquecerGuia(a) {
  for (const jeito of ['criar', 'editar']) memoria.gravar(chaveDe(a, jeito), 0);
}

async function copiar(texto, visivel) {
  try { await navigator.clipboard.writeText(texto); return 'Copiado'; } catch { /* tenta do jeito antigo */ }
  getSelection().selectAllChildren(visivel);
  return document.execCommand?.('copy') ? 'Copiado' : 'Use Ctrl+C';
}

// passos: { texto, mostra?, copia?: { valor, visivel, oque }, abre?: attrs => link }
export function montarGuia(a, jeito, passos, fim) {
  const chave = chaveDe(a, jeito);
  let feitos = memoria.ler(chave);
  const avancar = (n) => { feitos = Math.max(feitos, n); memoria.gravar(chave, feitos); pintar(); };

  const linhas = passos.map(({ texto, mostra, copia, abre }, i) => {
    const numero = el('span');
    const botao = abre?.({ onclick: () => avancar(i + 1) })
      ?? (copia && el('button', { type: 'button', onclick: async () => {
        preencher(botao, await copiar(copia.valor, copia.visivel));
        avancar(i + 1);
      } }, pc('Copiar'), cel(`Copiar ${copia.oque}`)));
    return { numero, botao, li: el('li', {}, el('span', { class: 'num' }, numero), el('p', {}, rico(texto)), mostra, botao) };
  });

  function pintar() {
    linhas.forEach(({ li, numero, botao }, i) => {
      const feito = i < feitos;
      const agora = i === feitos;
      li.className = `${feito ? 'feito' : agora ? 'agora' : ''}${botao ? '' : ' fim'}`.trim();
      li.toggleAttribute('aria-current', agora);
      if (agora) li.setAttribute('aria-current', 'step');
      preencher(numero, feito ? [icone('feito'), el('span', { class: 'so-leitor' }, 'Feito')] : String(i + 1));
      if (botao) botao.className = agora ? 'bot' : 'bot vazio';
    });
    fim.className = feitos >= linhas.filter((l) => l.botao).length ? 'bot' : 'bot vazio';
  }
  pintar();
  return [el('ol', { class: 'guia' }, linhas.map((l) => l.li)), fim];
}
