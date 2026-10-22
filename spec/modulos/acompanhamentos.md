# Módulo: acompanhamentos

Estado: funcional fechado em 10/10/2026. Depende de: `exercicios`, `agenda`.

## Objetivo

Ligar um paciente a um profissional dentro de uma clínica e conduzir o que
acontece entre uma consulta e outra: o que foi prescrito, quando pode ser
executado, o que o paciente fez e como ele se sentiu.

## Atores

Profissional, profissional com permissão de acompanhamentos, paciente.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| ACO-01 | Dentro de uma clínica, o paciente é vinculado a um profissional, e isso dá início a um acompanhamento | `[T]` |
| ACO-18 | O profissional cria o acompanhamento já com os exercícios, para um paciente da clínica ou para alguém sem conta, informando nome e contato; o paciente não precisa aceitar o acompanhamento | `[D:ACO-L1]` |
| ACO-02 | O acompanhamento tem vários exercícios | `[T]` |
| ACO-03 | Cada exercício pode ser personalizado para aquela ocasião, com objetivo e configuração próprios | `[T]` `[V:RF13]` |
| ACO-04 | O profissional propõe o intervalo de cada exercício: o tempo até a próxima vez em que ele tem de ser feito, por exemplo 1 dia | `[T]` `[D:ACO-Q1]` |
| ACO-05 | O paciente executa o exercício nos intervalos propostos | `[T]` |
| ACO-06 | O intervalo é obrigatório: depois de uma execução, o exercício fica bloqueado até o intervalo passar | `[T]` `[D:ACO-Q1]` |
| ACO-07 | Depois de executar, o paciente registra o feedback: nível de dificuldade, de 0 a 5, e observação | `[T]` `[D:V9]` |
| ACO-08 | O profissional monitora os feedbacks | `[T]` |
| ACO-09 | O acompanhamento mostra a próxima consulta vinculada a ele na agenda | `[T]` `[D:AGE-L2]` |
| ACO-10 | O profissional pode registrar um preço; havendo preço, o acompanhamento só começa depois do pagamento | `[T]` `[D:V11]` |
| ACO-11 | O paciente vê, em cada clínica, os acompanhamentos dele: exercícios e profissional responsável | `[V:RF08]` `[D:ENG-L1]` |
| ACO-12 | O paciente vê as instruções, o vídeo e o histórico de execuções de cada exercício | `[V:RF09]` |
| ACO-13 | O profissional cria, vê, atualiza e finaliza acompanhamentos | `[V:RF13]` |
| ACO-14 | O profissional com permissão gerencia acompanhamentos de outros profissionais da clínica, e isso entra no histórico | `[V:RF13]` `[D:V6]` |
| ACO-15 | A quantidade de acompanhamentos respeita o limite do plano | `[T]` |
| ACO-16 | Com o modo seguro ligado, o profissional não vê os dados sensíveis do paciente | `[D:V5]` |
| ACO-17 | Uma execução é feita em séries, com um descanso entre uma série e a seguinte | `[D:ACO-Q2]` |

## Regras

### Dois tempos, dois lugares

`[D:ACO-Q1]` `[D:ACO-Q2]`

| Tempo | Onde acontece | Quem cuida |
|---|---|---|
| Descanso | DENTRO de uma execução, entre uma série e a seguinte | O minijogo, enquanto o paciente executa |
| Intervalo | ENTRE uma execução e a próxima, por exemplo 1 dia | O servidor, que bloqueia e libera o exercício |

Os dois fazem parte da configuração de tempos da prescrição. O profissional
parte dos valores recomendados no exercício e ajusta para aquele paciente.

### Criar o acompanhamento

`[D:ACO-L1]` Decisão do Lucas em 22/10/2026: a demora do paciente para criar a
conta não pode travar o trabalho do profissional. Por isso o paciente não aprova
mais o acompanhamento.

- O profissional cria o acompanhamento numa vez só: o paciente, o nome, o preço
  (se houver) e os exercícios, com os tempos de cada um.
- O paciente é um paciente da clínica (com ou sem conta) ou alguém novo,
  informado por nome e contato (telefone, e-mail ou os dois). Alguém novo vira
  paciente da clínica sem conta (ver [clinicas](clinicas.md)).
- Para um paciente **com conta**, o acompanhamento vale na hora: começa ativo ou,
  com preço, aguardando pagamento.
- Para um paciente **sem conta**, o acompanhamento espera o paciente, e o sistema
  envia o convite para o contato dele (se já houver um convite pendente, ele é
  aproveitado). Quando o convite é aceito, o acompanhamento segue a mesma regra
  de quem tem conta. Se o convite expira, o acompanhamento continua esperando, e
  o profissional reenvia o convite.
- Enquanto espera o paciente ou o pagamento, o profissional continua podendo
  ajustar, adicionar e tirar exercícios. Nenhum exercício libera antes de o
  acompanhamento ficar ativo.

### Ciclo de vida do acompanhamento

`[D:ACO-L1]` `[R:ACO-P3]`

| Situação | Como chega nela | O que o paciente pode fazer |
|---|---|---|
| Aguardando o paciente | Foi criado para um paciente sem conta | Aceitar o convite da clínica |
| Aguardando pagamento | Foi criado com preço para um paciente com conta, ou o convite foi aceito e há preço | Pagar |
| Ativo | Foi criado sem preço para um paciente com conta, o convite foi aceito e não há preço, ou o pagamento foi confirmado | Executar e dar feedback |
| Finalizado | O profissional finalizou, o paciente saiu da clínica, ou houve reembolso | Só consultar o histórico |
| Cancelado | O profissional desistiu antes de começar, ou o pagamento não foi feito em 7 dias | Nada |

As situações **proposto** e **recusado**, do ciclo antigo com aceite, ficam só no
histórico: os acompanhamentos propostos que existiam viraram ativos (sem preço)
ou aguardando pagamento (com preço).

Um acompanhamento ativo fica **suspenso** enquanto o vínculo do paciente com a
clínica está desativado ou enquanto a clínica está desativada pelo
administrador. Suspenso, nada libera, nada conta como perdido e a streak não
anda. `[R:CLI-Q6]` `[R:ADM-Q3]`

### Como o intervalo funciona

`[R:ACO-Q11]` `[R:ACO-Q12]` `[R:ACO-Q13]`

O intervalo é um número inteiro de dias, de 1 a 30. Os dias viram à meia-noite
no fuso horário da clínica.

1. **Primeira vez.** O exercício está liberado no dia em que o acompanhamento
   fica ativo, ou no dia em que a prescrição é adicionada.
2. **Bloqueio.** Depois de executar no dia D com intervalo N, o exercício fica
   bloqueado e é liberado à meia-noite do dia D + N. Com intervalo de 1 dia,
   quem executa na segunda a qualquer hora tem o exercício liberado na terça à
   meia-noite.
3. **Prazo.** Liberado, o exercício tem N dias para ser feito. Com intervalo de
   2 dias e liberação na quarta, fazer na quarta ou na quinta está em dia.
4. **Perda.** Se o prazo acaba sem execução, aquela vez conta como perdida, e
   começa outro prazo de N dias. O exercício NÃO volta a ficar bloqueado por
   causa de uma perda: ele continua disponível.
5. **Sem compensação.** Uma vez perdida não é recuperada depois. `[R:ACO-Q9]`

O servidor decide se o exercício está bloqueado e marca a hora da execução. O
cliente só exibe, e mostra quanto falta para a liberação. `[R:ACO-P1]`
`[R:ACO-P2]`

### Execução e feedback

`[R:ACO-Q6]` `[R:ACO-Q14]`

- A execução conta quando o paciente cumpre todas as séries do minijogo.
  Abandonar no meio não conta, e o minijogo recomeça do início.
- Logo depois da execução, o sistema pede o feedback. O nível de dificuldade é
  obrigatório; a observação é opcional.
- Se o paciente sair sem responder, a execução já contou, e o feedback fica
  pendente: ele é pedido de novo antes da próxima execução daquele exercício.

### Mudanças no meio do caminho

- Alterar a prescrição vale dali em diante. O que já aconteceu não é
  recalculado. `[R:ACO-Q8]`
- Um novo intervalo passa a valer a partir da próxima liberação.
- Texto e vídeo vêm sempre do exercício e aparecem atualizados; minijogo e
  tempos são os da prescrição. `[R:EXE-Q4]`

### Próxima consulta

`[R:AGE-Q1]` `[R:AGE-L2]` `[R:ACO-Q7]`

- A próxima consulta é a próxima consulta não cancelada da agenda **vinculada
  a este acompanhamento**. A consulta é que aponta para o acompanhamento, e
  opcionalmente: ver [agenda](agenda.md).
- O acompanhamento não tem data de fim. Ele segue até ser finalizado
  `[D:ENG-L1]`.
- Quando a consulta passa e não há outra vinculada, os exercícios continuam
  liberando e a streak continua. O profissional vê um aviso de que falta marcar
  a próxima.

### Quem pode o quê

`[R:ACO-Q4]` `[R:ACO-Q5]` `[R:ACO-Q10]`

- O profissional cria acompanhamento para qualquer paciente da clínica com
  vínculo ativo ou sem conta, e para alguém novo, por nome e contato. Quem tem a
  permissão de acompanhamentos cria em nome de outro profissional.
- Um paciente pode ter vários acompanhamentos ativos, mas só um por profissional
  em cada clínica.
- Quem tem a permissão de acompanhamentos pode passar um acompanhamento para
  outro profissional da clínica. O paciente é avisado e não precisa aceitar de
  novo.
- O paciente só vê os próprios acompanhamentos. O profissional vê os dele. Quem
  tem a permissão de acompanhamentos vê todos os da clínica.

## Entidades

| Entidade | Campos |
|---|---|
| Acompanhamento | clínica, paciente da clínica, profissional, nome, descrição, início, preço (opcional), situação, desde quando espera o pagamento (sem término: `[D:ENG-L1]`) |
| Prescrição | acompanhamento, exercício, objetivo, minijogo, configuração de tempos (séries, repetições, tempos de ida e de volta, descanso entre séries, intervalo em dias), ativa desde |
| Execução | prescrição, início, fim (hora do servidor), concluída |
| Feedback | execução, nível de dificuldade (0 a 5), observação, quando, visto pelo profissional |

## Tempo real

- Acompanhamento novo chega ao paciente com conta; o convite aceito chega ao
  profissional, e o acompanhamento que esperava o paciente anda.
- Prescrição nova ou alterada chega ao paciente.
- Execução e feedback chegam ao profissional.
- O exercício volta a ficar disponível quando o intervalo termina.
- A data da próxima consulta mudou.
- O acompanhamento começou, foi finalizado ou trocou de profissional.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| ACO-Q3 | O paciente precisa aceitar o início? | Revogada em 22/10/2026 pela ACO-L1: não precisa. A aprovação que conta é o aceite do convite da clínica |
| ACO-Q4 | Mais de um acompanhamento ativo | Vários por paciente, mas um só por profissional em cada clínica |
| ACO-Q5 | Quem vincula paciente a profissional | O próprio profissional. Quem tem a permissão de acompanhamentos faz em nome de outro |
| ACO-Q6 | Feedback obrigatório para contar? | Não. A execução conta ao concluir o minijogo. O feedback é pedido em seguida e, se ficar pendente, é cobrado antes da próxima execução |
| ACO-Q7 | Consulta passou e ninguém marcou outra | Exercícios e streak seguem; o profissional é avisado (a barra saiu em 21/10/2026) |
| ACO-Q8 | Prescrição alterada no meio do período | Vale dali em diante; o passado não é recalculado |
| ACO-Q9 | Compensar execução perdida | Não |
| ACO-Q10 | Trocar o profissional | Sim, por quem tem a permissão de acompanhamentos, com registro no histórico e aviso ao paciente |
| ACO-Q11 | De onde o intervalo conta | Por dia do calendário, no fuso da clínica: executou no dia D, libera à meia-noite de D + N |
| ACO-Q12 | Unidade e limites do intervalo | Dias inteiros, de 1 a 30. Mais de uma vez por dia fica fora do MVP |
| ACO-Q13 | Até quando fazer antes de contar como perdido | N dias a partir da liberação. Passou, conta uma perda e abre outro prazo; o exercício segue disponível |
| ACO-Q14 | Execução abandonada | Não conta, e recomeça do início |
| ACO-P1 | Quem decide o bloqueio | O servidor, pela última execução e pelo intervalo |
| ACO-P2 | Qual relógio vale | O do servidor |
| ACO-P3 | Situações do acompanhamento | Revista pela ACO-L1: aguardando o paciente, aguardando pagamento, ativo, finalizado, cancelado |
| ACO-L1 | Acompanhamento sem aceite (Lucas, 22/10/2026) | O profissional cria com os exercícios; vale na hora para quem tem conta e espera o convite para quem não tem; com preço, fica travado até o pagamento |

A limitação mais visível aqui é a ACO-Q12: o MVP não tem "três vezes ao dia". O
profissional compensa com mais séries na mesma execução. O intervalo é guardado
como quantidade e unidade, então somar "horas" depois não muda o modelo.

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **ACO-A01** Um acompanhamento aguardando o paciente ou o pagamento não libera nenhum
  exercício, e os exercícios cadastrados nele liberam no dia em que ele fica ativo.
- **ACO-A02** Tentar executar um exercício antes de o intervalo passar é recusado pelo
  servidor, mesmo chamando a API direto.
- **ACO-A03** Com intervalo de 1 dia, executar na segunda às 23h libera o exercício na terça
  à meia-noite, no fuso da clínica.
- **ACO-A04** Com intervalo de 2 dias e liberação na quarta, executar na quinta não gera
  perda, e a liberação seguinte é no sábado.
- **ACO-A05** Um prazo que acaba sem execução conta uma perda, e o exercício continua
  disponível.
- **ACO-A06** Quando o intervalo termina, o exercício aparece disponível para o paciente sem
  recarregar a página.
- **ACO-A07** Sair do minijogo no meio não cria execução.
- **ACO-A08** Uma execução sem feedback conta, e o feedback pendente é pedido antes da
  execução seguinte daquele exercício.
- **ACO-A09** O feedback enviado aparece para o profissional sem recarregar a página.
- **ACO-A10** Um acompanhamento com preço não fica ativo antes da confirmação do pagamento.
- **ACO-A11** Um profissional sem a permissão recebe 403 ao alterar o acompanhamento de
  outro; com a permissão ele altera, e o histórico registra.
- **ACO-A12** Um paciente só enxerga os próprios acompanhamentos.
- **ACO-A13** Um acompanhamento que estouraria o limite do plano é recusado.
- **ACO-A14** Um segundo acompanhamento ativo do mesmo paciente com o mesmo profissional na
  mesma clínica é recusado.
- **ACO-A15** Com o vínculo do paciente desativado, nenhum exercício libera e nenhuma perda
  é contada.
- **ACO-A16** Criar um acompanhamento sem preço para um paciente com conta o deixa ativo na
  hora, sem nenhum passo do paciente.
- **ACO-A17** Criar um acompanhamento para alguém novo, com nome e telefone, cria o paciente
  sem conta, deixa o acompanhamento aguardando o paciente e cria o convite; aceitar o
  convite o deixa ativo (ou aguardando pagamento, com preço).
- **ACO-A18** O acompanhamento é criado com os exercícios numa transação só: se um deles é
  inválido, nada é criado.

## Situação no código

Medida em 17/10/2026. Na `main` o módulo não existe. A branch
`feat/clinica-exercicios-tratamentos` (`08a9d5d`, ainda não integrada) entrega o
`Tratamento` e a `Prescricao`. O plano é o de
[acompanhamentos](../../docs/superpowers/plans/2026-10-17-08-acompanhamentos.md), que parte dela.

| Requisito | Situação na branch | Lacuna |
|---|---|---|
| ACO-01, ACO-02, ACO-13 | Parcial | CRUD de tratamento e prescrição por profissional, sem situações nem aceite do paciente |
| ACO-03 | Parcial | `customizacao` com `ExercicioConfig` e observação; sem minijogo próprio nem intervalo em dias |
| ACO-04 a ACO-07, ACO-17 | Ausente | Sem intervalo, bloqueio, execução nem feedback |
| ACO-08 | Ausente | |
| ACO-09 | Diverge | `dataRetorno` e `googleEventId` guardados no tratamento; a spec manda a agenda |
| ACO-10 | Parcial | Campo `valor`; sem cobrança nem conta de recebimento |
| ACO-11, ACO-12 | Ausente | Não há tela nem rota do paciente |
| ACO-14 | Parcial | Ver e mexer no tratamento de outro exige a permissão de tratamentos (404 sem ela); falta histórico e troca de profissional conferidos |
| ACO-15, ACO-16 | Ausente | Sem limite do plano nem modo seguro |
| `progressao`, `sequencia`, `ultimaAcao`, `Lembrete` | Diverge | Guardados ou por tratamento; a spec calcula e move o lembrete para `notificacoes` |
