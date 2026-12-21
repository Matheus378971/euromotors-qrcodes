import { el } from '../dom.js';

export function renderLogin(raiz, { supabase, configurado, aoEntrar }) {
  const erro = el('p', { class: 'erro', role: 'alert' });
  if (!configurado) {
    erro.textContent = 'Painel ainda não configurado: preencha SUPABASE_URL e SUPABASE_ANON_KEY em src/config.js';
    raiz.append(el('section', { class: 'cartao estreito' }, el('h1', {}, 'Entrar'), erro));
    return;
  }
  const email = el('input', { type: 'email', required: true, autocomplete: 'username' });
  const senha = el('input', { type: 'password', required: true, autocomplete: 'current-password' });
  const botao = el('button', { type: 'submit' }, 'Entrar');
  const form = el('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      erro.textContent = '';
      botao.disabled = true;
      const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: senha.value });
      botao.disabled = false;
      if (error) { erro.textContent = 'E-mail ou senha incorretos.'; return; }
      try { await supabase.rpc('registrar_keepalive'); } catch { /* reforço opcional */ }
      aoEntrar();
    },
  },
  el('label', {}, 'E-mail', email), el('label', {}, 'Senha', senha), botao, erro);
  raiz.append(el('section', { class: 'cartao estreito' }, el('h1', {}, 'Entrar'), form));
}
