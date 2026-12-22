// O mesmo desenho do PDF, para mostrar na tela.
import { ARTE, compor, numero, PAGINA } from './compor.js';

const arte = new URL('arte.jpg', import.meta.url).href;

export const contornoDoNome = (pedido) =>
  compor(pedido).tracos.map(([traco, ...v]) => traco + v.map(numero).join(' ')).join('');

export function adesivoSvg(pedido) {
  const [x, y, largura, altura] = ARTE;
  const qr = compor(pedido).modulos
    .map(([mx, my, l, a]) => `M${numero(mx)} ${numero(my)}h${numero(l)}v${numero(a)}h${numero(-l)}z`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGINA.join(' ')}">`
    + `<image href="${arte}" x="${x}" y="${y}" width="${largura}" height="${altura}" preserveAspectRatio="none"/>`
    + `<path d="${qr}"/><path class="impresso" fill="#6f6f6f" d="${contornoDoNome(pedido)}"/></svg>`;
}
