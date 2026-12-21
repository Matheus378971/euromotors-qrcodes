// Só a navegação mais recente pode escrever na tela.
export function criarGuardaRender() {
  let atual = 0;
  return {
    iniciar() {
      const meu = ++atual;
      return () => meu === atual;
    },
  };
}
