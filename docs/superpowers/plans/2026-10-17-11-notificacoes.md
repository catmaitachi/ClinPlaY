# Notificações: o lembrete push diário

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Construir o módulo `notificacoes` de [`spec/modulos/notificacoes.md`](../../../spec/modulos/notificacoes.md): o paciente que optou recebe no máximo um lembrete push por dia, no horário que escolheu, só quando existe exercício liberado e não feito, com preferências gerais e por clínica.

**Arquitetura:** Um agendador idempotente pergunta a `acompanhamentos` o que está liberado e não feito para cada paciente que optou, decide se envia, e entrega por uma porta `EnviadorDePush` (implementação Web Push com VAPID; dublê nos testes). O envio usa `tag` e `Topic` fixos para o lembrete de hoje substituir o de ontem em vez de empilhar.

**Stack:** Spring Boot 4.1, Flyway (V14), `nl.martijndwars:web-push`, Service Worker, React 19.

**Spec:** [`spec/modulos/notificacoes.md`](../../../spec/modulos/notificacoes.md). Contrato comum: [plano mestre](2026-10-17-00-plano-mestre.md). Pré-requisito: [acompanhamentos](2026-10-17-08-acompanhamentos.md).

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais, da spec:

- No máximo um lembrete por dia, no horário escolhido (padrão 9h, no fuso do aparelho), para todas as clínicas e exercícios; só sai se houver ao menos um exercício liberado e ainda não feito; substitui o do dia anterior não aberto. `[R:NOT-Q2]` `[R:NOT-Q3]` `[R:NOT-Q7]`
- Preferência geral (lembretes ligados ou não, horário) e específica por clínica (lembretes daquela clínica ligados ou não). Padrão desligado. Geral desligado cala tudo; ligado, a opção da clínica decide se os exercícios dela entram na conta. `[D:V13]` `[R:NOT-P1]` `[R:NOT-P2]`
- Canal: push do navegador; a permissão é pedida só quando o paciente liga os lembretes; cada aparelho em que ligou recebe; no iPhone só funciona com o site adicionado à tela de início, e a tela de preferências explica como; sem e-mail. `[D:S1]` `[R:NOT-Q1]` `[R:NOT-Q5]`
- O texto não diz o nome da clínica, do exercício nem do profissional; diz só que há exercícios para hoje e, quando algum prazo acaba hoje, que a streak está em jogo, na mesma notificação. `[R:NOT-P3]`
- O profissional não recebe push. Avisos financeiros e novidades ficam fora do MVP. `[R:NOT-Q4]` `[R:NOT-Q6]`
- Exercício cujo intervalo não passou e exercício de acompanhamento suspenso não geram lembrete. `[D:ACO-Q1]`

## Decisões deste plano (fora da spec)

| Assunto | Decisão |
|---|---|
| Tolerância de atraso | O lembrete sai até 3 horas depois do horário escolhido, se o servidor estava parado; passado disso, o dia é pulado |
| Como o "mesmo dia" é decidido | Pelo fuso do aparelho guardado junto com o horário; o envio do dia fica marcado em `ultimo_envio_em` (data local) |
| Texto sem streak | "Você tem exercícios para fazer hoje." |
| Texto com streak em jogo | "Você tem exercícios para fazer hoje. Sua sequência está em jogo." |
| Aparelho que some | Inscrição que o serviço de push devolve como 404 ou 410 é apagada |

## Review Focus

1. **Servidor parado no horário do lembrete.** Voltando dentro da tolerância, envia uma vez; fora dela, não envia; duas instâncias não enviam duas (tarefa 3).
2. **Mudança de fuso do aparelho.** O paciente viaja: o horário local escolhido vale no fuso novo assim que o navegador atualizar a preferência; sem atualizar, vale o último (tarefa 1).
3. **Várias inscrições do mesmo paciente.** Todas recebem, mas conta como um lembrete só para o limite diário (tarefa 3).
4. **Texto que vaza identidade.** Nenhum campo do `payload` nem da `url` de clique contém nome de clínica, exercício ou profissional (tarefa 3).
5. **Permissão negada no navegador.** Ligar os lembretes sem permissão desfaz a opção na tela e não grava inscrição (tarefa 4).

---

### Task 1: Preferências e inscrições

**Files:**
- Create: `V14__notificacoes.sql`
- Create: `modules/notificacoes/models/PreferenciaDeNotificacao.java`, `InscricaoDePush.java`; `repositories/*`; `services/PreferenciasService.java`, `InscricoesService.java`; `controllers/PreferenciasController.java`, `InscricoesController.java`; `dtos/*`
- Test: `PreferenciasIT`, `InscricoesIT`

**Interfaces:**
- Produces:
  ```java
  // preferencias_de_notificacao(id, conta_id → usuarios on delete cascade, clinica_id → clinicas on delete cascade null,
  //                             lembretes_ligados default false, horario time null, fuso text null, ultimo_envio_em date null)
  //   unique(conta_id, coalesce(clinica_id, '00000000-0000-0000-0000-000000000000'))  -- uma geral e uma por clínica; horário e fuso só na geral
  // inscricoes_push(id, conta_id → usuarios on delete cascade, aparelho text, endpoint text unique, p256dh, auth, criada_em)
  // GET/PUT /api/me/notificacoes                                   -> {ligados, horario, fuso, clinicas:[{clinicaId, ligados}]}
  // POST /api/me/notificacoes/inscricoes {endpoint, p256dh, auth, aparelho}   DELETE /api/me/notificacoes/inscricoes/{id}
  // GET  /api/notificacoes/chave-publica                           -> {vapidPublica}
  ```
  Só PACIENTE acessa; o profissional recebe 403.

- [ ] **Step 1: Escrever os testes:**
  - `padraoEDesligado` (`NOT-A01`: conta sem linha não tem lembrete) e `soPacienteConfigura` (profissional: 403).
  - `horarioPadraoENoveHoras` quando liga sem informar.
  - `preferenciaDaClinicaSoParaClinicaComVinculoDoPaciente`.
  - `horarioEFusoSoNaGeral`; `fusoInvalidoERecusado` (`ZoneId`); `horarioForaDe00a23h59Da400`.
  - `mudarOFusoAtualizaOQueVale` (Review Focus 2).
  - `inscreverDuasVezesOMesmoEndpointNaoDuplica`; `endpointDeOutraContaNaoPodeSerRoubado` (409); `desinscreverSoAPropria`.
  - `contaExcluidaApagaPreferenciasEInscricoes` (cascata, `A13`).
  - `RLS` das duas tabelas (reforço de PLA-A01).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: preferências de lembrete e inscrições de push`

---

### Task 2: Quem tem exercício para hoje

**Files:**
- Create: `modules/acompanhamentos/publico/ExerciciosDoPaciente.java`, `ExercicioPendente.java`; implementação em `acompanhamentos/services/ExerciciosDoPacienteImpl.java`
- Create: `modules/notificacoes/services/SelecaoDoLembrete.java`, `ResultadoDaSelecao.java`
- Test: `ExerciciosDoPacienteIT`, `SelecaoDoLembreteTest`

**Interfaces:**
- Produces:
  ```java
  public record ExercicioPendente(UUID clinicaId, UUID prescricaoId, boolean prazoVenceHoje) {}
  public interface ExerciciosDoPaciente { List<ExercicioPendente> liberadosENaoFeitos(UUID contaDoPaciente, Instant agora); }   // usa LinhaDoTempo por prescrição, no fuso de cada clínica; ignora suspensos e bloqueados
  public record ResultadoDaSelecao(boolean enviar, boolean streakEmJogo) {}
  public final class SelecaoDoLembrete { public static ResultadoDaSelecao decidir(boolean geralLigado, Set<UUID> clinicasLigadas, List<ExercicioPendente> pendentes); }
  ```

- [ ] **Step 1: Escrever os testes:**
  - `SelecaoDoLembreteTest.NOT-A01 quemNaoOptouNaoRecebe` (geral desligado: nunca, mesmo com pendentes).
  - `NOT-A03 semExercicioLiberadoENaoFeitoNaoSai`.
  - `NOT-A02 exerciciosEmTresClinicasGeramUmLembreteSo` (o resultado é um só).
  - `NOT-A04 desligarUmaClinicaTiraOsExerciciosDelaESeSoElaTinhaNaoSai`.
  - `streakEmJogoQuandoAlgumPrazoVenceHoje`; `streakEmJogoSoContaPendentesDeClinicasLigadas`.
  - `ExerciciosDoPacienteIT.NOT-A05 exercicioComIntervaloAindaNaoPassadoNaoEhPendente`; `NOT-A06 exercicioDeAcompanhamentoSuspensoNaoEhPendente`; `jaFeitoHojeNaoEhPendente`; `cadaClinicaNoSeuFuso`.
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Commit** `feat: seleção de quem tem exercício para hoje`

---

### Task 3: Agendador e envio

**Files:**
- Modify: `pom.xml` (`nl.martijndwars:web-push`)
- Create: `modules/notificacoes/services/AgendadorDeLembretes.java`, `EnviadorDePush.java`, `EnviadorWebPush.java`, `TextoDoLembrete.java`
- Modify: `application.properties`, `docker/.env.example` (`VAPID_PUBLICA`, `VAPID_PRIVADA`, `VAPID_ASSUNTO`)
- Test: `TextoDoLembreteTest`, `AgendadorDeLembretesIT`

**Interfaces:**
- Produces:
  ```java
  public interface EnviadorDePush { ResultadoDoEnvio enviar(InscricaoDePush destino, CargaDoLembrete carga); }   // ENTREGUE | INSCRICAO_EXPIRADA | FALHOU
  public record CargaDoLembrete(String titulo, String corpo, String tag /* "lembrete-do-dia" */, String url /* "/" */) {}
  public final class TextoDoLembrete { public static CargaDoLembrete de(boolean streakEmJogo); }
  // AgendadorDeLembretes.executar(Instant agora)   -- a cada 5 minutos
  ```
  Por conta com geral ligado: calcula a hora local no `fuso` da preferência; elegível se `horario <= hora local < horario + 3h` e `ultimo_envio_em < data local`; decide com `SelecaoDoLembrete`; se enviar, marca `ultimo_envio_em` com `update ... where ultimo_envio_em is distinct from :hoje` e só então envia a todas as inscrições; `Topic` e `tag` fixos substituem o lembrete anterior.

- [ ] **Step 1: Escrever os testes:**
  - `TextoDoLembreteTest.NOT-A08 oTextoNaoTemNomeDeClinicaExercicioNemProfissional`: dois textos exatos da tabela de decisões, nenhum travessão, nenhum campo extra na carga; a `url` é `/`.
  - `AgendadorDeLembretesIT.NOT-A07 oLembreteDeHojeSubstituiODeOntem`: a carga leva a mesma `tag` e o `Topic` fixo nos dois dias, e `ultimo_envio_em` avança uma vez por dia.
  - `enviaSoNoHorarioEscolhidoNoFusoDoAparelho` (09:00 em `America/Manaus` versus 09:00 em `America/Sao_Paulo`).
  - `servidorParadoVoltaDentroDaToleranciaEnviaUmaVezEForaDelaNao` (Review Focus 1); `duasInstanciasEnviamUmLembrete`.
  - `variasInscricoesTodasRecebemMasContaComoUm` (Review Focus 3).
  - `inscricaoExpiradaEApagada` (404 e 410 do serviço de push); `falhaTemporariaNaoMarcaOEnvio` (volta a tentar na passada seguinte, dentro da tolerância).
  - `pacienteDesativadoOuComContaDesabilitadaNaoRecebe`; `profissionalNuncaRecebe`.
  - `semInscricaoNaoEnvia` e não marca o dia.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** O `EnviadorWebPush` assina com VAPID (chaves por ambiente, nunca versionadas). Em teste, `EnviadorDePush` é um dublê que registra as cargas.
- [ ] **Step 4: Commit** `feat: agendador diário de lembretes com substituição e limpeza de inscrições`

---

### Task 4: Service worker e tela de preferências

**Files:**
- Create: `services/frontend/public/sw.js` (somente `push` e `notificationclick`, sem cache), `features/notificacoes/` com `api.ts`, `types.ts`, `push.ts` (+ `push.test.ts`), `horario.ts` (+ `horario.test.ts`), `hooks/useLembretes.ts`, `components/SecaoDeLembretes/SecaoDeLembretes.tsx`, `components/InstrucaoParaIphone.tsx`
- Modify: `features/profile/pages/PerfilPage` (nova seção para paciente)
- Test: `push.test.ts`, `horario.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function urlBase64ParaUint8Array(base64: string): Uint8Array                 // chave VAPID para subscribe()
  export function estadoDoSuporte(env: { temServiceWorker: boolean; temPushManager: boolean; temNotification: boolean; ehIos: boolean; instalado: boolean }): 'ok' | 'iphone-sem-instalar' | 'sem-suporte'
  export function horarioLocalParaServidor(hhmm: string): string                       // normaliza "9:5" -> "09:05", recusa fora de 00:00-23:59
  export function fusoDoAparelho(): string                                             // Intl.DateTimeFormat().resolvedOptions().timeZone
  ```
  A permissão é pedida SÓ no clique de "Ligar lembretes" (`Notification.requestPermission()`); se negada, a chave volta a desligada, nenhuma inscrição é enviada e a tela explica como liberar no navegador (Review Focus 5).

- [ ] **Step 1: Escrever os testes:** `urlBase64ParaUint8Array` com vetor conhecido; `estadoDoSuporte` para cada combinação (iPhone sem instalar mostra a instrução); `horarioLocalParaServidor` nas pontas (`00:00`, `23:59`, `24:00` recusado).
- [ ] **Step 2: Rodar e ver falhar; implementar; passar.**
- [ ] **Step 3: Construir a seção:** chave geral, campo de horário (padrão 09:00), lista de clínicas com chave por clínica, lista dos aparelhos inscritos com "Remover", instrução para iPhone (adicionar à tela de início), mensagem de permissão negada. `NOT-A09`: abrir o site e navegar pelas telas nunca dispara o pedido de permissão; teste em navegador com `Notification.permission` observado e descrito no commit.
- [ ] **Step 4: Service worker:** `push` mostra a notificação com `tag` recebida e `renotify: false`; `notificationclick` foca a janela existente ou abre `/`. Registrar o worker só depois do clique de ligar.
- [ ] **Step 5: Verificar no navegador de ponta a ponta:** ligar, receber um lembrete forçado por uma rota de desenvolvimento protegida por perfil `dev`, abrir, e conferir a substituição no dia seguinte (com o relógio de teste). Descrever no commit.
- [ ] **Step 6: Checklist de acessibilidade e mobile; `npm run lint && npm test && npm run build`.**
- [ ] **Step 7: Commit** `feat: lembretes push no perfil do paciente com permissão sob demanda`

---

### Task 5: Fechamento do módulo

**Files:**
- Modify: `.github/modulos-fechados` (`NOT`), `spec/modulos/notificacoes.md`, `docs/claude/notificacoes.md` (novo), `CLAUDE.md`, `docker/.env.example`, store do ArchUnit

- [ ] **Step 1: `node scripts/verificar-criterios.mjs` com `NOT` na lista.** Os nove critérios têm teste; `NOT-A09` tem o teste de `estadoDoSuporte` mais a verificação descrita no commit.
- [ ] **Step 2: Escrever `docs/claude/notificacoes.md`:** como gerar as chaves VAPID, a tolerância de 3 horas, a regra de substituição, o que o iPhone exige, e a decisão de texto sem identidade.
- [ ] **Step 3: Documentar o caminho do app:** o `EnviadorDePush` é a porta; o app usará outra implementação (FCM ou APNs) sem mudar seleção, preferências ou agendador `[D:S1]`.
- [ ] **Step 4: Commit** `docs: notificações fechada e caminho para o app`
