// Roteamento por hash: #/login, #/, #/novo, #/adesivo/<id>
import { supabase, configurado } from './supabase.js';
import { renderLogin } from './views/login.js';
import { renderLista } from './views/lista.js';
import { renderNovo } from './views/novo.js';
import { renderDetalhe } from './views/detalhe.js';
import { criarGuardaRender } from './lib/guarda-render.js';
import { prepararInstalacao } from './instalar.js';

const guarda = criarGuardaRender();

const app = document.getElementById('app');
const topo = document.getElementById('topo');

prepararInstalacao(document.getElementById('instalar'));

document.getElementById('sair').addEventListener('click', async () => {
  if (supabase) await supabase.auth.signOut();
  location.hash = '#/login';
});

async function rotear() {
  const ativo = guarda.iniciar();
  const rota = location.hash.replace(/^#/, '') || '/';
  let sessao = null;
  try { sessao = configurado ? (await supabase.auth.getSession()).data.session : null; } catch { sessao = null; }
  if (!ativo()) return;
  app.replaceChildren();
  topo.hidden = !sessao;
  if (!sessao) {
    if (rota !== '/login') { location.hash = '#/login'; return; }
    renderLogin(app, { supabase, configurado, aoEntrar: () => { location.hash = '#/'; } });
    return;
  }
  if (rota === '/login') { location.hash = '#/'; return; }
  const m = rota.match(/^\/adesivo\/(.+)$/);
  if (rota === '/') renderLista(app, supabase, ativo);
  else if (rota === '/novo') renderNovo(app, supabase);
  else if (m) renderDetalhe(app, supabase, decodeURIComponent(m[1]), ativo);
  else location.hash = '#/';
}

window.addEventListener('hashchange', rotear);
rotear();
