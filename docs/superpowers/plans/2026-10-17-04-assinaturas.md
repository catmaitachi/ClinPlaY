# Assinaturas: planos, limites, cupons e gateway simulado

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Construir o módulo `assinaturas` de [`spec/modulos/assinaturas.md`](../../../spec/modulos/assinaturas.md): catálogo de planos mantido pelo administrador, assinatura que torna a clínica operante, cupons ligados a planos e contados, limites aplicados pelo servidor, e a porta do gateway com uma implementação simulada de ponta a ponta.

**Arquitetura:** `assinaturas` implementa `LimiteDoPlano` e publica `OperacaoDaClinicaAlterada`, ambos de `plataforma.publico`; não conhece `clinicas` por tabela. O dinheiro nunca é movido pelo clique: a assinatura só muda quando o aviso do gateway chega, assinado, por um endpoint único e idempotente, o mesmo caminho que um gateway de verdade usaria.

**Stack:** Spring Boot 4.1, JPA, Flyway (V8), Redis (cache de planos), STOMP, React 19.

**Spec:** [`spec/modulos/assinaturas.md`](../../../spec/modulos/assinaturas.md). Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Pré-requisito: [clínicas](2026-10-17-03-clinicas.md) concluída.

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- Plano: nome, descrição, preço mensal e quatro limites (profissionais, pacientes, acompanhamentos, exercícios). Preço zero é permitido; não existe período de teste. `[R:ASS-Q3]` `[R:ASS-Q6]`
- Ciclo mensal com renovação automática; carência de 7 dias; só o responsável contrata, troca e cancela. `[R:ASS-Q2]` `[R:ASS-Q4]` `[R:ASS-Q7]`
- Cancelada: operante até o fim do período já pago. Em atraso: operante com aviso ao responsável. Aguardando pagamento e vencida: não operante.
- O que conta em cada limite: vínculos de profissional ativos (com o responsável), vínculos de paciente ativos, acompanhamentos em aberto (proposto, aguardando pagamento, ativo), exercícios não arquivados. `[R:ASS-Q5]`
- Cupom: percentual ou valor fixo; vigência; limite total; limite por clínica; restrito a planos; desativável; desconto só na primeira cobrança do ciclo novo; nunca abaixo de zero; uso contado na confirmação do pagamento; data e limite vazios querem dizer sem restrição. `[D:P9]` `[R:ASS-Q8]` `[R:ASS-P3]`
- Preço novo vale na renovação seguinte; limite de plano vigente só aumenta; plano com assinatura vigente é retirado do catálogo em vez de excluído. `[R:ASS-Q9]` `[R:ASS-P2]`
- Nunca ligar o gateway simulado onde cobra dinheiro de verdade; toda tela de pagamento mostra o aviso de ambiente de teste enquanto ele estiver ligado. `[D:M1]`

## Decisões deste plano (fora da spec)

| Assunto | Decisão |
|---|---|
| Quando a troca de plano passa a valer | Troca para plano pago só vale quando o aviso "pago" da cobrança da troca chega; até lá a assinatura atual segue. Troca para plano de preço zero vale na hora |
| Cobrança pendente esquecida | Cobrança de assinatura sem pagamento expira em 7 dias, igual à de acompanhamento; a assinatura aguardando pagamento é removida |
| Cupom e corrida pelo último uso | Ao criar a cobrança, os usos reservados (cobranças pendentes com o cupom) contam contra o limite; o uso definitivo é registrado na confirmação |
| Âncora do ciclo | O fim do ciclo `n` é `âncora + n meses`, não `fim anterior + 1 mês`, para não derivar em meses curtos |
| Arredondamento | Percentual em 2 casas, `HALF_UP`; valor cobrado nunca abaixo de zero |

## Review Focus

1. **Aviso repetido, fora de ordem ou tardio.** "Pago" duas vezes; "pago" depois da expiração; "reembolsado" antes de "pago"; "renovação paga" para um ciclo já pago. Nenhum efeito duplicado, e o aviso incoerente fica registrado sem derrubar o webhook (tarefa 2).
2. **Assinatura do aviso inválida ou ausente.** 401 e nenhum efeito, mesmo com o corpo correto (tarefa 2).
3. **Ciclo que começa no dia 31.** 31 de janeiro renova em 28 ou 29 de fevereiro e volta ao 31 em março (tarefa 4).
4. **Corrida pela última vaga do plano** (Review Focus 1 do plano mestre): duas criações simultâneas de exercício na última vaga deixam passar uma (tarefa 5).
5. **Cupom no limite.** Dois pagamentos simultâneos do último uso permitido: o limite não é excedido (tarefa 6).
6. **Plano zerado.** Cupom de 100% e plano de preço zero não passam pela página de pagamento e não deixam cobrança pendente (tarefas 3 e 6).

---

### Task 1: Catálogo de planos

**Files:**
- Create: `V8__assinaturas.sql` (planos, assinaturas, cobranças, avisos do gateway; as tabelas de cupom entram na tarefa 6)
- Create: `modules/assinaturas/models/Plano.java`, `repositories/PlanoRepository.java`, `services/PlanoService.java`, `controllers/PlanoAdminController.java`, `controllers/PlanoController.java`, `dtos/*`
- Test: `PlanoServiceTest`, `PlanoIT`

**Interfaces:**
- Produces:
  ```java
  // planos(id, nome unique, descricao, preco_mensal numeric(12,2) check >= 0,
  //        max_profissionais, max_pacientes, max_acompanhamentos, max_exercicios  (int, check > 0),
  //        no_catalogo default true, criado_em, atualizado_em)  -- RLS ligada
  // GET /api/planos                 (autenticado; só no catálogo; cache PLANOS)
  // /api/admin/planos  GET POST PUT/{id} DELETE/{id}
  // DELETE devolve 200 {"retiradoDoCatalogo":true} quando há assinatura vigente, 204 quando excluiu
  ```
  Códigos: `PLANO_NOME_EM_USO`, `LIMITE_NAO_PODE_DIMINUIR`, `PLANO_FORA_DO_CATALOGO`.

- [ ] **Step 1: Escrever os testes:**
  - `PlanoIT.administradorCriaVeAtualizaEExclui` (ASS-01); `contaQueNaoEAdministradorRecebe403`.
  - `precoZeroEPermitido`; `limiteZeroOuNegativoERecusado`; `nomeDuplicadoIgnorandoCaixaDa409`.
  - `ASS-A10 reduzirLimiteDePlanoComAssinaturaVigenteERecusado` (aumentar passa; mudar só o preço passa).
  - `planoComAssinaturaVigenteERetiradoDoCatalogoEmVezDeExcluido` (ASS-P2) e `planoSemUsoEExcluidoDeVerdade`.
  - `planoRetiradoNaoAceitaContratacaoNova` (409 `PLANO_FORA_DO_CATALOGO`).
  - `escritaDoAdminInvalidaOCacheDePlanos` (PLA-A09 para planos).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever a V8 (planos, assinaturas, cobranças, avisos) e implementar** com `@Cacheable(Caches.PLANOS)` na leitura e invalidação depois do commit.
- [ ] **Step 4: Commit** `feat: catálogo de planos com retirada em vez de exclusão`

---

### Task 2: Porta do gateway, gateway simulado e receptor de avisos

**Files:**
- Create: `modules/assinaturas/publico/gateway/` (`GatewayDePagamento`, `AvisoDoGateway`, `TipoDeAviso`, `CobrancaNoGateway`, `PedidoDeCobranca`, `OuvinteDeAvisos`)
- Create: `modules/assinaturas/gateway/GatewaySimulado.java`, `ReceptorDeAvisos.java`, `AvisoDoGatewayController.java`, `SimuladoController.java`, `GuardaDeAmbiente.java`, `AssinaturaDoAviso.java`
- Create: `modules/assinaturas/models/AvisoRecebido.java` (tabela `avisos_do_gateway`)
- Test: `AssinaturaDoAvisoTest`, `ReceptorDeAvisosIT`, `GuardaDeAmbienteTest`, `SimuladoIT`

**Interfaces:**
- Produces:
  ```java
  public interface GatewayDePagamento {
      CobrancaNoGateway criarCobrancaDeAssinatura(PedidoDeCobranca pedido);       // devolve idExterno e urlDePagamento
      void cancelarAssinaturaRecorrente(String idExterno);
      CobrancaNoGateway criarCobrancaUnica(PedidoDeCobrancaUnica pedido);        // com repasse (usada por pagamentos)
      ContaCriadaNoGateway cadastrarContaDeRecebimento(DadosDaContaDeRecebimento dados);
      void reembolsar(String idCobrancaExterna);
  }
  public enum TipoDeAviso { PAGO, RECUSADO, REEMBOLSADO, RENOVACAO_PAGA, RENOVACAO_FALHOU }
  public record AvisoDoGateway(String eventoId, TipoDeAviso tipo, String referenciaExterna, Instant ocorridoEm) {}
  public interface OuvinteDeAvisos { boolean cuida(String referenciaExterna); void aoReceber(AvisoDoGateway aviso); }
  ```
  Webhook `POST /api/gateway/avisos` (público, protegido por `X-Assinatura` = HMAC-SHA256 do corpo com `clinplay.gateway.segredo`). Simulado: `GET /api/simulado/cobrancas/{idExterno}` (dados para a página: valor, descrição, meios, `ambiente: "TESTE"`), `POST /api/simulado/cobrancas/{idExterno}/aprovar|recusar` (escolhe o meio, monta o aviso, assina e entrega ao MESMO `ReceptorDeAvisos.receber(corpo, assinatura)` que o webhook usa), `POST /api/admin/simulado/renovacoes/{assinaturaId}/forcar-falha` (só administrador). Rotas `/api/simulado/**` só existem com `clinplay.gateway=simulado`. `GET /api/ambiente` (público) devolve `{gateway: "simulado"|"real"}`.

- [ ] **Step 1: Escrever os testes:**
  - `AssinaturaDoAvisoTest`: aceita assinatura correta; recusa corpo alterado, assinatura ausente e assinatura de outro segredo; comparação em tempo constante.
  - `ReceptorDeAvisosIT`: `ASS-A04 mesmoAvisoRecebidoDuasVezesTemEfeitoUmaSo` (a segunda resposta é 200 `{ignorado:true}`, a tabela tem uma linha e o ouvinte foi chamado uma vez); `avisoComAssinaturaInvalidaDa401SemEfeito` (Review Focus 2); `avisoDeReferenciaDesconhecidaERegistradoEIgnorado` (200, sem exceção); `dois avisos concorrentes com o mesmo eventoId processam um` (duas threads).
  - `SimuladoIT.ASS-A03 aprovarNaPaginaDeTesteSoMudaAAssinaturaQuandoOAvisoChega`: antes do `POST aprovar` a assinatura está `AGUARDANDO_PAGAMENTO`; o `POST` entrega o aviso; só então vira `ATIVA` (e um teste que bloqueia o `ReceptorDeAvisos` mostra que, sem o aviso, o estado não muda, ou seja, o clique não escreve o estado).
  - `rotasSimuladasNaoExistemComGatewayReal`.
  - `GuardaDeAmbienteTest.simuladoComDinheiroRealImpedeOInicio`: `clinplay.gateway=simulado` e `clinplay.dinheiro-real=true` lança `IllegalStateException` na subida.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** O receptor insere em `avisos_do_gateway` (PK `evento_id`) antes de processar, na mesma transação do efeito; violação de PK vira "ignorado". Roteia ao primeiro `OuvinteDeAvisos` cuja `cuida(referencia)` for verdadeira (`ass_` para assinaturas, `pag_` para pagamentos). O ouvinte de assinaturas é escrito na tarefa 3.
- [ ] **Step 4: `SecurityConfig`:** liberar `/api/gateway/avisos`, `/api/simulado/**` (condicional) e `/api/ambiente`; todo o resto continua autenticado. Teste `SegurancaDoGatewayIT.rotasLiberadasSaoSoAsPrevistas`.
- [ ] **Step 5: Commit** `feat: porta do gateway de pagamento, gateway simulado e receptor idempotente de avisos`

---

### Task 3: Contratar um plano e tornar a clínica operante

**Files:**
- Create: `modules/assinaturas/models/Assinatura.java`, `CobrancaDeAssinatura.java`, `enums/SituacaoDaAssinatura.java`, `enums/SituacaoDaCobranca.java`; `services/AssinaturaService.java`, `OuvinteDeAvisosDeAssinatura.java`, `controllers/AssinaturaController.java`, `dtos/*`
- Test: `AssinaturaServiceTest`, `ContratacaoIT`

**Interfaces:**
- Consumes: `AcessoAClinica.exigirProfissional(clinicaId, conta, DONO)`, `GatewayDePagamento`, `OuvinteDeAvisos`.
- Produces:
  ```java
  // assinaturas(id, clinica_id, plano_id, situacao, ancora_do_ciclo, ciclo, inicio_do_ciclo, fim_do_ciclo, em_atraso_ate null,
  //             cancelada_em null, id_no_gateway)   índice único parcial: uma assinatura vigente por clínica
  // cobrancas_de_assinatura(id, assinatura_id, plano_id, tipo INICIAL|RENOVACAO|TROCA, ciclo, valor_cheio, desconto, valor_cobrado,
  //                         cupom_id null, situacao PENDENTE|PAGA|RECUSADA|EXPIRADA, id_externo unique, criada_em, paga_em, expira_em)
  //   unique(assinatura_id, tipo, ciclo) para RENOVACAO
  // POST /api/clinicas/{id}/assinatura {planoId, cupom?}  -> 201 {situacao, urlDePagamento?}
  // GET  /api/clinicas/{id}/assinatura                    -> plano, situação, ciclo, uso por limite (tarefa 5)
  // evento de domínio OperacaoDaClinicaAlterada(clinicaId, operante)
  ```
  `SituacaoDaAssinatura { AGUARDANDO_PAGAMENTO, ATIVA, EM_ATRASO, CANCELADA, VENCIDA }`. Operante: `ATIVA`, `EM_ATRASO`, ou `CANCELADA` com `agora < fim_do_ciclo`.

- [ ] **Step 1: Escrever os testes:**
  - `ASS-A02 planoDePrecoZeroTornaAClinicaOperanteSemPassarPelaPaginaDePagamento` (a resposta não tem `urlDePagamento`, nenhuma cobrança pendente, `OperacaoDaClinicaAlterada(true)` publicado).
  - `ASS-A01` (tabela de decisão, um teste por linha): aguardando pagamento não é operante; ativa é; em atraso é; cancelada dentro do período é; cancelada depois do fim não é; vencida não é.
  - `soOResponsavelContrata` (profissional com todas as outras permissões recebe 403).
  - `planoPagoCriaCobrancaPendenteEFicaAguardando` e `avisoPagoAtivaEPublicaOperante` (via `OuvinteDeAvisosDeAssinatura`).
  - `avisoRecusadoMantemAguardando`.
  - `contratarDuasVezesComAssinaturaVigenteDa409`.
  - `cobrancaPendenteExpiraEmSeteDiasERemoveAAssinaturaAguardando` (decisão do plano), com o relógio injetado.
  - `clinicaOperanteFlagChegaAClinicas`: o ouvinte de `clinicas` atualiza `clinicas.operante` e a busca deixa de omitir a clínica.
  - `eventoTempoRealClinicaOperanteAlterada` publicado para a equipe, depois do commit.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** `AssinaturaService.contratar` numa transação: valida plano no catálogo, cria assinatura e cobrança, chama o gateway. Se o preço final é zero, ativa na hora. `OuvinteDeAvisosDeAssinatura` trata `PAGO`, `RECUSADO`, `RENOVACAO_PAGA`, `RENOVACAO_FALHOU` de forma idempotente (transição só a partir do estado esperado).
- [ ] **Step 4: Inverter o padrão provisório** `clinplay.clinica.operante-por-padrao` para `false` e apagar a propriedade; clínicas criadas antes disso ficam não operantes até contratar. Para o desenvolvimento local, um `ApplicationRunner` com `@Profile("dev")` dá plano gratuito às clínicas sem assinatura; nunca roda em produção.
- [ ] **Step 5: Commit** `feat: contratação de plano com ativação pelo aviso do gateway`

---

### Task 4: Ciclo de vida: renovação, atraso, cancelamento e vencimento

**Files:**
- Create: `modules/assinaturas/services/RenovadorDeAssinaturas.java`, `VencedorDeAssinaturas.java`, `CalendarioDoCiclo.java`; `AssinaturaController` ganha `DELETE /api/clinicas/{id}/assinatura` (cancelar)
- Test: `CalendarioDoCicloTest`, `RenovacaoIT`, `VencimentoIT`

**Interfaces:**
- Produces:
  ```java
  public final class CalendarioDoCiclo { public static Instant fimDoCiclo(Instant ancora, int ciclo, ZoneId fuso); }  // ancora.plusMonths(ciclo) no fuso da clínica
  // RenovadorDeAssinaturas.renovarVencidas(Instant agora)   -- job de 15 em 15 minutos
  // VencedorDeAssinaturas.vencerExpiradas(Instant agora)    -- job de hora em hora
  ```
  Eventos de tempo real: `ASSINATURA_EM_ATRASO` (ids: `clinica`) ao responsável; `CLINICA_OPERANTE_ALTERADA` (ids: `clinica`) à equipe.

- [ ] **Step 1: Escrever os testes:**
  - `CalendarioDoCicloTest.cicloNaoDerivaEmMesesCurtos` (Review Focus 3): âncora em 31/01 dá 28/02 (ou 29), 31/03, 30/04, 31/05.
  - `RenovacaoIT.renovacaoPagaEstendeOCicloEMantemAtiva`; `ASS-A05 renovacaoCobraOPrecoCheio` (cupom do ciclo anterior não se repete); `renovacaoUsaOPrecoAtualDoPlano` (ASS-Q9).
  - `ASS-A07 renovacaoQueFalhaDeixaEmAtrasoESeteDiasDepoisSemPagamentoNaoEOperante`, com relógio injetado: no dia 6 ainda operante, no dia 7 vencida.
  - `pagamentoDuranteOAtrasoVoltaAAtiva`.
  - `cancelarMantemOperanteAteOFimDoPeriodoPago` e `cancelarChamaOGatewayParaParaARecorrencia`; `depoisDoFimDoPeriodoCanceladaViraVencida`.
  - `jobsSaoIdempotentes`: rodar o renovador duas vezes cria uma cobrança só (índice `unique(assinatura_id, tipo, ciclo)`); rodar o vencedor duas vezes publica um evento só.
  - `forcarFalhaDeRenovacaoSoComoAdministrador` (403 para os demais).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** Cada transição usa `update ... where situacao = :esperada` e confere o número de linhas afetadas; quem não afeta linha não publica nada. Em `GatewaySimulado` a renovação é aprovada sozinha, salvo marca de falha forçada.
- [ ] **Step 4: Commit** `feat: renovação, atraso, cancelamento e vencimento da assinatura`

---

### Task 5: Limites do plano aplicados pelo servidor

**Files:**
- Create: `modules/assinaturas/services/LimiteDoPlanoServidor.java` (implementa `LimiteDoPlano`), `ConsumoService.java`; `GET /api/clinicas/{id}/assinatura` passa a trazer o uso
- Modify: remover a implementação provisória de `LimiteDoPlano` (e seu teste de exclusividade passa a afirmar a implementação real)
- Test: `LimiteDoPlanoIT`, `ConsumoIT`

**Interfaces:**
- Consumes: `ContadorDeUso` (beans de `clinicas`; `exercicios` e `acompanhamentos` somam os deles quando existirem), `TravaDaClinica`.
- Produces: `LimiteDoPlano.exigirVaga(clinicaId, tipo)`: se `contar(clinicaId) >= limite do plano ativo`, lança 409 `LIMITE_DO_PLANO_ATINGIDO` com `campos[tipo] = "usado de limite"` e publica `LIMITE_ATINGIDO` (ids: `clinica`); sem plano vigente, 403 `CLINICA_NAO_OPERANTE`. `ConsumoDaClinica(tipo, usado, limite)` por tipo, para a tela. Regra de uso: quem chama `exigirVaga` já está dentro de `TravaDaClinica.comTrava`.

- [ ] **Step 1: Escrever os testes:**
  - `LimiteDoPlanoIT.ASS-A08 criarOQueEstouraOLimiteERecusadoPeloServidor`, usando o contador real de profissionais e pacientes de `clinicas` (os de exercícios e acompanhamentos ganham o mesmo teste nos seus módulos, citando `ASS-A08`).
  - `ultimaVagaComDuasCriacoesSimultaneasDeixaPassarUma` (Review Focus 4), com `TravaDaClinica`.
  - `inativoNaoConta` e `arquivadoNaoConta` (via contadores dublê por tipo).
  - `semAssinaturaVigenteRecusa`.
  - `limiteAtingidoPublicaEventoParaOResponsavel`.
  - `ConsumoIT.responsavelVeOPlanoEOUsoDeCadaLimite` (ASS-P1) e `profissionalSemSerResponsavelNaoVeOPlano`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** e apagar a provisória; rodar `soUmaImplementacaoDeLimiteDoPlano`.
- [ ] **Step 4: Commit** `feat: limites do plano aplicados pelo servidor`

---

### Task 6: Cupons ligados a planos, aplicados e contados

**Files:**
- Create: `V8_1__cupons_ligados_a_planos.sql` (versão 8.1, aplicada depois da V8), `modules/assinaturas/models/UsoDeCupom.java`, `services/CupomService.java`, `services/ValidadorDeCupom.java`
- Modify: `Cupom` (entidade reescrita com um campo por linha, `planos` como `Set<Plano>`), `CupomRequest`, `CupomResponse`, `CupomAdminController`, `CupomAdminService`
- Test: `ValidadorDeCupomTest`, `CupomIT`, `CupomRequestTest` (existente, mantido)

**Interfaces:**
- Produces:
  ```java
  // cupom_planos renomeada para cupom_planos_legado (nomes soltos, mantida só para consulta); nova cupom_planos(cupom_id, plano_id)
  // usos_de_cupom(id, cupom_id, clinica_id → clinicas, cobranca_id unique, em)
  public record Cotacao(BigDecimal valorCheio, BigDecimal desconto, BigDecimal valorCobrado, UUID cupomId) {}
  // ValidadorDeCupom.validar(String codigo, UUID planoId, UUID clinicaId, Instant agora, int reservas) -> Cupom | ApiException
  // POST /api/clinicas/{id}/assinatura/cotacao {planoId, cupom?} -> Cotacao
  ```
  Códigos de recusa, um por caso: `CUPOM_NAO_ENCONTRADO`, `CUPOM_DESATIVADO`, `CUPOM_FORA_DA_VIGENCIA`, `CUPOM_ESGOTADO`, `CUPOM_ESGOTADO_PARA_A_CLINICA`, `CUPOM_NAO_VALE_PARA_O_PLANO`.

- [ ] **Step 1: Escrever os testes:**
  - `ValidadorDeCupomTest.ASS-A06` com um teste por código de recusa; `dataVaziaELimiteVazioSemRestricao`; `planosVaziosValemParaTodos`.
  - `desconto`: percentual 33,33% sobre 99,90 arredonda `HALF_UP`; valor fixo maior que o preço dá `valorCobrado = 0`; nunca negativo.
  - `CupomIT.ASS-A05 cupomValidoCobraComDescontoESomaUmUsoQuandoOPagamentoEConfirmado`: o uso não existe antes do aviso `PAGO` e existe depois; a renovação seguinte cobra cheio.
  - `cupomDeCemPorCentoEquivaleAPlanoGratisSemPaginaDePagamento` (Review Focus 6).
  - `doisPagamentosDoUltimoUsoNaoExcedemOLimite` (Review Focus 5): com limite total 1 e duas cobranças, a segunda criação é recusada por reserva.
  - `usoDeCupomNaoDuplicaComAvisoRepetido`.
  - `migracaoMantemCupomEMoveNomesDePlanoParaLegado`: cupom existente continua listável; sem planos vinculados vale para todos até o administrador ligá-los (registrado em `docs/claude`).
  - `CupomRequestTest` continua verde sem edição.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever a migration e reescrever a entidade** (`@Check` mantido; um campo e uma anotação por linha). Mover `ProtegerCupons` para a regra de prefixo já existente se ainda for útil; senão apagar com teste de segurança de `/api/admin/cupons` mantido.
- [ ] **Step 4: Implementar a cotação, a reserva e o registro do uso** dentro do ouvinte do aviso `PAGO`.
- [ ] **Step 5: Commit** `feat: cupom ligado a planos, com reserva e uso contado na confirmação`

---

### Task 7: Trocar de plano

**Files:**
- Modify: `AssinaturaService` (`trocar`), `AssinaturaController` (`PUT /api/clinicas/{id}/assinatura`), `OuvinteDeAvisosDeAssinatura`
- Test: `TrocaDePlanoIT`

**Interfaces:**
- Produces: `PUT /api/clinicas/{id}/assinatura {planoId, cupom?}`. Recusa `409 PLANO_MENOR_QUE_USO` com `campos` listando o excesso (`"exercicios": "excede em 3"`). Para plano pago: cria cobrança do tipo `TROCA` e só aplica ao receber `PAGO`; ao aplicar, abre ciclo novo (âncora nova, preço cheio do plano novo, cupom só nesta cobrança). Para plano de preço zero: aplica na hora.

- [ ] **Step 1: Escrever os testes:**
  - `ASS-A09 trocarParaPlanoMenorQueOUsoERecusadoEARespostaListaOQueExcede` (com dois limites excedidos, os dois aparecem).
  - `trocarParaPlanoMaiorAbreCicloNovoSemCreditoDoAnterior`.
  - `trocaPagaSoValeComOAvisoPago` e `trocaRecusadaMantemOPlanoAtual`.
  - `trocaParaPlanoGratisValeNaHora`.
  - `soOResponsavelTroca`; `trocarParaOMesmoPlanoDa409`; `trocarParaPlanoForaDoCatalogoDa409`.
  - `limitesNovosValemNaRequisicaoSeguinteAConfirmacao` (o `exigirVaga` já enxerga o plano novo).
  - `trocaComCupomUsaAsRegrasDaTarefa6`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Commit** `feat: troca de plano com checagem de uso e ciclo novo`

---

### Task 8: Telas da clínica e página de pagamento de teste

**Files:**
- Create: `features/assinaturas/` com `api.ts`, `types.ts`, `moeda.ts` (+ `moeda.test.ts`), `consumo.ts` (+ `consumo.test.ts`), `rotulos.ts` (+ `rotulos.test.ts`), `hooks/`, `components/` (`CartaoDePlano`, `BarraDeConsumo`, `AvisoDeAmbienteDeTeste`, `CampoDeCupom`), `pages/PlanoDaClinicaPage`, `pages/EscolherPlanoPage`, `pages/PagamentoDeTestePage`
- Modify: `routes/index.tsx` (a página de teste fica FORA do `AuthShell`, porque o `idExterno` é a credencial dela e ela não lê sessão; as demais, dentro), `features/clinicas` (aviso de clínica não operante passa a apontar para `EscolherPlanoPage`)
- Test: `moeda.test.ts`, `consumo.test.ts`, `rotulos.test.ts`

**Interfaces:**
- Consumes: `useEventos('CLINICA_OPERANTE_ALTERADA' | 'ASSINATURA_EM_ATRASO' | 'LIMITE_ATINGIDO', ...)`.
- Produces:
  ```ts
  export function formatarMoeda(valor: string | number): string                    // pt-BR, BRL, via Intl
  export function resumoDoConsumo(usado: number, limite: number): { percentual: number; atingido: boolean }
  export function rotuloDaSituacao(s: SituacaoDaAssinatura): { texto: string; tom: 'ok'|'aviso'|'bloqueado' }
  export function deveMostrarAvisoDeTeste(ambiente: { gateway: 'simulado' | 'real' } | null): boolean   // desconhecido conta como simulado: na dúvida, avisa
  ```
  `AvisoDeAmbienteDeTeste` aparece em toda tela de pagamento enquanto `GET /api/ambiente` disser `simulado`.

- [ ] **Step 1: Escrever os testes puros:** `formatarMoeda("0")` e `("1234.5")` no padrão `R$ 1.234,50` (espaço não separável conforme `Intl`); `resumoDoConsumo(10, 10)` atingido; `(0, 0)` não divide por zero; limite maior que o uso dá percentual proporcional; rótulos de cada situação sem travessão; `ASS-A12 deveMostrarAvisoDeTeste` é verdadeiro para `simulado` e para ambiente desconhecido, e falso só para `real`; e um teste de código-fonte confere que `PagamentoDeTestePage`, `EscolherPlanoPage` e `PlanoDaClinicaPage` renderizam `AvisoDeAmbienteDeTeste`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir as telas**, mobile primeiro, tokens apenas: plano atual, situação com `rotuloDaSituacao`, barras de consumo, trocar, cancelar (com confirmação), campo de cupom com cotação antes de confirmar, e a página de teste com meios Pix e cartão como rótulos.
- [ ] **Step 4: Tempo real:** a tela de plano recarrega em `CLINICA_OPERANTE_ALTERADA`; depois do "aprovar" na página de teste, ela mostra "aguardando a confirmação do gateway" e, ao receber o evento, leva de volta à clínica. Verificar no navegador de ponta a ponta com duas abas e descrever no commit: contratar plano pago, aprovar na página de teste, ver a clínica virar operante sem recarregar (ASS-A11).
- [ ] **Step 5: Checklist de acessibilidade e mobile;** `npm run lint && npm test && npm run build`; conferir o tamanho do pacote de entrada.
- [ ] **Step 6: Commit** `feat: telas de plano e consumo e página de pagamento de teste`

---

### Task 9: Fechamento do módulo

**Files:**
- Modify: `.github/modulos-fechados` (`ASS`), `spec/modulos/assinaturas.md` ("Situação no código"), `docs/claude/assinaturas.md` (novo), `CLAUDE.md`, store do ArchUnit

- [ ] **Step 1: `node scripts/verificar-criterios.mjs` com `ASS` na lista.** Todos os 12 critérios têm teste: A01 a A07 e A09 a A10 no backend; A08 também nos módulos de exercícios e acompanhamentos quando chegarem; A11 por evento e verificação manual; `ASS-A12` por `deveMostrarAvisoDeTeste`, pelo teste de código-fonte das telas de pagamento e pelo teste do endpoint `/api/ambiente`.
- [ ] **Step 2: Escrever `docs/claude/assinaturas.md`:** fluxo do aviso, a regra "o clique não escreve estado", variáveis (`clinplay.gateway`, `clinplay.gateway.segredo`, `clinplay.dinheiro-real`), as decisões do plano.
- [ ] **Step 3: Atualizar `docker/.env.example`** com as variáveis novas e documentar que `GATEWAY_SEGREDO` é gerado por ambiente.
- [ ] **Step 4: Zerar as violações de fronteira** de `assinaturas` e `coupons`.
- [ ] **Step 5: Commit** `docs: assinaturas fechada e critérios exigidos pelo CI`
