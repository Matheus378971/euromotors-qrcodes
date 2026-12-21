// O destino é a página do carro no site. Se for o próprio link permanente da campanha,
// o redirecionamento apontaria para si mesmo para sempre.
export class DestinoApontaParaSiMesmoError extends Error {
  constructor(message = 'O destino não pode ser o próprio link permanente do adesivo. Use a página do carro no site.') {
    super(message);
    this.name = 'DestinoApontaParaSiMesmoError';
  }
}

function hostEPath(s) {
  try {
    const u = new URL(String(s).trim());
    return { host: u.host.toLowerCase(), path: u.pathname.replace(/\/+$/, '') };
  } catch { return null; }
}

// true quando host + caminho do destino são os do link permanente (ignora barra final, query e hash).
export function apontaParaProprioLink(destino, permalink) {
  if (!permalink) return false;
  const d = hostEPath(destino);
  const p = hostEPath(permalink);
  return !!d && !!p && d.host === p.host && d.path === p.path;
}
