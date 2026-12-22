// Utilitários mínimos de DOM compartilhados pelas telas.
const validos = (filhos) => filhos.flat(9).filter((f) => f != null && f !== false);

export function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...validos(filhos));
  return n;
}

// Troca tudo o que está dentro de `n`.
export function preencher(n, ...filhos) {
  n.replaceChildren(...validos(filhos));
  return n;
}

export function baixar(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
