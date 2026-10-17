# Administração: o painel do administrador do sistema

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Levar o painel de `/admin` ao que diz [`spec/modulos/administracao.md`](../../../spec/modulos/administracao.md): aprovar administradores, excluir usuários com prazo e desfazer, estatísticas completas e conferíveis, planos, clínicas, documentos, registro de ações, e a garantia estrutural de que nenhuma rota de administração devolve dado de saúde.

**Arquitetura:** `administracao` é a porta de entrada, não a dona das regras: cada área chama a interface pública do módulo que a possui (`identidade.publico`, `assinaturas.publico`, `clinicas.publico`). Toda escrita de administrador passa por uma anotação (`@RegistraAcaoAdmin`) verificada por ArchUnit, e o registro é anexável apenas.

**Stack:** Spring Boot 4.1, JPA, Flyway (V6), AOP do Spring, React 19.

**Spec:** [`spec/modulos/administracao.md`](../../../spec/modulos/administracao.md). Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Este plano **cresce junto com os módulos**: cada tarefa diz depois de qual módulo ela roda.

## Ordem de execução

| Tarefa | Roda depois de |
|---|---|
| 1. Registro de ações | identidade (tarefa 8) |
| 2. Pedidos de administrador e regra de administrador ativo | tarefa 1 |
| 3. Exclusão de usuário com prazo, desfazer e troca de papel | tarefa 2 |
| 4. Estatísticas | tarefa 3, e é ampliada ao fim de clínicas, assinaturas e acompanhamentos |
| 5. Planos e cupons no painel | assinaturas |
| 6. Clínicas e documentos | clínicas e identidade (tarefa 5) |
| 7. Guarda de dado de saúde e fechamento | acompanhamentos |

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- Toda rota de administração exige o papel de administrador, pela regra única do prefixo `/api/admin/`. `[D:A7]`
- O administrador não acessa dado de saúde: nem prescrições, nem execuções, nem feedbacks, nem observações. Das clínicas ele vê cadastro, plano, situação e contagens. `[R:ADM-Q2]` `[R:S4]`
- Um administrador não altera, bloqueia nem exclui outro administrador já ativo; só consulta. `[D:P10]`
- Excluir usuário pelo painel tira o acesso na hora, apaga ao fim dos 6 meses e pode ser desfeito nesse prazo. Conselho com profissional e plano com assinatura vigente não são excluídos, e a tela não oferece o botão onde a exclusão seria negada. `[R:ADM-P1]` `[R:ADM-P3]`
- Estatísticas contadas na leitura, nunca guardadas; nenhum número inventado; sem receita no MVP. `[R:ADM-Q4]` `[R:ADM-P2]`
- Toda escrita de administrador fica registrada (quem, o quê, em quem, quando), e ninguém edita o registro. `[R:ADM-Q5]`
- Desativar clínica suspende tudo nela e a tira da busca, sem cancelar a assinatura. `[R:ADM-Q3]`

## Decisões deste plano (fora da spec)

| Assunto | Decisão |
|---|---|
| Troca de papel de uma conta (ADM-01, P10) | Permitida entre PACIENTE e PROFISSIONAL só enquanto a conta não tem nenhum vínculo com clínica; com vínculo, `409 CONTA_COM_VINCULOS`. De ou para ADMINISTRADOR não existe (um administrador se cadastra pelo caminho próprio) |
| Administrador bloqueado | Outro administrador ativo pode desbloqueá-lo; só o ativo é intocável |

## Review Focus

1. **Rota de administração esquecida.** Uma rota nova sob `/api/admin/` sem a anotação de registro, ou fora do prefixo, falha no build (tarefas 1 e 7).
2. **Administrador pendente aprovando a si mesmo ou a outro.** Pendente não alcança nenhuma rota; ativo não aprova a si mesmo (tarefa 2).
3. **Dois administradores decidindo o mesmo pedido ao mesmo tempo.** Um aprova, o outro recebe 409; nenhuma transição dupla (tarefa 2).
4. **Desfazer exclusão depois de o coletor ter agido.** Depois dos 6 meses não existe mais o que desfazer; a rota responde 404/409, nunca recria a conta (tarefa 3).
5. **Estatística que bate com uma consulta diferente da que a gerou.** A mesma definição de "ativo" é usada na tela e no teste de conferência (tarefa 4).
6. **Dado de saúde por um campo novo.** Um DTO novo de módulo de saúde que escape para a administração sem `@DadoDeSaude` é pego pela varredura de conteúdo com valores sentinela (tarefa 7).

---

### Task 1: Registro de ações administrativas

**Files:**
- Create: `V6__registro_de_acoes_admin.sql`
- Create: `modules/administracao/models/RegistroDeAcao.java`, `repositories/RegistroDeAcaoRepository.java`, `services/RegistradorDeAcoes.java`, `aspecto/RegistraAcaoAdmin.java` (anotação) e `aspecto/RegistroDeAcaoAspect.java`, `controllers/RegistroController.java`
- Modify: todos os controllers sob `/api/admin/**` em `identidade` (conselhos), `assinaturas` (cupons), `administracao` (usuários)
- Test: `RegistroDeAcaoIT`, `FronteirasDeModuloTest` (regra nova)

**Interfaces:**
- Produces:
  ```java
  // registros_de_acao_admin(id, administrador_id → usuarios set null, acao text, alvo_tipo text, alvo_id uuid null, detalhes jsonb, em timestamptz)  RLS ligada
  //   trigger: before update or delete -> exceção, EXCETO o update que só zera administrador_id (a cascata do set null)
  @Retention(RUNTIME) @Target(METHOD) public @interface RegistraAcaoAdmin { String acao(); String alvoTipo(); String alvoId() default ""; } // alvoId: expressão SpEL sobre os argumentos
  // GET /api/admin/registro?administrador=&acao=&de=&ate=&pagina=      (qualquer administrador ativo)
  ```
  O aspecto grava depois do commit bem-sucedido do método; escrita que falha não deixa registro de sucesso.

- [ ] **Step 1: Escrever os testes:**
  - `RegistroDeAcaoIT.ADM-A09 cadaEscritaDoAdministradorApareceNoRegistro`: percorre os endpoints de escrita existentes (criar conselho, criar cupom, alterar status de usuário, excluir usuário) e confere uma linha por chamada, com administrador, ação, alvo e hora.
  - `escritaQueFalhaNaoDeixaRegistro`; `leituraNaoRegistra`.
  - `registroNaoPodeSerAlteradoNemApagadoPeloBanco` (trigger) e `apagarOAdministradorSoZeraOCampoDele` (a cascata `set null` passa).
  - `registroSoTemLeitura` (`POST/PUT/DELETE /api/admin/registro` dão 405).
  - `FronteirasDeModuloTest.todaEscritaSobApiAdminTemRegistraAcaoAdmin` (Review Focus 1): toda classe com `@RequestMapping` que começa por `/api/admin` e todo método `@Post/Put/Patch/DeleteMapping` dela precisa da anotação.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever a V6, o aspecto e anotar os controllers existentes.** Os `detalhes` guardam o que mudou (campo, valor antigo e novo) sem dado pessoal além de ids.
- [ ] **Step 4: Tela mínima do registro** em `features/admin/pages/RegistroPage` (lista paginada e filtros); `AREAS_ADMIN` ganha a área "Registro".
- [ ] **Step 5: Commit** `feat: registro anexável das ações do administrador`

---

### Task 2: Pedidos de administrador e administrador ativo intocável

**Files:**
- Create: `modules/administracao/controllers/PedidoDeAdministradorController.java`, `services/PedidosService.java`
- Modify: `UsuarioAdminService` (a regra `gerenciavel` passa a recusar só o administrador ATIVO), `EstadoDaConta`-ações
- Test: `PedidosDeAdministradorIT`, `AdministradorAtivoIT`

**Interfaces:**
- Consumes: `identidade.publico.PedidosDeAdministrador` (identidade, tarefa 8).
- Produces: `GET /api/admin/pedidos-de-administrador`, `POST /api/admin/pedidos-de-administrador/{conta}/aprovar|recusar`; erro `ADMINISTRADOR_SOMENTE_LEITURA` (403) para alterar, bloquear ou excluir administrador ativo; erro `PEDIDO_JA_RESPONDIDO` (409). O evento `PEDIDO_DE_ADMINISTRADOR` já nasce em identidade.

- [ ] **Step 1: Escrever os testes:**
  - `ADM-A03 aprovarUmAdministradorPendenteDaAcessoNaRequisicaoSeguinte` (sem novo login).
  - `recusarDeixaABloqueada` (ADM-Q6) e a conta recusada não volta a ser pedido pendente.
  - `ADM-A04 administradorRecebeErroAoAlterarBloquearOuExcluirOutroAdministradorAtivo` (as três ações).
  - `administradorPendenteNaoAlcancaNenhumaRota` (403 `CONTA_PENDENTE`) e não aprova a si mesmo (Review Focus 2).
  - `administradorAtivoNaoAprovaASiMesmo` (409).
  - `doisAdministradoresDecidindoOMesmoPedido` (Review Focus 3): um aprova, o outro recebe 409.
  - `administradorBloqueadoPodeSerDesbloqueadoEPendenteSoSeResolvePelosPedidos`: a spec só protege o administrador ativo; o bloqueado é a saída de um erro e outro administrador pode desbloqueá-lo, e o pendente só muda por aprovar ou recusar.
  - `pedidoNovoPublicaEventoParaOsAdministradores` (já em identidade; aqui conferido pela tela).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Frontend:** seção "Pedidos de administrador" no painel, com contagem na `AreasAdmin`, aprovar e recusar com confirmação, e recarga em `PEDIDO_DE_ADMINISTRADOR`.
- [ ] **Step 4: Commit** `feat: aprovar e recusar administradores pelo painel`

---

### Task 3: Exclusão de usuário com prazo, desfazer e troca de papel

**Files:**
- Modify: `UsuarioAdminService.excluir`, `UsuarioAdminController` (`POST /api/admin/usuarios/{id}/desfazer-exclusao`), `identidade.publico.GestaoDeContas` (`solicitarExclusao`, `desfazerExclusao`)
- Test: `ExclusaoDeUsuarioIT`

**Interfaces:**
- Produces: excluir define `exclusao_solicitada_em = hoje` e `estado = BLOQUEADA` (acesso cortado na hora, sessões encerradas); `desfazer` zera a data e devolve o estado anterior guardado em `estado_antes_da_exclusao`; o coletor da identidade (tarefa 4) apaga ao completar 6 meses.

- [ ] **Step 1: Escrever os testes:**
  - `ADM-A08 bloquearUmUsuarioPeloPainelTiraOAcessoNaRequisicaoSeguinte`.
  - `excluirTiraOAcessoNaHoraEEncerraAsSessoes`.
  - `ADM-P3 desfazerDentroDoPrazoDevolveOEstadoAnterior`.
  - `desfazerDepoisDosSeisMesesNaoRecriaAConta` (Review Focus 4: 404 se a conta já foi apagada).
  - `excluirAdministradorAtivoERecusado` (reforça `ADM-A04`).
  - `excluirUsuarioPublicaContaEstadoAlterado` e derruba conexões.
  - `usuarioExcluidoApareceComMarcaNaLista` com a data prevista de apagamento vinda do servidor.
  - `trocarPapelSemVinculoFunciona` (paciente vira profissional com registro, conselho e especialidade informados na mesma chamada; o inverso apaga os dados profissionais) e `trocarPapelComVinculoDa409` (consulta `clinicas.publico.VinculosDaConta.existe(UUID)`, porta nova); `trocarParaOuDeAdministradorEhRecusado`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Frontend:** na lista de usuários, "Excluir" vira "Agendar exclusão", com texto da data de apagamento, e uma ação "Desfazer" para quem está no prazo; o botão não aparece para administrador ativo.
- [ ] **Step 4: Commit** `feat: exclusão de usuário com prazo de seis meses e desfazer`

---

### Task 4: Estatísticas completas e conferíveis

**Files:**
- Create: `modules/administracao/services/EstatisticasService.java` (substitui `EstatisticasAdminService`), `dtos/EstatisticasResponse.java` (records tipados)
- Create: `identidade.publico.ContagemDeContas`, `clinicas.publico.ContagemDeClinicas`, `assinaturas.publico.ContagemDeAssinaturas`, `acompanhamentos.publico.ContagemDeAcompanhamentos` (interfaces de leitura, uma por módulo)
- Modify: `EstatisticasPage` e `AreasAdmin`
- Test: `EstatisticasIT`, `EstatisticasPage` (pura): `estatisticas.test.ts`

**Interfaces:**
- Produces:
  ```java
  public record EstatisticasResponse(
      ContasEstat contas,            // porPapel, porEstado, cadastrosPorMes
      ClinicasEstat clinicas,        // total, operantes, naoOperantes, desativadas        (null enquanto o módulo não existe)
      AssinaturasEstat assinaturas,  // porPlano, porSituacao                               (null idem)
      Long acompanhamentosAtivos) {} // null idem
  ```
  Campo de módulo ainda inexistente vai `null` e a tela escreve "ainda sem dado", nunca zero (ADM-11). Receita fora.

- [ ] **Step 1: Escrever os testes:**
  - `EstatisticasIT.ADM-A07 cadaNumeroBateComAContagemFeitaDiretoNoBanco`: semeia dados variados, chama a API e compara com `select count(*)` escritos no teste, um por número (contas por papel e por estado, cadastros por mês, clínicas por situação, assinaturas por plano e situação, acompanhamentos ativos). A definição de "ativo" é a mesma nas duas pontas (Review Focus 5), mantida em constantes compartilhadas.
  - `semDadoNaoViraZero`: com o módulo de clínicas ausente, o campo vem `null`.
  - `periodoInvalidoDa400` e `periodoMaiorQueTresAnosDa400` (regras já existentes, migradas).
  - `contaDesabilitadaContaNoEstadoCerto`, `contaPendenteDeAdministradorAparece`.
  - `administradorDoSistemaNaoVeDadoDeSaude` (nenhum campo de saúde: só contagens).
  - `estatisticas.test.ts`: `rotuloOuAusente(null)` devolve "ainda sem dado"; `formatarNumero` em pt-BR.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Remover o SQL cru com `Map<String, Object>`** de `EstatisticasAdminService`: as contagens passam por consultas tipadas (`@Query` com projeção ou `count` do repositório). Cadastros por mês continuam lendo `auth.users.created_at`, agora pela porta `ContagemDeContas`.
- [ ] **Step 4: Commit** `refactor: estatísticas tipadas, completas e conferidas contra o banco`

---

### Task 5: Planos e cupons no painel

**Files:**
- Create: `features/admin/pages/PlanosPage/`, `features/admin/components/FormularioPlano/`, `features/admin/planos.ts` (+ `planos.test.ts`)
- Modify: `features/admin/pages/CuponsPage`, `FormularioCupom` (escolher planos do catálogo no lugar de nomes), `AREAS_ADMIN` (área "Planos")
- Modify (backend): `PlanoAdminController` e `CupomAdminController` respondem `podeExcluir` por item
- Test: `planos.test.ts`, `PodeExcluirIT`

**Interfaces:**
- Produces: `podeExcluirPlano: boolean` na lista (falso quando há assinatura vigente) e `podeExcluirConselho` (falso quando há profissional), de modo que a tela não ofereça o botão onde a exclusão seria negada `[R:ADM-P1]`:
  ```ts
  export function acoesDoPlano(p: PlanoAdminDto): Array<'editar' | 'retirar-do-catalogo' | 'excluir'>
  export function validarPlano(f: FormularioDePlano): Record<string, string>
  ```

- [ ] **Step 1: Escrever os testes:** `acoesDoPlano` com assinatura vigente oferece "retirar do catálogo" e não "excluir"; sem uso oferece "excluir"; `validarPlano` (preço zero aceito, limite zero recusado, nome vazio recusado); `PodeExcluirIT` para plano e conselho.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir** a página de planos (lista, criar, editar com aviso de que limite só aumenta quando há assinatura vigente) e atualizar o formulário de cupom para selecionar planos do catálogo; a lista de cupons mostra os usos.
- [ ] **Step 4: Verificar no navegador** o fluxo completo com um administrador: criar plano, criar cupom ligado a ele, ver o botão de exclusão sumir quando uma clínica contrata. Descrever no commit.
- [ ] **Step 5: Commit** `feat: planos e cupons ligados no painel, sem botão que a regra negaria`

---

### Task 6: Clínicas e documentos

**Files:**
- Create: `modules/administracao/controllers/ClinicaAdminController.java`, `DocumentoAdminController.java`, `services/ClinicasAdminService.java`
- Create: `features/admin/pages/ClinicasPage/`, `features/admin/pages/DocumentosPage/`, `features/admin/components/` (`LinhaDeClinica`, `FormularioDeDocumento`, `HistoricoDeVersoes`)
- Test: `ClinicaAdminIT`, `DocumentoAdminIT`

**Interfaces:**
- Consumes: `clinicas.publico.ClinicasParaAdministracao` (`buscar`, `desativar`, `reativar`, `semResponsavelAtivo`), `identidade.publico.GestaoDeDocumentos.publicarNovaVersao`.
- Produces: `GET /api/admin/clinicas?busca=&estado=&pagina=` (cadastro, plano, situação e contagens; sem dado de saúde nem nome de paciente); `POST /api/admin/clinicas/{id}/desativar|reativar`; `GET /api/admin/clinicas/sem-responsavel`; `GET /api/admin/documentos`, `POST /api/admin/documentos/{tipo}/versoes {titulo, conteudo}`.

- [ ] **Step 1: Escrever os testes:**
  - `ADM-A06 desativarUmaClinicaFazEquipeEPacientesPerderemOAcessoNaRequisicaoSeguinteEElaSumirDaBusca`.
  - `reativarDevolveOAcesso`; `desativarNaoCancelaAAssinatura`.
  - `listaDeClinicasTemSoCadastroPlanoSituacaoEContagens` (o JSON não tem nenhum campo de paciente).
  - `clinicasSemResponsavelAtivoAparecemParaTratamento`.
  - `publicarVersaoNovaDeDocumentoTiraAAnteriorDeVigorEAvisaOsConectados` (cita `IDE-A10`).
  - `contaQueNaoEAdminRecebe403` em cada rota nova (`ADM-A01`, também coberto pela varredura geral da tarefa 7).
  - `desativarEPublicarRegistramNoRegistroDeAcoes` (`ADM-A09`).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Frontend:** a área "Clínicas" de `AREAS_ADMIN` deixa de ser inerte; busca, filtro por estado, desativar e reativar com confirmação; a área "Documentos" lista versões, mostra a vigente e publica a próxima (texto com aviso de que todos precisarão aceitar). Verificar no navegador e descrever no commit.
- [ ] **Step 4: Commit** `feat: administração de clínicas e de documentos versionados`

---

### Task 7: Guarda de dado de saúde e fechamento

**Files:**
- Create: `modules/plataforma/publico/DadoDeSaude.java` (anotação, se ainda não criada pelos módulos de saúde)
- Create: `src/test/.../administracao/AdministracaoNaoVeDadoDeSaudeTest.java`, `VarreduraDeRotasDeAdminIT.java`
- Modify: `.github/modulos-fechados` (`ADM`), `spec/modulos/administracao.md`, `docs/claude/admin-e-listas.md`, `CLAUDE.md`

**Interfaces:**
- Produces: duas camadas de proteção para `R16`:
  1. Estática: todo tipo alcançável pelos retornos dos métodos mapeados sob `/api/admin/**` (genéricos e componentes de record, recursivamente) não pode ter campo ou componente anotado com `@DadoDeSaude`.
  2. De conteúdo: semeia observações, níveis de feedback e descrições de prescrição com valores sentinela (`"SENTINELA-OBS-7f3a"`), chama cada `GET /api/admin/**` como administrador e afirma que nenhum corpo contém sentinela.

- [ ] **Step 1: Escrever os testes:**
  - `AdministracaoNaoVeDadoDeSaudeTest.ADM-A05 nenhumTipoDeRespostaDeAdminTemCampoDeSaude` (camada 1); prova que a regra pega: um DTO de teste anotado e exposto por um controller de teste sob `/api/admin/` faz o teste falhar (verificado em um teste que espera a falha, em classe à parte).
  - `VarreduraDeRotasDeAdminIT.ADM-A05 nenhumCorpoContemOsValoresSentinela` (camada 2, Review Focus 6).
  - `ADM-A01 todaRotaDeAdminDa403ParaQuemNaoEAdministrador`: percorre `RequestMappingHandlerMapping`, chama cada rota como paciente, como profissional, como administrador pendente e como administrador bloqueado, e espera 403 com o `codigo` do estado.
  - `todaRotaDeAdminEstaSobOPrefixo` (nenhum controller de administração mapeado fora de `/api/admin/`).
- [ ] **Step 2: Rodar e ver falhar; completar as anotações `@DadoDeSaude` nos DTOs de `acompanhamentos` e `engajamento`** (descrição do acompanhamento, prescrições, execuções, feedbacks, observação).
- [ ] **Step 3: `node scripts/verificar-criterios.mjs` com `ADM` na lista.** `ADM-A02` (administrador inicial) tem teste em identidade e é citado aqui.
- [ ] **Step 4: Atualizar** `docs/claude/admin-e-listas.md` (novas áreas, exclusão com prazo, registro, estatísticas) e a seção de `administracao.md`.
- [ ] **Step 5: Commit** `test: a administração nunca vê dado de saúde e cada rota é protegida`
