# Módulo: agenda

Estado: funcional fechado em 10/10/2026; refeito em 21/10/2026 como módulo à
parte. Depende de: `clinicas`. O acompanhamento depende dele, não o contrário.

Entrou na spec em 10/10/2026, pela decisão V2: a agenda fica, para o
profissional usar e consultar. Em 21/10/2026 (decisões AGE-L1 a AGE-L6, do
Lucas) a consulta deixou de pertencer ao acompanhamento: ela existe por si, com
paciente obrigatório e tratamento opcional.

## Objetivo

Dar à clínica um lugar para organizar os horários e as consultas de cada
profissional, com ou sem paciente cadastrado, e ser a fonte da data da próxima
consulta de um acompanhamento.

## Atores

Profissional, profissional com permissão de agenda, paciente (vê, confirma e
cancela as próprias consultas). O paciente não marca consulta por conta
própria. `[D:V2]` `[D:AGE-L5]`

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| AGE-01 | O profissional define os horários em que atende em cada clínica | `[D:V2]` `[DC]` |
| AGE-02 | O profissional marca, remarca e cancela consultas | `[D:V2]` `[DC]` |
| AGE-03 | O profissional consulta a própria agenda | `[D:V2]` |
| AGE-04 | Quem tem a permissão de agenda gerencia a agenda de outros profissionais da clínica e marca consulta para eles | `[DC]` `[D:AGE-L4]` |
| AGE-05 | A consulta tem paciente obrigatório: um paciente da clínica, com ou sem conta, ou alguém novo, só com nome e contato | `[D:AGE-L1]` `[D:CLI-L1]` |
| AGE-06 | A consulta pode, opcionalmente, ser de um acompanhamento | `[D:AGE-L2]` |
| AGE-07 | O paciente vê as próprias consultas, confirma presença e cancela | `[D:AGE-L5]` |

## Regras

### Horários de atendimento

`[R:AGE-Q5]`

- O profissional cadastra, por clínica, faixas de atendimento: dia da semana,
  hora de início, hora de fim e duração padrão de cada consulta.
- As faixas são um guia. Dá para marcar consulta fora delas; a tela avisa, mas
  não impede.
- A duração de uma consulta nova vem da faixa em que ela cai; fora de faixa, 60
  minutos.

### Consultas

`[R:AGE-Q4]` `[R:AGE-L3]`

| Situação | Quando |
|---|---|
| Marcada | Foi criada ou remarcada |
| Confirmada | O paciente confirmou presença |
| Cancelada | O profissional ou o paciente cancelou |

- O paciente da consulta é sempre um **paciente da clínica** (ver
  [clinicas](clinicas.md)): com vínculo ativo, sem conta, ou alguém novo, que a
  consulta cadastra como paciente sem conta, só com nome e uma forma de contato
  (telefone ou e-mail, ao menos um). Revisto em 22/10/2026 (CLI-L1): o paciente
  sem cadastro deixou de existir só naquela consulta; ele fica na clínica e
  aparece nas buscas. `[D:AGE-L1]`
- Marcar para alguém novo não envia convite. No detalhe da consulta de um
  paciente sem conta, "Convidar" envia o convite da clínica, se quem marca
  quiser.
- A consulta pode ser de um acompanhamento daquele mesmo paciente na clínica,
  de qualquer profissional, desde que não esteja finalizado nem cancelado
  (pode estar esperando o paciente ou o pagamento). `[D:AGE-L2]`
- O profissional da consulta é quem marca. Quem tem a permissão de agenda
  escolhe outro profissional da clínica. `[D:AGE-L4]`
- Duas consultas não canceladas do mesmo profissional não podem se sobrepor, nem
  em clínicas diferentes.
- Remarcar muda data, hora e duração, e a consulta volta a ficar marcada (a
  confirmação do paciente era para o horário antigo).
- Consulta que já passou não se remarca nem se cancela; fica como histórico.
- As horas são as do fuso da clínica.

### O que o paciente faz

`[R:AGE-L5]`

- Vê as próprias consultas, futuras e passadas, de todas as clínicas.
- **Confirma presença** só nas 24 horas antes do início, e só consulta marcada.
  Antes disso o botão aparece travado, dizendo a partir de quando vale.
- **Cancela** qualquer consulta própria, marcada ou confirmada, até o início.
- Não marca nem remarca. Não há lembrete no MVP.

### A agenda é a fonte da próxima consulta

`[R:AGE-Q1]` `[R:AGE-L2]`

- A "próxima consulta" de um acompanhamento é a próxima consulta não cancelada
  vinculada a ele, de agora em diante. Não existe campo de data no
  acompanhamento, que poderia divergir.
- Um acompanhamento ativo sem próxima consulta pede a atenção do profissional
  ("falta marcar a consulta").

### Fora do MVP

Sincronização com Google Calendar `[R:AGE-Q3]`, lembrete de consulta e as
situações Realizada e Falta `[D:AGE-L6]`. A agenda não conta em nenhum limite do
plano. `[R:AGE-Q6]`

## Entidades

| Entidade | Campos |
|---|---|
| Horário de atendimento | profissional na clínica, dia da semana, hora de início, hora de fim, duração padrão |
| Consulta | clínica, profissional na clínica, paciente na clínica **ou** nome + telefone/e-mail, acompanhamento (opcional), data, hora, duração, situação, confirmada em, cancelada em, cancelada por |

## Tempo real

- Consulta marcada, remarcada, confirmada ou cancelada, para quem está vendo
  aquela agenda e para o paciente dela.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| AGE-Q1 | De onde vem a data da próxima consulta | Da agenda. Não há campo separado no acompanhamento |
| AGE-Q2 | O paciente vê as consultas? Recebe lembrete? | Substituída por AGE-L5 |
| AGE-Q3 | Google Calendar | Fora do MVP |
| AGE-Q4 | Situações da consulta | Substituída por AGE-L3 e AGE-L6 |
| AGE-Q5 | Horário disponível obriga? | Não. É um guia; o que é proibido é sobrepor consultas |
| AGE-Q6 | Limite do plano | A agenda não conta em nenhum |
| AGE-P1 | Mudanças na agenda de outro profissional | Entram no histórico da clínica |

## Decisões do Lucas (21/10/2026)

| Id | Assunto | Decisão |
|---|---|---|
| AGE-L1 | Paciente sem cadastro | Nome e telefone ou e-mail. Revista em 22/10/2026 (CLI-L1): vira paciente da clínica sem conta, e o convite é opcional |
| AGE-L2 | Consulta e acompanhamento | A consulta existe por si; o acompanhamento é opcional |
| AGE-L3 | Situações | Marcada, confirmada, cancelada |
| AGE-L4 | Escolher o profissional | Só quem tem a permissão de agenda |
| AGE-L5 | O paciente | Vê, cancela até o início e confirma nas 24h antes |
| AGE-L6 | Realizada e falta | Ficam para depois |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **AGE-A01** Duas consultas não canceladas do mesmo profissional não ocupam o mesmo
  horário, nem em clínicas diferentes; uma cancelada libera o horário.
- **AGE-A02** Marcar com paciente com conta exige vínculo ativo na clínica; marcar para
  alguém novo exige nome e ao menos um contato, e o cadastra como paciente sem conta.
- **AGE-A03** Um paciente não cria nem remarca consulta: para quem não é da equipe, a
  clínica responde 404, como em todo o painel.
- **AGE-A04** Um profissional sem a permissão de agenda recebe 403 ao marcar para outro ou
  alterar a consulta de outro; com a permissão ele faz os dois.
- **AGE-A05** Vincular um acompanhamento de outro paciente, ou um finalizado ou
  cancelado, é recusado.
- **AGE-A06** A próxima consulta vinculada a um acompanhamento aparece nele; cancelá-la
  faz o acompanhamento pedir uma nova.
- **AGE-A07** Marcar consulta fora de uma faixa de atendimento é aceito.
- **AGE-A08** O paciente vê as próprias consultas e nenhuma de outra pessoa.
- **AGE-A09** O paciente confirma só nas 24 horas antes do início; fora disso, 409.
- **AGE-A10** O paciente cancela a própria consulta até o início; depois, 409.
- **AGE-A11** Remarcar uma consulta confirmada a devolve para marcada.

## Situação no código

Refeito em 21/10/2026 (`com.clinplay.api.modules.agenda`, `features/agenda/`).
O plano original é o de
[agenda](../../docs/superpowers/plans/2026-10-17-07-agenda.md); a mudança de
escopo está anotada nele.
