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
  // O meta refresh só dispara depois que a campanha inteira carrega (imagens incluídas).
  // O script sai na hora e esconde a campanha; o meta fica de reserva para quem está sem JavaScript.
  const script = `var e=document.documentElement;e.style.visibility="hidden";`
    + `setTimeout(function(){e.style.visibility=""},6000);location.replace(${JSON.stringify(url.href)})`;
  return {
    header: `<script>${script}</script><meta http-equiv="refresh" content="0;url=${seguro}">`,
    body: `<p>Redirecionando… <a href="${seguro}">Clique aqui se não for redirecionado automaticamente</a></p>`,
  };
}
