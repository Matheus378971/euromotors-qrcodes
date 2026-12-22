// Acesso aos dados dos adesivos. O cliente do Supabase é injetado (nunca importado aqui).
import { buildRedirect } from '../lib/redirect.js';
import { apontaParaProprioLink, DestinoApontaParaSiMesmoError } from '../lib/destino-proprio.js';
import { permalinkSeguro } from '../lib/unidade.js';
import { campanhaExiste } from '../lib/situacao.js';

export class SlugDuplicadoError extends Error {
  constructor(message = 'Já existe um adesivo com esse link nesta unidade.') {
    super(message);
    this.name = 'SlugDuplicadoError';
  }
}

export class SlugInvalidoError extends Error {
  constructor(message = 'Use só letras minúsculas, números e hífens no link.') {
    super(message);
    this.name = 'SlugInvalidoError';
  }
}

export class AdesivoNaoEncontradoError extends Error {
  constructor(message = 'Este adesivo não existe ou foi apagado.') {
    super(message);
    this.name = 'AdesivoNaoEncontradoError';
  }
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validarSlug(slug) {
  if (typeof slug !== 'string' || slug === 'qr-' || !SLUG_RE.test(slug)) throw new SlugInvalidoError();
}

function validarDestino(destino, permalink) {
  buildRedirect(destino); // lança DestinoInvalidoError
  if (apontaParaProprioLink(destino, permalink)) throw new DestinoApontaParaSiMesmoError();
}

function resolver({ data, error }) {
  if (error) throw error.code === '23505' ? new SlugDuplicadoError() : new Error(error.message);
  return data;
}

async function alterar(client, id, campos) {
  return resolver(await client.from('adesivos').update(campos).eq('id', id).select().single());
}

export async function criarAdesivo(client, { unidade, modelo, slug, destino }) {
  validarSlug(slug);
  validarDestino(destino, permalinkSeguro(unidade, slug));
  try {
    return resolver(await client.from('adesivos').insert({ unidade, modelo, slug, destino }).select().single());
  } catch (e) {
    if (!(e instanceof SlugDuplicadoError)) throw e;
    // O link pode ser de um adesivo apagado: nesse caso, ele volta com os dados novos.
    const apagado = resolver(await client.from('adesivos').select('*')
      .eq('unidade', unidade).eq('slug', slug).eq('ativo', false).maybeSingle());
    if (!apagado) throw e;
    return alterar(client, apagado.id, { modelo, destino, ativo: true });
  }
}

export async function listarAdesivos(client) {
  return resolver(await client.from('adesivos').select('*').eq('ativo', true).order('criado_em', { ascending: false }));
}

export async function obterAdesivo(client, id) {
  const r = await client.from('adesivos').select('*').eq('id', id).eq('ativo', true).maybeSingle();
  if (r.error?.code === '22P02') throw new AdesivoNaoEncontradoError(); // endereço que não é um id
  const a = resolver(r);
  if (!a) throw new AdesivoNaoEncontradoError();
  return a;
}

// `permalink` (opcional): link do próprio QR, para recusar destino igual a ele.
export async function alterarDestino(client, id, destino, permalink = null) {
  validarDestino(destino, permalink);
  return alterar(client, id, { destino });
}

// Depois do teste no celular: os códigos colados no Alpes.one abrem `destino`.
export async function marcarNoAr(client, id, destino) {
  return alterar(client, id, { destino_publicado: destino });
}

// Apagar esconde o adesivo e conta com a retirada dos códigos da campanha (o aviso da lixeira pede isso).
export async function apagarAdesivo(client, a) {
  return alterar(client, a.id, { ativo: false, destino_publicado: campanhaExiste(a) ? '' : null });
}

export async function desfazerApagar(client, a) {
  return alterar(client, a.id, { ativo: true, destino_publicado: a.destino_publicado });
}
