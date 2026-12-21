// Botão "Instalar app": só aparece quando o navegador oferece a instalação (Chrome e Edge).
// No iPhone não existe esse aviso: Compartilhar > Adicionar à Tela de Início.
export function prepararInstalacao(botao, janela = window) {
  let convite = null;
  janela.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    convite = e;
    botao.hidden = false;
  });
  janela.addEventListener('appinstalled', () => { convite = null; botao.hidden = true; });
  botao.addEventListener('click', async () => {
    if (!convite) return;
    const atual = convite;
    convite = null; // cada convite só pode ser usado uma vez
    botao.hidden = true;
    await atual.prompt();
  });
}
