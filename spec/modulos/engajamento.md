# Módulo: engajamento

Estado: funcional fechado em 10/10/2026. Depende de: `acompanhamentos`.

## Objetivo

Mostrar ao paciente que ele está indo bem e ao profissional o quanto o paciente
está cumprindo. É onde a gamificação aparece fora do minijogo: streak, adesão e
gráficos.

Desde 21/10/2026 o acompanhamento não tem fim nem barra de progresso
`[D:ENG-L1]`: o "em dia" passou a ser a adesão dos últimos 7 dias.

## Atores

Paciente (vê a própria streak), profissional (vê progresso e adesão).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| ENG-01 | O paciente tem uma streak dinâmica, que se ajusta sozinha aos intervalos propostos pelo profissional | `[T]` |
| ENG-02 | O profissional vê, para cada acompanhamento, a adesão dos últimos 7 dias e se o paciente está em dia | `[D:ENG-L1]` |
| ENG-03 | O profissional vê, para cada acompanhamento, gráficos de progresso e de adesão | `[T]` |

Ficam fora, por decisão: a sequência contada em dias corridos por clínica e o
calendário de dias com exercício. `[D:V10]`

## Regras

Todas partem do intervalo e das regras de liberação, prazo e perda definidas em
[acompanhamentos](acompanhamentos.md).

### Adesão dos últimos 7 dias

`[R:ENG-L1]` `[R:ENG-P1]` `[R:ENG-Q7]`

- **Janela:** os 7 dias completos antes de hoje. Hoje fica de fora, porque o dia
  ainda está em aberto e penalizaria quem faz o exercício à noite.
- **Vezes devidas de uma prescrição** (revisto em 22/10/2026, pedido do Lucas):
  as que o paciente fez na janela mais as que ele perdeu nela, isto é, cada prazo
  que acabou na janela sem execução (a perda da linha do tempo, em
  [acompanhamentos](acompanhamentos.md)). O que ainda não liberou, e o que liberou
  e ainda está no prazo, não conta: o paciente não deixou de fazer o que ainda
  pode fazer. Sem fazer nada, com intervalo de 1 dia são 7 numa semana; com
  intervalo de 2, são as perdas que caíram nela (3 ou 4). Antes da revisão eram os
  dias da janela divididos pelo intervalo, e a semana em curso caía por um
  exercício que nem tinha liberado.
- **Adesão:** soma das feitas dividida pela soma das previstas, de todas as
  prescrições do acompanhamento, de 0% a 100%. Sem nenhuma vez devida, não há
  dado, e a tela diz isso.
- **Situação**, para a leitura rápida do profissional:

  | Situação | Adesão |
  |---|---|
  | Em dia | 80% ou mais |
  | Quase em dia | de 60% a 79% |
  | Atrás do previsto | menos de 60% |

- A mesma adesão alimenta o motivo de atenção "atrás", o filtro de engajamento
  e a adesão média das estatísticas da clínica.
- Para o **paciente**, a adesão dos últimos 7 dias é desenhada como barra
  (decisão do Lucas, 21/10/2026), sem marca de "esperado hoje": a janela já está
  toda no passado, e o esperado é a barra cheia. Ela aparece na tela do
  acompanhamento e no cartão do início dele. O **profissional** não vê a barra: lê o
  andamento no gráfico de adesão por semana e, nas listas, no número com a
  situação, porque a barra e o último ponto do gráfico usam janelas diferentes e
  lado a lado se contradiriam.
- O acompanhamento não tem data de fim: segue até alguém finalizá-lo.

### Para depois: missão semanal

`[D:ENG-L2]` Anotado pelo Lucas em 21/10/2026, ainda sem data: a barra do paciente
passa a medir a **semana do calendário** (segunda a domingo) e vira uma **missão
semanal**: começa vazia na segunda, enche ao longo da semana e zera na segunda
seguinte. A regra de cálculo, o que acontece com a situação (em dia, quase, atrás)
e como a missão cumprida aparece para o paciente ainda serão decididos.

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

1. **Adesão por semana:** a mesma conta, semana a semana (blocos de 7 dias a
   partir do início, os últimos 8). A semana em curso vai até hoje, inclusive: o
   feito hoje conta, e o que hoje ainda pode ser feito não pesa. Semana sem nada
   devido não tem ponto (a linha interrompe), em vez de cair a zero.
2. **Progresso:** o nível de dificuldade médio por semana, um traço por
   exercício. Dificuldade caindo ao longo das semanas é o sinal de progresso.
3. **Lista de execuções** com data, dificuldade e observação, e a marca de quais
   feedbacks o profissional ainda não viu.

O paciente vê, do próprio acompanhamento, a streak e o histórico de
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

- A adesão e a streak mudam quando uma execução é registrada e quando um prazo
  acaba.
- Os gráficos do profissional mudam quando chega execução ou feedback.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| ENG-Q1 | Streak por paciente, clínica ou acompanhamento | Uma só por paciente |
| ENG-Q2 | Várias prescrições com intervalos diferentes | Qualquer execução no dia faz subir; qualquer prazo perdido zera |
| ENG-Q3 | A barra compara com o período inteiro ou com o esperado até hoje | Substituída por ENG-L1: não há mais barra |
| ENG-Q4 | O que os gráficos mostram | Adesão por semana, dificuldade média por semana por exercício, e a lista de execuções |
| ENG-Q5 | Mudar o intervalo zera a streak? | Não |
| ENG-Q6 | Outras recompensas | Nenhuma no MVP além de streak e recorde |
| ENG-Q7 | Execução além do previsto | Não existe: o intervalo bloqueia |
| ENG-P1 | Definição de execução prevista | Revista em 22/10/2026: as feitas mais os prazos perdidos na janela; o que não liberou ou ainda está no prazo não conta |
| ENG-L2 | Missão semanal (Lucas, 21/10/2026) | Anotada para depois: a barra do paciente pela semana do calendário, como missão semanal |
| ENG-L1 | Fim do acompanhamento e barra (Lucas, 21/10/2026) | O acompanhamento não tem fim; sai a barra, fica o gráfico; o "em dia" é a adesão dos últimos 7 dias |
| ENG-P2 | Números calculados ou guardados | Calculados, com exceção do recorde de streak |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **ENG-A01** Com uma prescrição de intervalo 1 que começou antes da janela, a adesão tem 7
  execuções previstas; com intervalo 2, tem 4.
- **ENG-A02** Fazer todas as execuções previstas leva a adesão a 100%, e ela nunca passa
  disso; a execução de hoje não conta na janela.
- **ENG-A03** Registrar uma execução atualiza a streak do paciente sem recarregar a página.
- **ENG-A04** Duas execuções no mesmo dia, de exercícios diferentes, sobem a streak em 1, não
  em 2.
- **ENG-A05** Com intervalo de 2 dias, o dia de folga não zera a streak.
- **ENG-A06** Um prazo que acaba sem execução zera a streak, e o recorde não diminui.
- **ENG-A07** Mudar o intervalo de uma prescrição não zera a streak.
- **ENG-A08** O profissional só vê adesão e progresso dos acompanhamentos a que tem acesso.
- **ENG-A09** Adesão de 80% é "em dia", de 60% "quase em dia" e de 59% "atrás do previsto".
- **ENG-A10** Um exercício liberado e ainda no prazo não conta como devido: sem nada mais na
  janela, não há dado (e não 0%).
- **ENG-A11** Um exercício feito no prazo, cuja próxima liberação ainda não chegou, deixa a
  adesão em 100%; a semana em curso do gráfico não cai por ele.

## Situação no código

Medida em 17/10/2026 sobre `services/`: **módulo ausente**. Não há entidade, rota
de API nem tela. O que se aproveita: `components/ui/BarChart` pode ser a base do gráfico de adesão, sem biblioteca de gráfico `[D:F1]`. O plano é o de
[engajamento](../../docs/superpowers/plans/2026-10-17-09-engajamento.md).
