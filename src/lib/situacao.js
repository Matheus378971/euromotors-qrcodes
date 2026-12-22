// Situação do adesivo. `destino` é a página escolhida no painel; `destino_publicado` é a página que os códigos
// colados no Alpes.one abrem: null = campanha ainda não criada, '' = campanha existe, mas sem os códigos.
export const noAr = (a) => a.destino_publicado === a.destino;
export const campanhaExiste = (a) => a.destino_publicado !== null;
export const paginaAntiga = (a) => (a.destino_publicado && !noAr(a) ? a.destino_publicado : null);
