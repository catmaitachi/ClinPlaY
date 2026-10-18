# Acompanhamentos: prescrição, intervalo, execução e feedback

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Levar o módulo `acompanhamentos` a [`spec/modulos/acompanhamentos.md`](../../../spec/modulos/acompanhamentos.md), partindo do módulo `treatments` que a branch `feat/clinica-exercicios-tratamentos` já entrega (tratamento, prescrição, lembrete, CRUD e finalização). O que a spec acrescenta, e que não existe: o profissional propõe, o paciente aceita, e o servidor decide quando cada exercício está liberado, em prazo ou perdido, no fuso da clínica. O paciente executa pelo minijogo e registra o feedback; o profissional o vê chegar sem recarregar.

**Arquitetura:** O coração é uma função pura e determinística, `LinhaDoTempo`, que recebe prescrições, execuções, suspensões e a data de hoje e devolve liberação, prazo, bloqueio e perdas. Todo o resto (API, agendador, engajamento, lembretes) só pergunta a ela. A execução não cria linha ao iniciar: o início devolve um token assinado, e a linha nasce na conclusão, com chave de idempotência.

**Stack:** Spring Boot 4.1, JPA, Flyway (V11), STOMP, React 19, módulo `minijogos` (jogador e fila).

**Spec:** [`spec/modulos/acompanhamentos.md`](../../../spec/modulos/acompanhamentos.md). Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Pré-requisitos: [exercícios](2026-10-17-06-exercicios.md), [agenda](2026-10-17-07-agenda.md), [minijogos](2026-10-17-05-minijogos.md).

## Ponto de partida: o que a branch já tem

Medido em 17/10/2026 sobre `origin/feat/clinica-exercicios-tratamentos` (`08a9d5d`).

| Conceito da spec | Na branch (`modules/treatments`) | Situação |
|---|---|---|
| Acompanhamento | `Tratamento`: do vínculo (`clinProfissional` e `clinPaciente`), com `inicio`, `descricao`, `valor`, `dataRetorno`, `googleEventId`, `progressao`, `sequencia`, `ultimaAcao` e um `Lembrete` | Tem, com campos que a spec não quer |
| Situações (proposto, aceite, pagamento, finalizado) | Não há situação. "Finalizar é levar a progressão a 100%" | Falta |
| Prescrição | `Prescricao`: `tratamento`, `exercicio`, `observacao`, `customizacao` (`ExercicioConfig`), único por (tratamento, exercício) | Tem; a unicidade impede versões |
| Próxima consulta | `dataRetorno` e `googleEventId` no tratamento | Diverge: vem da agenda, sem Google `[R:AGE-Q1]` `[R:AGE-Q3]` |
| Progressão, sequência, última ação | Campos guardados, "da execução pelo paciente, nascem zerados" | Diverge: são calculados `[R:ENG-P2]` |
| Lembrete | `Lembrete` por tratamento (`sequencia`, `exercicios`) | Diverge: o lembrete é do módulo `notificacoes`, um por paciente por dia |
| Execução, feedback, intervalo, perda, streak | não existem | Faltam |
| Rotas | `/api/clinicas/{id}/tratamentos` (`GET`, `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/finalizar`, `DELETE /{id}`) | Tem; cada profissional cuida dos seus, e ver ou mexer no de outro exige a permissão de tratamentos (404 sem ela) |
| Paciente vê os dele | não há rota nem tela do paciente | Falta |
| Sair da clínica com tratamento | bloqueado (`PACIENTE_COM_TRATAMENTOS`) | Diverge; resolvido em `clinicas`, tarefa 6 |
| Telas do profissional | `TratamentosPage`, `TratamentoPage`, `SeletorPaciente`, `SeletorExercicio` | Tem |
| Testes | `TratamentoServiceTest` (8 métodos) | Tem |

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- Dois tempos: **descanso** dentro da execução, entre séries (cuida o minijogo); **intervalo** entre execuções (cuida o servidor). `[D:ACO-Q1]` `[D:ACO-Q2]`
- Intervalo: dias inteiros, de 1 a 30; os dias viram à meia-noite no fuso da clínica; o relógio é o do servidor. `[R:ACO-Q11]` `[R:ACO-Q12]` `[R:ACO-P2]`
- Primeira vez: liberado no dia em que o acompanhamento fica ativo ou em que a prescrição é adicionada. Executou no dia D com intervalo N: bloqueado e liberado à meia-noite de D + N. Liberado, tem N dias para fazer; passou, conta uma perda, abre outro prazo de N dias, e o exercício segue disponível. Sem compensação. `[R:ACO-Q13]` `[R:ACO-Q9]`
- Situações: proposto, aguardando pagamento, ativo, finalizado, recusado, cancelado. Suspenso (derivado) quando o vínculo do paciente está desativado ou a clínica desativada pelo administrador: nada libera, nada é perdido, streak parada. `[R:ACO-P3]` `[R:CLI-Q6]` `[R:ADM-Q3]`
- A execução conta ao cumprir todas as séries; abandonar não conta; o feedback (dificuldade 0 a 5 obrigatória, observação opcional) é pedido em seguida e, se ficar pendente, é cobrado antes da próxima execução do exercício. `[R:ACO-Q14]` `[R:ACO-Q6]`
- Alterar a prescrição vale dali em diante; novo intervalo vale a partir da próxima liberação. `[R:ACO-Q8]`
- Um paciente pode ter vários acompanhamentos ativos, mas um só por profissional em cada clínica. Quem tem ACOMPANHAMENTOS cria, altera e passa para outro profissional, e isso entra no histórico. `[R:ACO-Q4]` `[R:ACO-Q5]` `[R:ACO-Q10]`
- Com o modo seguro ligado, o profissional não recebe telefone, e-mail, nascimento, foto nem a observação do feedback. `[D:V5]`
- Preço: opcional; exige conta de recebimento aprovada; com preço, o acompanhamento só começa depois do pagamento. `[D:V11]` `[R:PAG-Q4]`

## Decisões deste plano (fora da spec)

| Assunto | Decisão |
|---|---|
| Dia da execução | O dia local da CONCLUSÃO, no fuso da clínica. Quem começa às 23h58 e termina às 00:03 executou no dia seguinte |
| Conclusão antecipada | O servidor recusa (`CONCLUSAO_ANTECIPADA`) uma conclusão que chega antes da duração do roteiro desde o início (tolerância de 2 s). Pausas só alongam o tempo, então o limite nunca barra um paciente honesto, e impede pular o descanso chamando a API |
| Validade do token de início | 48 horas, para a fila de reenvio sobreviver a uma queda longa de rede |
| Suspensão e prazos | Os dias suspensos saem da conta: o prazo e o bloqueio em curso continuam de onde pararam |
| Acompanhamento sem profissional ativo | Fica ativo para o paciente e aparece numa lista própria da clínica para quem tem ACOMPANHAMENTOS reatribuir |
| Cobrança do paciente que se desvincula | Não há devolução automática; cabe ao responsável reembolsar |
| Tratamentos existentes no banco do time | Entram como `ATIVO`, já aceitos, para não ficarem presos num aceite que ninguém dará |
| `Lembrete` da branch | Apagado; a função passa para `notificacoes`, com a regra de um lembrete por dia |

## Review Focus

1. **A virada do dia** (Review Focus 3 do plano mestre): execução às 23:59:59 e às 00:00:00 em `America/Sao_Paulo` e em `America/Manaus`, com o servidor em UTC; mudar o fuso da clínica no meio do acompanhamento recalcula os dias sem perder execuções (tarefa 2).
2. **Conclusão duas vezes** (Review Focus 5): mesma chave, uma execução; chave nova antes do intervalo, 409 (tarefa 5).
3. **Alterar o intervalo durante o bloqueio.** O bloqueio em curso não encurta nem alonga; o novo valor entra na liberação seguinte (tarefa 2).
4. **Prescrição adicionada no mesmo dia da conclusão de outra.** Cada prescrição tem a sua linha do tempo; uma não bloqueia a outra (tarefa 2).
5. **Duas propostas simultâneas para o mesmo par paciente e profissional.** O índice único parcial recusa a segunda com `ACOMPANHAMENTO_DUPLICADO` (tarefa 1).
6. **Profissional desativado com acompanhamentos ativos.** O paciente continua executando, e a clínica vê o acompanhamento na lista de reatribuição (tarefa 7).
7. **Feedback de outra conta ou repetido.** Só o paciente da execução envia, uma vez; o segundo envio devolve 409 `FEEDBACK_JA_REGISTRADO` (tarefa 5).

---

### Task 1: Alinhar o modelo (V11) e a proposta

**Files:**
- Create: `V11__acompanhamentos_alinhados_a_spec.sql`
- Rename: pacote `treatments` → `acompanhamentos`; `Tratamento` → `Acompanhamento`, `TratamentoService`, `TratamentoController`, DTOs, repositório, testes; rota `/api/clinicas/{id}/tratamentos` → `/api/clinicas/{id}/acompanhamentos`
- Create: `models/Execucao.java`, `Feedback.java`, `Suspensao.java`, `enums/SituacaoDoAcompanhamento.java`; `repositories/*`
- Create: `modules/acompanhamentos/publico/` (`IniciadorDeCobranca`, `ContaDeRecebimentoAprovada`, `AoMudarPagamento`, `AcompanhamentoDto`, `ProvisorioDeCobranca`)
- Delete: `Lembrete` e seu uso (o lembrete passa a ser de `notificacoes`)
- Test: `MigracaoDeAcompanhamentosIT`, `PropostaIT`, `TratamentoServiceTest` (renomeado, sem enfraquecer asserção)

**Interfaces:**
- Produces:
  ```java
  // tratamentos -> acompanhamentos:  + nome, + situacao, + aceito_em null, + preco (de valor, check > 0), + termino null, + criado_por → usuarios set null;
  //                                  - data_retorno, - google_event_id, - progressao, - sequencia, - ultima_acao;  drop da tabela lembretes
  //   índice único parcial (vinculo_paciente_id, vinculo_profissional_id) where situacao in ('PROPOSTO','AGUARDANDO_PAGAMENTO','ATIVO')
  // prescricoes: troca a unicidade (tratamento_id, exercicio_id) por índice único parcial where removida_em is null;
  //              + substitui_id null, + minijogo, + series, + repeticoes, + tempo_ida, + tempo_volta, + descanso, + intervalo_dias (de custom_*, mesmo mapeamento de exercicios),
  //              + ativa_desde date, + removida_em date null, + eventos_emitidos_ate date;  exercicio_id → exercicios restrict
  // execucoes(id, prescricao_id, chave unique, iniciada_em timestamptz, concluida_em timestamptz, dia_local date)
  // feedbacks(execucao_id pk → execucoes, nivel smallint check 0..5, observacao null, em, visto_pelo_profissional_em null)
  // suspensoes(id, acompanhamento_id, de date, ate date null)         RLS ligada em todas as novas
  public interface IniciadorDeCobranca { void criarParaAcompanhamento(UUID acompanhamentoId); }           // implementado por pagamentos
  public interface ContaDeRecebimentoAprovada { boolean existe(UUID clinicaId); }                         // implementado por pagamentos
  public interface AoMudarPagamento { void pagamentoConfirmado(UUID acompanhamentoId, boolean foraDaPlataforma); void cobrancaExpirada(UUID acompanhamentoId); void reembolsado(UUID acompanhamentoId); } // implementado aqui, chamado por pagamentos
  // POST /api/clinicas/{id}/acompanhamentos {pacienteVinculoId, profissionalVinculoId?, nome, descricao?, preco?, proximaConsulta: {data,hora}, prescricoes:[{exercicioId, objetivo?, minijogo, config}]}
  ```
  Provisórias: `ContaDeRecebimentoAprovada` devolve falso e `IniciadorDeCobranca` lança `IllegalStateException("PROVISORIO")` (nunca chamada enquanto o preço for recusado).

- [ ] **Step 1: Escrever os testes:**
  - `MigracaoDeAcompanhamentosIT` (V1 com as tabelas da branch, linhas antigas, migra): `tratamentosDeTesteViramAcompanhamentosAtivos` (os existentes entram `ATIVO`, com `aceito_em` igual ao início, para não ficarem presos num aceite que ninguém dará); `valorViraPreco`; `dataRetornoViraConsultaMarcadaNaAgenda` (quando a V10 existir; senão é guardada em `detalhes` para a tarefa de agenda migrar); `prescricoesCopiamMinijogoETemposDaCustomizacao`; `todaTabelaNovaTemRls`; `execucaoComChaveRepetidaViolaUnicidade`; `feedbackForaDe0a5ViolaCheck`; `excluirExercicioPrescritoNaoApagaPrescricao` (a FK é `restrict`).
  - `PropostaIT`: `ACO-A14 segundoAcompanhamentoDoMesmoParComOMesmoProfissionalNaMesmaClinicaERecusado` (inclusive duas requisições simultâneas, Review Focus 5); `pacienteComDoisProfissionaisPodeTerDoisAcompanhamentos`.
  - `ACO-A13 propostaQueEstouraOLimiteDoPlanoERecusada` (cita também `ASS-A08`; sob `TravaDaClinica`).
  - `ACO-A01 propostaNaoLiberaNenhumExercicio` (nesta tarefa: o estado é `PROPOSTO` e a lista de disponíveis é vazia; a linha do tempo completa vem na tarefa 2).
  - `AGE-A05 criarComDataDaProximaConsultaMarcaAConsultaNaAgendaDoProfissional` (chama `ConsultasDoAcompanhamento.marcar`).
  - `exercicioDeOutraClinicaERecusado` (`EXE-A03`, parte "a API recusa prescrevê-lo lá"), `exercicioArquivadoERecusado`.
  - `MIN-A02 configuracaoForaDosLimitesERecusadaNaPrescricao`.
  - `pacienteSemVinculoAtivoERecusado`; `clinicaNaoOperanteRecusaProposta` (`CLI-A14`).
  - `precoSemContaDeRecebimentoAprovadaERecusado` (409 `CONTA_DE_RECEBIMENTO_AUSENTE`); `precoZeroOuNegativoERecusado`.
  - `profissionalSemAPermissaoNaoCriaEmNomeDeOutro` (403 ou 404, como a branch) e `comAPermissaoCriaEmNomeDeOutroERegistraNoHistorico`.
  - `ACO-A12 pacienteSoVeOsProprios`; `profissionalVeOsDele`; `quemTemAcompanhamentosVeTodosDaClinica`; `adminDoSistemaNaoVe` (403).
  - `ACO-16 modoSeguroEscondeContatoNascimentoEFotoDoPaciente` (`IDE-A11` para este DTO).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever a V11, renomear com o IDE e ajustar o serviço** com `@DadoDeSaude` nos DTOs que carregam descrição, prescrições e feedback; contador de uso `ContadorDeAcompanhamentos` (`ACOMPANHAMENTOS`: proposto, aguardando pagamento, ativo); histórico `ACOMPANHAMENTO_CRIADO`. Ensaiar a migration sobre cópia do banco do time.
- [ ] **Step 4: Commit** `refactor: tratamento vira acompanhamento com situação, proposta e limite`

---

### Task 2: A linha do tempo de cada prescrição

**Files:**
- Create: `modules/acompanhamentos/publico/LinhaDoTempo.java`, `EstadoDaPrescricao.java`, `JanelaDePrazo.java`, `VersaoDaPrescricao.java`, `ExecucaoNoDia.java`, `PeriodoSuspenso.java`
- Test: `LinhaDoTempoTest`

**Interfaces:**
- Produces (classe final, sem I/O, sem relógio próprio; datas em `LocalDate` do fuso da clínica):
  ```java
  public record VersaoDaPrescricao(LocalDate ativaDesde, int intervaloDias) {}
  public record ExecucaoNoDia(LocalDate dia) {}
  public record PeriodoSuspenso(LocalDate de, LocalDate ate /* inclusive; null = em aberto */) {}
  public record JanelaDePrazo(LocalDate de, LocalDate ate) {}
  public record EstadoDaPrescricao(boolean disponivel, LocalDate liberadaEm, LocalDate prazoAte, LocalDate proximaLiberacao,
                                   List<JanelaDePrazo> perdas, boolean suspensa) {}
  public final class LinhaDoTempo {
      public static EstadoDaPrescricao calcular(LocalDate primeiraLiberacao, List<VersaoDaPrescricao> versoes,
                                                List<ExecucaoNoDia> execucoes, List<PeriodoSuspenso> suspensoes,
                                                LocalDate removidaEm, LocalDate hoje);
      public static int execucoesPrevistas(LocalDate de, LocalDate ate, int intervaloDias);   // ceil(dias / intervalo), usada por engajamento
  }
  ```
  Regras: janela de prazo `[L, L+N-1]`; execução em D com a janela de intervalo N bloqueia até `D+N` (liberação à meia-noite de `D+N`); janela sem execução vira perda no dia `L+N` e a próxima janela começa nesse dia, com o exercício disponível; o `N` de cada janela é o da versão vigente na data `L`; dias suspensos saem da contagem; prescrição removida encerra a linha do tempo na data de remoção.

- [ ] **Step 1: Escrever `LinhaDoTempoTest`** (um caso por regra e um por exemplo da spec):
  - `ACO-A03 comIntervaloDeUmDiaExecutarNaSegundaLiberaNaTercaAMeiaNoite`: execução na segunda, `hoje` = segunda: indisponível, `proximaLiberacao` = terça; `hoje` = terça: disponível.
  - `ACO-A04 comIntervaloDeDoisDiasELiberacaoNaQuartaExecutarNaQuintaNaoGeraPerdaEALiberacaoSeguinteESabado`.
  - `ACO-A05 prazoQueAcabaSemExecucaoContaUmaPerdaEOExercicioContinuaDisponivel`, com `hoje` no dia seguinte ao fim da janela; e duas janelas perdidas seguidas contam duas perdas.
  - `primeiraVezEstaLiberadaNoDiaDaPrimeiraLiberacao`; `antesDaPrimeiraLiberacaoNaoHaEstado`.
  - `executarNoUltimoDiaDoPrazoNaoGeraPerda`; `executarNoPrimeiroDiaDaJanelaSeguinteAposPerdaNaoGeraPerdaNova`.
  - `ACO-A15 durantePeriodoSuspensoNadaLiberaENenhumaPerdaESContada`: janela que acabaria durante a suspensão se estende; ao retomar, continua de onde parou.
  - `mudarOIntervaloNaoMudaOBloqueioEmCurso` e `novoIntervaloVaiNaLiberacaoSeguinte` (Review Focus 3).
  - `duasPrescricoesTemLinhasDoTempoIndependentes` (Review Focus 4: chamadas separadas com entradas separadas).
  - `prescricaoRemovidaParaDeContarPerdas`.
  - `execucoesPrevistas`: 14 dias com intervalo 1 dão 14; com 2 dão 7; 15 dias com 2 dão 8; zero dias dão 0 (usa `ENG` mas o código mora aqui para haver uma só definição).
  - `viradaDeAnoEMesCurtoNaoQuebramAAritmetica` (31/12 para 01/01; 28/02 para 01/03).
  - `propriedade`: para qualquer sequência de execuções legais, `disponivel` e `proximaLiberacao` nunca são inconsistentes (se não está disponível, `proximaLiberacao > hoje`); gerar 1.000 casos com `Random` de semente fixa.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `calcular`** como uma varredura por dias ativos (sem os suspensos) da `primeiraLiberacao` até `hoje`, com a janela corrente e o bloqueio corrente; devolver o estado em `hoje`. Complexidade linear no número de dias (o acompanhamento típico tem meses, não anos).
- [ ] **Step 4: Rodar.** Esperado: PASS, com a cobertura de linhas da classe medida e registrada em `docs/claude/qualidade.md`.
- [ ] **Step 5: Commit** `feat: linha do tempo de liberação, prazo e perda por prescrição`

---

### Task 3: Aceite, pagamento e ciclo de vida

**Files:**
- Create: `modules/acompanhamentos/services/CicloDeVidaService.java`, `AoMudarPagamentoImpl.java`, `ExpiradorDeAguardandoPagamento.java`; rotas em `AcompanhamentoController`
- Create: `modules/acompanhamentos/services/OuvinteDeVinculo.java` (ouve `VinculoDesativado`, `VinculoReativado`, `VinculoDesfeito`, `ClinicaDesativada`, `ClinicaReativada`), `OuvinteDaAgenda.java`
- Test: `CicloDeVidaIT`, `SuspensaoIT`

**Interfaces:**
- Produces: `POST /api/acompanhamentos/{id}/aceitar`, `/recusar` (paciente); `/cancelar` (profissional, enquanto `PROPOSTO` ou `AGUARDANDO_PAGAMENTO`); `/finalizar` (profissional). Transições:
  `PROPOSTO` → aceitar → `ATIVO` (sem preço) ou `AGUARDANDO_PAGAMENTO` (com preço, chama `IniciadorDeCobranca`); `PROPOSTO` → recusar → `RECUSADO`; `AGUARDANDO_PAGAMENTO` → `pagamentoConfirmado` → `ATIVO`, `cobrancaExpirada` → `CANCELADO`; `ATIVO` → finalizar ou `reembolsado` → `FINALIZADO`. `ATIVO` grava `inicio`; `FINALIZADO` grava `termino` (a regra "finalizar é levar a progressão a 100%" da branch sai: a progressão é calculada por `engajamento`).

- [ ] **Step 1: Escrever os testes:**
  - `ACO-A01 propostoNaoLiberaNadaAntesDoAceite` (agora completo: a linha do tempo só existe a partir de `ATIVO`).
  - `semPrecoAceitarAtivaSemCobranca` (`PAG-A01`).
  - `ACO-A10 comPrecoAceitarDeixaAguardandoPagamentoENaoAtivaAntesDaConfirmacao` e `pagamentoConfirmadoAtiva` (usando `AoMudarPagamentoImpl` direto; o teste com o gateway fica em `pagamentos`).
  - `cobrancaExpiradaCancela`; `reembolsadoFinaliza`.
  - `soOPacienteDoAcompanhamentoAceita`; `aceitarDuasVezesDa409`; `recusarEmEstadoErradoDa409`.
  - `finalizarExigeOProfissionalOuQuemTemAcompanhamentos`.
  - `SuspensaoIT.vinculoDoPacienteDesativadoSuspendeEVoltaAoReativar` (cria e fecha `suspensoes`); `clinicaDesativadaPeloAdminSuspende`; `pacienteQueSeDesvinculaTemOsAcompanhamentosFinalizados`; `profissionalDesativadoNaoFinalizaENaoSuspende` (Review Focus 6).
  - `aguardandoPagamentoNaoContaParaStreakNemParaPerda`.
  - `ouvintesSaoIdempotentes`: o mesmo evento de domínio duas vezes não duplica `suspensao`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: ciclo de vida do acompanhamento, pagamento e suspensão por vínculo`

---

### Task 4: Prescrições: adicionar, alterar e remover

**Files:**
- Create: `modules/acompanhamentos/services/PrescricaoService.java`, `controllers/PrescricaoController.java`, `ExercicioEmUsoImpl.java` (implementa `exercicios.publico.ExercicioEmUso`), `PacientesComExercicioPrescritoImpl.java`
- Modify: remover as provisórias de `exercicios`
- Test: `PrescricaoIT`

**Interfaces:**
- Produces: `POST /api/acompanhamentos/{id}/prescricoes`, `PUT /api/prescricoes/{id}` (cria nova versão: nova linha com `substitui_id` e `ativa_desde = hoje`; a anterior é encerrada), `DELETE /api/prescricoes/{id}` (marca `removida_em`). A prescrição copia minijogo e tempos do exercício no ato, e o profissional os ajusta; nome, instruções, cuidados e vídeo são lidos sempre do exercício.

- [ ] **Step 1: Escrever os testes:**
  - `alterarVaiValerDaliEmDianteEOPassadoNaoERecalculado` (execuções antigas continuam atribuídas à prescrição anterior; as perdas passadas não mudam).
  - `EXE-A05 editarOsTemposRecomendadosDoExercicioNaoMudaAPrescricaoJaFeita`.
  - `EXE-A06 editarAsInstrucoesDoExercicioMudaOQueOPacienteLeNaPrescricaoJaFeita`.
  - `EXE-A07 excluirExercicioPrescritoArquivaEOPacienteContinuaExecutando` (ponta a ponta com o `DELETE` de `exercicios`).
  - `exercicioArquivadoNaoPodeSerPrescritoDeNovo`.
  - `prescricaoNovaNoMeioDoPeriodoLiberaNoDiaDaAdicao`.
  - `alterarPrescricaoPublicaPrescricaoAlterada` para o paciente.
  - `soQuemGereOAcompanhamentoAltera` e `ACO-A11 semAPermissaoAlterarOAcompanhamentoDeOutroDa403ComAPermissaoAlteraEORegistraNoHistorico`.
  - `acompanhamentoFinalizadoNaoAceitaPrescricao` (409).
  - `PacientesComExercicioPrescritoDevolveSoAcompanhamentosAtivos`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: prescrições versionadas e ligação com a biblioteca de exercícios`

---

### Task 5: Execução e feedback

**Files:**
- Create: `modules/acompanhamentos/services/ExecucaoService.java`, `TokenDeInicio.java`, `FeedbackService.java`, `controllers/ExecucaoController.java`, `dtos/*`
- Test: `TokenDeInicioTest`, `ExecucaoIT`, `FeedbackIT`

**Interfaces:**
- Produces:
  ```java
  // POST /api/prescricoes/{id}/execucoes/iniciar  -> 200 {chave, token, configuracao, exercicio{nome,instrucoes,cuidados,video}, agoraDoServidor}
  //      409 EXERCICIO_BLOQUEADO {proximaLiberacao} | 409 FEEDBACK_PENDENTE {execucaoId} | 403 ACOMPANHAMENTO_SUSPENSO | 409 ACOMPANHAMENTO_NAO_ATIVO
  // POST /api/execucoes/concluir {chave, token} -> 201 {execucaoId, feedbackPendente:true}   (idempotente por chave: repete -> 200 com o mesmo corpo)
  //      409 EXERCICIO_BLOQUEADO | 422 CONCLUSAO_ANTECIPADA | 401 TOKEN_INVALIDO | 410 TOKEN_EXPIRADO
  // POST /api/execucoes/{id}/feedback {nivel: 0..5, observacao?} -> 201;  repetir -> 409 FEEDBACK_JA_REGISTRADO
  // POST /api/feedbacks/{execucaoId}/visto -> 204   (profissional do acompanhamento ou quem tem ACOMPANHAMENTOS; grava visto_pelo_profissional_em)
  public final class TokenDeInicio { public static String emitir(UUID prescricaoId, UUID chave, Instant agora, Duration validade, byte[] segredo); public static Verificado verificar(String token, byte[] segredo, Instant agora); }
  ```
  Nenhuma linha é criada em `iniciar`. A conclusão grava `concluida_em` com o relógio do servidor e `dia_local` no fuso da clínica.

- [ ] **Step 1: Escrever os testes:**
  - `TokenDeInicioTest`: assinatura correta passa; corpo alterado, prescrição trocada, assinatura de outro segredo e token vencido (48 h) são recusados.
  - `ExecucaoIT.ACO-A02 executarAntesDoIntervaloERecusadoPeloServidorMesmoChamandoAApiDireto` (iniciar e também concluir com um token antigo válido).
  - `ACO-A07 sairDoMinijogoNoMeioNaoCriaExecucao` (iniciar sem concluir deixa `count(execucoes)` em zero).
  - `MIN-A06`: o mesmo teste citando o id do minijogo.
  - `MIN-A08 concluirDuasVezesComAMesmaChaveRegistraUmaSo` (Review Focus 2), em duas threads também; `chaveNovaAntesDoIntervaloDa409` (Review Focus 2).
  - `conclusaoAntecipadaERecusada` e `conclusaoDepoisDeUmaPausaLongaEAceita`.
  - `ACO-A08 execucaoSemFeedbackContaEOFeedbackPendenteEPedidoAntesDaProximaExecucaoDoMesmoExercicio` (409 `FEEDBACK_PENDENTE`; outro exercício não é bloqueado por isso).
  - `marcarComoVistoSoPeloProfissionalDoAcompanhamento` (paciente e profissional de outro acompanhamento: 403/404) e `marcarComoVistoEIdempotente`.
  - `feedbackSoDoPacienteDaExecucao` (outra conta: 404); `feedbackRepetidoDa409` (Review Focus 7); `nivelForaDeZeroACincoDa400`; `observacaoOpcional`.
  - `viradaDaMeiaNoiteUsaOFusoDaClinica`: relógio injetado em 23:59:59 e 00:00:00 de `America/Manaus` com o JVM em UTC (Review Focus 1); `diaDaExecucaoEODaConclusao`.
  - `acompanhamentoSuspensoRecusaIniciar`; `clinicaNaoOperanteAindaDeixaOPacienteExecutar` (R15, `CLI-A14`); `clinicaDesativadaRecusa` (403).
  - `previaNaoChamaApi` fica no frontend (tarefa 8).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** `ExecucaoService.iniciar` consultando `LinhaDoTempo.calcular(...)` com os dados da prescrição, as execuções, as suspensões e `hoje` no fuso da clínica (`FusoDaClinica`, de `clinicas.publico`). `concluir` repete a consulta no instante da conclusão, depois de validar o token e a chave única (`insert ... on conflict (chave) do nothing`).
- [ ] **Step 4: Publicar** `EXECUCAO_REGISTRADA` (ids: `acompanhamento`, `execucao`) e `FEEDBACK_REGISTRADO` ao profissional do acompanhamento e a quem tem ACOMPANHAMENTOS; o evento nunca carrega a observação nem o nível.
- [ ] **Step 5: Commit** `feat: execução idempotente com token de início e feedback`

---

### Task 6: Agendadores de liberação e de perda

**Files:**
- Create: `modules/acompanhamentos/services/AgendadorDeLinhaDoTempo.java`, `CursorDeEventos.java`
- Test: `AgendadorDeLinhaDoTempoIT`

**Interfaces:**
- Consumes: `LinhaDoTempo`, `FusoDaClinica` (porta de `clinicas.publico`: `ZoneId de(UUID clinicaId)`).
- Produces: um job de 5 em 5 minutos que, para cada prescrição de acompanhamento ativo e não suspenso com `eventos_emitidos_ate < hoje_local`, calcula as fronteiras (liberação e fim de janela) no intervalo `(cursor, hoje_local]`, publica um evento por fronteira e avança o cursor com `update ... set eventos_emitidos_ate = :hoje where id = :id and eventos_emitidos_ate = :antigo`. Eventos: `EXERCICIO_LIBERADO` (ids: `prescricao`, `acompanhamento`) ao paciente; `PRAZO_PERDIDO` (ids: `prescricao`, `acompanhamento`) ao paciente e ao profissional. Evento de domínio `PrazoPerdido(contaDoPaciente, prescricaoId, data)` para `engajamento` e `notificacoes`.

- [ ] **Step 1: Escrever os testes:**
  - `ACO-A06 quandoOIntervaloTerminaOExercicioApareceDisponivelParaOPacienteSemRecarregar`: com o relógio avançado, o job publica `EXERCICIO_LIBERADO` uma vez.
  - `perdaPublicaPrazoPerdidoUmaVezPorJanela`.
  - `rodarDuasVezesNaoRepeteEventos` e `duasInstanciasConcorrentesPublicamUmaVez` (o `update` com o cursor decide).
  - `pacienteSuspensoNaoGeraEventos`; `acompanhamentoFinalizadoNaoGera`.
  - `cadaClinicaViraODiaNoSeuFuso`: duas clínicas em fusos diferentes têm a liberação em instantes diferentes no mesmo relógio.
  - `servidorParadoPorDoisDiasRecuperaTodasAsFronteirasNaPassagemSeguinte` (o cursor garante nenhuma perdida, nenhuma duplicada).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: agendador idempotente de liberação e perda com cursor por prescrição`

---

### Task 7: Equipe: passar para outro profissional, lista de reatribuição e histórico

**Files:**
- Create: `modules/acompanhamentos/services/TrocaDeProfissionalService.java`; rotas `PUT /api/acompanhamentos/{id}/profissional`, `GET /api/clinicas/{id}/acompanhamentos?semProfissionalAtivo=true`
- Test: `TrocaDeProfissionalIT`, `HistoricoDeAcompanhamentoIT`

**Interfaces:**
- Consumes: o que a branch já tem de troca de responsável (o documento dela diz que exige a permissão de tratamentos; conferir no código antes de acrescentar). Produces: a troca exige ACOMPANHAMENTOS (ou DONO), vale para um profissional de vínculo ativo na clínica, mantém o par único (recusa se o novo par já tem acompanhamento em aberto com esse paciente), não pede novo aceite do paciente, registra `ACOMPANHAMENTO_TROCOU_DE_PROFISSIONAL` e publica `ACOMPANHAMENTO_TROCOU_DE_PROFISSIONAL` (ids) ao paciente e aos dois profissionais.

- [ ] **Step 1: Escrever os testes:**
  - `ACO-A11 soQuemTemAPermissaoPassaOAcompanhamento` (403 para os demais; histórico com quem fez).
  - `pacienteEAvisadoENaoPrecisaAceitarDeNovo`.
  - `novoProfissionalPrecisaDeVinculoAtivo`; `novoParDuplicadoERecusado`.
  - `listaDeReatribuicaoTrazSoOsAcompanhamentosCujoProfissionalFoiDesativado` (Review Focus 6).
  - `historicoRegistraCriacaoAlteracaoFinalizacaoETroca` com `ACOMPANHAMENTO_CRIADO`, `_ALTERADO`, `_FINALIZADO` e `_TROCOU_DE_PROFISSIONAL`, sem texto de dado de saúde no `detalhes`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: troca de profissional e lista de reatribuição`

---

### Task 8: Telas do paciente

> **Andamento (18/10/2026):** as telas do paciente existem desde a demonstração, em `features/acompanhamentos/` (início Semana viva, acompanhamento, execução e feedback), lendo `GET /api/me/acompanhamentos`, `GET /api/acompanhamentos/{id}` e os endpoints de execução deste plano (contrato em `features/acompanhamentos/types.ts`). A regra de rótulo ficou em `formato.ts`, não em `disponibilidade.ts`. Esta tarefa passa a ser: servir os endpoints, revisar as telas com dado real e ligar a chave `acompanhamentos` em `lib/modulos.ts`. Decisão de tela: "último dia" só para prazo de vários dias.


**Files:** (o paciente não tem nenhuma tela de acompanhamento na branch; tudo aqui é novo)
- Create: `features/acompanhamentos/` com `api.ts`, `types.ts`, `disponibilidade.ts` (+ `disponibilidade.test.ts`), `relogio.ts` (+ `relogio.test.ts`), `hooks/`, `components/` (`CartaoDePrescricao`, `ContagemParaLiberar`, `FormularioDeFeedback`, `HistoricoDeExecucoes`, `PropostaRecebida`), `pages/MeusAcompanhamentosPage`, `pages/AcompanhamentoPage`, `pages/ExecutarPage`
- Create: `features/minijogo/` já existente (plano de minijogos): `Jogador`, `useFilaDeConclusao`
- Modify: `routes/index.tsx`, `CabecalhoApp`
- Test: `disponibilidade.test.ts`, `relogio.test.ts`, `previaNaoUsaApi.test.ts`

**Interfaces:**
- Consumes: `useEventos` (`PROPOSTA_RECEBIDA`, `PRESCRICAO_ALTERADA`, `EXERCICIO_LIBERADO`, `PRAZO_PERDIDO`, `PROXIMA_CONSULTA_ALTERADA`, `ACOMPANHAMENTO_INICIADO`, `ACOMPANHAMENTO_FINALIZADO`, `EXERCICIO_TEXTO_ALTERADO`), `Jogador`, `criarFila`.
- Produces:
  ```ts
  export function rotuloDeDisponibilidade(e: EstadoDaPrescricaoDto, agora: Date): { texto: string; tom: 'livre'|'bloqueado'|'atencao' }
  export function desvioDoRelogio(agoraDoServidor: string, recebidoEm: Date): number      // ms a somar ao relógio do aparelho
  export function quantoFalta(ate: string, agora: Date, desvio: number): { dias: number; horas: number; minutos: number }
  ```
  O cliente só EXIBE o que o servidor decidiu (R10): `disponivel`, `proximaLiberacao`, `prazoAte` vêm prontos; o desvio de relógio só serve à contagem regressiva.

- [ ] **Step 1: Escrever os testes:** `rotuloDeDisponibilidade` para livre com prazo, bloqueado até amanhã, último dia do prazo ("hoje é o último dia"); `desvioDoRelogio` e `quantoFalta` com relógio do aparelho adiantado e atrasado; `previaNaoUsaApi.test.ts` lê `features/minijogo/components/Previa/Previa.tsx` e falha se importar `api` ou `fetch` (`MIN-A10`).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir as telas**, mobile primeiro: lista por clínica com progresso (barra de `engajamento` entra depois), proposta recebida com aceitar e recusar, detalhe com instruções, cuidados e vídeo, botão "Começar" que chama `iniciar` (exige conexão; sem rede mostra "conecte-se para começar"), o `Jogador` em tela cheia, ao concluir envia pela fila e abre o formulário de feedback (nível de 0 a 5 em botões de 44 px, observação opcional), e o aviso persistente de feedback pendente antes da próxima execução.
- [ ] **Step 4: Tempo real:** a lista e o detalhe recarregam nos eventos acima; um exercício bloqueado passa a "disponível" quando chega `EXERCICIO_LIBERADO` (ACO-A06). Verificar no navegador com duas contas e relógio de teste, e descrever no commit.
- [ ] **Step 5: Teste manual de rede:** começar, cortar a rede (modo avião nas ferramentas do navegador), terminar o minijogo, religar; a conclusão chega uma vez (MIN-A08).
- [ ] **Step 6: Checklist de acessibilidade e mobile; `npm run lint && npm test && npm run build`.**
- [ ] **Step 7: Commit** `feat: telas do paciente para acompanhar, executar e dar feedback`

---

### Task 9: Telas do profissional

> **Andamento (18/10/2026):** o acompanhamento visto pelo profissional (adesão e dificuldade por semana, execuções com a marca de não visto, `POST /api/feedbacks/{execucaoId}/visto`) existe desde a demonstração, na mesma `AcompanhamentoPage`. Desde a terceira rodada do painel, também renomear, ajustar e adicionar prescrição e finalizar (`PUT /api/acompanhamentos/{id}`, `POST /api/acompanhamentos/{id}/prescricoes`, `PUT /api/prescricoes/{id}`, `POST /api/acompanhamentos/{id}/finalizar`, biblioteca em `GET /api/clinicas/{id}/exercicios`), com `podeEditar` no `AcompanhamentoDto`. A demo altera a prescrição no lugar; o backend deste plano cria a versão nova com `substitui_id`, e a tela não muda.


**Files:** (estende `TratamentosPage`, `TratamentoPage`, `SeletorPaciente` e `SeletorExercicio` da branch, renomeadas para acompanhamentos)
- Create: `features/acompanhamentos/profissional/` com `pages/AcompanhamentosDaClinicaPage`, `pages/NovaPropostaPage`, `pages/AcompanhamentoDoProfissionalPage`, `components/` (`SeletorDePaciente`, `LinhaDePrescricao`, `ListaDeFeedbacks`, `AvisoSemProximaConsulta`, `TrocarProfissional`), `proposta.ts` (+ `proposta.test.ts`), `feedbacks.ts` (+ `feedbacks.test.ts`)
- Modify: painel da clínica (aba Acompanhamentos), agenda (link para o acompanhamento)
- Test: `proposta.test.ts`, `feedbacks.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function validarProposta(p: PropostaEmEdicao): Record<string, string>     // reaproveita validar() dos tempos, exige próxima consulta e ao menos um exercício
  export function naoVistos(f: FeedbackDto[]): number
  export function ordenarPorData(f: FeedbackDto[]): FeedbackDto[]
  ```

- [ ] **Step 1: Escrever os testes:** `validarProposta` aponta cada campo faltante, descarta travessão em texto de aviso, e aceita a configuração dos limites exatos; `naoVistos` conta só os sem `vistoEm`; `ordenarPorData` estável.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir as telas:** propor (paciente da clínica, nome e descrição, exercícios da biblioteca com ajuste de cada tempo e prévia, intervalo por exercício, preço opcional que só aparece com conta de recebimento aprovada, data e hora da próxima consulta); acompanhar (feedbacks com marca "novo", nível de dificuldade, observação respeitando o modo seguro, execuções por prescrição); editar prescrições; finalizar; passar a outro profissional; aviso "marque a próxima consulta" quando chega `ACOMPANHAMENTO_SEM_PROXIMA_CONSULTA`. Marcar um feedback como visto ao abri-lo (`POST /api/feedbacks/{execucaoId}/visto`, da tarefa 5).
- [ ] **Step 4: Tempo real:** o feedback enviado pelo paciente aparece na tela do profissional sem recarregar (ACO-A09); verificar no navegador com duas contas e descrever no commit.
- [ ] **Step 5: Checklist de acessibilidade e mobile; `npm run lint && npm test && npm run build`.**
- [ ] **Step 6: Commit** `feat: telas do profissional para propor, acompanhar e monitorar feedbacks`

---

### Task 10: Fechamento do módulo

**Files:**
- Modify: `.github/modulos-fechados` (`ACO`, e agora também `MIN`, `EXE` e `AGE`, que dependiam dos testes daqui), `spec/modulos/acompanhamentos.md`, `docs/claude/acompanhamentos.md` (novo), `CLAUDE.md`, store do ArchUnit

- [ ] **Step 1: `node scripts/verificar-criterios.mjs` com `ACO`, `MIN`, `EXE` e `AGE` na lista.** Cobrir qualquer id sem teste, em especial `MIN-A06`, `MIN-A08`, `MIN-A10`, `EXE-A03` a `EXE-A07`, `AGE-A05`, `AGE-A06` e `ASS-A08` (exercícios e acompanhamentos).
- [ ] **Step 2: Escrever `docs/claude/acompanhamentos.md`:** a tabela "Decisões deste plano", a definição da linha do tempo com os exemplos da spec, o fluxo do token de início, o cursor dos eventos e a regra de suspensão.
- [ ] **Step 3: Remover todas as provisórias** que este módulo implementa (`ExercicioEmUso`, `PacientesComExercicioPrescrito`) e confirmar com `soUmaImplementacaoDe...`.
- [ ] **Step 4: Medir `N8`:** com 200 acompanhamentos e 2.000 execuções gerados por um seed de teste, `GET /api/me/acompanhamentos` e `GET /api/acompanhamentos/{id}` respondem abaixo de 1 s no ambiente de teste (meta) e abaixo de 5 s (requisito); registrar os números em `docs/claude/qualidade.md`.
- [ ] **Step 5: Commit** `docs: acompanhamentos fechada e critérios dos módulos dependentes exigidos pelo CI`
