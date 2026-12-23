// Peças do adesivo pronto. As letras são da BMWTypeNext, que é da BMW, e este repositório é público: por isso elas
// ficam na tabela `fontes` do Supabase, que só quem entra no painel lê.

// Busca uma vez e guarda; se falhar, tenta de novo na próxima.
function umaVez(buscar) {
  let guardado = null;
  return (...args) => {
    guardado ??= buscar(...args).catch((e) => { guardado = null; throw e; });
    return guardado;
  };
}

export const carregarArte = umaVez(async () => {
  const r = await fetch(new URL('arte.jpg', import.meta.url));
  if (!r.ok) throw new Error(`fetch arte.jpg: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
});

// { letras: { A: [avanço, contorno], … }, pares: { AV: ajuste, … } }, em milésimos do corpo
export const carregarLetras = umaVez(async (client) => {
  const { data, error } = await client.from('fontes').select('dados').eq('nome', 'adesivo').single();
  if (error) throw new Error(error.message);
  return data.dados;
});
