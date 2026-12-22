import { el } from '../dom.js';
import { rotaDe } from '../rotas.js';
import { abrirAlpes, barras, cel, comAdesivo, lado, palco, pc, quem, unidadeDe } from '../pecas.js';
import { montarGuia } from '../guia.js';
import { buildRedirect } from '../lib/redirect.js';
import { campanhaExiste } from '../lib/situacao.js';

// Código como no editor do Alpes.one, com a página do carro em destaque.
function codigo(texto, destino) {
  const link = new URL(destino).href;
  const formas = [link.replace(/&/g, '&amp;'), link].map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const visivel = el('code', {}, texto.split(new RegExp(`(${formas.join('|')})`)).map((p, i) => (i % 2 ? el('b', {}, p) : p)));
  return { valor: texto, visivel, mostra: el('div', { class: 'cod' }, visivel) };
}

function passoDeCopiar(texto, oque, { valor, visivel, mostra }) {
  return { texto, mostra, copia: { valor, visivel, oque } };
}

// `refazer`: o teste falhou, então a campanha já foi criada e só precisa dos códigos de novo.
export const renderPublicar = (raiz, { client, id, ativo, refazer = false }) => comAdesivo(raiz, { client, id, ativo }, (a, link) => {
  const { header, body } = buildRedirect(a.destino);
  const existe = refazer || campanhaExiste(a);
  const h = codigo(header, a.destino);
  const b = codigo(body, a.destino);
  const url = el('p', { class: 'val' }, a.slug);
  const abre = (attrs) => abrirAlpes(attrs, pc('Abrir'), cel('Abrir Alpes.one'));
  const passos = existe ? [
    { texto: `Abra a campanha **${a.slug}** no Alpes.one.`, abre },
    passoDeCopiar('Na aba **Tags**, apague tudo de **Header tags** e cole.', 'Header tags', h),
    passoDeCopiar('Logo abaixo, apague tudo de **Body tags** e cole.', 'Body tags', b),
    { texto: 'Role até o fim e clique em **Salvar e fechar**.' },
  ] : [
    { texto: `Abra as campanhas de **${unidadeDe(a).nome}** no Alpes.one.`, abre },
    passoDeCopiar('Clique em **Criar** e personalize a **URL da Campanha** com:', 'URL', { valor: a.slug, visivel: url, mostra: url }),
    passoDeCopiar('Abra a aba **Tags** e cole em **Header tags**.', 'Header tags', h),
    passoDeCopiar('Logo abaixo, cole em **Body tags**.', 'Body tags', b),
    { texto: 'Role até o fim e clique em **Criar e sair**.' },
  ];
  palco(raiz, { titulo: `Publicar ${a.modelo}`, topo: quem(a), ...lado(a, link),
    corpo: el('div', { class: 'corpo' }, barras(2, a),
      montarGuia(a, existe ? 'editar' : 'criar', passos,
        el('a', { href: rotaDe(a, 'testar') }, existe ? 'Já salvei, testar' : 'Já criei, testar'))) });
});
