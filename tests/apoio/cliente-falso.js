// Banco de mentira, em memória, com as regras do Supabase que o painel usa: filtro por igualdade, ordem,
// link único por unidade e só as colunas liberadas no schema.sql podem ser alteradas.
const ALTERAVEIS = new Set(['modelo', 'slug', 'destino', 'ativo', 'destino_publicado']);
const NENHUMA = { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' };

export function linha(dados) {
  return { id: 'id-0', unidade: 'jundiai', modelo: 'BMW X1', slug: 'qr-bmw-x1', destino: 'https://site.com.br/x1',
    destino_publicado: null, ativo: true, criado_por: 'usuario', criado_em: '2026-12-20T12:00:00Z',
    atualizado_em: '2026-12-20T12:00:00Z', ...dados };
}

// `chaves`: o que a tabela de chaves devolve a quem entrou no painel.
export function clienteFalso(linhas = [], chaves = {}) {
  const banco = linhas.map((l) => ({ ...l }));
  const cliente = { banco, erro: null, from };
  function from(tabela) {
    if (tabela !== 'adesivos' && tabela !== 'chaves') throw new Error(`tabela inesperada: ${tabela}`);
    const linhasDe = tabela === 'adesivos' ? banco : Object.entries(chaves).map(([nome, valor]) => ({ nome, valor }));
    const filtros = [];
    let acao = ['ler'];
    let ordem = null;
    let forma = 'lista';
    const passa = (l) => filtros.every(([c, v]) => l[c] === v);
    const ocupado = (u, s, id) => banco.some((l) => l.unidade === u && l.slug === s && l.id !== id);
    function executar() {
      if (cliente.erro) return { data: null, error: cliente.erro };
      const [tipo, valores] = acao;
      let achadas;
      if (tipo === 'inserir') {
        if (ocupado(valores.unidade, valores.slug)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
        const nova = linha({ destino_publicado: null, ...valores, id: `id-${banco.length + 1}`, criado_em: new Date().toISOString() });
        banco.push(nova);
        achadas = [nova];
      } else if (tipo === 'alterar') {
        const proibida = Object.keys(valores).find((c) => !ALTERAVEIS.has(c));
        if (proibida) return { data: null, error: { code: '42501', message: `permission denied for column ${proibida}` } };
        achadas = banco.filter(passa);
        achadas.forEach((l) => Object.assign(l, valores));
      } else achadas = linhasDe.filter(passa);
      if (ordem) achadas = [...achadas].sort((a, b) => (a[ordem[0]] < b[ordem[0]] ? -1 : 1) * (ordem[1] ? 1 : -1));
      const copia = achadas.map((l) => ({ ...l }));
      if (forma === 'lista') return { data: copia, error: null };
      if (copia.length === 1) return { data: copia[0], error: null };
      return forma === 'talvez' && !copia.length ? { data: null, error: null } : { data: null, error: NENHUMA };
    }
    const q = {
      select: () => q,
      insert: (v) => { acao = ['inserir', v]; return q; },
      update: (v) => { acao = ['alterar', v]; return q; },
      eq: (c, v) => { filtros.push([c, v]); return q; },
      order: (c, { ascending = true } = {}) => { ordem = [c, ascending]; return q; },
      single: () => { forma = 'uma'; return q; },
      maybeSingle: () => { forma = 'talvez'; return q; },
      then: (ok, falha) => Promise.resolve().then(executar).then(ok, falha),
    };
    return q;
  }
  return cliente;
}
