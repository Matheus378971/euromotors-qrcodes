// Adesivo pronto para imprimir, nas medidas do Base.pptx: em pontos, contados do canto de cima à esquerda.
import { qrMatrix } from '../lib/qr.js';

export const PAGINA = [275, 389.75]; // 9,7 × 13,75 cm
export const ARTE = [-0.633, -0.15, 275.633, 389.887]; // esquerda, topo, largura, altura
const QR = { x: 38.772, y: 116.881, lado: 196.823 };
const NOME = { meio: 137.184, base: 354, largura: 238.302, corpo: 20, minimo: 14 };
const DUAS_LINHAS = { topo: 338, corpo: 15, maiuscula: 0.754, entrelinha: 1.2 };

export const limparNome = (texto) => texto.normalize('NFC').replace(/\s+/g, ' ').trim();
export const letraQueFalta = (nome, { letras }) => [...nome].find((c) => !letras[c]) ?? '';

// Posição de cada letra e largura do texto, em milésimos do corpo.
function medir(texto, { letras, pares }) {
  let x = 0;
  const inicios = [...texto].map((c, i, todas) => {
    x += pares[todas[i - 1] + c] ?? 0;
    const inicio = x;
    x += letras[c][0];
    return inicio;
  });
  return { inicios, largura: x };
}

// Uma linha, diminuindo até caber. Se ficar pequena demais, duas, na quebra que deixa as duas mais parecidas.
function linhasDo(nome, fonte) {
  const caber = (texto, corpo) => Math.min(corpo, (NOME.largura * 1000) / medir(texto, fonte).largura);
  const uma = [{ texto: nome, corpo: caber(nome, NOME.corpo), base: NOME.base }];
  const palavras = nome.split(' ');
  if (uma[0].corpo >= NOME.minimo || palavras.length === 1) return uma;

  const quebras = palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(' '), palavras.slice(i + 1).join(' ')]);
  const maior = (textos) => Math.max(...textos.map((t) => medir(t, fonte).largura));
  const melhor = quebras.reduce((a, b) => (maior(b) < maior(a) ? b : a));
  const { topo, maiuscula, entrelinha } = DUAS_LINHAS;
  const corpo = Math.min(...melhor.map((t) => caber(t, DUAS_LINHAS.corpo)));
  return melhor.map((texto, i) => ({ texto, corpo, base: topo + corpo * (maiuscula + entrelinha * i) }));
}

// Contornos das letras já no lugar: [['M', x, y], ['L', x, y], ['C', x1, y1, x2, y2, x, y], ['Z'], …]
function desenhar({ texto, corpo, base }, fonte) {
  const escala = corpo / 1000;
  const { inicios, largura } = medir(texto, fonte);
  const esquerda = NOME.meio - (largura * escala) / 2;
  return [...texto].flatMap((c, i) => {
    const x = esquerda + inicios[i] * escala;
    return [...fonte.letras[c][1].matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([, traco, numeros]) =>
      [traco, ...(numeros ? numeros.split(' ').map((n, k) => (k % 2 ? base - n * escala : x + n * escala)) : [])]);
  });
}

// `letras`: ver carregar.js (enquanto não chegam, o adesivo sai sem o nome).
export function compor({ link, nome, letras }) {
  const matriz = qrMatrix(link);
  const lado = QR.lado / matriz.length;
  const modulos = []; // retângulos [x, y, largura, altura], um por sequência de quadradinhos pretos
  matriz.forEach((fila, r) => {
    for (let c = 0; c < fila.length; c++) {
      if (!fila[c]) continue;
      const inicio = c;
      while (fila[c + 1]) c++;
      modulos.push([QR.x + inicio * lado, QR.y + r * lado, (c - inicio + 1) * lado, lado]);
    }
  });
  return { modulos, tracos: nome && letras ? linhasDo(nome, letras).flatMap((l) => desenhar(l, letras)) : [] };
}

export const numero = (v) => String(+v.toFixed(3));
