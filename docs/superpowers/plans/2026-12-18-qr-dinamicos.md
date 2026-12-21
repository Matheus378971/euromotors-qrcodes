# QR Codes dinâmicos, Euro Motors: Plano de Execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Painel web para a equipe criar, guardar e baixar QR codes que apontam para links permanentes da Euro Motors (campanhas do Alpes.one), com destino trocável sem reimprimir adesivos.

**Architecture:** Site estático (HTML + JavaScript em módulos ES, sem etapa de build) no GitHub Pages, falando direto com o Supabase (Auth + Postgres com RLS). A lógica pura (slug, link permanente, linha de redirecionamento, CSV, QR) fica em `src/lib/` e é testada com `node --test`. O redirecionamento em si roda no Alpes.one, fora deste código.

**Tech Stack:** JavaScript ES modules, Node 20+ (`node --test`), `@supabase/supabase-js` por CDN, `qrcode-generator` (MIT) copiado para `vendor/`, SQL do Supabase, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-18-qr-dinamicos-design.md`

## Global Constraints

- Custo zero: Supabase Free, GitHub Free, nenhum serviço pago.
- GitHub Pages exige repositório **público**: nenhum segredo no repositório; só a chave pública (anon) do Supabase.
- Login por e-mail e senha (Supabase Auth), contas criadas manualmente por administrador, **sem cadastro aberto**; 3 usuários.
- Padrão de slug: `qr-<modelo>` (ex.: `qr-m235`), editável antes de salvar.
- Linha de redirecionamento: `<meta http-equiv="refresh" content="0;url=DESTINO">` no Header tags, mais link de contingência no corpo.
- QR puro (sem arte), PNG e SVG, margem de silêncio, correção de erro média (M).
- Unidades: Jundiaí (`jundiai.bmw.euromotors.com.br`) e Rio Preto (domínio a confirmar na Task 6).
- Os adesivos nunca dependem do painel nem do Supabase.
- Exportação da lista em CSV; histórico de mudanças de destino.

## Review Focus

1. Destino com `&`, aspas, acentos ou espaços: a linha gerada deve preservar a URL e não quebrar o HTML (Task 1).
2. Destino que não seja `https://` (ex.: `javascript:...`): deve ser rejeitado, nunca virar redirecionamento (Task 1).
3. Slug repetido na mesma unidade: deve ser recusado com mensagem clara (Task 2).
4. Pessoa sem login consultando ou alterando o banco: não pode ver nem escrever nada (Task 2).
5. Trocar o destino de um adesivo: o link permanente e o QR continuam idênticos, e a troca fica no histórico (Tasks 2 e 3).

---

## Estrutura de arquivos

```
index.html                         página única do painel
src/config.js                      UNIDADES, URL e chave pública do Supabase
src/app.js                         roteamento simples entre telas
src/lib/{slug,permalink,redirect,csv,qr}.js   lógica pura
src/service/adesivos.js            acesso ao Supabase (cliente injetado)
src/views/{login,lista,novo,detalhe}.js
vendor/qrcode-generator.js         cópia versionada da biblioteca de QR
supabase/schema.sql                tabelas, RLS, trigger, função de keep-alive
tests/*.test.js
.github/workflows/{pages,keepalive}.yml
docs/operacao.md
package.json                       "test": "node --test tests/"
```

Repositório: `euromotors-qr` (público).

---

### Task 0: Validar o redirecionamento no Alpes.one (manual, exige autorização para salvar)

**Files:** nenhum (resultado vai para `docs/operacao.md` na Task 6)

**Interfaces:**
- Produces: decisão registrada de qual snippet funciona (`meta refresh` ou o plano B `location.replace`), que a Task 1 implementa.

- [ ] **Step 1:** Com autorização explícita do usuário, criar no hub (Jundiaí) a campanha `QR teste`, URL `qr-teste`, com Header tags `<meta http-equiv="refresh" content="0;url=https://jundiai.bmw.euromotors.com.br/novos/bmw-m235-xdrive-gran-coupe">`.
- [ ] **Step 2:** Abrir `https://jundiai.bmw.euromotors.com.br/qr-teste` num iPhone e num Android, lendo o QR de uma tela e digitando o link. Esperado: cai na página do M235 em até 2 segundos, sem parar na landing page.
- [ ] **Step 3:** Repetir com destino contendo `?utm_source=qr&x=1` no fim. Esperado: parâmetros preservados na URL final.
- [ ] **Step 4:** Se o `meta refresh` falhar, trocar o Header tags por `<script>location.replace("DESTINO")</script>` e repetir os passos 2 e 3. Se ambos falharem, **parar** e voltar ao usuário: o design precisa ser revisto.
- [ ] **Step 5:** Apagar a campanha `qr-teste`.

---

### Task 1: Lógica pura (slug, link permanente, redirecionamento, CSV)

**Files:**
- Create: `src/lib/slug.js`, `src/lib/permalink.js`, `src/lib/redirect.js`, `src/lib/csv.js`, `src/config.js`, `package.json`
- Test: `tests/slug.test.js`, `tests/permalink.test.js`, `tests/redirect.test.js`, `tests/csv.test.js`

**Interfaces:**
- Produces:
  - `slugify(texto: string): string`
  - `suggestSlug(modelo: string): string`
  - `UNIDADES: Record<string, {nome: string, dominio: string}>` (inicialmente só `jundiai`)
  - `buildPermalink(dominio: string, slug: string): string`
  - `buildRedirect(destino: string): {header: string, body: string}`, lança `DestinoInvalidoError`
  - `toCsv(adesivos: Adesivo[]): string`, onde `Adesivo = {unidade, modelo, slug, permalink, destino, ativo, criado_em, atualizado_em}`

- [ ] **Step 1: Write the failing tests**

```js
// slug.test.js
assert.equal(suggestSlug('M235'), 'qr-m235');
assert.equal(suggestSlug('X5 M Competição'), 'qr-x5-m-competicao');
assert.equal(slugify('  Gran   Coupé! '), 'gran-coupe');
// permalink.test.js
assert.equal(buildPermalink('jundiai.bmw.euromotors.com.br', 'qr-m235'),
  'https://jundiai.bmw.euromotors.com.br/qr-m235');
// redirect.test.js
const {header, body} = buildRedirect('https://a.com/p?x=1&y=2');
assert.equal(header, '<meta http-equiv="refresh" content="0;url=https://a.com/p?x=1&amp;y=2">');
assert.match(body, /<a href="https:\/\/a\.com\/p\?x=1&amp;y=2">/);
assert.throws(() => buildRedirect('javascript:alert(1)'), DestinoInvalidoError);
assert.throws(() => buildRedirect('http://a.com'), DestinoInvalidoError);
assert.throws(() => buildRedirect('https://a.com/"><script>'), DestinoInvalidoError);
// csv.test.js
assert.equal(toCsv([{...base, modelo: 'M2, "Gran"'}]).split('\n')[1].includes('"M2, ""Gran"""'), true);
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL (módulos não existem).
- [ ] **Step 3:** Implementar os módulos. `buildRedirect` valida com `new URL()` e exige `protocol === 'https:'`, rejeita aspas e `<`/`>` no destino, e escapa `&` como `&amp;` nos atributos. `toCsv` usa aspas duplas e escapa `"` dobrando.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `add lógica pura: slug, link permanente, redirecionamento e CSV`.

---

### Task 2: Banco de dados no Supabase (tabelas, RLS, histórico, keep-alive)

**Files:**
- Create: `supabase/schema.sql`, `tests/rls-check.sh`

**Interfaces:**
- Produces: tabelas `adesivos(id uuid, unidade text, modelo text, slug text, destino text, ativo bool, criado_por uuid, criado_em, atualizado_em)` com `unique(unidade, slug)` e `check (unidade in ('jundiai','riopreto'))`; `historico_destinos(id, adesivo_id, destino_anterior, destino_novo, alterado_por, alterado_em)`; `keepalive(id int primary key, ping_at timestamptz)`; função `registrar_keepalive()` (executável por `anon`, só atualiza a linha `id = 1`).

- [ ] **Step 1: Write the failing check** `tests/rls-check.sh`, que usa `curl` com a chave anon (variáveis `SUPABASE_URL` e `SUPABASE_ANON_KEY`) e verifica:
  - `GET /rest/v1/adesivos` sem login devolve `[]` mesmo existindo linhas (inseridas antes pelo SQL Editor);
  - `POST /rest/v1/adesivos` sem login devolve 401 ou 403;
  - `POST /rest/v1/rpc/registrar_keepalive` sem login devolve 204 e `keepalive.ping_at` avança.
- [ ] **Step 2:** Rodar o script antes de criar o schema. Expected: FAIL (tabelas inexistentes).
- [ ] **Step 3:** Escrever `schema.sql`: tabelas acima; RLS ligada em todas; políticas de `select/insert/update` em `adesivos` e `select` em `historico_destinos` **somente** para `authenticated`; gatilho `after update of destino on adesivos` que grava em `historico_destinos` e atualiza `atualizado_em`; `registrar_keepalive()` com `security definer`; linha inicial `keepalive(1, now())`; sem política de `delete` (adesivos nunca são apagados, só desativados). Aplicar no SQL Editor do Supabase.
- [ ] **Step 4:** Rodar o script. Expected: PASS. Depois, logado como usuário de teste, inserir dois adesivos com o mesmo `(unidade, slug)`. Expected: o segundo falha por violação de unicidade. Alterar o destino de um deles. Expected: uma linha nova em `historico_destinos`.
- [ ] **Step 5:** Commit `add schema do Supabase com RLS, histórico e keep-alive`.

---

### Task 3: Geração do QR (SVG e PNG)

**Files:**
- Create: `src/lib/qr.js`, `vendor/qrcode-generator.js`
- Test: `tests/qr.test.js` (usa `jsqr` e `pngjs` como devDependencies só para decodificar)

**Interfaces:**
- Consumes: `buildPermalink` (Task 1).
- Produces: `qrSvg(texto: string): string` e `qrPngBlob(texto: string, pixels: number): Promise<Blob>`, ambos com correção de erro `M` e margem de silêncio de 4 módulos.

- [ ] **Step 1: Write the failing test**

```js
const url = buildPermalink('jundiai.bmw.euromotors.com.br', 'qr-m235');
assert.match(qrSvg(url), /^<svg/);
assert.equal(decodePng(await qrPngBlob(url, 1000)), url);       // lê de volta o mesmo link
assert.equal(qrSvg(url), qrSvg(url));                            // determinístico
// trocar o destino não muda o QR: o QR só depende do permalink
```

- [ ] **Step 2:** Run `npm test -- tests/qr.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implementar com `qrcode-generator` (tipo automático, nível `M`, `cellSize` derivado de `pixels`, margem 4). `qrPngBlob` desenha em canvas no navegador; no teste, usar o caminho que devolve a matriz de módulos e renderizar via `pngjs`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `add geração de QR em SVG e PNG`.

---

### Task 4: Serviço de dados e telas do painel

**Files:**
- Create: `index.html`, `src/app.js`, `src/supabase.js`, `src/service/adesivos.js`, `src/views/login.js`, `src/views/lista.js`, `src/views/novo.js`, `src/views/detalhe.js`
- Test: `tests/adesivos-service.test.js` (cliente Supabase falso)

**Interfaces:**
- Consumes: `suggestSlug`, `buildPermalink`, `buildRedirect`, `toCsv`, `qrSvg`, `qrPngBlob`, `UNIDADES`.
- Produces: `criarAdesivo(client, {unidade, modelo, slug, destino}): Promise<Adesivo>`, `listarAdesivos(client, {busca?: string, unidade?: string}): Promise<Adesivo[]>`, `alterarDestino(client, id: string, novoDestino: string): Promise<Adesivo>`, `definirAtivo(client, id: string, ativo: boolean): Promise<Adesivo>`. Erro de slug duplicado vira `SlugDuplicadoError` com a mensagem "Já existe um adesivo com esse link nesta unidade".

- [ ] **Step 1: Write the failing tests** com cliente falso:
  - `criarAdesivo` rejeita destino inválido sem chamar o cliente;
  - violação de unicidade (código `23505`) vira `SlugDuplicadoError`;
  - `alterarDestino` valida o destino com `buildRedirect` antes de enviar;
  - `listarAdesivos` com `busca: 'm235'` filtra por modelo ou slug.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implementar o serviço. Depois as telas:
  - **login:** e-mail e senha, sem link de cadastro; após entrar, chama `registrar_keepalive()` (reforço contra a pausa do Supabase);
  - **lista:** busca, filtro por unidade, botão "Exportar CSV", marcação visível dos inativos;
  - **novo:** unidade, modelo, slug (preenchido por `suggestSlug`, editável), destino; mostra o link permanente antes de salvar;
  - **detalhe:** QR com botões "Baixar PNG" e "Baixar SVG"; bloco "Cole no Alpes.one" com a linha do Header tags e a do Body tags, cada uma com botão de copiar; campo para alterar destino (mostra a linha nova e o histórico); botão de ativar e desativar; aviso fixo: "Não exclua nem desative esta campanha no Alpes.one enquanto o adesivo estiver colado".
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Verificação manual no navegador com o Supabase real: logar, criar o adesivo `qr-m235` de Jundiaí, baixar PNG e SVG, ler o PNG com o celular e conferir que abre o permalink, alterar o destino e ver o histórico.
- [ ] **Step 5:** Commit `add painel: login, lista, cadastro e detalhe com QR`.

---

### Task 5: Publicação e keep-alive

**Files:**
- Create: `.github/workflows/pages.yml`, `.github/workflows/keepalive.yml`

**Interfaces:**
- Consumes: `registrar_keepalive()` (Task 2).

- [ ] **Step 1:** Criar `pages.yml`: publica a raiz do repositório no GitHub Pages a cada push na `main`.
- [ ] **Step 2:** Criar `keepalive.yml`: `cron: '0 12 */3 * *'` mais `workflow_dispatch`; chama `POST $SUPABASE_URL/rest/v1/rpc/registrar_keepalive` com a chave anon (guardada como variável do repositório, pois é pública) e falha se a resposta não for 204.
- [ ] **Step 3:** Fazer o push, rodar o `keepalive` manualmente. Expected: execução verde e `keepalive.ping_at` atualizado no Supabase.
- [ ] **Step 4:** Abrir a URL do GitHub Pages e logar. Expected: o painel funciona igual ao teste local.
- [ ] **Step 5:** Commit `add publicação no Pages e keep-alive`.

---

### Task 6: Operação e piloto com o M235

**Files:**
- Create: `docs/operacao.md`
- Modify: `src/config.js` (adicionar Rio Preto)

- [ ] **Step 1:** No hub do Alpes.one, abrir o site de Rio Preto e anotar o domínio. Adicionar em `UNIDADES` e fazer commit.
- [ ] **Step 2:** Escrever `docs/operacao.md` com: como criar e remover usuários no Supabase; como criar uma campanha no Alpes.one (passo a passo com a linha do Header tags e a do Body tags, o snippet validado na Task 0); a regra de nunca excluir nem desativar campanha com adesivo colado; como reativar o agendamento do GitHub Actions após 60 dias sem atividade no repositório (aba Actions, "Enable workflow") e o lembrete de fazer um commit a cada 45 dias; como retomar um projeto Supabase pausado (até 90 dias).
- [ ] **Step 3 (exige autorização para salvar no hub):** Piloto: criar a campanha `qr-m235` em Jundiaí com a linha do painel, baixar o QR do painel e testar em 2 celulares. Expected: abre a página do M235.
- [ ] **Step 4:** Imprimir uma prova pequena do QR no tamanho do adesivo e ler com 2 aparelhos diferentes a ~30 cm.
- [ ] **Step 5:** Commit `add documentação de operação e Rio Preto`.
