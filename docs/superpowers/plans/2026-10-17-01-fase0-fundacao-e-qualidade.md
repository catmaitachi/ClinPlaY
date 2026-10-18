# Fase 0: fundação e qualidade (módulo plataforma)

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Dar ao repositório o chão que os 11 módulos seguintes assumem: testes com banco descartável, CI, schema por Flyway, fronteiras de módulo verificadas, contrato de erro completo, Redis, cache no servidor e tempo real.

**Arquitetura:** Mantém o monólito Spring atual. Reorganiza os pacotes por módulo da spec, congela as violações de fronteira que existem hoje e as zera módulo a módulo. Redis serve ao cache (Spring Cache) e ao fan-out dos eventos STOMP.

**Stack:** Spring Boot 4.1, Flyway, Redis, Testcontainers, ArchUnit, `@stomp/stompjs`, executor de testes do Node.

**Spec:** [`spec/modulos/plataforma.md`](../../../spec/modulos/plataforma.md). Contrato comum e dependências a aprovar: [plano mestre](2026-10-17-00-plano-mestre.md), seções 4 e 5.

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais desta fase:

- Cache: validade de 5 minutos; entradas: conselhos, planos, minijogos, busca de clínicas, biblioteca de exercícios por clínica. `[R:PLA-Q4]`
- Arquivos de usuário: só a foto de perfil, JPEG, PNG ou WebP, até 5 MB, cada conta na própria pasta. `[R:PLA-Q3]`
- O ambiente local sobe por `docker compose -f docker/docker-compose.yml up --build` com frontend, backend e Redis. `[R:PLA-P7]`
- Migration V1 reproduz o schema que o Hibernate já criou; nada de `ddl-auto=update` depois dela. `[D:A4]` `[D:A11]`

## Review Focus

1. **Conta bloqueada com o WebSocket aberto.** Cai a conexão aberta, o evento de negócio seguinte não chega a ela, e ela ainda recebe o evento de mudança de estado ao reconectar em modo restrito (tarefa 9).
2. **Token que vence com a conexão aberta.** O servidor fecha no vencimento e o cliente reconecta com o token renovado (tarefa 9).
3. **Escrita revertida.** Uma escrita que sofre rollback não invalida o cache (tarefa 7).
4. **Banco novo contra banco real.** A V1 não pode divergir das colunas e constraints do schema em uso (tarefa 4).
5. **Teste que alcança o banco real por engano.** O arquivo `docker/.env` do desenvolvedor não pode redirecionar a suíte (tarefa 3).

---

### Task 1: Linha de base e CI

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/modulos-fechados` (lista de prefixos de módulo, uma por linha, começa vazia com comentário)
- Create: `docs/claude/qualidade.md`
- Modify: `services/backend/pom.xml` (remover `spring-boot-starter-quartz` e `spring-boot-starter-quartz-test`)

**Interfaces:**
- Produces: jobs `backend` e `frontend` do CI, que as tarefas seguintes ampliam; `docs/claude/qualidade.md`, onde cada tarefa de qualidade registra sua medida.

- [ ] **Step 1: Medir o backend numa máquina com JDK 21.** Rodar `cd services/backend && ./mvnw -B verify` e anotar em `docs/claude/qualidade.md`: testes que passam, que falham, que são ignorados, e por que cada IT falha sem `docker/.env`. Esperado: os 4 testes de unidade passam; os ITs dependem do Supabase.
- [ ] **Step 2: Registrar a medida do frontend** já feita em 17/10/2026: lint sem achado; build com entrada `index` de 258,6 kB (82,2 kB gzip); zero testes. Comando de reprodução no documento.
- [ ] **Step 3: Remover o Quartz.** Confirmar com `grep -rni quartz services/backend/src` que nada o usa; remover as duas dependências; `./mvnw -B -q compile`. Esperado: compila.
- [ ] **Step 4: Criar `ci.yml`** com dois jobs. `backend`: `actions/setup-java` Temurin 21, `./mvnw -B test -Dtest='*Test'` (só unidade, até a tarefa 3). `frontend`: Node 24, `npm ci`, `npm run lint`, `npm run build`. Dispara em `push` e em `pull_request`.
- [ ] **Step 5: Verificar.** Abrir PR de teste; esperado: os dois jobs verdes.
- [ ] **Step 6: Commit** `ci: pipeline de backend e frontend e linha de base de qualidade`

---

### Task 2: Integrar as duas branches abertas

**Files:**
- Merge, nesta ordem: `origin/feat/gerenciar-dispositivos` (módulo `modules/sessions/**`: `Sessao`, `Dispositivo`, `SessaoRepository`, `SessaoService`, `SessaoErros`, DTOs; `shared/models/Origem`; filtro de sessão ativa em `auth/config`) e `origin/feat/clinica-exercicios-tratamentos` (módulos `clinics`, `exercises`, `treatments`; `shared/database/NegacaoPorPadrao`; `shared/validation/Cnpj`; `shared/Busca`, `shared/dtos/Pagina`; `features/clinica`; `components/ui/TextAreaField`, `Segmentado`; `hooks/useConsulta`, `useAcao`)
- Test (já nas branches): `SessaoAtivaValidatorTest`, `SessaoRepositoryIT`, `SessaoControllerSegurancaTest`, `DispositivoTest`, `SessaoServiceTest`; `AcessoEPermissoesTest`, `ConviteServiceTest`, `RegrasDoVinculoTest`, `CnpjTest`, `ExercicioServiceTest`, `TratamentoServiceTest`, `NegacaoPorPadraoTest`, `AreaClinicaIT`, `NegacaoPorPadraoIT`
- Modify: `docs/claude/auth-e-supabase.md`, `CLAUDE.md` (as duas branches editaram o mapa; resolver juntando as linhas)

**Interfaces:**
- Produces: a `main` com as duas áreas. Dispositivos entrega o que IDE-14 e IDE-15 pedem (token de sessão encerrada recusado). A área clínica entrega o ponto de partida dos planos de clínicas, exercícios e acompanhamentos; nada dela é renomeado nem alterado de comportamento aqui, e é a revisão que decide o que entra.

- [ ] **Step 1: Combinar com quem escreveu a branch da clínica.** Ela recebe commits (o último é de 17/10/2026). Definir uma data de congelamento e quem toca em `clinics`, `exercises` e `treatments` até o merge. Sem esse combinado, parar aqui.
- [ ] **Step 2: Dispositivos.** `git switch -c integra/dispositivos origin/feat/gerenciar-dispositivos && git rebase origin/main`. O commit `905ca8e` editou o `CLAUDE.md` longo anterior; o texto vai para `docs/claude/auth-e-supabase.md`. Rodar `./mvnw -B test -Dtest='Sessao*Test,DispositivoTest'`; esperado: passam.
- [ ] **Step 3: Revisar dispositivos contra A9 e IDE-13 a IDE-15** e anotar as lacunas no PR: leitura de `auth.sessions` sem tabela própria; token de sessão encerrada recusado a cada requisição; o aparelho atual não é encerrável por este endpoint. Lacuna vira item da tarefa 7 de identidade, não conserto aqui. Mesclar por PR.
- [ ] **Step 4: Área clínica.** `git switch -c integra/clinica origin/feat/clinica-exercicios-tratamentos && git rebase origin/main` (já está 0 atrás). Rodar os testes de unidade sem credencial, pelo comando que o documento de andamento da branch traz (container `eclipse-temurin:21-jdk`, `-Dtest='*Test,!ApiApplicationTests'`); esperado: os 60 de unidade passam. Os `*IT` dependem do Supabase real e são portados na tarefa 3.
- [ ] **Step 5: Revisar a área clínica** com a lista de divergências da seção 3 do plano mestre (D18 a D27) e as decisões 6 a 10 da seção 9. Registrar no PR, sem corrigir: o que a spec muda, o que a branch acertou e fica (404 para estranho, as três travas contra escalada, `Vinculador` como porta única), e qualquer defeito achado (por exemplo, conferir no navegador os fluxos que o próprio documento de andamento diz que não foram percorridos). Defeito vira commit separado de correção antes do merge.
- [ ] **Step 6: Mesclar a área clínica** por PR, depois de dispositivos. Resolver `CLAUDE.md` e `docs/claude/auth-e-supabase.md` juntando as duas contribuições. `npm run lint && npm run build` e os testes de unidade do backend verdes depois do merge.
- [ ] **Step 6b: Passar a área clínica pela identidade visual** (plano 15, registrado em 18/10/2026). A fonte e a escala chegam sozinhas pelos tokens; o resto não. Em `features/clinica`: toda ação secundária ao lado de tecla 3D vira `link` (a branch tem 25 `ghost` e 31 `secondary` a revisar um a um, pela regra de vizinhança de `docs/claude/design-system.md`), respiro e ícone onde a direção pede. Conflitos esperados no merge: `DashboardPage.tsx` (o aviso virou `Callout` na `main`; a branch trocou o texto e pôs o botão "Minhas clínicas"), `CLAUDE.md` e `docs/claude/auth-e-supabase.md`. Conferir no navegador pela demonstração (`?demo=profissional`, ver `docs/claude/demo.md`); as telas da branch que tiverem equivalente nas da demo (`features/clinicas`) são comparadas, e fica a da spec. Commit próprio, separado do merge: `refactor(clinica): identidade visual da landing na área clínica`.
- [ ] **Step 7: Commit** `feat: integra o gerenciamento de dispositivos e a área clínica à main`

---

### Task 3: Banco descartável para os testes

**Files:**
- Modify: `services/backend/pom.xml` (Testcontainers `postgresql`, `junit-jupiter`, `spring-boot-testcontainers`)
- Create: `src/test/java/com/clinplay/api/apoio/BancoDeTesteIT.java`
- Create: `src/test/resources/db/supabase-stub.sql` (schema `auth` com `auth.users(id uuid pk, email text)` e `auth.sessions` com as colunas que `SessaoRepository` lê; papéis `anon` e `authenticated`)
- Create: `src/test/resources/application-test.properties`
- Modify: `SchemaContaIT`, `CicloDaContaIT`, `AdministracaoIT`, `AreaClinicaIT`, `NegacaoPorPadraoIT` (passam a estender `BancoDeTesteIT`)
- Test: `NaoUsaBancoRealIT`

**Interfaces:**
- Produces: `abstract class BancoDeTesteIT` com `static PostgreSQLContainer<?> POSTGRES` (`postgres:17`, script `supabase-stub.sql` na inicialização) e `static GenericContainer<?> REDIS` (`redis:7-alpine`), ligados por `@ServiceConnection` e `@DynamicPropertySource`, e um helper `UUID criarCredencial(String email)` que insere em `auth.users`. Toda IT futura estende esta classe.

- [ ] **Step 1: Escrever `NaoUsaBancoRealIT.suiteNuncaAlcancaOBancoDoDesenvolvedor`.** Estende `BancoDeTesteIT`; afirma que `spring.datasource.url` começa com `jdbc:postgresql://localhost` ou `127.0.0.1` e não contém `supabase`, mesmo com `docker/.env` preenchido (o `spring.config.import` de `application.properties` continua existindo). 
- [ ] **Step 2: Rodar e ver falhar** com um `docker/.env` real presente: `./mvnw -B test -Dtest=NaoUsaBancoRealIT`. Esperado: FAIL, a URL é a do Supabase.
- [ ] **Step 3: Implementar `BancoDeTesteIT`** com `@DynamicPropertySource`, que tem precedência sobre o `config.import`. Em `application-test.properties`, `jwk-set-uri` aponta para um endereço inerte; os testes se autenticam com `SecurityMockMvcRequestPostProcessors.jwt()`.
- [ ] **Step 4: Migrar as ITs** (as 3 da `main` e as 2 da área clínica; `AreaClinicaIT` tem 6 fluxos). Trocar o `@SpringBootTest` puro pela base; trocar a criação de credencial real por `criarCredencial`; remover os `assumeTrue` que existem só por causa do banco real. Manter cada asserção.
- [ ] **Step 5: Provar sem credencial.** `mv docker/.env docker/.env.bak; ./mvnw -B verify; mv docker/.env.bak docker/.env`. Esperado: tudo verde, sem rede.
- [ ] **Step 6: Atualizar o CI:** o job `backend` passa a `./mvnw -B verify` (o runner do GitHub tem Docker).
- [ ] **Step 7: Commit** `test: banco e Redis descartáveis nos testes de integração`

---

### Task 4: Flyway e a V1 baseline

**Files:**
- Modify: `services/backend/pom.xml` (`flyway-core`, `flyway-database-postgresql`)
- Create: `src/main/resources/db/migration/V1__baseline.sql`
- Modify: `src/main/resources/application.properties`
- Create: `src/test/resources/db/colunas-do-banco-real.txt`
- Test: `MigracoesIT`
- Modify: `docs/claude/auth-e-supabase.md`

**Interfaces:**
- Produces: `V1__baseline.sql` (schema `clinplay` completo, FK `fk_usuarios_auth_users ... on delete cascade`, `enable row level security` em toda tabela); a regra "tabela nova = migration" que todo plano seguinte cumpre.

- [ ] **Step 1: Extrair o schema real, DEPOIS da integração da tarefa 2,** para a V1 já conter as 17 tabelas do banco do time (clínica, vínculos, exercícios, tratamentos). `pg_dump --schema-only --no-owner --no-privileges -n clinplay "$DATABASE_URL" > /tmp/real.sql`. Gerar `colunas-do-banco-real.txt` com `tabela|coluna|tipo|nulo|default` de `information_schema.columns` e as constraints de `pg_constraint`, ordenadas. Fazer backup do banco antes de qualquer outra coisa.
- [ ] **Step 2: Escrever `MigracoesIT`** (cada teste cita o critério):
  - `PLA-A01 bancoCriadoSoPelasMigracoesTemRlsEmTodaTabela`: `select count(*) from pg_tables where schemaname='clinplay' and not rowsecurity` é 0, e há pelo menos uma tabela.
  - `PLA-A02 chaveDoNavegadorNaoLeNenhumaTabela`: com `grant select` dado a `anon` de propósito, `set local role anon; select count(*) from clinplay.usuarios` devolve 0 linha.
  - `contaLigadaAoSupabaseAuthEmCascata` (requisito PLA-03): apagar uma linha de `auth.users` apaga a de `clinplay.usuarios`.
  - `v1NaoDivergeDoBancoReal`: o conjunto de colunas e constraints do container é igual ao de `colunas-do-banco-real.txt`.
- [ ] **Step 3: Rodar e ver falhar.** Esperado: FAIL, não há migration.
- [ ] **Step 4: Escrever `V1__baseline.sql`** a partir do dump, com `create schema if not exists clinplay`, o `enable row level security` por tabela e a FK da conta. Config: `spring.flyway.schemas=clinplay`, `spring.flyway.baseline-on-migrate=true`, `spring.flyway.baseline-version=1`, `spring.jpa.hibernate.ddl-auto=validate`; remover `hbm2ddl.create_namespaces`.
- [ ] **Step 5: Rodar `MigracoesIT`.** Esperado: PASS; `validate` do Hibernate confirma as entidades contra a V1. Qualquer divergência vira ajuste da V1, nunca da entidade.
- [ ] **Step 6: Ensaio no banco real, em cópia.** Restaurar o backup num projeto Supabase descartável e subir o backend; esperado: `flyway_schema_history` com `1 << Flyway Baseline >>`, aplicação sobe. Só depois aplicar em produção, fora do horário de uso.
- [ ] **Step 7: `NegacaoPorPadrao`.** O componente da área clínica (fecha RLS de tabela nova a cada subida, concedendo nada a `anon` e `authenticated`) passa a ser rede de segurança: manter a checagem, mas só registrar aviso e falhar a subida se achar tabela aberta, em vez de alterá-la (a migration é quem liga a RLS). Os testes `NegacaoPorPadraoTest` e `NegacaoPorPadraoIT` seguem, ajustados à nova função.
- [ ] **Step 8: Corrigir `docs/claude/auth-e-supabase.md`:** remover "tabela nova nasce sem RLS" e o passo manual de RLS; registrar a regra de migration.
- [ ] **Step 9: Commit** `feat: Flyway com V1 baseline do schema existente e RLS por migration`

---

### Task 5: Fronteiras de módulo

**Files:**
- Move (só mover e renomear pacote, sem mudar comportamento): `modules/shared/errors` → `modules/plataforma/erros`; `modules/auth` → `modules/identidade/seguranca`; `modules/profiles` e `modules/councils` → `modules/identidade/...`; `modules/coupons` → `modules/assinaturas/...`; `modules/admin` → `modules/administracao/...`; `modules/clinics` → `modules/clinicas/...`; `modules/exercises` → `modules/exercicios/...`; `modules/treatments` → `modules/acompanhamentos/...`; `modules/sessions` → `modules/identidade/...`
- Modify: `services/backend/pom.xml` (`archunit-junit5`)
- Create: `src/test/resources/archunit.properties`, `src/test/resources/archunit-store/` (violações congeladas)
- Test: `FronteirasDeModuloTest`

**Interfaces:**
- Produces: três regras ArchUnit sobre `com.clinplay.api.modules`:
  `moduloSoFalaComOutroPeloPublico`, `modulosNaoTemCiclo`, `publicoNaoExpoeEntidadeNemRepositorio`. Cada uma em `FreezingArchRule`, de modo que violação existente é tolerada e violação nova falha.

- [ ] **Step 1: Escrever `FronteirasDeModuloTest`** com as três regras, congeladas. 
- [ ] **Step 2: Mover os pacotes** com o refactor do IDE, um destino por commit, `./mvnw -B -q test-compile` entre eles. Nenhum teste muda de comportamento.
- [ ] **Step 3: Gerar o arquivo de violações** (`archunit.properties` com `freeze.store.default.allowStoreCreation=true`) rodando o teste uma vez; commitar `archunit-store/`. Daqui em diante `allowStoreCreation=false`.
- [ ] **Step 4: Provar que a rede pega:** adicionar temporariamente, em `administracao`, um import de `identidade.models.Usuario` novo; esperado: o teste falha. Desfazer.
- [ ] **Step 5: Criar `ArquivoDeViolacoesTest`** marcado `@Disabled("liga na revisão final")`, que afirma o store vazio. A tarefa 2 do plano de revisão final o liga.
- [ ] **Step 6: Registrar no `docs/claude/qualidade.md`** o número de violações congeladas, que cada tarefa de módulo reduz.
- [ ] **Step 7: Commit** `refactor: pacotes por módulo da spec e regras ArchUnit de fronteira`

---

### Task 6: Contrato de erro completo

**Files:**
- Create: `modules/identidade/seguranca/RespostaDeErroDeSeguranca.java` (implementa `AuthenticationEntryPoint` e `AccessDeniedHandler`)
- Modify: `SecurityConfig` (registra os dois), `ApiExceptionHandler`
- Test: `ContratoDeErroIT`

**Interfaces:**
- Produces: toda resposta de erro tem `{codigo, mensagem, campos?}`. Códigos novos: `NAO_AUTENTICADO` (401), `SEM_PERMISSAO` (403), `ROTA_NAO_ENCONTRADA` (404), `METODO_NAO_SUPORTADO` (405), `JSON_INVALIDO` (400), `ERRO_INTERNO` (500). `ApiException.semPermissao()` e `.naoAutenticado()`. A tarefa 2 de identidade refina o 403 por estado de conta.

- [ ] **Step 1: Escrever `ContratoDeErroIT`:**
  - `PLA-A03 validacaoDevolveCodigoECampos`: `POST /api/perfil` com nome vazio devolve 400, `codigo = "DADOS_INVALIDOS"` e `campos.nome` não vazio.
  - `semTokenDevolve401ComCorpo`: `GET /api/me` sem token devolve 401 e `codigo = "NAO_AUTENTICADO"`.
  - `PLA-A04 contaQueNaoEAdministradorRecebe403`: paciente ativo em `GET /api/admin/estatisticas` devolve 403 e `codigo = "SEM_PERMISSAO"`.
  - `rotaInexistente404`, `metodoErrado405`, `corpoIlegivel400`.
  - `erroInesperadoNaoVazaPilha`: um controller de teste que lança `IllegalStateException("segredo")` devolve 500, `codigo = "ERRO_INTERNO"` e a mensagem não contém `segredo` nem `at com.`.
- [ ] **Step 2: Rodar e ver falhar.** Esperado: 401 e 403 sem corpo; os demais caem no corpo padrão do Spring.
- [ ] **Step 3: Implementar** o handler de segurança escrevendo `ErroResponse` em JSON, e os `@ExceptionHandler` dos demais casos.
- [ ] **Step 4: Rodar a suíte.** Esperado: PASS; `lib/api.ts` do frontend já trata por `codigo`, então nada muda lá.
- [ ] **Step 5: Commit** `feat: todo erro da API responde no formato codigo, mensagem e campos`

---

### Task 7: Redis e cache no servidor

**Files:**
- Modify: `docker/docker-compose.yml` (serviço `redis`, `redis:7-alpine`, rede `clinplay-network`, `depends_on` no backend), `docker/.env.example` (`REDIS_HOST`, `REDIS_PORT`), `application.properties` (`spring.data.redis.*`), `pom.xml` (`spring-boot-starter-data-redis`, `spring-boot-starter-cache`)
- Create: `modules/plataforma/cache/CacheConfig.java`, `modules/plataforma/cache/Caches.java`, `modules/plataforma/cache/InvalidadorDeCache.java`
- Modify: `ConselhoController` e `ConselhoAdminService` (cache e invalidação); `services/frontend/src/lib/cache.ts` (apenas o comentário de cabeçalho)
- Test: `CacheDeConselhosIT`, `InvalidadorDeCacheTest`

**Interfaces:**
- Produces: `Caches` com as constantes `CONSELHOS`, `PLANOS`, `MINIJOGOS`, `CLINICAS_BUSCA`, `EXERCICIOS_BIBLIOTECA`; `InvalidadorDeCache.depoisDoCommit(Runnable)` e `.evictar(String cache, Object chave)` e `.evictarTudo(String cache)`; `RedisCacheManager` com validade de 5 minutos e prefixo `clinplay:`. Cada módulo seguinte só usa `@Cacheable` e o invalidador.

- [ ] **Step 1: Escrever os testes:**
  - `PLA-A09 leituraAposEscritaNaoDevolveValorAntigo`: ler `GET /api/conselhos` (cache preenchido), criar um conselho como administrador, ler de novo: a lista contém o novo.
  - `segundaLeituraNaoVaiAoBanco`: com o repositório espionado, duas leituras seguidas fazem uma consulta.
  - `entradaExpiraEmCincoMinutos`: `redisTemplate.getExpire` da chave do cache fica entre 1 e 300 segundos.
  - `rollbackNaoInvalida` (em `InvalidadorDeCacheTest` com `TransactionTemplate`): quando a transação reverte, a entrada continua no cache.
  - `papelEEstadoDaContaNaoSaoCacheados`: regra ArchUnit, `nenhumaClasseDeSegurancaUsaCacheable`.
- [ ] **Step 2: Rodar e ver falhar.** Esperado: FAIL, não há cache.
- [ ] **Step 3: Implementar** `CacheConfig` (serializador JSON, `entryTtl(5 min)`, `disableCachingNullValues`) e `InvalidadorDeCache` com `TransactionSynchronization.afterCommit`. Anotar a consulta de conselhos com `@Cacheable(Caches.CONSELHOS)`; as escritas do administrador chamam `depoisDoCommit(() -> evictarTudo(CONSELHOS))`.
- [ ] **Step 4: Rodar a suíte.** Esperado: PASS.
- [ ] **Step 5: Reescrever o comentário de `lib/cache.ts`**: o cache do cliente fica como deduplicador de requisições em voo e de repetição imediata; a fonte de cache é o servidor. Não mudar código.
- [ ] **Step 6: Verificar o compose** (cobre PLA-A10, que depende de credencial do Supabase e por isso não roda no CI; a revisão final repete). `docker compose -f docker/docker-compose.yml up --build`; esperado: três containers de pé e `GET /api/conselhos` responde duas vezes, a segunda sem consulta ao banco nos logs.
- [ ] **Step 7: Commit** `feat: Redis no compose e cache de conselhos no servidor com invalidação após commit`

---

### Task 8: Testes do frontend

**Files:**
- Modify: `services/frontend/package.json` (script `test`, `engines.node >=24`), `services/frontend/Dockerfile` (`node:24-alpine`), `.github/workflows/ci.yml` (`npm test`)
- Create: `src/lib/api.test.ts` (testes de `ApiError` e da leitura do corpo), `src/lib/cache.test.ts`
- Modify: `src/lib/cache.ts` e `src/lib/api.ts` apenas se precisarem de import com extensão para o executor ler

**Interfaces:**
- Produces: `npm test` = `node --test "src/**/*.test.ts"`, sem dependência nova `[R:LAN-P11]`. Regra: módulo coberto por teste só importa irmãos com extensão `.ts` e não importa CSS, JSX nem `import.meta.env` no caminho testado; `tsconfig.app.json` já tem `allowImportingTsExtensions`.

- [ ] **Step 1: Escrever `cache.test.ts`:** `duasChamadasSimultaneasFazemUmaBusca`, `promessaRecusadaNaoFicaGuardada`, `invalidarForcaNovaBusca`, `validadeVencidaBuscaDeNovo` (com relógio injetado).
- [ ] **Step 2: Rodar e ver falhar.** `npm test`; esperado: FAIL por não haver script.
- [ ] **Step 3: Adicionar o script** e ajustar `cache.ts` para receber o relógio por parâmetro com padrão `Date.now`.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Escrever `api.test.ts`:** `erroDaApiViraApiErrorComCodigoECampos`, `204NaoTemCorpo`, `corpoIlegivelViraErroDesconhecido`. Extrair de `lib/api.ts` a função pura `lerErro(status, corpo): ApiError` para o teste não precisar de `fetch` nem do Supabase.
- [ ] **Step 6: Atualizar o CI** com `npm test`; Dockerfile para Node 24.
- [ ] **Step 7: Commit** `test: executor de testes do Node no frontend e primeiros testes de lib`

---

### Task 9: Tempo real no servidor

**Files:**
- Create: `modules/plataforma/temporeal/ConfiguracaoStomp.java`, `AutenticacaoStomp.java`, `RegistroDeConexoes.java`, `PublicadorRedis.java`, `EntregadorLocal.java`, `DerrubadorDeConexoes.java`
- Create: `modules/plataforma/publico/PublicadorDeEventos.java`, `EventoDeTempoReal.java`, `TipoDeEvento.java`
- Modify: `SecurityConfig` (`/ws/**` autenticado por STOMP, não por filtro HTTP), `application.properties`
- Test: `TempoRealIT`, `EventoDeTempoRealTest`

**Interfaces:**
- Produces:
  ```java
  public interface TipoDeEvento { String nome(); }
  public record EventoDeTempoReal(String tipo, Map<String, UUID> ids) {} // só tipo e ids
  public interface PublicadorDeEventos {
      void paraConta(UUID conta, TipoDeEvento tipo, Map<String, UUID> ids);
      void paraContas(Collection<UUID> contas, TipoDeEvento tipo, Map<String, UUID> ids);
      void paraPapel(String papel, TipoDeEvento tipo, Map<String, UUID> ids); // nome do papel, para a plataforma não depender de identidade
      void derrubarConexoes(UUID conta);            // todas as conexões da conta
      void derrubarSessao(UUID sessao);             // só a conexão daquele aparelho
  }
  ```
  Endpoint STOMP `/ws`; o cliente assina `/user/queue/eventos`. Canais Redis `clinplay:eventos` e `clinplay:controle`. Toda publicação roda depois do commit da transação em curso.

- [ ] **Step 1: Escrever `EventoDeTempoRealTest`:** `PLA-A07 eventoSoAceitaTipoEIds` (o construtor recusa chave vazia e o JSON serializado só tem `tipo` e `ids`).
- [ ] **Step 2: Escrever `TempoRealIT`** (duas instâncias do backend por `SpringApplicationBuilder` na mesma Redis e no mesmo Postgres de `BancoDeTesteIT`; cliente `WebSocketStompClient`):
  - `PLA-A05 eventoGeradoNumaInstanciaChegaAoClienteDaOutra`: cliente da conta X na instância B; `paraConta(X, ...)` na instância A; chega em até 2 s.
  - `PLA-A06 contaNaoRecebeEventoDeOutra`: clientes X e Y; evento para X; Y não recebe em 2 s.
  - `PLA-A08 bloquearContaDerrubaAConexao`: bloquear X no banco e chamar `derrubarConexoes(X)`; a sessão aberta de X fecha; o evento de negócio seguinte não chega; ao reconectar, X conecta em modo restrito e só recebe `CONTA_ESTADO_ALTERADO`.
  - `derrubarSessaoFechaSoAquelaConexao`: duas conexões da mesma conta; `derrubarSessao(sid)` fecha só a de `sid`.
  - `conexaoSemTokenERecusada`, `conexaoCaiNoVencimentoDoToken`.
  - `eventoPublicadoEmTransacaoRevertidaNaoChega`.
- [ ] **Step 3: Rodar e ver falhar.** Esperado: FAIL, não há endpoint.
- [ ] **Step 4: Implementar.** `AutenticacaoStomp` é um `ChannelInterceptor` no `CONNECT`: valida o JWT com o mesmo `JwtDecoder`, monta a autenticação pelo `UsuarioJwtConverter` (estado lido do banco); conta `ATIVA` recebe tudo, conta `PENDENTE`, `BLOQUEADA` ou `DESABILITADA` entra em modo restrito e só assina o tipo `CONTA_ESTADO_ALTERADO`; agenda o fechamento no `exp` do token. `PublicadorRedis` publica JSON no canal; `EntregadorLocal` assina o canal e chama `SimpMessagingTemplate.convertAndSendToUser`. Resolver `paraPapel` consultando as contas conectadas do papel.
- [ ] **Step 5: Rodar `TempoRealIT`.** Esperado: PASS.
- [ ] **Step 6: Documentar** em `docs/claude/tempo-real.md` (novo): protocolo, modo restrito, como um módulo declara e publica um evento, e a regra "evento novo entra antes na seção Tempo real do módulo".
- [ ] **Step 7: Commit** `feat: canal STOMP por conta com fan-out em Redis e derrubada de conexão`

---

### Task 10: Cliente de tempo real no frontend

**Files:**
- Modify: `services/frontend/package.json` (`@stomp/stompjs`)
- Create: `src/lib/tempoReal/reconexao.ts`, `src/lib/tempoReal/roteador.ts`, `src/lib/tempoReal/conexao.ts`, `src/lib/tempoReal/TempoRealProvider.tsx`, `src/lib/tempoReal/useEventos.ts`
- Test: `reconexao.test.ts`, `roteador.test.ts`
- Modify: `src/routes/AuthShell.tsx` (monta o provider quando há sessão)

**Interfaces:**
- Produces:
  ```ts
  export function proximaEspera(tentativa: number, aleatorio?: () => number): number // ms, 1s a 30s
  export function criarRoteador(): { inscrever(tipo: string, f: (ids: Record<string,string>) => void): () => void; entregar(tipo: string, ids: Record<string,string>): void }
  export function useEventos(tipo: string, aoReceber: (ids: Record<string,string>) => void, aoReconectar?: () => void): void
  ```
  `@stomp/stompjs` entra por `import()` dinâmico, fora do pacote inicial. Ao reconectar, o provider chama os `aoReconectar` de todas as telas montadas, que recarregam seu estado.

- [ ] **Step 1: Escrever os testes:** `proximaEspera` cresce 1, 2, 4, 8, 16 e fica em 30 s; com `aleatorio` fixo o resultado é determinístico; `roteador entrega só aos inscritos do tipo`; `cancelarInscricaoParaDeEntregar`; `erroEmUmInscritoNaoImpedeOsOutros`.
- [ ] **Step 2: Rodar e ver falhar.** `npm test`; esperado: FAIL, módulos não existem.
- [ ] **Step 3: Implementar** as três peças puras e depois `conexao.ts` (liga o roteador ao cliente STOMP, renova o token pelo `supabase.auth` a cada reconexão) e o provider.
- [ ] **Step 4: Medir o pacote.** `npm run build`; o chunk de `@stomp/stompjs` deve ser separado e a entrada `index` não pode crescer mais de 1 kB gzip.
- [ ] **Step 5: Verificar no navegador** (duas abas, logado): publicar um evento de teste pelo backend e ver a segunda aba receber; derrubar o backend, subir de novo, e ver a reconexão recarregar. Descrever o resultado no commit.
- [ ] **Step 6: Commit** `feat: cliente de tempo real com reconexão e recarga de estado`

---

### Task 11: Verificação de critérios, de marca e documentação

**Files:**
- Create: `scripts/verificar-criterios.mjs`, `scripts/verificar-criterios.test.mjs`, `scripts/verificar-marca.mjs`, `scripts/verificar-marca.test.mjs`
- Modify: `.github/workflows/ci.yml` (job `spec`), `CLAUDE.md` (tabela do mapa), `docs/claude/qualidade.md`
- Modify (depende de decisão 3 do plano mestre): `AGENTS.md`

**Interfaces:**
- Produces: `verificar-criterios.mjs` lê os ids `[A-Z]{3}-A\d{2}` de `spec/modulos/*.md`, `spec/frontend/landing.md` e `spec/00-sistema.md` (`SIS-A`), lê os prefixos de `.github/modulos-fechados` e falha se algum id de módulo fechado não aparecer em nenhum arquivo de teste (`services/backend/src/test/**/*.java`, `services/frontend/src/**/*.test.ts`); `verificar-marca.mjs` recalcula o SHA-256 de cada arquivo de `spec/marca/` e compara com o bloco de `spec/marca/README.md`.

- [ ] **Step 1: Escrever os testes dos scripts** com a estrutura de pastas num diretório temporário: `acusaIdSemTeste`, `ignoraModuloNaoFechado`, `passaQuandoTodosTemTeste`, `marcaAcusaArquivoAlterado`, `marcaPassaComOriginais`.
- [ ] **Step 2: Rodar e ver falhar.** `node --test scripts/*.test.mjs`; esperado: FAIL.
- [ ] **Step 3: Implementar os dois scripts.** Rodar `node scripts/verificar-marca.mjs` no repositório; esperado: sai 0, os seis hashes batem.
- [ ] **Step 4: CI:** job `spec` com `node --test scripts/*.test.mjs`, `node scripts/verificar-marca.mjs` e `node scripts/verificar-criterios.mjs`.
- [ ] **Step 5: Atualizar `CLAUDE.md`:** linha na tabela do mapa para `spec/` e `docs/superpowers/plans/` e para `docs/claude/qualidade.md` e `docs/claude/tempo-real.md`, e a frase "em conflito, vale a spec".
- [ ] **Step 6: `AGENTS.md`.** Só com o "sim" da decisão 3: substituir o conteúdo por três linhas apontando para `CLAUDE.md`. Sem o "sim", registrar a divergência em `qualidade.md` e seguir.
- [ ] **Step 7: Commit** `ci: verificação de critérios de aceite e dos hashes da marca`
