# Módulo: minijogos

Estado: funcional fechado em 10/10/2026. Depende de: `plataforma`.

## Objetivo

Transformar a execução de um exercício em jogo. O sistema oferece um catálogo de
minijogos, e cada exercício escolhe um deles com os tempos recomendados.

## Atores

Paciente (joga), profissional (escolhe o minijogo e os tempos, e vê a prévia).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| MIN-01 | O sistema oferece um conjunto fechado de minijogos; a clínica escolhe entre eles, não cria os seus | `[T]` |
| MIN-02 | Cada exercício é vinculado a um minijogo do catálogo | `[T]` |
| MIN-03 | O vínculo carrega os tempos recomendados para aquele exercício | `[T]` |
| MIN-04 | O paciente realiza o exercício com o minijogo dele | `[V:RF09]` |
| MIN-05 | O catálogo da primeira versão tem dois minijogos: Bolha e Dash | `[D:MIN-Q1]` |
| MIN-06 | Entre uma série e a seguinte, o minijogo conduz o descanso | `[D:ACO-Q2]` |
| MIN-07 | O comportamento de cada minijogo é definido nesta spec, para a web e o app futuro fazerem o mesmo | `[D:S1]` |

## Regras

### O minijogo é um guia de ritmo

`[R:MIN-Q2]` O paciente faz o movimento do exercício acompanhando o que vê na
tela. O minijogo não mede o movimento e não pede toque durante as repetições. Os
únicos controles são pausar e sair.

### Configuração de tempos

`[R:MIN-Q5]`

| Campo | Significado | Limites |
|---|---|---|
| Séries | Quantas séries tem a execução. No diagrama antigo: "vezes" | 1 a 20 |
| Repetições | Quantas idas e voltas tem cada série | 1 a 100 |
| Tempo de ida | Quanto dura a ida. No diagrama antigo: "tempo de ação" | 1 a 60 segundos |
| Tempo de volta | Quanto dura a volta. No diagrama antigo: "tempo de sub" | 1 a 60 segundos |
| Descanso | O tempo entre uma série e a seguinte `[D:ACO-Q2]` | 0 a 600 segundos |
| Intervalo | Dias até a próxima vez. Quem aplica é o servidor, não o minijogo `[D:ACO-Q1]` | 1 a 30 dias |

Os dois minijogos usam os mesmos campos.

**Nomes da ida e da volta** (pedido do Lucas, 18/10/2026): o exercício e a
prescrição dizem o que a tela mostra em cada metade da repetição, como
"Contraia" e "Relaxe" ou "Inspire" e "Expire", até 16 letras cada. Sem nome,
vale "Ida" e "Volta". A prescrição copia os do exercício, como copia os tempos
(EXE-Q4), e o profissional ajusta para o paciente.

### Roteiro comum de uma execução

`[R:MIN-Q3]` `[R:MIN-Q6]` `[R:MIN-Q10]`

1. Contagem regressiva de 3 segundos.
2. Para cada série: as repetições, uma atrás da outra. Cada repetição é uma ida
   seguida de uma volta.
3. Entre uma série e a seguinte: o descanso, com contagem regressiva. Ele não
   pode ser pulado. Depois da última série não há descanso.
4. Ao fim da última série, a execução está concluída e o feedback é pedido.

Durante toda a execução a tela mostra a série atual, a repetição atual e o tempo
total que falta. A duração total é séries x repetições x (ida + volta), mais o
descanso entre as séries.

O paciente pode pausar e continuar. O minijogo pausa sozinho quando a aba vai
para segundo plano. Sair antes do fim descarta a execução.

### Catálogo

`[D:MIN-Q1]`

| Minijogo | Ida | Volta |
|---|---|---|
| Bolha | A bolha expande do tamanho mínimo ao máximo | A bolha retrai do máximo ao mínimo |
| Dash | O ícone vai da borda esquerda à borda direita | O ícone volta da direita para a esquerda |

O ícone do Dash é um só, fixo. Qual ícone é decisão da spec de frontend.
`[R:MIN-Q11]`

### Movimento reduzido

`[R:MIN-P2]` Com movimento reduzido ligado, o minijogo troca a animação contínua
por texto e número: o nome da fase ("ida", "volta", "descanso") e a contagem
regressiva em segundos. As contagens e os tempos são os mesmos.

### Conexão

`[R:MIN-Q7]` Começar uma execução exige conexão, porque é o servidor que diz se
o exercício está liberado. Depois de começado, o minijogo não depende da rede. Se
a conexão cair, o registro da conclusão é tentado de novo até dar certo, e a
mesma conclusão registrada duas vezes vale uma.

### Prévia

`[R:MIN-Q8]` Ao cadastrar um exercício e ao prescrever, o profissional pode abrir
uma prévia do minijogo com os tempos que escolheu. A prévia não registra
execução.

### Outras regras

- O catálogo é código, não cadastro: um minijogo novo é uma entrega de
  desenvolvimento. `[R:MIN-P1]`
- O minijogo executa a configuração da prescrição, que pode ser diferente da
  recomendada no exercício. `[R:MIN-P3]`
- Não existe pontuação no MVP. `[R:MIN-Q4]`

## Entidades

| Entidade | Campos |
|---|---|
| Minijogo | identificador, nome, descrição |
| Configuração de tempos | séries, repetições, tempo de ida, tempo de volta, descanso, intervalo |
| Nomes das ações | nome da ida, nome da volta |

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| MIN-Q2 | O paciente toca na tela? | Não. Ele acompanha o ritmo. Só pausar e sair |
| MIN-Q3 | O que conclui uma execução | Cumprir todas as séries |
| MIN-Q4 | Pontuação | Não existe no MVP |
| MIN-Q5 | Significado dos campos | O da tabela de configuração: vezes são séries, ação é a ida, sub é a volta |
| MIN-Q6 | Sair no meio | Pode pausar. Sair descarta a execução |
| MIN-Q7 | Sem conexão | Precisa de rede para começar; depois roda sem ela e reenvia a conclusão |
| MIN-Q8 | Prévia para o profissional | Sim, ao cadastrar o exercício e ao prescrever |
| MIN-Q9 | Bolha e Dash que existem hoje | Não há código deles neste repositório. A spec os define a partir da descrição; uma versão anterior serve de referência visual, mas quem manda é a spec |
| MIN-Q10 | Pular o descanso | Não pode |
| MIN-Q11 | Ícone do Dash | Um só, fixo, escolhido na spec de frontend |
| MIN-P1 | Catálogo é código ou cadastro | Código |
| MIN-P2 | Movimento reduzido | Texto e contagem no lugar da animação, com os mesmos tempos |
| MIN-P3 | Qual configuração o minijogo executa | A da prescrição |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **MIN-A01** Ao cadastrar um exercício, as opções de minijogo são Bolha e Dash, e o
  exercício não é salvo sem uma delas.
- **MIN-A02** Uma configuração fora dos limites da tabela é recusada pelo servidor.
- **MIN-A03** Com 2 séries, 3 repetições, ida de 4s, volta de 2s e descanso de 10s, a
  execução dura 46 segundos depois da contagem inicial: 18s, 10s de descanso,
  18s.
- **MIN-A04** O descanso não acontece depois da última série.
- **MIN-A05** Não existe controle na tela que pule o descanso.
- **MIN-A06** Sair antes do fim não registra execução.
- **MIN-A07** Colocar a aba em segundo plano pausa o minijogo.
- **MIN-A08** Com a rede cortada depois do início, o minijogo vai até o fim, e a conclusão é
  registrada uma única vez quando a rede volta.
- **MIN-A09** Com movimento reduzido ligado, o minijogo vai do começo ao fim sem animação
  contínua.
- **MIN-A10** A prévia do profissional não cria execução.

## Situação no código

Medida em 17/10/2026: **módulo ausente** em `services/` (`main`). Existem duas
coisas próximas. O roteiro comum de uma execução já escrito e testado no
protótipo da landing (`docs/referencias/prototipo-landing/src/features/landing/abertura/roteiro.ts`
e `roteiro.test.ts`), com a contagem de 3 segundos, as séries, o descanso e o caso
de 46 segundos dos critérios de aceite; o plano o promove a código compartilhado
entre a landing e o minijogo do produto. E, na branch
`feat/clinica-exercicios-tratamentos`, o enum `Jogo` com seis jogos de nome de
protótipo, sem código: o plano o troca por Bolha e Dash (MIN-05). O plano é o de
[minijogos](../../docs/superpowers/plans/2026-10-17-05-minijogos.md).

**Atualização de 18/10/2026 (demonstração):** o lado do navegador existe na
`main`. O roteiro e os limites da spec em `lib/minijogos/` (MIN-A03, MIN-A04), a
máquina do jogador (MIN-A05 a MIN-A07) e, em `features/minijogo/`, a Bolha, o Dash,
o modo de texto para movimento reduzido (MIN-A09), a prévia sem API (MIN-A10) e o
catálogo com os dois (MIN-A01). Falta o servidor: `GET /api/minijogos` real e a
validação da configuração (MIN-A02), hoje respondidos só pela API de demonstração.
