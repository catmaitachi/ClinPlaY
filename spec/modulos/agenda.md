# Módulo: agenda

Estado: funcional fechado em 10/10/2026. Depende de: `clinicas`.

Entrou na spec em 10/10/2026, pela decisão V2: a agenda fica, para o
profissional usar e consultar.

## Objetivo

Dar ao profissional um lugar para organizar os horários e as consultas dele em
cada clínica, e ser a fonte única da data da próxima consulta.

## Atores

Profissional, profissional com permissão de agenda. O paciente não marca
consulta por conta própria. `[D:V2]`

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| AGE-01 | O profissional define os horários em que atende em cada clínica | `[D:V2]` `[DC]` |
| AGE-02 | O profissional marca, remarca e cancela consultas com pacientes vinculados à clínica | `[D:V2]` `[DC]` |
| AGE-03 | O profissional consulta a própria agenda | `[D:V2]` |
| AGE-04 | Quem tem a permissão de agenda gerencia a agenda de outros profissionais da clínica | `[DC]` |

## Regras

### Horários disponíveis

`[R:AGE-Q5]`

- O profissional cadastra, por clínica, faixas de atendimento: dia da semana,
  hora de início, hora de fim e duração padrão de cada consulta.
- As faixas são um guia. Dá para marcar consulta fora delas; a tela avisa, mas
  não impede.
- Sem faixa cadastrada, a duração padrão de uma consulta é de 60 minutos.

### Consultas

`[R:AGE-Q4]`

| Situação | Quando |
|---|---|
| Marcada | Foi criada ou remarcada |
| Realizada | O profissional marcou que aconteceu |
| Falta | O profissional marcou que o paciente não veio |
| Cancelada | O profissional cancelou |

- Só dá para marcar consulta com paciente de vínculo ativo na clínica.
- Duas consultas marcadas do mesmo profissional não podem se sobrepor, nem em
  clínicas diferentes.
- Remarcar muda data e hora e mantém a consulta marcada.
- As horas são as do fuso da clínica.

### A agenda é a fonte da próxima consulta

`[R:AGE-Q1]`

- A "próxima consulta" de um acompanhamento é a próxima consulta marcada entre
  aquele paciente e aquele profissional naquela clínica.
- Informar a data ao criar o acompanhamento marca a consulta na agenda. Não
  existe um campo de data separado, que poderia divergir.
- Remarcar ou cancelar a consulta muda o período da barra de progresso.
- Marcar uma consulta como realizada, sem outra marcada à frente, deixa o
  acompanhamento sem próxima consulta, e o profissional é avisado.

### O que o paciente vê

`[R:AGE-Q2]` O paciente vê a data e a hora das próprias consultas marcadas, só
para leitura, junto da barra de progresso. Não há lembrete de consulta no MVP.

### Fora do MVP

Sincronização com Google Calendar `[R:AGE-Q3]` e lembrete de consulta. A agenda
não conta em nenhum limite do plano. `[R:AGE-Q6]`

## Entidades

| Entidade | Campos |
|---|---|
| Horário disponível | profissional na clínica, dia da semana, hora de início, hora de fim, duração padrão |
| Consulta | profissional na clínica, paciente na clínica, data, hora de início, hora de fim, situação |

## Tempo real

- Consulta marcada, remarcada, cancelada ou concluída, para quem está vendo
  aquela agenda e para o paciente dela.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| AGE-Q1 | De onde vem a data da próxima consulta | Da agenda. Não há campo separado no acompanhamento |
| AGE-Q2 | O paciente vê as consultas? Recebe lembrete? | Vê as próprias, só leitura. Sem lembrete no MVP |
| AGE-Q3 | Google Calendar | Fora do MVP |
| AGE-Q4 | Situações da consulta | Marcada, realizada, falta, cancelada |
| AGE-Q5 | Horário disponível obriga? | Não. É um guia; o que é proibido é sobrepor consultas |
| AGE-Q6 | Limite do plano | A agenda não conta em nenhum |
| AGE-P1 | Mudanças na agenda de outro profissional | Entram no histórico da clínica |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **AGE-A01** Duas consultas marcadas do mesmo profissional não ocupam o mesmo horário, nem
  em clínicas diferentes.
- **AGE-A02** Só dá para marcar consulta com paciente que tem vínculo ativo na clínica.
- **AGE-A03** Um paciente recebe 403 ao tentar criar, remarcar ou cancelar uma consulta.
- **AGE-A04** Um profissional sem a permissão de agenda recebe 403 ao alterar a agenda de
  outro; com a permissão ele altera, e o histórico registra.
- **AGE-A05** Criar um acompanhamento informando a data da próxima consulta faz a consulta
  aparecer na agenda do profissional.
- **AGE-A06** Remarcar a consulta muda a data mostrada ao paciente e o período da barra, sem
  recarregar a página.
- **AGE-A07** Marcar consulta fora de uma faixa de atendimento é aceito.
- **AGE-A08** O paciente vê as próprias consultas e nenhuma de outra pessoa.

## Situação no código

Medida em 17/10/2026 sobre `services/`: **módulo ausente**. Não há entidade, rota
de API nem tela. O que se aproveita: nada de domínio. O plano é o de
[agenda](../../docs/superpowers/plans/2026-10-17-07-agenda.md).
