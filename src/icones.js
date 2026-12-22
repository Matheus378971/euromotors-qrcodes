const svg = (l, a, traco, dentro) => `<svg aria-hidden="true" width="${l}" height="${a}" viewBox="0 0 ${l} ${a}" `
  + `${traco ? `fill="none" stroke="currentColor" stroke-width="${traco}"` : 'fill="currentColor"'}>${dentro}</svg>`;

const DESENHOS = {
  feito: svg(14, 12, 2.6, '<path d="M1.5 6.2 5.2 10 12.5 1.8"/>'),
  volta: svg(9, 14, 2, '<path d="M7.5 1 1.5 7l6 6"/>'),
  abre: svg(9, 14, 2.4, '<path d="M1.5 1l6 6-6 6"/>').replace('width="9" height="14"', 'width="8" height="12"'),
  noAr: svg(12, 16, 0, '<path d="M4.6 0H12L7.4 16H0z"/>'),
  cadeado: svg(18, 20, 2, '<rect x="2" y="9" width="14" height="10"/><path d="M5 9V6a4 4 0 0 1 8 0v3"/>'),
  lixeira: svg(20, 22, 2, '<path d="M1 5.5h18M6.5 5.5V2h7v3.5M3.5 5.5l1 15h11l1-15M8 10v6.5M12 10v6.5"/>'),
  lupa: svg(20, 20, 2, '<circle cx="8.5" cy="8.5" r="5.5"/><path d="M12.8 12.8 17.5 17.5"/>'),
};

export function icone(nome) {
  const t = document.createElement('template');
  t.innerHTML = DESENHOS[nome];
  return t.content.firstChild;
}
