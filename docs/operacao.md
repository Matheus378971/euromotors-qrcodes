# Operação dos QR Codes dinâmicos (Euro Motors)

Os adesivos apontam para um link permanente de uma **campanha do Alpes.one**, que redireciona para a **página do carro no site** (o destino; nunca o próprio link permanente). O painel só ajuda a criar o QR e a linha de redirecionamento. **Os adesivos nunca dependem do painel nem do Supabase**: só da campanha no Alpes.one.

## 1. Primeira instalação (ordem)

1. Criar um projeto no Supabase (plano Free).
2. No Supabase, abrir o SQL Editor e rodar o conteúdo de `supabase/schema.sql`.
3. Em **Authentication > Users**, criar os 3 usuários (e-mail e senha), marcando **Auto Confirm**.
4. Em **Authentication > Sign In / Providers**, manter **"Allow new users to sign up" DESLIGADO** e **"Allow anonymous sign-ins" DESLIGADO**. O `tests/rls-check.sh` (passo 9) verifica os dois.
5. Preencher `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `src/config.js`. Copiar a chave **"publishable"** (`sb_publishable_...`) em **Settings > API Keys** (a "anon" legacy também funciona, mas o Supabase vai aposentá-la). **Nunca** a "secret" nem a `service_role`. Se o login falhar com a chave publishable, a primeira coisa a conferir é a versão do supabase-js em `src/supabase.js`.
6. No GitHub, em **Settings > Secrets and variables > Actions > Variables**, criar as variáveis `SUPABASE_URL` e `SUPABASE_ANON_KEY` (mesmos valores).
7. Subir o código para um repositório **público** chamado `euromotors-qrcodes`.
8. Em **Settings > Pages**, escolher a fonte **GitHub Actions**. Depois disso, em **Actions > Publicar no Pages > Run workflow** (a primeira execução, feita antes de ativar o Pages, falha). O painel fica em `https://<conta>.github.io/euromotors-qrcodes/`.
9. Rodar a checagem de segurança do banco:
   ```
   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... bash tests/rls-check.sh
   ```
   Para rodar `npm test` antes, faça `npm install` (o `jsqr` é dependência de desenvolvimento).
   Atenção: esta checagem tenta se cadastrar; se o cadastro aberto estiver ligado, ela cria um usuário de teste e falha (apague-o em Authentication > Users).

## 2. Usuários

- **Criar:** Supabase > Authentication > Users > Add user, com **Auto Confirm**.
- **Remover:** na mesma tela, menu do usuário > Delete user.
- Cadastro aberto e login anônimo devem continuar desligados (`tests/rls-check.sh` confere).

## 3. Criar uma campanha no Alpes.one

1. No painel, criar o adesivo e copiar as duas linhas geradas (Header e Body).
2. No Alpes.one: **Site/LP > Campanhas > Criar**.
3. Preencher o **nome**. O campo **URL** é preenchido sozinho a partir do nome: dê **triplo clique** nele e **digite o slug de novo** (ex.: `qr-m235`) para não duplicar texto.
4. Aba **Tags > Header tags**: colar a linha gerada pelo painel, neste formato (`&` do link vira `&amp;`):
   ```
   <script>...location.replace("DESTINO")</script><meta http-equiv="refresh" content="0;url=DESTINO">
   ```
5. **Body tags**: colar o link de contingência gerado pelo painel (para quando o redirecionamento automático não rodar), neste formato (também com `&` do link como `&amp;`):
   ```
   <p>Redirecionando… <a href="DESTINO">Clique aqui se não for redirecionado automaticamente</a></p>
   ```
6. **Ativar** a campanha e **salvar**.
7. Testar no **iPhone e no Android** antes de colar qualquer adesivo (validado no Chrome de computador).

## 4. Trocar o destino depois

Salve o novo destino no painel, copie as linhas novas e cole **no lugar das antigas** (Header tags e Body tags) na campanha. Não edite a URL à mão: ela aparece duas vezes no Header. **O QR não muda**, o adesivo continua valendo.

## 5. Regra de ouro

> **NUNCA excluir nem desativar uma campanha que tenha adesivo colado.** O QR deixaria de funcionar.

## 6. GitHub Actions (agendamentos)

- **Keep-alive:** roda a cada 3 dias e evita que o Supabase Free pause. Ele **falha** se o Supabase não responder `204`. Se falhar, veja a aba Actions e confira as variáveis do repositório.
- Em repositório público, **workflows agendados são desativados após 60 dias sem atividade** no repositório. Depois de desativado, só volta com: aba **Actions** > escolha o workflow > **Enable workflow**. Um commit de verdade a cada ~45 dias **evita** a desativação.
- **Lembrete:** fazer um commit de verdade a cada ~45 dias (é a forma segura de evitar a desativação).

## 7. Projeto Supabase pausado

Se o projeto pausar, abra o painel do Supabase e use **Restore project**. Só dá para restaurar até **90 dias** após a pausa; depois disso os dados podem ser perdidos. Os adesivos continuam funcionando mesmo com o projeto pausado.

## 8. Unidades

As unidades ficam em `UNIDADES`, no `src/config.js`: Jundiaí (`jundiai.bmw.euromotors.com.br`) e São José do Rio Preto (`sjrp.bmw.euromotors.com.br`). **Não mude o domínio de uma unidade que já tenha adesivo colado.** Unidade nova também precisa ser liberada na regra `unidade in (...)` da tabela `adesivos`.

## Instalar o painel como app

- **Chrome ou Edge (computador e Android):** botão **Instalar app** no topo do painel, ou o ícone de instalar na barra de endereço.
- **iPhone:** no Safari, **Compartilhar > Adicionar à Tela de Início**.

O app precisa de internet, porque os dados ficam no Supabase.

## 9. Pendências antes de usar adesivos

- [ ] **Apagar a campanha de teste `qr-teste`** (ID 1089, Jundiaí) do hub depois dos testes; nunca usar em adesivo.

## 10. Piloto (a fazer)

Campanha `qr-m235`:

- [ ] Criar a campanha `qr-m235` em Jundiaí no Alpes.one, com a linha gerada pelo painel (seção 3).
- [ ] Baixar o QR no painel e testar em **2 celulares**: deve abrir a página do M235.
- [ ] Imprimir uma **prova pequena no tamanho do adesivo** e ler com **2 aparelhos** a ~30 cm.
