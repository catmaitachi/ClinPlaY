# Engajamento: barra de progresso, streak e gráficos

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Construir o módulo `engajamento` de [`spec/modulos/engajamento.md`](../../../spec/modulos/engajamento.md): a barra de progresso até a próxima consulta, a streak do paciente com recorde, e os gráficos de adesão e de dificuldade para o profissional, tudo calculado a partir das execuções e das prescrições, sem contador solto.

**Arquitetura:** Duas funções puras (`BarraDeProgresso` e `Streak`) que consomem a `LinhaDoTempo` de `acompanhamentos` e as consultas de `agenda`. O módulo não é dono de dado de entrada: só guarda o recorde de streak. Os gráficos são consultas de leitura sobre execuções e feedbacks, respeitando escopo e modo seguro.

**Stack:** Spring Boot 4.1, Flyway (V12), STOMP, React 19 com SVG próprio (sem biblioteca de gráfico, F1).

**Spec:** [`spec/modulos/engajamento.md`](../../../spec/modulos/engajamento.md). Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Pré-requisito: [acompanhamentos](2026-10-17-08-acompanhamentos.md).

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- Barra: período do início do acompanhamento, ou da última consulta realizada, até a próxima consulta. Previstas de uma prescrição = dias do período ÷ intervalo, arredondado para cima. Barra = soma das feitas ÷ soma das previstas de todas as prescrições do acompanhamento; começa em 0%, chega a 100% e nunca passa; mostra a marca de onde o paciente deveria estar hoje. `[R:ENG-P1]` `[R:ENG-Q3]` `[R:ENG-Q7]`
- Streak: uma por paciente, valendo para todas as clínicas. Sobe 1 em cada dia com pelo menos uma execução; zera quando o prazo de qualquer exercício acaba sem execução; dia sem execução e sem perda é neutro; mudar o intervalo não zera; sem prescrição ativa ou com tudo suspenso, fica congelada; o recorde é guardado e nunca diminui. `[R:ENG-Q1]` `[R:ENG-Q2]` `[R:ENG-Q5]` `[R:ENG-P2]`
- Gráficos do profissional: adesão por semana (feitas ÷ previstas, mais o total do período), dificuldade média por semana com um traço por exercício, e a lista de execuções com a marca dos feedbacks ainda não vistos. O paciente vê barra, streak e histórico; não vê os gráficos. `[R:ENG-Q4]`
- Nenhum número é guardado como contador solto, exceto o recorde. Nenhum número é inventado: sem dado, o campo é nulo e a tela diz que não há dado, nunca mostra zero. `[R:ENG-P2]` (regra R12)
- Fora do MVP: outras recompensas. `[R:ENG-Q6]`

## Decisões deste plano (fora da spec)

| Assunto | Decisão |
|---|---|
| "Última consulta realizada" | Só a de situação REALIZADA reinicia o período; FALTA e CANCELADA não |
| Prescrição que muda no meio do período | As previstas são somadas por trecho: cada trecho usa o intervalo da versão vigente nele |
| Consulta passou e ninguém marcou outra | O período termina na data dessa consulta e a barra fica no valor final, sem nova previsão |
| Dias suspensos | Saem dos dias do período e das previstas |
| Semana dos gráficos | Segunda a domingo, no fuso da clínica |
| Semana sem execução no gráfico de dificuldade | Ponto ausente (nulo), nunca zero |

## Review Focus

1. **Período de zero dias** (próxima consulta no mesmo dia do início): previstas somam zero e a barra é nula, sem divisão por zero (tarefa 1).
2. **Execuções em dias de fusos diferentes** (clínicas em fusos distintos): dois registros do mesmo `dia_local` contam como um dia (tarefa 2).
3. **Perda e execução no mesmo dia.** A perda detectada no dia zera antes da execução do dia somar um (tarefa 2).
4. **Recorde com execuções reenviadas.** Reenvio idempotente não sobe o recorde duas vezes (tarefa 2).
5. **Profissional pedindo gráficos de acompanhamento de outro.** 403 sem a permissão, 404 se for de outra clínica (tarefa 3).

---

### Task 1: Barra de progresso

**Files:**
- Create: `modules/engajamento/services/BarraDeProgresso.java`, `PeriodoDaBarra.java`, `ResultadoDaBarra.java`, `BarraService.java`, `controllers/EngajamentoController.java`, `dtos/*`
- Create: `modules/acompanhamentos/publico/ExecucoesDoAcompanhamento.java` (porta de leitura: prescrições com versões, execuções por dia, suspensões, início)
- Test: `BarraDeProgressoTest`, `BarraIT`

**Interfaces:**
- Consumes: `LinhaDoTempo.execucoesPrevistas`, `ConsultasDoAcompanhamento.proxima` e `.ultimaRealizada`, `FusoDaClinica`.
- Produces:
  ```java
  public record PeriodoDaBarra(LocalDate de, LocalDate ate) {}
  public record ResultadoDaBarra(int feitas, int previstas, Integer percentual /* null sem dado */, Integer esperadoHojePercentual, PeriodoDaBarra periodo) {}
  public final class BarraDeProgresso {
      public static ResultadoDaBarra calcular(List<TrechoDePrescricao> trechos, List<ExecucaoNoDia> execucoes,
                                              List<PeriodoSuspenso> suspensoes, PeriodoDaBarra periodo, LocalDate hoje);
  }
  // GET /api/acompanhamentos/{id}/progresso -> ResultadoDaBarra  (paciente do acompanhamento, profissional dele, quem tem ACOMPANHAMENTOS)
  ```

- [ ] **Step 1: Escrever os testes:**
  - `BarraDeProgressoTest.ENG-A01 periodoDeQuatorzeDiasComIntervaloUmTemQuatorzePrevistasEComIntervaloDoisTemSete`.
  - `ENG-A02 fazerTudoLevaACemPorCentoENuncaPassa` (inclusive com execuções além do previsto vindas de dado inconsistente: capado em 100).
  - `comecaEmZeroPorCento`.
  - `marcaDoEsperadoAteHoje`: metade do período com intervalo 1 dá 50%.
  - `prescricaoAdicionadaNoMeioContaAsPrevistasAPartirDoDia`; `intervaloAlteradoNoMeioSomaPorTrecho`.
  - `diasSuspensosSaemDoPeriodo`.
  - `periodoDeZeroDiasDaBarraNula` (Review Focus 1); `semPrescricaoDaBarraNula`.
  - `BarraIT.ENG-A09 remarcarAProximaConsultaMudaOPeriodoDaBarra`; `consultaQuePassouSemOutraMarcadaFechaNoValorFinal`; `soAJaRealizadaReiniciaOPeriodo` (falta não); `escopoDeLeitura` (`ENG-A08` para o progresso: paciente de outro acompanhamento 404).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** a função pura e a porta de leitura em `acompanhamentos`; o serviço monta o período a partir da agenda e do início.
- [ ] **Step 4: Commit** `feat: barra de progresso até a próxima consulta`

---

### Task 2: Streak e recorde

**Files:**
- Create: `V12__engajamento.sql` (`recordes_de_streak(paciente_id pk → usuarios on delete cascade, recorde int not null default 0, atualizado_em)`, com RLS)
- Create: `modules/engajamento/services/Streak.java`, `DiaDoPaciente.java`, `StreakService.java`, `OuvinteDeEventosDeStreak.java`; `modules/acompanhamentos/publico/DiasDoPaciente.java` (porta: `List<DiaDoPaciente> dias(UUID contaDoPaciente, LocalDate ate)`)
- Test: `StreakTest`, `StreakIT`

**Interfaces:**
- Produces:
  ```java
  public record DiaDoPaciente(LocalDate dia, boolean executou, boolean perdeuPrazo, boolean temPrescricaoAtivaNaoSuspensa) {}
  public record ResultadoDaStreak(int atual, int recorde) {}
  public final class Streak { public static int calcular(List<DiaDoPaciente> dias); }          // ordem cronológica, um item por dia
  // GET /api/me/streak -> ResultadoDaStreak
  ```
  Dia: aplica primeiro a perda (zera), depois a execução (soma 1); dia sem prescrição ativa não suspensa não muda nada. O recorde é `max(recorde guardado, atual)`, atualizado por `update ... set recorde = greatest(recorde, :atual)` no ouvinte de `EXECUCAO_REGISTRADA`.

- [ ] **Step 1: Escrever os testes:**
  - `StreakTest.ENG-A04 duasExecucoesNoMesmoDiaDeExerciciosDiferentesSobemUmEmVezDeDois`.
  - `ENG-A05 comIntervaloDeDoisDiasODiaDeFolgaNaoZera`.
  - `ENG-A06 prazoQueAcabaSemExecucaoZeraAStreakEORecordeNaoDiminui` (o recorde é testado no `StreakIT`).
  - `perdaEExecucaoNoMesmoDiaZeraAntesDeSomar` (Review Focus 3) e deixa 1.
  - `semPrescricaoAtivaCongela`; `tudoSuspensoCongela`.
  - `diasDeFusosDiferentesComMesmoDiaLocalContamUmaVez` (Review Focus 2).
  - `ENG-A07 mudarOIntervaloNaoZera` (entrada com a mudança de versão não traz perda).
  - `StreakIT`: `recordeNaoDiminuiAoZerar`; `reenvioDaMesmaConclusaoNaoSobeORecordeDuasVezes` (Review Focus 4); `recordeInicialEZero`; `umaStreakPorPacienteParaTodasAsClinicas` (duas clínicas, uma sequência).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `Streak.calcular` e `DiasDoPaciente`** (em `acompanhamentos`, reunindo `dia_local` das execuções e as perdas calculadas pela `LinhaDoTempo` de cada prescrição).
- [ ] **Step 4: Commit** `feat: streak por paciente com recorde guardado`

---

### Task 3: Adesão, dificuldade e lista de execuções

**Files:**
- Create: `modules/engajamento/services/GraficosService.java`, `SemanaDoGrafico.java`, `dtos/GraficosResponse.java`; `modules/acompanhamentos/publico/ExecucoesComFeedback.java`
- Test: `GraficosIT`, `SemanasTest`

**Interfaces:**
- Produces:
  ```java
  // GET /api/acompanhamentos/{id}/graficos?de=&ate=   (profissional do acompanhamento ou quem tem ACOMPANHAMENTOS)
  public record GraficosResponse(
      List<AdesaoSemanal> adesao,                    // semanaInicio, feitas, previstas, percentual (null se previstas = 0)
      AdesaoSemanal totalDoPeriodo,
      List<TracoDeExercicio> dificuldade,            // exercicioId, nome, pontos[(semanaInicio, media|null, quantidade)]
      List<ExecucaoDaLista> execucoes) {}            // data, exercicio, nivel, @Sensivel(OBSERVACAO) observacao, visto
  ```
  Semanas de segunda a domingo no fuso da clínica.

- [ ] **Step 1: Escrever os testes:**
  - `SemanasTest`: virada de ano, semana parcial no começo e no fim do período.
  - `GraficosIT.adesaoPorSemanaEFeitasSobrePrevistas` com números calculados à mão; `totalDoPeriodoSomaAsSemanas`.
  - `dificuldadeMediaPorSemanaPorExercicio` (média de 2 e 4 dá 3,0; exercício sem execução na semana tem ponto nulo, nunca zero).
  - `listaMarcaOsFeedbacksNaoVistos` e muda depois de `POST .../visto`.
  - `ENG-A08 profissionalSoVeOsAcompanhamentosAQueTemAcesso` (Review Focus 5): outro profissional da clínica sem a permissão: 403; profissional de outra clínica: 404; paciente: 403 (os gráficos são do profissional).
  - `IDE-A11 modoSeguroTiraAObservacaoMasMantemONivel` neste DTO.
  - `administradorDoSistemaNaoAcessa` (`R16`).
  - `semExecucoesOsCamposSaoNulosENaoZero` (regra R12).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: gráficos de adesão e dificuldade para o profissional`

---

### Task 4: Eventos e telas

> **Andamento (18/10/2026):** a `SemanaViva` (streak como semana) e a `BarraAteAConsulta` existem desde a demonstração, em `features/engajamento/`. O contrato ganhou os últimos 7 dias em `GET /api/me/streak` (`dias: [{dia, estado: fez|neutro|perdeu|pendente}]`), e `GET /api/acompanhamentos/{id}/graficos` segue o `GraficosDto`. Falta o tempo real (ENG-A03 sem recarregar) e o backend.


**Files:**
- Create: `modules/engajamento/eventos/EventosDeEngajamento.java` (`ENGAJAMENTO_ATUALIZADO` para o paciente, `GRAFICOS_ATUALIZADOS` para o profissional) e `OuvinteDeEngajamento.java` (ouve `PrazoPerdido`, `ProximaConsultaAlterada` e as execuções)
- Create: `features/engajamento/` com `api.ts`, `types.ts`, `grafico.ts` (+ `grafico.test.ts`), `hooks/`, `components/` (`BarraDeProgresso`, `Streak`, `GraficoDeAdesao`, `GraficoDeDificuldade`, `TabelaAlternativa`)
- Modify: `features/acompanhamentos` (barra e streak nas telas do paciente; gráficos na tela do profissional)
- Test: `EventosDeEngajamentoIT`, `grafico.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function escalaLinear(min: number, max: number, alvoMin: number, alvoMax: number): (v: number) => number
  export function caminhoDaLinha(pontos: Array<{ x: number; y: number | null }>): string      // SVG path; quebra a linha nos nulos
  export function larguraDaBarra(percentual: number | null): number                           // 0..100; nulo vira ausência, não zero
  ```
  `BarraDeProgresso` usa `role="progressbar"` com `aria-valuenow`, texto visível "X de Y exercícios" e a marca de hoje; sem dado mostra "Ainda sem dados para esta etapa". Cada gráfico tem uma tabela equivalente (botão "Ver como tabela") para leitor de tela e para quem prefere números.

- [ ] **Step 1: Escrever os testes:**
  - `grafico.test.ts`: `escalaLinear` nas pontas e invertida (eixo y); `caminhoDaLinha` quebra em nulo (dois segmentos, sem ligar pontos separados por um nulo); `larguraDaBarra(null)` não é 0.
  - `EventosDeEngajamentoIT.ENG-A03 registrarExecucaoPublicaEngajamentoAtualizadoParaOPacienteEGraficosAtualizadosParaOProfissional`; `prazoPerdidoAtualizaOPaciente`; `remarcarAConsultaAtualiza`; `nenhumEventoCarregaNumero` (só tipo e ids).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir os componentes** com tokens (cor, raio, espaço), sem biblioteca; reaproveitar `components/ui/BarChart` quando servir ao gráfico de adesão (conferir antes de duplicar). Contraste AA entre os traços de exercícios (cores com padrão de traço diferente além da cor).
- [ ] **Step 4: Tempo real:** a barra e a streak do paciente e os gráficos do profissional recarregam nos eventos. Verificar no navegador com duas contas: executar um exercício e ver a barra e a streak mudarem sem recarregar, e o gráfico do profissional atualizar (ENG-A03). Descrever no commit.
- [ ] **Step 5: Checklist de acessibilidade e mobile; `npm run lint && npm test && npm run build`.**
- [ ] **Step 6: Commit** `feat: telas de barra, streak e gráficos com atualização em tempo real`

---

### Task 5: Fechamento do módulo

**Files:**
- Modify: `.github/modulos-fechados` (`ENG`), `spec/modulos/engajamento.md`, `docs/claude/engajamento.md` (novo), `CLAUDE.md`, store do ArchUnit

- [ ] **Step 1: `node scripts/verificar-criterios.mjs` com `ENG` na lista.** Todos os nove critérios têm teste.
- [ ] **Step 2: Escrever `docs/claude/engajamento.md`:** a tabela "Decisões deste plano", a definição formal da streak por dia, e a regra "nenhum número sem dado".
- [ ] **Step 3: Medir o desempenho (N8):** barra, streak e gráficos de um paciente com 365 dias de histórico e 5 prescrições respondem abaixo de 1 s; registrar o resultado em `docs/claude/qualidade.md`. Se passar de 1 s, cachear o resultado por acompanhamento em Redis com a invalidação nos eventos de execução e de consulta (nova entrada em `Caches`, 5 minutos).
- [ ] **Step 4: Commit** `docs: engajamento fechada e medida`
