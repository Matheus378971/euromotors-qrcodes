// Navegador de mentira (jsdom) para testar as telas com o banco falso.
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><html><body><main id="app"></main></body></html>', { url: 'https://painel.teste/' });
for (const k of ['document', 'location', 'sessionStorage', 'Event', 'Node']) globalThis[k] = window[k];
globalThis.window = window;
window.scrollTo = () => {};
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')); };

export const copiados = [];
export const baixados = [];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (t) => { copiados.push(t); } } } });
URL.createObjectURL = (blob) => { baixados.push(blob); return 'blob:teste'; };
URL.revokeObjectURL = () => {};
window.HTMLAnchorElement.prototype.click = function () { this.dispatchEvent(new window.Event('click', { cancelable: true })); };

const respiro = () => new Promise((ok) => setTimeout(ok, 5));

// Desenha uma tela e devolve atalhos para olhar e mexer nela.
export async function abrir(render, client, extra = {}) {
  copiados.length = 0;
  baixados.length = 0;
  sessionStorage.clear();
  location.hash = '';
  document.body.replaceChildren();
  const raiz = document.createElement('main');
  document.body.append(raiz);
  await render(raiz, { client, ativo: () => true, ...extra });
  await respiro();
  const um = (s) => document.querySelector(s);
  const todos = (s) => [...document.querySelectorAll(s)];
  const texto = (e = document.body) => (typeof e === 'string' ? um(e) : e)?.textContent.replace(/\s+/g, ' ').trim();
  return {
    um, todos, texto,
    async esperar(pronto) { for (let i = 0; i < 100 && !pronto(); i++) await respiro(); },
    achar: (s, t) => todos(s).find((e) => texto(e).includes(t)),
    async clicar(e) {
      const alvo = typeof e === 'string' ? um(e) : e;
      if (!alvo.disabled) alvo.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); // desligado não recebe clique
      await respiro();
    },
    async digitar(s, v) { const e = um(s); e.value = v; e.dispatchEvent(new window.Event('input', { bubbles: true })); await respiro(); },
    async sair(s) { um(s).dispatchEvent(new window.Event('change', { bubbles: true })); await respiro(); },
    async enviar(s = 'form') { um(s).dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); await respiro(); },
  };
}
