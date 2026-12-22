// Arquivos do modelo do adesivo. As letras são da BMWTypeNext, que é da BMW, e este repositório é público: por isso
// letras.bin vai cifrado, e a chave fica na tabela `chaves` do Supabase, que só quem entra no painel lê.
async function arquivo(nome) {
  const r = await fetch(new URL(nome, import.meta.url));
  if (!r.ok) throw new Error(`fetch ${nome}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

// Busca uma vez e guarda; se falhar, tenta de novo na próxima.
function umaVez(buscar) {
  let guardado = null;
  return (...args) => {
    guardado ??= buscar(...args).catch((e) => { guardado = null; throw e; });
    return guardado;
  };
}

export const carregarArte = umaVez(() => arquivo('arte.jpg'));

// { letras: { A: [avanço, contorno], … }, pares: { AV: ajuste, … } }, em milésimos do corpo
export const carregarLetras = umaVez(async (client) => {
  const [{ data, error }, cifrado] = await Promise.all([
    client.from('chaves').select('valor').eq('nome', 'letras').single(), arquivo('letras.bin')]);
  if (error) throw new Error(error.message);
  const bytes = Uint8Array.from(data.valor.match(/../g), (h) => parseInt(h, 16));
  try {
    const chave = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
    const aberto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cifrado.slice(0, 12) }, chave, cifrado.slice(12));
    return JSON.parse(new TextDecoder().decode(aberto));
  } catch { throw new Error('a chave no Supabase não abre src/modelo/letras.bin'); }
});
