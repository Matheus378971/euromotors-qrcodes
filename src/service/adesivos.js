// Acesso aos dados dos adesivos. O cliente do Supabase é injetado (nunca importado aqui).
import { buildRedirect } from '../lib/redirect.js';
import { apontaParaProprioLink, DestinoApontaParaSiMesmoError } from '../lib/destino-proprio.js';
import { permalinkSeguro } from '../lib/unidade.js';

export class SlugDuplicadoError extends Error {
  constructor(message = 'Já existe um adesivo com esse link nesta unidade') {
    super(message);
    this.name = 'SlugDuplicadoError';
  }
}

export class SlugInvalidoError extends Error {
  constructor(message = 'O link precisa ter só letras minúsculas, números e hífens') {
    super(message);
    this.name = 'SlugInvalidoError';
  }
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validarSlug(slug) {
  if (typeof slug !== 'string' || slug === 'qr-' || !SLUG_RE.test(slug)) throw new SlugInvalidoError();
}

function resolver({ data, error }) {
  if (error) {
    if (error.code === '23505') throw new SlugDuplicadoError();
    throw new Error(error.message);
  }
  return data;
}

export async function criarAdesivo(client, { unidade, modelo, slug, destino }) {
  validarSlug(slug);
  buildRedirect(destino); // lança DestinoInvalidoError
  if (apontaParaProprioLink(destino, permalinkSeguro(unidade, slug))) throw new DestinoApontaParaSiMesmoError();
  return resolver(await client.from('adesivos')
    .insert({ unidade, modelo, slug, destino }).select().single());
}

export async function listarAdesivos(client, { busca, unidade } = {}) {
  let q = client.from('adesivos').select('*').order('criado_em', { ascending: false });
  const termo = (busca ?? '').replace(/[%,()]/g, '').trim();
  if (termo) q = q.or(`modelo.ilike.%${termo}%,slug.ilike.%${termo}%`);
  if (unidade) q = q.eq('unidade', unidade);
  return resolver(await q);
}

// `permalink` (opcional): link permanente do adesivo, para recusar destino igual a ele.
export async function alterarDestino(client, id, novoDestino, permalink = null) {
  buildRedirect(novoDestino);
  if (apontaParaProprioLink(novoDestino, permalink)) throw new DestinoApontaParaSiMesmoError();
  return resolver(await client.from('adesivos')
    .update({ destino: novoDestino }).eq('id', id).select().single());
}

export async function definirAtivo(client, id, ativo) {
  return resolver(await client.from('adesivos')
    .update({ ativo }).eq('id', id).select().single());
}

export async function obterAdesivo(client, id) {
  return resolver(await client.from('adesivos').select('*').eq('id', id).single());
}

export async function listarHistorico(client, adesivoId) {
  return resolver(await client.from('historico_destinos').select('*')
    .eq('adesivo_id', adesivoId).order('alterado_em', { ascending: false }));
}
