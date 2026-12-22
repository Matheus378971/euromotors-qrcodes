import { buildRedirect } from './redirect.js';
import { apontaParaProprioLink } from './destino-proprio.js';

// O que está errado na página colada pela pessoa ('' quando está certa).
export function erroPagina(texto, permalink) {
  try {
    buildRedirect(texto);
    if (!new URL(texto.trim()).hostname.includes('.')) throw new Error('sem domínio');
  } catch { return 'Cole o endereço completo, começando com https://'; }
  return apontaParaProprioLink(texto, permalink) ? 'Esse é o link do próprio QR. Use a página do carro.' : '';
}

// 'https://site.com.br/x1?a=1' → ['site.com.br', '/x1?a=1']
export function partesDoLink(link) {
  const u = new URL(link);
  return [u.host, u.pathname + u.search + u.hash];
}

export function linkCurto(link, dominio) {
  const [site, resto] = partesDoLink(link);
  return site === dominio ? resto : site + resto;
}
