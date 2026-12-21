// Geração do QR: matriz de módulos, SVG e PNG. Correção de erro M, margem de 4 módulos.
import qrcode from '../../vendor/qrcode-generator.js';

const MARGEM = 4;

// Matriz quadrada de módulos (true = escuro), sem a margem de silêncio.
export function qrMatrix(texto) {
  const qr = qrcode(0, 'M');
  qr.addData(texto, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

// SVG com margem de silêncio, fundo branco e um único <path> para os módulos escuros.
export function qrSvg(texto) {
  const m = qrMatrix(texto);
  const total = m.length + MARGEM * 2;
  let d = '';
  m.forEach((linha, r) => linha.forEach((escuro, c) => {
    if (escuro) d += `M${c + MARGEM} ${r + MARGEM}h1v1h-1z`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// RGBA preto sobre branco, com margem de 4 módulos; módulo de tamanho inteiro, símbolo centralizado.
export function rasterize(matrix, pixels) {
  const total = matrix.length + MARGEM * 2;
  if (pixels < total) {
    throw new Error(`pixels insuficientes para o QR: mínimo ${total}`);
  }
  const modulo = Math.floor(pixels / total);
  const offset = Math.floor((pixels - modulo * matrix.length) / 2);
  const data = new Uint8ClampedArray(pixels * pixels * 4).fill(255);
  matrix.forEach((linha, r) => linha.forEach((escuro, c) => {
    if (!escuro) return;
    for (let y = 0; y < modulo; y++) {
      for (let x = 0; x < modulo; x++) {
        const i = ((offset + r * modulo + y) * pixels + offset + c * modulo + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = 0;
      }
    }
  }));
  return { width: pixels, height: pixels, data };
}

// Somente no navegador: desenha o raster num canvas e devolve um PNG.
export function qrPngBlob(texto, pixels) {
  if (typeof document === 'undefined') {
    return Promise.reject(new Error('qrPngBlob só funciona no navegador (document indisponível).'));
  }
  const { width, height, data } = rasterize(qrMatrix(texto), pixels);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error('Falha ao gerar o PNG.'))), 'image/png'));
}
