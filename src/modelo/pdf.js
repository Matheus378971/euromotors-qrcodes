// PDF de uma página, escrito direto no formato: a arte vai como está no modelo, e o QR e o nome vão em curvas
// (a gráfica não precisa ter a fonte) e em preto puro.
import { ARTE, compor, numero, PAGINA } from './compor.js';

const OPERADOR = { M: 'm', L: 'l', C: 'c', Z: 'h' };
const CINZA_DO_NOME = 0x6f / 255;

function tamanhoDoJpeg(bytes) {
  for (let i = 2; i < bytes.length;) {
    const marca = bytes[i + 1];
    if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca))
      return { altura: bytes[i + 5] * 256 + bytes[i + 6], largura: bytes[i + 7] * 256 + bytes[i + 8] };
    i += 2 + bytes[i + 2] * 256 + bytes[i + 3];
  }
  throw new Error('a arte do modelo não é um JPEG');
}

const emHex = (texto) => [...Array(texto.length).keys()]
  .map((i) => texto.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase();

function desenho(pedido) {
  const { modulos, tracos } = compor(pedido);
  const [x, y, largura, altura] = ARTE;
  return [
    `1 0 0 -1 0 ${numero(PAGINA[1])} cm`, // passa a contar de cima para baixo, como o modelo
    `q ${numero(largura)} 0 0 ${numero(-altura)} ${numero(x)} ${numero(y + altura)} cm /Arte Do Q`,
    '0 g', ...modulos.map((m) => `${m.map(numero).join(' ')} re`), 'f',
    `${numero(CINZA_DO_NOME)} g`, ...tracos.map(([t, ...v]) => [...v.map(numero), OPERADOR[t]].join(' ')), 'f', '',
  ].join('\n');
}

// pedido: { link, nome, letras }; arte: bytes do JPEG. Devolve os bytes do PDF.
export function adesivoPdf({ arte, ...pedido }) {
  const { largura, altura } = tamanhoDoJpeg(arte);
  const pagina = desenho(pedido);
  const data = new Date().toISOString().replace(/[-:T]|\.\d+/g, '');
  const objetos = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGINA.map(numero).join(' ')}] /Contents 4 0 R `
      + '/Resources << /XObject << /Arte 5 0 R >> >> >>'],
    [`<< /Length ${pagina.length} >>\nstream\n`, pagina, '\nendstream'],
    [`<< /Type /XObject /Subtype /Image /Width ${largura} /Height ${altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 `
      + `/Filter /DCTDecode /Length ${arte.length} >>\nstream\n`, arte, '\nendstream'],
    [`<< /Title <FEFF${emHex(pedido.nome)}> /Creator <FEFF${emHex('Painel de QR codes Euro Motors')}> /CreationDate (D:${data}) >>`],
  ];

  const partes = [];
  let tamanho = 0;
  const escrever = (p) => {
    const bytes = typeof p === 'string' ? new TextEncoder().encode(p) : p;
    partes.push(bytes);
    tamanho += bytes.length;
  };
  escrever('%PDF-1.4\n');
  escrever(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // avisa que o arquivo tem partes binárias
  const lugares = objetos.map((o, i) => {
    const lugar = tamanho;
    [`${i + 1} 0 obj\n`, ...o, '\nendobj\n'].forEach(escrever);
    return lugar;
  });
  const indice = tamanho;
  escrever(`xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
    + lugares.map((l) => `${String(l).padStart(10, '0')} 00000 n \n`).join('')
    + `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${indice}\n%%EOF\n`);

  const pdf = new Uint8Array(tamanho);
  partes.reduce((lugar, p) => { pdf.set(p, lugar); return lugar + p.length; }, 0);
  return pdf;
}
