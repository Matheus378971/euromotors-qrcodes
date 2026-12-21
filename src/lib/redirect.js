export class DestinoInvalidoError extends Error {
  constructor(message = 'Destino inválido: use um link completo começando com https://') {
    super(message);
    this.name = 'DestinoInvalidoError';
  }
}

function escapeAttr(s) {
  return s.replace(/&/g, '&amp;');
}

export function buildRedirect(destino) {
  if (typeof destino !== 'string' || destino.trim() === '') {
    throw new DestinoInvalidoError('Informe o destino.');
  }
  const raw = destino.trim();
  if (/["<>]/.test(raw)) {
    throw new DestinoInvalidoError('O destino contém caracteres não permitidos (aspas, < ou >).');
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new DestinoInvalidoError();
  }
  if (url.protocol !== 'https:') {
    throw new DestinoInvalidoError('O destino precisa começar com https://');
  }
  const seguro = escapeAttr(url.href);
  return {
    header: `<meta http-equiv="refresh" content="0;url=${seguro}">`,
    body: `<p>Redirecionando… <a href="${seguro}">Clique aqui se não for redirecionado automaticamente</a></p>`,
  };
}
