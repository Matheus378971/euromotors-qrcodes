import { el } from '../dom.js';
import { campo, mensagem, montar, ocupar, semResposta } from '../pecas.js';

export function renderLogin(raiz, { client, configurado, aoEntrar }) {
  const erro = el('p', { class: 'ajuda erro', role: 'alert' },
    !configurado && 'Painel sem configuração: preencha SUPABASE_URL e SUPABASE_ANON_KEY em src/config.js.');
  const ver = el('button', { type: 'button', class: 'ver', onclick: () => {
    const mostrar = senha.entrada.type === 'password';
    senha.entrada.type = mostrar ? 'text' : 'password';
    ver.textContent = mostrar ? 'Ocultar' : 'Mostrar';
  } }, 'Mostrar');
  const email = campo({ id: 'email', rotulo: 'E-mail', type: 'email', autocomplete: 'username' });
  const senha = campo({ id: 'senha', rotulo: 'Senha', type: 'password', autocomplete: 'current-password',
    em: (n) => el('div', { class: 'senha' }, n, ver) });
  const botao = el('button', { type: 'submit', class: 'bot', disabled: !configurado }, 'Entrar');

  montar(raiz, 'tela', 'Entrar',
    el('div', { class: 'risco r1', 'aria-hidden': 'true' }), el('div', { class: 'risco r2', 'aria-hidden': 'true' }),
    el('section', { class: 'marca' }, el('img', { src: './src/marca/logo-branca.svg', width: 1000, height: 92, alt: 'Euro Motors' }),
      el('h1', { class: 'titulo' }, el('strong', {}, 'QR codes'), el('br'), 'dos adesivos', el('br'), 'de showroom')),
    el('form', { class: 'form', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      erro.textContent = '';
      senha.erro();
      return ocupar([botao], async () => {
        const { error } = await client.auth.signInWithPassword({ email: email.entrada.value.trim(), password: senha.entrada.value });
        if (error?.status === 400) { senha.erro('E-mail ou senha incorretos.'); senha.entrada.focus(); return; }
        if (error) { erro.textContent = semResposta(error) ? mensagem(error) : 'Não deu para entrar agora. Tente de novo em alguns minutos.'; return; }
        try { await client.rpc('registrar_keepalive'); } catch { /* reforço opcional */ }
        aoEntrar();
      });
    } }, email.no, senha.no, erro, botao));
}
