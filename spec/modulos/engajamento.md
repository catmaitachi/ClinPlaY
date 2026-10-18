# Módulo: engajamento

Estado: funcional fechado em 10/10/2026. Depende de: `acompanhamentos`.

## Objetivo

Mostrar ao paciente que ele está indo bem e ao profissional o quanto o paciente
está cumprindo. É onde a gamificação aparece fora do minijogo: streak, barra de
progresso, adesão e gráficos.

## Atores

Paciente (vê a própria streak e a barra), profissional (vê progresso e adesão).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| ENG-01 | O paciente tem uma streak dinâmica, que se ajusta sozinha aos intervalos propostos pelo profissional | `[T]` |
| ENG-02 | A data da próxima consulta gera para o paciente uma barra com a porcentagem do quanto ele fez os exercícios naquele período | `[T]` |
| ENG-03 | O profissional vê, para cada acompanhamento, gráficos de progresso e de adesão | `[T]` |
| ENG-04 | O paciente vê a progressão do acompanhamento | `[V:RF08]` |

Ficam fora, por decisão: a sequência contada em dias corridos por clínica e o
calendário de dias com exercício. `[D:V10]`

## Regras

Todas partem do intervalo e das regras de liberação, prazo e perda definidas em
[acompanhamentos](acompanhamentos.md).

### Barra de progresso

`[R:ENG-P1]` `[R:ENG-Q3]` `[R:ENG-Q7]`

- **Período:** do início do acompanhamento, ou da última consulta realizada, até
  a próxima consulta.
- **Execuções previstas de uma prescrição:** o máximo que dá para fazer no
  período respeitando o intervalo. É o número de dias do período dividido pelo
  intervalo, arredondado para cima. Com 14 dias e intervalo de 1 dia, são 14.
  Com 14 dias e intervalo de 2, são 7.
- **Barra:** soma das execuções feitas dividida pela soma das previstas, de
  todas as prescrições do acompanhamento. Ela começa em 0% e chega a 100% na
  consulta, se o paciente fizer tudo.
- A barra mostra também uma marca de onde o paciente deveria estar hoje.
- Não existe mais de 100%: o bloqueio do intervalo impede executar além do
  previsto.
- Prescrição adicionada ou alterada no meio do período conta as previstas a
  partir do dia da mudança. Remarcar a consulta muda o período e recalcula as
  previstas.
- Cada acompanhamento tem a sua barra.

### Streak

`[R:ENG-Q1]` `[R:ENG-Q2]` `[R:ENG-Q5]`

- O paciente tem **uma** streak, que vale para todas as clínicas e todos os
  acompanhamentos dele.
- Ela **sobe 1** em cada dia em que o paciente executa pelo menos um exercício
  prescrito.
- Ela **zera** quando o prazo de qualquer exercício acaba sem execução.
- Dia sem execução e sem perda é **neutro**: não sobe e não zera. É isso que a
  faz dinâmica. Com intervalo de 2 dias, o dia de folga não quebra nada.
- Mudar um intervalo não zera a streak; o intervalo novo vale a partir da
  próxima liberação.
- Sem nenhuma prescrição ativa, ou com tudo suspenso, a streak fica congelada.
- O paciente vê a streak atual e o próprio recorde.

### Adesão e progresso, para o profissional

`[R:ENG-Q4]`

Para cada acompanhamento:

1. **Adesão por semana:** execuções feitas divididas pelas previstas, semana a
   semana, mais o total do período atual.
2. **Progresso:** o nível de dificuldade médio por semana, um traço por
   exercício. Dificuldade caindo ao longo das semanas é o sinal de progresso.
3. **Lista de execuções** com data, dificuldade e observação, e a marca de quais
   feedbacks o profissional ainda não viu.

O paciente vê, do próprio acompanhamento, a barra, a streak e o histórico de
execuções. Os gráficos são do profissional.

### De onde vêm os números

Tudo é calculado a partir das execuções e das prescrições. Nenhum número é
guardado como contador solto, para não existir valor que ninguém consegue
conferir. O recorde de streak é a única exceção: ele é guardado, porque não dá
para recalculá-lo de forma barata. `[R:ENG-P2]`

## Entidades

Este módulo não é dono de dados de entrada. Ele lê execuções, prescrições e
consultas, e guarda só o recorde de streak do paciente.

## Tempo real

- A barra e a streak do paciente mudam quando uma execução é registrada, quando
  um prazo acaba e quando a consulta é remarcada.
- Os gráficos do profissional mudam quando chega execução ou feedback.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| ENG-Q1 | Streak por paciente, clínica ou acompanhamento | Uma só por paciente |
| ENG-Q2 | Várias prescrições com intervalos diferentes | Qualquer execução no dia faz subir; qualquer prazo perdido zera |
| ENG-Q3 | A barra compara com o período inteiro ou com o esperado até hoje | Com o período inteiro, e mostra uma marca do esperado até hoje |
| ENG-Q4 | O que os gráficos mostram | Adesão por semana, dificuldade média por semana por exercício, e a lista de execuções |
| ENG-Q5 | Mudar o intervalo zera a streak? | Não |
| ENG-Q6 | Outras recompensas | Nenhuma no MVP além de streak, recorde e barra |
| ENG-Q7 | Execução além do previsto | Não existe: o intervalo bloqueia |
| ENG-P1 | Definição de execução prevista | Dias do período divididos pelo intervalo, arredondado para cima |
| ENG-P2 | Números calculados ou guardados | Calculados, com exceção do recorde de streak |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **ENG-A01** Com período de 14 dias e uma prescrição de intervalo 1, a barra tem 14
  execuções previstas; com intervalo 2, tem 7.
- **ENG-A02** Fazer todas as execuções previstas leva a barra a 100%, e ela nunca passa
  disso.
- **ENG-A03** Registrar uma execução atualiza a barra e a streak do paciente sem recarregar
  a página.
- **ENG-A04** Duas execuções no mesmo dia, de exercícios diferentes, sobem a streak em 1, não
  em 2.
- **ENG-A05** Com intervalo de 2 dias, o dia de folga não zera a streak.
- **ENG-A06** Um prazo que acaba sem execução zera a streak, e o recorde não diminui.
- **ENG-A07** Mudar o intervalo de uma prescrição não zera a streak.
- **ENG-A08** O profissional só vê adesão e progresso dos acompanhamentos a que tem acesso.
- **ENG-A09** Remarcar a próxima consulta muda o período da barra.

## Situação no código

Medida em 17/10/2026 sobre `services/`: **módulo ausente**. Não há entidade, rota
de API nem tela. O que se aproveita: `components/ui/BarChart` pode ser a base do gráfico de adesão, sem biblioteca de gráfico `[D:F1]`. O plano é o de
[engajamento](../../docs/superpowers/plans/2026-10-17-09-engajamento.md).
