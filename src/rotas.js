// Endereços do painel: #/login, #/, #/novo, #/adesivo/<id> e #/adesivo/<id>/<etapa>
const ADESIVO = /^\/adesivo\/([^/]+)(?:\/(publicar|refazer|testar|trocar))?$/;

export function interpretar(hash) {
  const caminho = hash.replace(/^#/, '') || '/';
  if (caminho === '/') return { tela: 'lista' };
  if (caminho === '/login' || caminho === '/novo') return { tela: caminho.slice(1) };
  const m = caminho.match(ADESIVO);
  if (!m) return null;
  try { return { tela: m[2] ?? 'adesivo', id: decodeURIComponent(m[1]) }; } catch { return null; }
}

export const rotaDe = (a, etapa) => `#/adesivo/${encodeURIComponent(a.id)}${etapa ? `/${etapa}` : ''}`;
