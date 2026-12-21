# QR Codes dinâmicos, Euro Motors (design curto)

Data: 2026-12-18. Status: aguardando aprovação.

## Intenção
Os adesivos dos carros do showroom hoje têm QR estático, que aponta direto para a página do carro (ex.: `https://jundiai.bmw.euromotors.com.br/novos/bmw-m235-xdrive-gran-coupe`). Se a URL mudar, o adesivo impresso quebra. O objetivo é imprimir um QR que aponte para um link permanente da Euro Motors, cujo destino pode ser trocado depois, sem reimprimir nada.

## Metas
- QR impresso nunca mais quebra por mudança de URL de destino.
- Zero custo, simples de manter, intuitivo para 3 pessoas da equipe.
- Painel para criar, guardar, buscar e baixar QR codes, e para registrar mudanças de destino.

## Não-metas
- Painel NÃO escreve sozinho no Alpes.one: a colagem da linha de redirecionamento é manual.
- QR puro: sem arte "SAIBA MAIS", sem logotipo ao redor.
- Sem estatística de scans própria (se o Alpes.one/Analytics já mede acessos da campanha, usamos isso).
- Não é um encurtador genérico de links.

## Anti-metas (seria falha mesmo funcionando)
- Adesivo depender de serviço de terceiros ou do painel: se o painel/Supabase cair, os adesivos continuam funcionando.
- Custo recorrente ou exigência de DNS/TI.

## Restrições
- Plataforma do site: Alpes.one (hub.alpes.one). Campanhas são landing pages publicadas na raiz do domínio da unidade (ex.: `jundiai.bmw.euromotors.com.br/novo-m4-competition`). Não há campo de redirecionamento, mas a aba Tags da campanha aceita HTML em "Header tags".
- Duas unidades: BMW Euro Motors Jundiaí e Rio Preto.
- GitHub Free: Pages exige repositório público.
- Supabase Free: pausa por baixa atividade em 7 dias; GitHub desativa agendamentos de repo público parado há 60 dias.
- Usuários: equipe de 3 pessoas.

## Abordagens consideradas
1. Só Alpes.one + gerador de QR externo: simples, mas sem painel, sem lista, sem histórico.
2. **Escolhida:** Alpes.one como link permanente + painel próprio (gera QR, guarda lista, monta a linha de redirecionamento).
3. Redirecionador próprio em subdomínio: mais controle e estatísticas, mas depende de DNS, que não está disponível.

## Decisões
**Link permanente.** Uma campanha no Alpes.one por carro e por unidade, com URL no padrão `qr-<modelo>` (ex.: `qr-m235`). O QR codifica esse link e nunca muda.

**Redirecionamento.** Linha no Header tags da campanha: `<meta http-equiv="refresh" content="0;url=DESTINO">`, mais um link de contingência no corpo. Para trocar o destino, edita-se só essa linha. Isso precisa ser validado num celular com uma campanha de teste antes de imprimir qualquer adesivo (ver "Pendências").

**QR code.** Gerado no navegador, em PNG e SVG, com margem de silêncio e correção de erro média, pronto para impressão.

**Painel (site estático).**
- Login por e-mail e senha (Supabase Auth). Contas criadas manualmente por um administrador, sem cadastro aberto.
- Tabela de adesivos: unidade, nome do carro, slug, link permanente, destino atual, ativo ou não, criado/alterado por e quando.
- Histórico de mudanças de destino.
- Funções: criar, listar e buscar, ver e baixar QR, alterar destino (o painel mostra a linha pronta com botão de copiar), marcar como inativo. Aviso fixo: nunca excluir nem desativar a campanha no Alpes.one enquanto o adesivo estiver colado.
- Exportar a lista em CSV (backup simples, já que o plano gratuito não garante backups).
- Regras de acesso no banco (RLS): só usuários logados leem e escrevem. A chave pública do Supabase fica no código; nenhum segredo vai para o repositório.

**Hospedagem.** GitHub Pages, repositório público, sem segredos no código.

**Keep-alive do Supabase.**
- GitHub Actions a cada 3 dias, fazendo uma escrita pequena numa tabela dedicada.
- Segundo reforço: o painel registra um acesso a cada login.
- Mitigação dos 60 dias: o agendamento pode ser desativado se o repositório ficar parado. O GitHub avisa por e-mail antes; o documento de operação traz o passo de reativar e um lembrete periódico.

## Deixado para quem for construir
Stack do front-end (sugestão: HTML e JavaScript simples, sem etapa de build), layout e textos do painel, nomes de tabelas e colunas, biblioteca de QR.

## Pendências e escolhas minhas (a confirmar)
- Padrão de slug `qr-<modelo>`: escolha minha.
- Domínio da unidade de Rio Preto: ainda não olhei; confirmo no hub.
- Teste de redirecionamento: criar a campanha `qr-teste` no Alpes.one, validar em celular (iOS e Android) e apagar. Exige salvar no hub, então só com autorização explícita.
- Quem administra as contas do painel (criar e remover usuários).
