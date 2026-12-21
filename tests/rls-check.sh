#!/usr/bin/env bash
# Verifica, usando SOMENTE a chave anon (sem login), que o banco está fechado.
# Uso:  SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... bash tests/rls-check.sh
# ATENÇÃO: a checagem (d) tenta se cadastrar. Se o cadastro aberto (sign-up) ou o login anônimo
# estiver LIGADO, ela CRIA um usuário (rls-check+...@example.invalid) no projeto e falha.
# Nesse caso, desligue a opção e apague o usuário em Authentication > Users.
set -u
if [ -z "${SUPABASE_URL:-}" ] || [ -z "${SUPABASE_ANON_KEY:-}" ]; then
  echo "Erro: defina SUPABASE_URL e SUPABASE_ANON_KEY no ambiente antes de rodar." >&2
  exit 2
fi
URL="${SUPABASE_URL%/}/rest/v1"
# Só o cabeçalho apikey: a chave publishable não é JWT e não deve ir em Authorization: Bearer.
H=(-H "apikey: $SUPABASE_ANON_KEY")
fail=0
ok()  { echo "OK   - $1"; }
bad() { echo "FALHA - $1"; fail=1; }

# (a) leitura anônima é negada pelo banco (42501 = sem permissão na tabela)
body=$(curl -s "${H[@]}" "$URL/adesivos?select=id")
if echo "$body" | grep -q '"42501"'; then ok "GET adesivos sem login negado (42501)"
else bad "GET adesivos sem login devolveu: $body (esperado erro 42501)"; fi

# (b) escrita anônima é rejeitada
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "${H[@]}" -H 'Content-Type: application/json' \
  -d '{"unidade":"jundiai","modelo":"X","slug":"qr-anon","destino":"https://exemplo.com.br/"}' "$URL/adesivos")
if [ "$code" = "401" ] || [ "$code" = "403" ]; then ok "POST adesivos sem login rejeitado ($code)"
else bad "POST adesivos sem login devolveu $code (esperado 401/403)"; fi

# (c) keep-alive anônimo: 204 e ping_at avança (keepalive é legível por anon; só guarda um horário)
ping() { curl -s "${H[@]}" "$URL/keepalive?id=eq.1&select=ping_at" | sed -n 's/.*"ping_at":"\([^"]*\)".*/\1/p'; }
before=$(ping)
sleep 1
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "${H[@]}" -H 'Content-Type: application/json' -d '{}' "$URL/rpc/registrar_keepalive")
after=$(ping)
if [ "$code" = "204" ]; then ok "RPC registrar_keepalive devolveu 204"; else bad "RPC registrar_keepalive devolveu $code (esperado 204)"; fi
if [ -n "$before" ] && [ -n "$after" ] && [ "$before" != "$after" ]; then ok "keepalive.ping_at avançou ($before -> $after)"
else bad "keepalive.ping_at não avançou (antes='$before' depois='$after')"; fi

# (d) cadastro aberto e login anônimo precisam estar desligados
# Cadastro: e-mail descartável e senha aleatória gerada aqui (nada fixo no script).
rnd=$(od -An -N8 -tx1 /dev/urandom | tr -d ' \n')
AUTH="${SUPABASE_URL%/}/auth/v1/signup"
resp=$(curl -s -w '\n%{http_code}' -X POST -H "apikey: $SUPABASE_ANON_KEY" -H 'Content-Type: application/json' \
  -d "{\"email\":\"rls-check+$rnd@example.invalid\",\"password\":\"Pw-$rnd-$rnd\"}" "$AUTH")
code=${resp##*$'\n'}; body=${resp%$'\n'*}
case "$code" in
  4??) if echo "$body" | grep -q 'signup_disabled'; then ok "cadastro aberto desligado (signup_disabled, $code)"
       else ok "cadastro rejeitado ($code), mas sem 'signup_disabled' no corpo: confira o painel"; fi ;;
  *)   bad "cadastro ABERTO: POST /auth/v1/signup devolveu $code (esperado 4xx). Desligue 'Allow new users to sign up' e apague o usuário criado" ;;
esac
# Login anônimo: corpo vazio não pode devolver access_token.
resp=$(curl -s -w '\n%{http_code}' -X POST -H "apikey: $SUPABASE_ANON_KEY" -H 'Content-Type: application/json' -d '{}' "$AUTH")
code=${resp##*$'\n'}; body=${resp%$'\n'*}
if echo "$body" | grep -q '"access_token"'; then bad "login anônimo LIGADO: signup com {} devolveu access_token. Desligue 'Allow anonymous sign-ins'"
else ok "login anônimo desligado (sem access_token, $code)"; fi

exit $fail
