# Revisão final e aceite do MVP

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Provar que o MVP cumpre a seção 11 de [`spec/00-sistema.md`](../../../spec/00-sistema.md): o caminho de ponta a ponta funciona, as sete condições se mantêm, todo critério de aceite tem teste verde, e o sistema está medido, auditado e documentado para quem for operá-lo.

**Arquitetura:** Nada novo. Esta fase só adiciona o teste do caminho do MVP, liga as travas finais do CI (store de violações vazio, todos os módulos fechados) e faz as passagens de desempenho, segurança, acessibilidade e operação que nenhum módulo faz sozinho.

**Stack:** As mesmas; Testcontainers para o teste de ponta a ponta.

**Spec:** [`spec/00-sistema.md`](../../../spec/00-sistema.md), seções 8, 10 e 11. Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Pré-requisito: planos 1 a 13 concluídos.

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- Requisitos não funcionais: tempo real sem recarregar; consultas frequentes do cache; mobile primeiro; contraste AA, foco visível, alvo de 44px e movimento reduzido; o que não é da primeira tela fica fora do pacote inicial; API stateless; comportamento do minijogo definido na spec; leitura de dado frequente abaixo de 5 s (requisito) e 1 s (meta). (N1 a N8)
- Condições do MVP: exercício bloqueado não executa nem pela API; ação que estoura o limite é recusada; nenhum vínculo ou acompanhamento ativo sem aprovação registrada; nenhuma rota de administração devolve dado de saúde; banco criado só pelas migrações tem RLS ligada em toda tabela; todo critério de aceite tem teste verde; os arquivos de `marca/` têm o hash registrado. (`SIS-A01` a `SIS-A07`)
- Antes de qualquer dado real de paciente ou dinheiro real: validação por advogado da premissa de responsabilidade sobre dados de saúde, escolha e integração do gateway de verdade, e hospedagem. Nada disso entra neste plano. `[R:S4]` `[D:M1]`

## Review Focus

1. **O caminho do MVP passando por dados que ninguém semeou à mão.** O teste cria tudo pela API, não por SQL, para pegar o módulo que só funciona com dado de teste (tarefa 1).
2. **Relógio.** O dia seguinte (passo 9 do caminho) é produzido por um relógio injetado, nunca por `sleep` (tarefa 1).
3. **Condição que passa por acidente.** Cada condição `SIS-A` tem o teste que falha quando a regra é removida (mutação manual descrita no commit) (tarefa 2).
4. **Consulta lenta que só aparece com volume.** O teste de desempenho usa o volume da tabela da tarefa 3, não um punhado de linhas.
5. **Segredo nos arquivos.** Nenhuma chave, senha ou token versionado, nem no histórico (tarefa 4).
6. **Clonar e subir.** O `docker compose up` a partir de um clone limpo com o `.env` preenchido funciona sem passo escondido (tarefa 6).

---

### Task 1: O teste do caminho do MVP (`SIS-J01`)

**Files:**
- Create: `src/test/java/com/clinplay/api/caminho/CaminhoDoMvpIT.java`, `src/test/java/com/clinplay/api/caminho/RoteiroDaApi.java` (cliente de teste fluente sobre `MockMvc` com `jwt()`), `src/test/java/com/clinplay/api/apoio/RelogioDeTeste.java`
- Test: o próprio `CaminhoDoMvpIT`

**Interfaces:**
- Consumes: `BancoDeTesteIT` (Postgres e Redis), `Clock` injetável nos agendadores, gateway simulado.
- Produces: um teste que percorre, pela API pública e com três contas (profissional, paciente, administrador), exatamente os nove passos da seção 11 e cita `SIS-J01`.

- [ ] **Step 1: Escrever o teste, um passo por bloco `@Order`:**
  1. O administrador cria um plano. O profissional se cadastra (com aceite dos documentos), cria uma clínica, contrata o plano pela página de teste (aviso de pago pelo receptor) e a clínica fica operante.
  2. Cadastra um exercício com vídeo do YouTube, minijogo Bolha e tempos recomendados.
  3. Convida o paciente pelo e-mail (paciente já cadastrado); o vínculo não existe; o paciente aceita; o vínculo existe.
  4. Cadastra a conta de recebimento; propõe um acompanhamento com o exercício personalizado, intervalo de 1 dia, preço e a data da próxima consulta; a consulta aparece na agenda.
  5. O paciente aceita, paga pela página de teste (o clique não ativa; o aviso ativa), e o acompanhamento fica ativo.
  6. O paciente inicia, conclui (com o relógio avançado pela duração) e registra o feedback.
  7. O profissional recebe os eventos `EXECUCAO_REGISTRADA` e `FEEDBACK_REGISTRADO` por um cliente STOMP de teste (`ACO-A09`).
  8. A barra e a streak do paciente mudam; o evento `ENGAJAMENTO_ATUALIZADO` chega ao paciente.
  9. O relógio avança para o dia seguinte; o agendador libera o exercício e publica `EXERCICIO_LIBERADO`; com o lembrete ligado e a hora escolhida, o `EnviadorDePush` dublê recebe exatamente uma carga sem identidade.
- [ ] **Step 2: Rodar e ver falhar** no primeiro passo de módulo que ainda tiver lacuna; corrigir a lacuna no módulo dono (nunca no teste) e repetir.
- [ ] **Step 3: Passar,** e conferir que o teste não usa SQL para semear nada além do administrador inicial e do documento da V4.
- [ ] **Step 4: Commit** `test: o caminho do MVP de ponta a ponta`

---

### Task 2: As sete condições e as travas finais do CI

**Files:**
- Create: `src/test/java/com/clinplay/api/condicoes/CondicoesDoMvpIT.java`
- Modify: `.github/modulos-fechados` (todos os prefixos), `ArquivoDeViolacoesTest` (ligado), `archunit-store/` (vazio), `.github/workflows/ci.yml`

**Interfaces:**
- Produces: um teste por condição, cada um citando seu id, e o CI exigindo `SIS`.

- [ ] **Step 1: Escrever `CondicoesDoMvpIT`:**
  - `SIS-A01 exercicioComIntervaloNaoPassadoNaoExecutaNemChamandoAApiDireto` (conclusão com token válido antes da liberação: 409).
  - `SIS-A02 acaoQueEstouraOLimiteDoPlanoERecusadaPeloServidor` para os quatro limites (profissionais, pacientes, acompanhamentos, exercícios).
  - `SIS-A03 naoExisteVinculoNemAcompanhamentoAtivoSemAprovacaoRegistrada`: uma varredura do banco após o caminho do MVP: todo `vinculos_*` ativo tem um pedido aprovado ou a criação do responsável; todo acompanhamento ativo tem a aceitação do paciente (campo `aceito_em`, acrescentado à V11 se faltar).
  - `SIS-A04 nenhumaRotaDeAdminDevolveDadoDeSaude` (reaproveita a varredura de administração).
  - `SIS-A05 umBancoCriadoSoPelasMigracoesTemRlsEmTodaTabela` (repete o de plataforma sobre o schema final, V1 a V14).
  - `SIS-A06 todoCriterioDeAceiteTemTesteVerde`: executa `scripts/verificar-criterios.mjs` com todos os prefixos e falha se sair com erro.
  - `SIS-A07 osArquivosDeMarcaTemOHashRegistrado` (executa `scripts/verificar-marca.mjs`).
- [ ] **Step 2: Para cada condição, a mutação manual** (Review Focus 3): remover a regra num branch descartável e ver o teste falhar. Registrar no commit qual regra foi removida e que o teste caiu.
- [ ] **Step 3: Ligar as travas:** `modulos-fechados` com `PLA IDE CLI ASS MIN EXE AGE ACO ENG PAG NOT ADM LAN SIS`; `ArquivoDeViolacoesTest` sem `@Disabled`; `archunit-store/` vazio.
- [ ] **Step 4: Rodar a suíte inteira** (`./mvnw -B verify`, `npm test`, `node --test scripts/*.test.mjs`) e o CI. Esperado: tudo verde.
- [ ] **Step 5: Commit** `test: as sete condições do MVP e as travas finais do CI`

---

### Task 3: Desempenho e consultas (N2, N8)

**Files:**
- Create: `src/test/java/com/clinplay/api/desempenho/DesempenhoIT.java`, `src/test/java/com/clinplay/api/desempenho/MassaDeDados.java`
- Modify: migrations de índices necessárias (nova versão, ex.: `V15__indices.sql`), `docs/claude/qualidade.md`

**Interfaces:**
- Produces: um gerador de massa com o volume de referência e um teste que mede.

| Entidade | Volume de referência |
|---|---|
| Contas | 5.000 (4.000 pacientes, 900 profissionais, 100 administradores) |
| Clínicas | 300, 150 delas públicas |
| Vínculos | 20.000 |
| Exercícios | 6.000 |
| Acompanhamentos | 8.000, com 40.000 prescrições |
| Execuções | 400.000, com feedbacks em 80% |
| Consultas | 30.000 |

- [ ] **Step 1: Escrever `DesempenhoIT`** (Review Focus 4): com a massa carregada em lote, as leituras frequentes respondem em até 1 s no percentil 95 de 50 chamadas e nunca passam de 5 s: busca de clínicas (e a segunda chamada vem do cache, medida), biblioteca de exercícios de uma clínica, `GET /api/me/acompanhamentos`, detalhe do acompanhamento com a linha do tempo, progresso, streak, gráficos de adesão, agenda da semana, estatísticas do administrador, lista de usuários paginada.
- [ ] **Step 2: Detectar N+1:** com as estatísticas do Hibernate, cada uma dessas respostas executa um número de comandos SQL limitado por uma constante por rota (registrada no teste); estourar falha.
- [ ] **Step 3: `EXPLAIN` das consultas mais pesadas** (busca de clínicas, execuções por prescrição e dia, consultas por profissional e intervalo, feedbacks por semana); criar os índices que faltarem na V15 e anotar antes e depois.
- [ ] **Step 4: Cache** (N2): a busca e a biblioteca repetidas vêm de Redis (conferir por contagem de consultas SQL); a invalidação continua correta (reexecutar `PLA-A09` com a massa).
- [ ] **Step 5: Commit** `perf: massa de referência, índices e limites de consultas por rota`

---

### Task 4: Segurança e privacidade

**Files:**
- Create: `docs/claude/seguranca.md`
- Modify: `SecurityConfig` e o que a passagem apontar

**Interfaces:**
- Produces: a matriz de autorização verificada por teste e o relatório da passagem.

- [ ] **Step 1: Matriz de rotas:** um teste percorre todos os mapeamentos de `RequestMappingHandlerMapping` e, para cada um, registra o resultado de uma chamada por perfil (sem token, sem perfil, pendente, bloqueada, desabilitada, aceite pendente, paciente, profissional sem permissão, profissional com permissão, responsável, administrador ativo). A tabela esperada está no teste e na `seguranca.md`. Qualquer rota sem linha na tabela falha o build.
- [ ] **Step 2: Escopo por clínica (R13):** para cada recurso de clínica, uma chamada com o id de outra clínica devolve 404.
- [ ] **Step 3: Conferências de higiene:** CORS só para `FRONTEND_URL`; `/actuator` só `health`; cabeçalhos de segurança do frontend servidos (`Content-Security-Policy` restritivo permitindo só `youtube-nocookie.com` e `player.vimeo.com` em `frame-src`, e o Supabase em `connect-src`); mensagens de erro sem pilha; logs sem documento, chave Pix, token nem observação de feedback.
- [ ] **Step 4: Segredos:** varrer o histórico e a árvore em busca de chaves (`git log -p | grep -E 'sb_secret|service_role|VAPID_PRIVADA|GATEWAY_SEGREDO|-----BEGIN'`); nada. Conferir que `.env` está no `.gitignore`.
- [ ] **Step 5: Dependências:** `npm audit --omit=dev` no frontend e atualização do que tiver severidade alta; no backend, `./mvnw versions:display-dependency-updates` e anotar o que está atrás. Resultado em `seguranca.md`.
- [ ] **Step 6: Limitação de taxa:** a spec não pede, mas o cadastro, o aceite do webhook e o `iniciar` de execução são pontos de abuso; registrar em `seguranca.md` como pendência recomendada, sem implementar sem decisão do Lucas.
- [ ] **Step 7: Commit** `docs: matriz de autorização verificada e passagem de segurança`

---

### Task 5: Acessibilidade, mobile e pacote (N3, N4, N5)

**Files:**
- Create: `docs/claude/acessibilidade.md`
- Modify: o que a passagem apontar nas telas

**Interfaces:**
- Produces: o registro, tela a tela, das conferências abaixo e as correções.

- [ ] **Step 1: Inventário de telas:** landing, cadastro e login, verificação de e-mail, completar perfil, estados de conta, aceite de documentos, perfil, dispositivos, preferências, clínicas (lista, painel, busca, convites), plano, pagamento de teste, exercícios, solicitações, agenda, acompanhamentos (paciente e profissional), execução, feedback, gráficos, lembretes, administração (todas as áreas).
- [ ] **Step 2: Para cada tela, conferir e anotar:** navegação só por teclado com foco visível; ordem de foco; rótulos e `aria` onde a semântica não basta; contraste AA nos temas claro e escuro e em alto contraste; alvos de 44 px; texto com 200% de zoom; movimento reduzido e transparência reduzida; viewport de 360 px sem rolagem horizontal; estados de erro e vazios com texto.
- [ ] **Step 3: Leitor de tela** (VoiceOver) numa passagem nos fluxos: cadastro, executar um exercício, dar feedback, aprovar uma solicitação.
- [ ] **Step 4: Pacote inicial:** `scripts/medir-pacote.mjs` por rota; nenhuma rota de sistema carrega a landing, o jogador, os gráficos ou o cliente STOMP no primeiro quadro. Entrada comparada com a linha de base de 82,2 kB gzip.
- [ ] **Step 5: Corrigir** o que a passagem achou e repetir as conferências nas telas corrigidas. Itens que ficarem de fora entram em `acessibilidade.md` com motivo e dono.
- [ ] **Step 6: Commit** `fix: passagem de acessibilidade, mobile e pacote em todas as telas`

---

### Task 6: Operação, documentação e entrega

**Files:**
- Modify: `README.md` (hoje com 10 bytes), `docker/docker-compose.yml`, `docker/.env.example`, `services/*/Dockerfile`, `CLAUDE.md`, `AGENTS.md`
- Create: `docs/operacao.md`, `docs/antes-de-dados-reais.md`

**Interfaces:**
- Produces: o que um recém-chegado precisa para subir, operar e entender o sistema.

- [ ] **Step 1: `README.md`:** o que é o ClinPlaY, a lista de módulos, os comandos da seção 9 da spec, como preencher o `.env`, como rodar os testes, onde está a spec, os planos e a documentação viva.
- [ ] **Step 2: Clonar e subir** (Review Focus 6): em uma pasta nova, `git clone`, preencher `docker/.env` a partir do `.env.example` e `docker compose -f docker/docker-compose.yml up --build`. Esperado: frontend, backend e Redis de pé, cadastro e login funcionando; registrar o resultado (`PLA-A10`). Todo passo que precisou de conhecimento fora do README vira linha no README.
- [ ] **Step 3: `.env.example` completo,** com comentário por variável: banco, Supabase, Redis, gateway (`GATEWAY`, `GATEWAY_SEGREDO`, `DINHEIRO_REAL`), VAPID, administrador inicial, URLs.
- [ ] **Step 4: Dockerfiles de produção** (Q10): imagem do backend com o jar e usuário sem privilégio; imagem do frontend com o build estático servido por um servidor leve; o compose de desenvolvimento continua como está. Escolha do servidor estático registrada em `docs/operacao.md`.
- [ ] **Step 5: `docs/operacao.md`:** como rodar migrations em produção (baseline, `flyway info`), backup e restauração do schema, rotação de segredos, como trocar o gateway simulado pelo real, o que monitorar (saúde, filas, jobs), como reprocessar um aviso do gateway.
- [ ] **Step 6: `docs/antes-de-dados-reais.md`:** a lista do que falta antes do primeiro dado real: validação jurídica da premissa de responsabilidade sobre dado de saúde (S4), política de privacidade e termos revisados por advogado, escolha do gateway de verdade e integração, hospedagem e backups, plano de resposta a incidentes, limitação de taxa (tarefa 4), e a revisão do que a plataforma retém e por quanto tempo.
- [ ] **Step 7: Documentação viva:** `CLAUDE.md` com o mapa completo (cada `docs/claude/*.md` criado nos planos), a frase de precedência da spec, e as convenções finais; `AGENTS.md` conforme a decisão 3 do plano mestre; aviso em `docs/referencias/prototipo-landing/README.md`.
- [ ] **Step 8: Verificação final:** `./mvnw -B verify`, `npm run lint && npm test && npm run build`, `node --test scripts/*.test.mjs`, os três scripts de verificação, e o CI verde na `main`. Relatar o resultado de cada um, inclusive o que ficou de fora.
- [ ] **Step 9: Commit** `docs: README, operação e pendências antes de dados reais`
