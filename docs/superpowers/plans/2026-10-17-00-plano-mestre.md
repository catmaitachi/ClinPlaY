# ClinPlaY: plano mestre da spec ao código

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas de seleção (`- [ ]`) para acompanhamento. Este arquivo é o índice e o contrato comum; cada módulo tem o próprio plano, listado na seção 8.

**Objetivo:** Levar o repositório ClinPlaY do que existe hoje (cadastro, perfil, administração de contas) ao sistema descrito em [`spec/`](../../../spec/README.md), com revisão de qualidade, integração e arquitetura no caminho, sem refazer o que já funciona.

**Arquitetura:** Monólito modular Spring Boot (um pacote por módulo da spec, falando entre si só por `publico`), Postgres do Supabase com schema versionado por Flyway, Redis para cache e distribuição de eventos, STOMP sobre WebSocket para o tempo real, e o frontend React 19 existente ganhando uma feature por módulo.

**Stack:** Java 21, Spring Boot 4.1, Postgres (schema `clinplay`), Flyway, Redis, STOMP, Supabase Auth e Storage, React 19, TypeScript, Vite, CSS Modules, React Compiler.

**Spec:** [`spec/README.md`](../../../spec/README.md), com [`00-sistema.md`](../../../spec/00-sistema.md), [`decisoes.md`](../../../spec/decisoes.md) e um arquivo por módulo em [`spec/modulos/`](../../../spec/modulos/).

## Global Constraints

Valem para toda tarefa de todo plano. Os valores vêm da spec, sem reinterpretação.

- Java 21 e Spring Boot 4.1; banco Postgres do Supabase, schema `clinplay`. `[D:A5]` `[D:A6]`
- Flyway: depois da V1, toda tabela, FK para `auth.users` e RLS nasce em migration. Toda tabela nova nasce com RLS ligada e sem policy. `[D:A4]` `[D:A11]`
- API stateless com Bearer; UUID; datas em ISO-8601 e instantes em UTC; enum como texto; erro `{codigo, mensagem, campos}`. `[D:A7]`
- Identidade sempre do `sub` do token; papel e estado lidos do banco a cada requisição, nunca de claim nem de `user_metadata`. `[D:A3]` (regra R1) (regra R2)
- Regra de negócio e limite de plano no servidor; o cliente trata erro pelo `codigo`. (regra R5) (regra R10)
- Todo vínculo exige aprovação; nenhum nasce de um lado só. (regra R4)
- Tudo o que nasce numa clínica só é visível a quem tem vínculo ativo nela. (regra R13)
- Regra que depende de "dia" usa o fuso da clínica (nasce `America/Sao_Paulo`). (regra R14)
- Cache no servidor em Redis, validade de 5 minutos, quem escreve invalida depois da escrita confirmada; papel e estado da conta nunca ficam em cache. `[D:A8]` `[R:PLA-P6]`
- Evento de tempo real carrega só tipo e ids; um canal por conta; STOMP sobre WebSocket com o JWT da API. `[R:PLA-P1]` `[R:PLA-P2]` `[R:PLA-P3]` `[R:PLA-P4]`
- Texto visível não usa travessão e nenhum número exibido é inventado. Só Brasil e só português. (regra R12) (regra R17)
- Administrador do sistema não tem acesso a dado de saúde. (regra R16)
- Nomes de domínio em português, iguais aos do glossário; um módulo só fala com outro pela interface pública dele. `[R:SIS-P6]`
- Frontend: React 19, TypeScript, Vite, CSS Modules, React Compiler; nenhuma biblioteca de animação, 3D ou gráfico. Mobile primeiro, contraste AA, foco visível, alvo de toque de 44px, movimento reduzido respeitado. `[D:F1]` `[D:F2]`
- Toda tela nova ou refeita segue [`spec/frontend/identidade-visual.md`](../../../spec/frontend/identidade-visual.md) e `docs/claude/design-system.md`: direção minimalista, Inter e Nunito na escala única, material por função, a tecla 3D sozinha. `[D:F8]` `[D:F9]`
- Nunca: alterar arquivo de `spec/marca/`, versionar segredo, exibir número inventado, ligar o gateway simulado onde cobra dinheiro de verdade, enfraquecer ou apagar teste para passar. (spec, seção 10)
- Convenções do repositório que a spec não repete e continuam valendo: uma pasta por componente, cor/espaço/raio/sombra/duração só por token, nenhum import de `index.ts` de barril (importe o arquivo), rota que lê sessão entra dentro do `AuthShell`, documentação viva em `docs/claude/` atualizada no mesmo commit.
- O teste é escrito antes do código que o faz passar, e cada critério de aceite (`XXX-Ann` na spec) é citado por pelo menos um teste. `[R:SIS-P6]`
- Todo job agendado é idempotente: rodar duas vezes seguidas, ou em duas instâncias, tem o mesmo efeito de rodar uma.
- Mensagens de commit em português, no estilo já usado no repositório (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`), uma mudança por commit.

## Review Focus

As entradas e condições que a spec implica, nenhuma tarefa exercita por si só, e mais provavelmente morderiam uma pessoa usando o sistema. Cada linha tem o teste dela dentro da tarefa dona do código.

1. **Duas aprovações ao mesmo tempo estourando o limite do plano.** Dois pedidos de vínculo, dois exercícios ou duas propostas aprovados em paralelo na última vaga devem deixar passar um só e recusar o outro com `LIMITE_DO_PLANO_ATINGIDO`. Teste na tarefa de limites de `assinaturas`, que trava a linha da clínica para contar e inserir.
2. **Aviso do gateway repetido, fora de ordem ou atrasado.** "Pago" duas vezes, "pago" depois de a cobrança expirar, "reembolsado" antes de "pago": nenhum cobra, ativa ou reembolsa duas vezes, e o aviso incoerente é registrado e ignorado, sem derrubar o webhook. Teste em `assinaturas` e `pagamentos`.
3. **A virada do dia no fuso da clínica.** Execução às 23:59:59 e às 00:00:00 de uma clínica em `America/Manaus` com o servidor em UTC; liberação, prazo e perda no mesmo fuso; clínica que muda de fuso no meio do acompanhamento. Teste na função pura de linha do tempo, em `acompanhamentos`.
4. **E-mail do convite com maiúsculas e espaços.** `Ana@Clinica.com ` e `ana@clinica.com` são o mesmo convidado; a resposta de "convite enviado" não revela se a conta existe, nem pelo corpo, nem pelos cabeçalhos, nem pelo número de comandos SQL executados. Teste em `clinicas`.
5. **Conclusão de execução enviada duas vezes ou depois de o exercício ter sido bloqueado por outra aba.** A segunda chamada com a mesma chave vale a primeira; com chave nova, antes do intervalo, é recusada. Teste em `acompanhamentos`.
6. **Conta bloqueada, desabilitada ou excluída com o WebSocket aberto.** A conexão cai, e o evento seguinte não chega a ela. Teste na tarefa de tempo real da fase 0.

---

## 1. Resumo e estratégia

A spec descreve 12 módulos. A `main` cobre, bem, uma parte de dois deles
(identidade e administração) e o chão da plataforma. **Fora da `main` há mais
trabalho:** a branch `feat/clinica-exercicios-tratamentos` (11 commits, 159
arquivos, atualizada hoje) já entrega clínica, vínculos, convites, exercícios e
tratamentos no modelo do diagrama de classes do grupo, e a branch
`feat/gerenciar-dispositivos` entrega os dispositivos. Esse código diverge da
spec em pontos que a seção 3 lista. A estratégia tem, por isso, um movimento a
mais do que parecia, e os planos de clínicas, exercícios e acompanhamentos
**partem dessa branch** (alinhar e completar), não de uma tela em branco.
Quatro movimentos, nesta ordem:

1. **Fase 0, fundação e qualidade, que começa por integrar as duas branches**
   (revisar, atualizar sobre a `main`, mesclar). Antes de somar módulo, firmar o chão: banco
   descartável para testes, CI, Flyway, fronteiras de módulo, contrato de erro,
   Redis e tempo real. Sem isto cada módulo novo herda os mesmos problemas.
2. **Corrigir o que existe para bater com a spec** (identidade e administração):
   estados da conta, papel `PROFISSIONAL`, prazo de 6 meses, aceite de
   documentos, modo seguro, aprovação de administrador.
3. **Construir os módulos que faltam, na ordem da spec** (3 a 11), cada um com
   backend, migration, tempo real, tela e testes dos critérios de aceite.
4. **Fechar:** o que falta na landing (carga sob demanda e pendências), revisão final e o teste do caminho do MVP.

Cada plano de módulo termina com o módulo utilizável de ponta a ponta. Nenhum
termina com "backend pronto, tela depois".

## 2. Auditoria do estado atual

Medida em 17/10/2026 sobre a `main` (commit `103477c`, um merge cujo pai é `57add94`) e sobre as duas branches abertas no `origin`.

### 2.1 O que foi medido

| Item | Resultado |
|---|---|
| Frontend, `npm run lint` (oxlint) | Passa, sem achado |
| Frontend, `npm run build` | Passa. Pacote de entrada `index`: 258,6 kB, 82,2 kB gzip. `docs/claude/landing.md` registra 76,3 kB gzip em 03/09/2026, então a entrada cresceu cerca de 6 kB sem o documento acompanhar |
| Frontend, testes | Nenhum. Não há runner configurado |
| Backend, compilação e testes | **Não medido.** A máquina onde este plano foi escrito não tem JDK. A tarefa 1 da fase 0 mede e registra |
| Backend, quantidade de testes | 40 métodos `@Test` em 8 arquivos: 25 de unidade (4 arquivos) e 15 de integração ou de contexto (4 arquivos) |
| CI | Não existe (`.github/` ausente) |
| Branch `feat/clinica-exercicios-tratamentos` (`08a9d5d`, 17/10/2026) | 11 commits à frente da `main`, 0 atrás; 159 arquivos, +8.742 e −38 linhas; módulos `clinics`, `exercises`, `treatments`, `shared/database/NegacaoPorPadrao`; frontend em `features/clinica`; 3 documentos em `docs/claude/`. O documento de andamento dela relata 84 testes verdes (60 de unidade e 24 de integração contra o Supabase), `tsc`, `oxlint` e `vite build`. **Não verificado aqui**: a interface não foi percorrida no navegador, como o próprio documento admite |
| Branch `feat/gerenciar-dispositivos` | 2 commits à frente e 3 atrás da `main`; módulo `sessions` |
| Trabalho em paralelo | A branch da clínica tem autoria de outra pessoa do grupo (o documento cita um colega) e recebe commits; a lista de divergências abaixo envelhece. Antes de cada fase, `git fetch` e reler a diferença |

### 2.2 Achados de qualidade

Gravidade: **A** estraga o que vem depois; **M** custa retrabalho; **B** higiene.

| # | Achado | Gravidade | Onde se resolve |
|---|---|---|---|
| Q1 | Os testes de integração (`SchemaContaIT`, `CicloDaContaIT`, `AdministracaoIT`) rodam contra o Postgres do Supabase de `docker/.env`, com o comentário "a tabela é de usuários reais". Não há banco descartável; um teste mal escrito toca dado real, e ninguém sem a credencial roda a suíte | A | Fase 0, tarefa 3 |
| Q2 | `ddl-auto=update` é dono do schema; coluna, FK e RLS vivem à mão no painel (`docs/claude/auth-e-supabase.md` diz que tabela nova nasce sem RLS). Um banco novo não reproduz o de produção | A | Fase 0, tarefa 4 |
| Q3 | Sem CI e sem teste de frontend: nada impede um merge que quebra | A | Fase 0, tarefas 1 e 8 |
| Q4 | Os limites entre pacotes são por convenção. `Usuario`, `Fisioterapeuta` e `UsuarioRepository` são importados por `auth`, `admin` e `councils` | M | Fase 0, tarefa 5 (ArchUnit) |
| Q5 | O contrato de erro cobre `ApiException` e validação, mas 401 e 403 do Spring Security saem sem corpo `{codigo, mensagem, campos}` por padrão (PLA-05) | M | Fase 0, tarefa 6 |
| Q6 | `EstatisticasAdminService` e `UsuarioAdminService` usam `JdbcTemplate` e `Map<String, Object>`, escapando dos tipos e da entidade; `Cupom` tem campos e anotações em linha única e é entidade anêmica | M | Administração, tarefa 4; assinaturas, tarefa 6 |
| Q7 | `ColetorDeContas` não apaga a credencial no Supabase nem anonimiza; prazo de 2 anos contra 6 meses da spec; exclusão pelo admin é imediata e irreversível | M | Identidade, tarefa 4 |
| Q8 | O cache é só do cliente (`lib/cache.ts`, cujo comentário defende a decisão contrária à A8) | M | Fase 0, tarefa 7 |
| Q9 | `spring-boot-starter-quartz` e `spring-boot-starter-websocket` estão no `pom.xml` sem uso | B | Fase 0, tarefas 1 e 9 |
| Q10 | Os Dockerfiles sobem os servidores de desenvolvimento (`spring-boot:run`, `vite`). Serve ao ambiente local da spec, não a um deploy | B | Revisão final |
| Q11 | `AGENTS.md` tem 2.700 linhas e `CLAUDE.md` tem 283: o primeiro virou uma cópia desatualizada do segundo | B | Fase 0, tarefa 11 |
| Q12 | Duas branches com trabalho relevante nunca foram integradas: `feat/gerenciar-dispositivos` (módulo `sessions`, 5 arquivos de teste) e `feat/clinica-exercicios-tratamentos` (84 testes relatados). Quanto mais o tempo passa, mais caro o merge, e o `CLAUDE.md` e `docs/claude/` já divergem entre elas | A | Fase 0, tarefa 2 |
| Q14 | A branch da clínica mantém a regra "o diagrama de classes manda" (decisão do grupo de 12/10/2026) e guarda decisões que a spec muda: `ExercicioConfig` com `tempoDescanso` entre repetições, seis jogos de protótipo, convite só por link, CNPJ obrigatório, vínculo que não se desfaz com tratamento. Cada uma está na seção 3 e, as que revertem acordo do grupo, na seção 9 | A | Seção 3 e 9 |
| Q15 | A branch da clínica fecha a RLS de tabela nova por um `ApplicationRunner` (`NegacaoPorPadrao`) a cada subida, no lugar da migration. Funciona até o Flyway; depois, vira o teste `todaTabelaTemRls` e uma checagem de subida | M | Fase 0, tarefa 4 |
| Q13 | `docs/claude/*` e `CLAUDE.md` afirmam decisões que a spec muda (cache só no cliente, `ddl-auto=update`, 2 anos, "não verificado" por CPF) | M | Seção 3; cada tarefa corrige o documento da área |

### 2.3 O que já está bom e se mantém

Autenticação via JWKS com papel e estado lidos do banco a cada requisição;
regra única para `/api/admin/**`; `ApiException` com código estável e cliente que
trata por código; divisão de código por rota com `lazy`; tokens de design e
tema escuro com contraste medido; o fluxo de cadastro com código de 6 dígitos;
preferências no servidor; recorte de avatar. Nada disso é reescrito.

## 3. Divergências entre o código e a spec

Cada linha vira tarefa. "Resolve" é o plano e a tarefa.

| # | Código hoje | Spec | Resolve |
|---|---|---|---|
| D1 | `StatusConta`: `INATIVO`, `ATIVO`, `BLOQUEADO`, com `INATIVO` valendo por dois estados | Quatro estados: pendente, ativa, bloqueada, desabilitada `[D:P2]` | Identidade, tarefa 2 |
| D2 | `Role.FISIOTERAPEUTA`, tabela `fisioterapeutas`, pacote `profiles` | `PROFISSIONAL`, tabela `profissionais`, pacote por módulo `[D:A12]` | Identidade, tarefa 3 |
| D3 | `Fisioterapeuta.cpf` e `isVerificado()` | Sem gov.br e sem "não verificado" `[D:P5]` | Identidade, tarefa 3 |
| D4 | `registro` único sozinho | Registro mais conselho é único `[R:IDE-Q1]` | Identidade, tarefa 3 |
| D5 | Retenção de 2 anos (`Usuario.RETENCAO_APOS_DESABILITAR`) | 6 meses `[R:S3]` | Identidade, tarefa 4 |
| D6 | Coletor só marca `deletadoEm`; admin exclui na hora | Apaga a credencial e os dados pessoais; exclusão pelo admin tem o mesmo prazo e pode ser desfeita `[R:A13]` `[R:ADM-P3]` | Identidade, tarefa 4; administração, tarefa 3 |
| D7 | Admin nasce `BLOQUEADO` e é liberado no banco; o painel recusa mexer em qualquer admin | Nasce pendente, aprovado por outro admin no painel; só o ativo é intocável `[D:P4]` `[D:P10]` | Identidade, tarefa 8; administração, tarefa 2 |
| D8 | Termos e privacidade são páginas estáticas | Documentos versionados com aceite `[D:V8]` | Identidade, tarefa 5 |
| D9 | Sem modo seguro | Modo seguro do profissional `[D:V5]` | Identidade, tarefa 6 |
| D10 | Dispositivos só na branch | Dispositivos na `main` `[D:A9]` | Fase 0, tarefa 2; identidade, tarefa 7 |
| D11 | `ddl-auto=update` | Flyway `[D:A4]` | **Feito em 19/10/2026** na integração da `integra/geral` (V1 baseline, V2, V3); falta o ensaio no banco do time |
| D12 | Cache só no cliente | Cache em Redis `[D:A8]` | Fase 0, tarefa 7 |
| D13 | Sem canal de tempo real | STOMP, um canal por conta `[T]` | Fase 0, tarefa 9 |
| D14 | `Cupom.planos` são nomes soltos; uso não é contado | Cupom ligado a planos do catálogo, uso contado `[D:P9]` | Assinaturas, tarefa 6 |
| D15 | ~~A landing tem direção própria~~ | Resolvida em 17/10/2026: a landing atual substitui "A contagem" `[D:F7]` | Spec atualizada |
| D16 | Landing no pacote de entrada, por decisão de desempenho (`docs/claude/landing.md`) | Landing carregada sob demanda (LAN-01) | Landing, tarefa 1 (medir antes de decidir) |
| D17 | Estatísticas só de contas | Contas, clínicas, assinaturas e acompanhamentos ativos `[R:ADM-Q4]` | Administração, tarefa 4 |
| D18 | Clínica sem `publica`, sem fuso e sem operante; qualquer pessoa com a tag pede vínculo; CNPJ obrigatório | Clínica pública ou privada, busca, fuso, operante; CNPJ opcional `[T]` `[R:CLI-Q1]` | Clínicas, tarefas 1 a 3 |
| D19 | Vínculo sem `ativo`; desfazer vínculo com tratamento é bloqueado | Vínculo desativável; desvincular finaliza ou suspende `[R:CLI-Q6]` | Clínicas, tarefa 6 |
| D20 | Convite só por link, sem e-mail alvo; solicitação sem expiração; posse sem passagem | Convite por e-mail com resposta uniforme, expiração em 30 dias, posse com aceite `[R:CLI-Q4]` `[R:CLI-Q8]` `[R:CLI-Q2]` | Clínicas, tarefas 4, 5 e 7 |
| D21 | Permissões com `folha` e `tratamentos` | **Revista em 19/10/2026:** a folha fica, atrás da permissão Folha; "tratamentos" virou "acompanhamentos" (migration V2) `[D:V1]` `[D:V12]` | Feito na integração da `integra/geral` |
| D22 | Seis jogos de protótipo (`Jogo`) | Bolha e Dash `[D:MIN-Q1]` | Exercícios, tarefa 1 |
| D23 | `ExercicioConfig`: `tempoDescanso` entre repetições e `tempoIntervalo` entre séries, em `double` | Descanso entre séries, intervalo em dias, inteiros `[D:ACO-Q2]` | Exercícios, tarefa 1 |
| D24 | Vídeo é link livre; excluir exercício apaga as prescrições (cascata) | Só YouTube ou Vimeo; arquivar o já prescrito `[R:EXE-Q1]` `[R:EXE-Q3]` | Exercícios, tarefas 2 e 3 |
| D25 | Sem limite do plano, sem cache, sem tempo real nas três áreas | Limite no servidor, cache da biblioteca, eventos `[T]` | Clínicas, exercícios e acompanhamentos |
| D26 | `Tratamento` sem situação nem aceite; `valor`, `dataRetorno`, `googleEventId`, `progressao`, `sequencia` e `ultimaAcao` guardados; `Lembrete` por tratamento | Acompanhamento com situações, proposta e aceite; próxima consulta da agenda; números calculados; lembrete em `notificacoes` `[D:V3]` `[R:AGE-Q1]` `[R:ENG-P2]` | Acompanhamentos, tarefa 1. **Resolvida em parte em 20/10/2026**: situações, proposta e aceite, consultas e números calculados das execuções (migrations V5 a V7); o lembrete segue no `Lembrete` |
| D27 | Sem execução, feedback, intervalo, perda, streak; sem tela do paciente | Tudo isso `[T]` | Acompanhamentos, engajamento e minijogos |
| D28 | Consulta presa ao acompanhamento (`acompanhamento_id not null`, uma futura por acompanhamento), endpoints em `AcompanhamentoController`; barra até a consulta no acompanhamento | Agenda como módulo: paciente obrigatório (cadastrado ou sem cadastro), acompanhamento opcional, confirmação do paciente; sem barra, adesão de 7 dias `[D:AGE-L1]` a `[D:AGE-L6]` `[D:ENG-L1]` | Resolvida em 21/10/2026: V9, `modules/agenda`, `features/agenda` (ver `docs/claude/agenda.md`) |
| D29 | Paciente da clínica sempre com conta (`clin_pacientes.paciente_id not null`); consulta guarda nome e contato soltos; convite criado e nunca aceito, sem envio; acompanhamento proposto e aceito pelo paciente; cobrança criada no aceite | Paciente sem conta na clínica; convite por link enviado pelo serviço genérico de mensagens (e-mail e WhatsApp) e aceito na página do convite; acompanhamento criado com os exercícios, sem aceite, esperando o convite ou o pagamento; cobrança no "Pagar"; contato confirmado para notificar `[D:CLI-L1]` `[D:ACO-L1]` `[D:NOT-L1]` | Aberta em 22/10/2026: V10 (paciente sem conta e convite) e V11 (contato confirmado), `modules/mensagens`, página `/convite/:codigo` |

## 4. Arquitetura-alvo

### 4.1 Pacotes do backend

`com.clinplay.api.modules.<modulo>`, com o nome do módulo da spec. Dentro de cada
um mantém-se a divisão que o repositório já usa (`controllers`, `dtos`, `models`,
`repositories`, `services`), mais `publico` e, quando o módulo emite evento,
`eventos`.

| Pacote atual | Destino |
|---|---|
| `shared.errors` | `plataforma.erros` |
| `auth` | `identidade.seguranca` |
| `profiles`, `councils` | `identidade` |
| `coupons` | `assinaturas` |
| `clinics` (da branch da clínica) | `clinicas` |
| `exercises` | `exercicios` |
| `treatments` | `acompanhamentos` |
| `admin` | `administracao` |

Regra, aplicada por teste ArchUnit: **uma classe fora de um módulo só importa de
`<modulo>.publico`**. `publico` guarda interfaces, DTOs de leitura e eventos de
domínio; nunca entidade nem repositório. Teste:
`FronteirasDeModuloTest.moduloSoFalaComOutroPeloPublico`.

### 4.2 Portas entre módulos

Definidas em `plataforma.publico` (ou no `publico` do módulo dono) para quebrar o
ciclo de dependência que a spec aponta `[R:SIS-P4]`.

| Porta | Definida em | Implementada por | Usada por |
|---|---|---|---|
| `LimiteDoPlano.exigirVaga(UUID clinicaId, TipoLimite tipo)` | `plataforma.publico` | `assinaturas` | `clinicas`, `exercicios`, `acompanhamentos` |
| `TravaDaClinica.comTrava(UUID clinicaId, Supplier<T>)` | `plataforma.publico` | `clinicas` | `clinicas`, `exercicios`, `acompanhamentos` |
| `ContadorDeUso { TipoLimite tipo(); int contar(UUID clinicaId); }` | `plataforma.publico` | `clinicas` (profissionais, pacientes), `acompanhamentos`, `exercicios` | `assinaturas` |
| Evento de domínio `OperacaoDaClinicaAlterada(UUID clinicaId, boolean operante)` | `plataforma.publico` | publicado por `assinaturas`, ouvido por `clinicas`, que guarda o flag `operante` (indexável na busca) | `clinicas` |
| `ClinicaOperante.exigir(UUID clinicaId)` | `clinicas.publico` | `clinicas` (lê o flag) | `exercicios`, `agenda`, `acompanhamentos` |
| `VetoDeDesabilitacao.motivo(UUID conta)` e `AoExcluirConta.aoExcluir(UUID conta)` | `identidade.publico` | `clinicas` (responsável não desabilita; vínculos se desativam antes da exclusão) | `identidade` |
| `VinculosDaConta.existe(UUID conta)` | `clinicas.publico` | `clinicas` | `administracao` (troca de papel) |
| `AcessoAClinica.exigir(UUID clinicaId, Permissao... qualquer)` | `clinicas.publico` | `clinicas` | `exercicios`, `agenda`, `acompanhamentos`, `pagamentos` |
| `RegistroDeHistorico.registrar(UUID clinicaId, TipoEvento tipo, ...)` | `clinicas.publico` | `clinicas` | todos que gerem a clínica |
| `PublicadorDeEventos` | `plataforma.publico` | `plataforma` | todos |
| `ConfiguracaoDeTempos` e seu validador | `minijogos.publico` | `minijogos` | `exercicios`, `acompanhamentos` |
| `ProximaConsulta`, `MarcadorDeConsulta` | `agenda.publico` | `agenda` | `acompanhamentos`, `engajamento` |
| `LinhaDoTempo` (liberação, prazo, perda) | `acompanhamentos.publico` | `acompanhamentos` | `engajamento`, `notificacoes` |
| `GatewayDePagamento` e `ReceptorDeAvisos` | `assinaturas.publico` | `assinaturas` (simulada) | `pagamentos` |
| `FusoDaClinica.de(UUID clinicaId)` | `clinicas.publico` | `clinicas` | `agenda`, `acompanhamentos`, `notificacoes` |
| `ContaDeRecebimentoAprovada.existe(UUID clinicaId)` e `IniciadorDeCobranca.criarParaAcompanhamento(UUID)` | `acompanhamentos.publico` | `pagamentos` | `acompanhamentos` |
| `AoMudarPagamento` (confirmado, expirado, reembolsado) | `acompanhamentos.publico` | `acompanhamentos` | `pagamentos` |
| Eventos de domínio `PrazoPerdido`, `ProximaConsultaAlterada`, `ClinicaDesativada`, `ClinicaReativada` | `acompanhamentos.publico`, `agenda.publico`, `clinicas.publico` | publicados pelos donos | `engajamento`, `notificacoes`, `acompanhamentos` |
| Anotação `@DadoDeSaude` | `plataforma.publico` | `plataforma` | todos os DTOs de dado de saúde; a administração testa que nenhum chega à resposta de `/api/admin/**` |
| `ExercicioEmUso.jaFoiPrescrito(UUID)` | `exercicios.publico` | `acompanhamentos` | `exercicios` |

Enquanto o módulo dono não existe, a porta tem uma implementação provisória
(`@ConditionalOnMissingBean`) marcada com `// PROVISORIO:` e um teste que falha
quando duas implementações coexistem. A tarefa do módulo dono apaga a
provisória no mesmo commit. As provisórias previstas: `LimiteDoPlano` (libera tudo, até `assinaturas`) e a
propriedade `clinplay.clinica.operante-por-padrao=true` (clínica nova nasce
operante, até `assinaturas`), `ExercicioEmUso` (devolve
falso, até `acompanhamentos`) e `ContaDeRecebimentoAprovada` (devolve falso, até
`pagamentos`, o que mantém o preço do acompanhamento recusado até lá).

### 4.3 Registro de migrations

O número é da ordem de construção. Se a ordem mudar, renumere antes do merge.

| Versão | Módulo | Conteúdo |
|---|---|---|
| V1 | plataforma | Baseline: o schema `clinplay` como está hoje, com a FK para `auth.users` e RLS |
| V2 | identidade | Estados da conta e exclusão em duas etapas |
| V3 | identidade | `profissionais`, registro mais conselho, fim do CPF |
| V4 | identidade | Documentos e aceites, com a versão 1 de termos e de privacidade |
| V5 | identidade | `modo_seguro` do profissional |
| V6 | administração | Registro de ações administrativas |
| V7 | clínicas | Clínica, vínculos, pedidos, posse, histórico |
| V8 | assinaturas | Planos, assinaturas, cobranças, cupom ligado a plano, uso de cupom, avisos do gateway |
| V9 | exercícios | Exercícios e solicitações |
| V10 | agenda | Horários e consultas, com exclusão de sobreposição |
| V11 | acompanhamentos | Acompanhamentos, prescrições, execuções, feedbacks, suspensões |
| V12 | engajamento | Recorde de streak |
| V13 | pagamentos | Conta de recebimento e pagamentos |
| V14 | notificações | Preferências e inscrições de push |

Toda migration: nasce com `alter table ... enable row level security` para cada
tabela criada; FK de módulo para conta é anulável e `on delete set null`, salvo
preferências, inscrições e aceites, que são `on delete cascade` `[R:A13]`.

### 4.4 Tempo real

Evento = `(tipo, ids)`. Publicado por `PublicadorDeEventos.paraConta(UUID, tipo,
ids)`, `.paraContas(Collection<UUID>, ...)` ou `.paraPapel(Role, ...)`, sempre
depois do commit (`@TransactionalEventListener(AFTER_COMMIT)`). Cada instância
publica num canal Redis; todas as instâncias assinam e entregam às sessões STOMP
locais em `/user/queue/eventos`. O cliente, ao receber, busca o dado pela API.
Ao reconectar, recarrega a tela. Catálogo de tipos: cada plano de módulo lista os
seus; nenhum tipo entra no código sem entrar antes no plano e na spec. `[R:PLA-Q1]`

### 4.5 Frontend

Uma feature por módulo em `features/<modulo>/` com `api.ts`, `types.ts`,
`hooks/`, `components/`, `pages/`; páginas por `lazy`; nenhum import de barril.
Desde 18/10/2026 as telas de paciente e profissional já existem, alimentadas pela
API de demonstração (`lib/demo/`, ver `docs/claude/demo.md`) e guardadas fora da
demo por `lib/modulos.ts` até o backend de cada módulo existir. `npm test` (executor
do Node) já roda os testes de lógica pura.
Transversal: `lib/tempoReal.ts` (conexão STOMP, `useEventos(tipo, aoReceber)`),
`lib/api.ts` (já existe), `features/clinica-ativa/` (clínica selecionada, usada
por todos os módulos de clínica). Testes de lógica pura com o executor do Node,
sem dependência nova `[R:LAN-P11]`; componentes têm a lógica extraída para
funções puras testadas.

## 5. Dependências a aprovar

A spec manda perguntar antes de adicionar dependência. Aprovar este plano aprova a
lista abaixo; o que não for aprovado tem o alternativo indicado.

| Dependência | Para quê | Alternativa se recusada |
|---|---|---|
| `flyway-core` e `flyway-database-postgresql` | Migrations (A4, aprovada na spec) | Nenhuma |
| `spring-boot-starter-data-redis` e `spring-boot-starter-cache` | Cache e fan-out de eventos (A8, aprovada na spec) | Nenhuma |
| Testcontainers (`postgresql`, `junit-jupiter`, `spring-boot-testcontainers`) | Banco e Redis descartáveis nos testes (Q1) | Postgres local fixo em `docker compose`, pior para CI |
| ArchUnit (`archunit-junit5`) | Fronteiras de módulo e guarda de dado de saúde | Teste próprio com reflexão, mais frágil |
| `nl.martijndwars:web-push` | Envio de push com VAPID (módulo 11) | Implementar o protocolo à mão, não recomendado |
| `@stomp/stompjs` (frontend) | Cliente STOMP | Cliente mínimo próprio (~150 linhas), exige mais teste |
| Remover `spring-boot-starter-quartz` | Sem uso (Q9) | Manter |
| Node 24 no CI e no Dockerfile do frontend | Executor de testes lê TypeScript | Node 22.18 ou superior |

## 6. Dependência entre fases

```
Fase 0 ──> Identidade ──> Clínicas ──> Assinaturas ──┐
   │            │             │                       │
   │            │             ├──> Agenda ──┐         │
   │            │             │             ▼         ▼
   │            │             └──> Exercícios ──> Acompanhamentos ──> Engajamento
   │            │                  (precisa de Minijogos)    │             │
   │            │                                             ├──> Pagamentos
   │            │                                             └──> Notificações
   │            └──> Administração (cresce junto com cada módulo)
   └──> Minijogos (frontend puro, pode andar em paralelo à Identidade)
Landing: não depende de nenhum módulo; pode andar em paralelo.
Revisão final: depois de tudo.
```

Paralelismo seguro: Identidade visual no app (plano 15) com a fase 0; Minijogos e Landing com Identidade; Agenda e Exercícios entre
si, depois de Clínicas. O resto é sequencial.

## 7. Definição de pronto

Uma tarefa está pronta quando: os testes dela passam; os critérios `XXX-Ann` que
ela cobre estão citados em teste; `./mvnw verify` e `npm run lint && npm run
build && npm test` passam; o documento de `docs/claude/` da área foi atualizado
no mesmo commit; a seção "Situação no código" do módulo da spec foi atualizada.

Um módulo está pronto quando todos os critérios de aceite dele têm teste verde, a
tela cobre o fluxo de ponta a ponta no navegador (verificado e descrito no
commit), e o módulo consta em `.github/modulos-fechados`, que o CI usa para
exigir a cobertura dos critérios.

## 8. Planos

| Ordem | Plano | O que entrega | Tarefas |
|---|---|---|---|
| 1 | [Fase 0: fundação e qualidade](2026-10-17-01-fase0-fundacao-e-qualidade.md) | Linha de base, CI, testes com banco descartável, Flyway, fronteiras, erro padrão, Redis, tempo real | 11 |
| 2 | [Identidade](2026-10-17-02-identidade.md) | Spec do módulo cumprida | 10 |
| 3 | [Clínicas](2026-10-17-03-clinicas.md) | Alinha a área clínica da branch à spec e completa: busca, estados, convite por e-mail, posse, limites, tempo real | 10 |
| 4 | [Assinaturas](2026-10-17-04-assinaturas.md) | Planos, assinatura, cupons, gateway simulado, limites | 9 |
| 5 | [Minijogos](2026-10-17-05-minijogos.md) | Catálogo, Bolha, Dash, prévia | 6 |
| 6 | [Exercícios](2026-10-17-06-exercicios.md) | Alinha a biblioteca da branch: minijogos da spec, configuração, vídeo validado, arquivar, limite, cache | 7 |
| 7 | [Agenda](2026-10-17-07-agenda.md) | Horários e consultas | 5 |
| 8 | [Acompanhamentos](2026-10-17-08-acompanhamentos.md) | Do tratamento da branch ao ciclo completo: proposta, intervalo, execução, feedback | 10 |
| 9 | [Engajamento](2026-10-17-09-engajamento.md) | Barra, streak, gráficos | 5 |
| 10 | [Pagamentos](2026-10-17-10-pagamentos.md) | Cobrança, repasse, reembolso | 6 |
| 11 | [Notificações](2026-10-17-11-notificacoes.md) | Lembrete push diário | 5 |
| 12 | [Administração](2026-10-17-12-administracao.md) | Painel completo, registro de ações | 7 |
| 13 | [Landing](2026-10-17-13-landing.md) | A landing atual fechada: carga sob demanda, pendências, limpeza | 4 |
| 14 | [Revisão final e aceite](2026-10-17-14-revisao-final-e-aceite.md) | Caminho do MVP, desempenho, acessibilidade, marca | 6 |
| 15 | [Identidade visual no app](2026-10-17-15-identidade-visual-no-app.md) | A linguagem da landing nas telas que já existem; frontend puro, em paralelo à fase 0 | 5 |
| 16 | Demonstração (sem plano próprio; desenho em [`spec/frontend/demo.md`](../../../spec/frontend/demo.md)) | Feita em 18/10/2026: telas reais de paciente e profissional com a API de demonstração, as tarefas 1, 3 e 4 de minijogos, e a porta `/demo` com a tecla no hero. As tarefas de tela dos planos 03, 08 e 09 viram ligar a chave em `lib/modulos.ts` quando o backend existir | feita |

## 9. Decisões que o Lucas precisa tomar

Nenhuma bloqueia a tarefa 1 da fase 0. Estão em ordem de quando passam a bloquear. Os itens 7 a 10 são os conflitos entre a branch da clínica (decisões do grupo) e a spec (texto do Lucas); o plano segue a spec por padrão e muda de rumo com um "não" seu.

1. **Aprovar a lista da seção 5.** Bloqueia a tarefa 3 da fase 0 (Testcontainers) e as seguintes.
2. ~~**Landing: trocar a atual por "A contagem"?**~~ Respondida em 17/10/2026: a landing atual fica e substitui "A contagem" (`[D:F7]`).
3. **`AGENTS.md`**: trocar o arquivo de 2.700 linhas por um ponteiro para `CLAUDE.md`. Apaga conteúdo; por isso depende de um "sim". Bloqueia o passo 6 da tarefa 11 da fase 0.
4. **Regra de nome único do exercício** (EXE): a spec diz "único dentro da clínica"; o plano propõe único entre os não arquivados, para um nome arquivado poder ser reaproveitado. É `[R]` meu e está marcado no plano de exercícios.
5. **Dia da execução** (ACO): o plano conta o dia local da CONCLUSÃO, não do início, quando a execução atravessa a meia-noite. É `[R]` meu e está marcado no plano de acompanhamentos.
6. **Mesclar a branch da clínica antes de tudo** (fase 0, tarefa 2). Recomendado: revisar e mesclar como está, e alinhar à spec depois, por migration. O custo de alinhar antes de mesclar é a branch envelhecer. Se quem a escreveu quiser alinhar antes, a ordem dos planos continua valendo.
7. **`ExercicioConfig` (D23).** O grupo definiu `tempoDescanso` entre repetições e `tempoIntervalo` entre séries. O texto do Lucas define descanso entre séries e intervalo em dias entre execuções. Padrão do plano: seguir o texto do Lucas e apagar o `tempoDescanso` entre repetições. Reverte um acordo do grupo.
8. **Jogos (D22).** Os seis jogos de nome do protótipo saem; ficam Bolha e Dash. Reverte um acordo do grupo.
9. **Desvincular com tratamento (D19).** A branch bloqueia; a spec desativa e finaliza ou suspende. Padrão do plano: a spec. Reverte uma decisão de 12/10/2026 do grupo.
10. **Convite e CNPJ (D18, D20).** Padrão do plano: manter o convite por link da branch e acrescentar o convite por e-mail no mesmo `Convite`; CNPJ passa a opcional. Nenhum dos dois quebra o que a branch faz hoje.
11. **Decisões fora da spec.** Cada plano de módulo tem uma tabela "Decisões deste plano (fora da spec)" com o que decidi sem base na spec: são decisões de plano, não de delegação, e o Lucas pode trocá-las lendo só essas tabelas. As mais sensíveis estão nos itens 4, 5 e 7 a 10 acima e no plano de assinaturas (troca de plano só vale com o aviso de pago) e de acompanhamentos (conclusão antecipada recusada pelo servidor).

## 10. Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| Renomear `Fisioterapeuta` e trocar `StatusConta` mexem em produção (Supabase em uso) | Contas existentes perdem acesso se a migration errar | Migration testada contra cópia do schema real em Testcontainers; `Role` e status mapeados por teste que lê as linhas antigas; executar fora de horário de uso |
| V1 baseline divergir do banco real | `flyway validate` falha em produção | Gerar a V1 com `pg_dump --schema-only -n clinplay` do banco real; teste compara colunas e constraints de um banco novo (só V1) com a lista extraída do real |
| `btree_gist` não estar disponível no Supabase | A exclusão de sobreposição de consultas (agenda) não cria | Verificar na tarefa 1 da agenda com `create extension`; plano B é trava `pg_advisory_xact_lock` por profissional mais verificação em transação |
| Muito trabalho de frontend sem teste de componente | Regressão visual e de a11y passam | Lógica em funções puras testadas; verificação manual descrita no commit; revisão de a11y na tarefa final |
| O escopo (12 módulos) é grande | Entrega parcial | Cada módulo é utilizável sozinho; a ordem da spec já prioriza o que o caminho do MVP exige |
| Duas pessoas mexendo nas mesmas áreas | Conflito de merge e decisões divergentes (o `CLAUDE.md` e `docs/claude/` já mudaram nas duas branches) | Integrar as branches primeiro (fase 0, tarefa 2); combinar com o autor da branch da clínica quem altera `clinics`, `exercises` e `treatments` enquanto os planos 3, 6 e 8 rodam; `git fetch` antes de cada tarefa |
| A migration V7, V9 ou V11 rodar sobre o banco do time (17 tabelas) | Perda de dados de teste | Cada migration dessas áreas preserva as linhas e é ensaiada sobre uma cópia; os dados do banco do time são de teste (`ClinTeste`), mas a V1 é gerada depois da integração |
