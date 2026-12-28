# Operação dos QR Codes dinâmicos (Euro Motors)

Os adesivos apontam para um link permanente de uma **campanha do Alpes.one**, que redireciona para a **página do carro no site** (nunca o próprio link permanente). O painel cria o QR e os códigos de redirecionamento. **Os adesivos nunca dependem do painel nem do Supabase**: só da campanha no Alpes.one.

## 1. Primeira instalação (ordem)

1. Criar um projeto no Supabase (plano Free).
2. No Supabase, abrir o SQL Editor e rodar o conteúdo de `supabase/schema.sql`. Depois, gravar as letras do adesivo (seção 4, "Trocar o modelo do adesivo"). Sem elas, o PDF pronto não baixa.
3. Em **Authentication > Users**, criar os 3 usuários (e-mail e senha), marcando **Auto Confirm**.
4. Em **Authentication > Sign In / Providers**, manter **"Allow new users to sign up" DESLIGADO** e **"Allow anonymous sign-ins" DESLIGADO**. O `tests/rls-check.sh` (passo 8) verifica os dois.
5. Preencher `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `src/config.js`. Copiar a chave **"publishable"** (`sb_publishable_...`) em **Settings > API Keys** (a "anon" legacy também funciona, mas o Supabase vai aposentá-la). **Nunca** a "secret" nem a `service_role`. Se o login falhar com a chave publishable, a primeira coisa a conferir é a versão do supabase-js em `vendor/supabase.js`.
6. Subir o código para um repositório **público** chamado `euromotors-qrcodes`.
7. Em **Settings > Pages**, escolher a fonte **GitHub Actions**. Com **Deploy from a branch**, o GitHub publica o repositório inteiro, com documentos e testes, e sem esperar os testes. Depois disso, em **Actions > Publicar no Pages > Run workflow** (a primeira execução, feita antes de ativar o Pages, falha). O painel fica em `https://<conta>.github.io/euromotors-qrcodes/`.
8. Rodar a checagem de segurança do banco:
   ```
   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... bash tests/rls-check.sh
   ```
   Para rodar `npm test` antes, faça `npm install` (o `jsqr` e o `jsdom` são dependências de desenvolvimento).
   Atenção: esta checagem tenta se cadastrar; se o cadastro aberto estiver ligado, ela cria um usuário de teste e falha (apague-o em Authentication > Users).

## 2. Usuários

- **Criar:** Supabase > Authentication > Users > Add user, com **Auto Confirm**.
- **Remover:** na mesma tela, menu do usuário > Delete user.
- Cadastro aberto e login anônimo devem continuar desligados (`tests/rls-check.sh` confere).

## 3. Criar um adesivo

O painel conduz as três etapas: **Criar**, **Publicar** e **Testar**.

1. **Criar:** em **Novo adesivo**, escolher a unidade, escrever o modelo, ajustar a **URL do QR code** (ela acompanha o modelo até alguém mexer) e colar a página do carro. Essa URL vai impressa no carro e **não muda depois de criada**.
2. **Publicar:** seguir o passo a passo da tela, que tem tudo pronto para copiar. No Alpes.one: **Criar**, preencher o nome, trocar a **URL da Campanha** pela que o painel mostra, colar os códigos na aba **Tags** e clicar em **Criar e sair**. Os códigos têm este formato (`&` do link vira `&amp;`):
   ```
   Header tags: <script>...location.replace("PÁGINA")</script><meta http-equiv="refresh" content="0;url=PÁGINA">
   Body tags:   <p>Redirecionando… <a href="PÁGINA">Clique aqui se não for redirecionado automaticamente</a></p>
   ```
3. **Testar:** ler o QR com o celular e clicar em **Abriu certo**. Só aí o adesivo passa de **Falta publicar** para **No ar**.
4. **Imprimir:** na página do adesivo, clicar em **Baixar adesivo pronto (PDF)**. Ele sai no modelo da Euro Motors, em 9,7 × 13,75 cm e sem sangria. O **Nome no adesivo** vem do modelo do carro e pode ser mudado antes de baixar; a mudança vale só para aquele download. Também dá para baixar só o QR, em SVG ou PNG. Antes de colar, testar no **iPhone e no Android**.

## 4. Trocar a página ou apagar

- **Trocar página:** salvar a página nova no painel, substituir os dois códigos na campanha e testar. Enquanto isso não é feito, o QR continua abrindo a página antiga e a lista avisa. **O adesivo impresso continua o mesmo.** Não edite a página à mão no código: ela aparece duas vezes no Header.
- **Apagar (lixeira na lista):** tira o adesivo só do painel, e dá para desfazer na hora. **Retire também os códigos de Header tags e Body tags da campanha no Alpes.one**; sem isso, o adesivo impresso continua abrindo a página do carro. Criar de novo com a mesma unidade e a mesma URL reaproveita o adesivo apagado, e a publicação recomeça do zero. Se a campanha antiga ainda existir no Alpes.one, abra essa campanha em vez de criar outra com a mesma URL.

No banco, a coluna `destino_publicado` guarda a página que os códigos colados abrem: vazia até a primeira publicação e igual a `destino` quando está **No ar**.

### Trocar o modelo do adesivo

O modelo veio do `Base.pptx`. A arte e as medidas ficam em `src/modelo/`; as letras, no Supabase:

- `arte.jpg`: a faixa com a logo e o "Saiba mais". Para trocar, basta substituir o arquivo por outro JPEG na mesma proporção.
- `compor.js`: tamanho da página e posição do QR e do nome, em pontos (1 cm = 28,35 pontos).
- **Letras do nome:** são da BMWTypeNext Regular. A fonte é da BMW e este repositório é público, então elas ficam na tabela `fontes` do Supabase, que só quem entra no painel lê. Para gerar de novo: `python3 scripts/letras.py BMWTypeNext-Regular.otf > letras.sql`, colar o conteúdo no SQL Editor do Supabase e rodar. **Nunca subir a fonte nem o `letras.sql` para o GitHub.**

## 5. Regra de ouro

> **NUNCA excluir nem desativar uma campanha que tenha adesivo colado.** O QR deixaria de funcionar.

## 6. GitHub Actions (agendamentos)

- **Publicar no Pages:** a cada pull request juntado, roda os testes e só publica se todos passarem. Se algum falhar, o painel que já está no ar continua.
- **Keep-alive:** roda de hora em hora e evita que o Supabase Free pause. O Supabase pede alguns pedidos ao banco por dia, sem garantir um número: com 1 a cada 3 dias, o projeto pausou em 27/12/2026. Ele lê o endereço e a chave pública de `src/config.js`, sem nada para configurar no GitHub, e **falha** se o Supabase não responder `204`. Se falhar, veja o motivo na aba **Actions**.
- Em repositório público, **workflows agendados são desativados após 60 dias sem atividade** no repositório. Depois de desativado, só volta com: aba **Actions** > escolha o workflow > **Enable workflow**. Um commit de verdade a cada ~45 dias **evita** a desativação.
- **Lembrete:** fazer um commit de verdade a cada ~45 dias (é a forma segura de evitar a desativação).

## 7. Projeto Supabase pausado

Se o projeto pausar, abra o painel do Supabase e use **Resume project**. Em alguns minutos ele volta com tudo como estava. Só dá para restaurar até **1 ano** após a pausa; depois disso os dados podem ser perdidos. Os adesivos continuam funcionando mesmo com o projeto pausado.

## 8. Unidades

As unidades ficam em `UNIDADES`, no `src/config.js`: Jundiaí (`jundiai.bmw.euromotors.com.br`) e São José do Rio Preto (`sjrp.bmw.euromotors.com.br`). **Não mude o domínio de uma unidade que já tenha adesivo colado.** Unidade nova também precisa ser liberada na regra `unidade in (...)` da tabela `adesivos`.

## Instalar o painel como app

- **Chrome ou Edge (computador e Android):** botão **Instalar app** (no celular, **Instalar**) no topo do painel, ou o ícone de instalar na barra de endereço.
- **iPhone:** no Safari, **Compartilhar > Adicionar à Tela de Início**.

O app precisa de internet, porque os dados ficam no Supabase.

## 9. Pendências antes de usar adesivos

- [ ] **Apagar a campanha de teste `qr-teste`** (Jundiaí) do hub depois dos testes; nunca usar em adesivo.

## 10. Piloto (a fazer)

Campanha `qr-m235`:

- [ ] Criar a campanha `qr-m235` em Jundiaí no Alpes.one, com os códigos do painel (seção 3).
- [ ] Testar o QR em **2 celulares**: deve abrir a página do M235.
- [ ] Imprimir uma **prova pequena no tamanho do adesivo** e ler com **2 aparelhos** a ~30 cm.
