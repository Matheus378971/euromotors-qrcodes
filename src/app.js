// Navegação do painel: cada endereço (ver rotas.js) abre uma tela.
import { supabase, configurado } from './supabase.js';
import { interpretar } from './rotas.js';
import { renderLogin } from './views/login.js';
import { renderLista } from './views/lista.js';
import { renderNovo } from './views/novo.js';
import { renderPublicar } from './views/publicar.js';
import { renderTestar } from './views/testar.js';
import { renderAdesivo } from './views/adesivo.js';
import { renderTrocar } from './views/trocar.js';
import { criarGuardaRender } from './lib/guarda-render.js';
import { prepararInstalacao } from './instalar.js';
import { recado } from './pecas.js';

const TELAS = {
  lista: renderLista,
  novo: renderNovo,
  publicar: renderPublicar,
  refazer: (raiz, o) => renderPublicar(raiz, { ...o, refazer: true }),
  testar: renderTestar,
  adesivo: renderAdesivo,
  trocar: renderTrocar,
};

const guarda = criarGuardaRender();
const app = document.getElementById('app');
const topo = document.getElementById('topo');
let primeira = true;

prepararInstalacao(document.getElementById('instalar'));

document.getElementById('sair').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) { recado('Sem resposta do servidor. Você continua conectado: tente de novo.'); return; }
  location.hash = '#/login';
});

// Quem usa leitor de tela ou teclado começa pelo título da tela nova.
function comecarDoTitulo() {
  window.scrollTo(0, 0);
  if (primeira) { primeira = false; return; }
  const titulo = [...app.querySelectorAll('h1')].find((h) => h.offsetParent);
  if (!titulo) return;
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
}

async function rotear() {
  const ativo = guarda.iniciar();
  const rota = interpretar(location.hash);
  let sessao = null;
  try { sessao = configurado ? (await supabase.auth.getSession()).data.session : null; } catch { sessao = null; }
  if (!ativo()) return;
  topo.hidden = !sessao;
  if (!sessao) {
    if (rota?.tela !== 'login') { location.hash = '#/login'; return; }
    renderLogin(app, { client: supabase, configurado, aoEntrar: () => { location.hash = '#/'; } });
  } else if (!rota || rota.tela === 'login') {
    location.hash = '#/';
    return;
  } else {
    if (app.className === 'tela') app.replaceChildren(); // a tela de entrar não fica embaixo do topo enquanto a lista carrega
    await TELAS[rota.tela](app, { client: supabase, ativo, id: rota.id });
  }
  if (ativo()) comecarDoTitulo();
}

window.addEventListener('hashchange', rotear);
rotear();
