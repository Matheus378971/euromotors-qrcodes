export function slugify(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function suggestSlug(modelo) {
  const s = slugify(modelo);
  return s ? `qr-${s}` : '';
}

// Arruma o link enquanto a pessoa digita. O hífen do fim fica, senão não daria para continuar a palavra.
export function slugDigitado(texto) {
  const s = slugify(texto);
  return s && /[^a-z0-9]$/i.test(texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? `${s}-` : s;
}
