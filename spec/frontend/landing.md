# Frontend: landing

Estado: direção fechada em 10/10/2026. Em construção, um trecho por vez.

A landing não é um módulo do sistema: não tem entidade, regra de negócio nem
rota de API. É uma superfície do frontend, e por isso mora aqui e não em
`modulos/`. As marcas `[T]`, `[D:x]` e `[R:x]` são as de [../README.md](../README.md).

## Objetivo

Apresentar o ClinPlaY a quem decide adotá-lo e levá-lo a criar a conta de
profissional. `[D:LAN-Q1]` `[D:LAN-Q2]`

## Público

Profissionais e responsáveis por clínicas, de 40 anos ou mais. `[D:LAN-Q1]` O
visitante é o ator Visitante de [../00-sistema.md](../00-sistema.md).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| LAN-01 | A landing vive no frontend do produto e é carregada sob demanda, sem pesar no pacote inicial das telas do sistema | `[D:LAN-Q3]` `[D:F2]` |
| LAN-02 | Tem alto apelo visual, com animações ao scroll, visual 3D e vidro líquido | `[T]` |
| LAN-03 | O tom é moderno e profissional, com detalhes de gamificação | `[T]` |
| LAN-04 | Tudo o que se move é orquestrado por um motor próprio em TypeScript | `[D:LAN-Q3]` |
| LAN-05 | Toda referência externa é adaptada ao projeto, não instalada. Vale para `rdev/liquid-glass-react` | `[D:LAN-Q3]` |
| LAN-06 | A ação principal é Criar conta. Enquanto o cadastro não existir, o botão não leva a lugar nenhum | `[D:LAN-Q2]` |
| LAN-07 | O que a página mostra do sistema são mocks com o esboço das telas, cada um com um lembrete interno para ser trocado quando a tela real existir | `[D:LAN-Q4]` |
| LAN-08 | A direção visual é "A contagem" | `[D:LAN-Q5]` |

## Direção: A contagem

`[D:LAN-Q5]` A página tem um relógio só. A primeira tela já é um exercício
rodando: o minijogo Bolha, no modo de prévia que o produto dá ao profissional
([../modulos/minijogos.md](../modulos/minijogos.md), regra "Prévia"). O
visitante muda os tempos e a esfera obedece.

### Cor

`[R:LAN-P1]` A cor ocupa campos inteiros, um por trecho. Os tons são os de
[../marca/README.md](../marca/README.md).

| Campo | Fundo | Texto | Contraste |
|---|---|---|---|
| Abertura e trechos de ritmo | Esmeralda 900 | Esmeralda 50 | 8,1:1 |
| Trechos de leitura | Esmeralda 50 | Navy | 13,4:1 |
| Fecho | Navy | `#eaf1f6` | 12,6:1 |

- O dourado aparece só em recompensa e começo: streak, play e botão principal.
  Navy sobre dourado 400 dá 9,9:1.
- O verde da marca (600) não é fundo de texto: branco sobre ele dá 3,0:1.

### Tipografia

`[R:LAN-P2]` Duas vozes, servidas pelo próprio projeto, sem pedido a terceiros:

- **Nunito**, a fonte da logo: contagem, numerais e títulos. É a voz do jogo.
- **Nunito Sans**: texto corrido, rótulos e mocks. É a voz clínica.

O corpo tem no mínimo 18px e entrelinha de 1,6. Esta escolha vale para a landing
e é o ponto de partida da tipografia do produto.

### Vidro

`[R:LAN-P3]` O vidro é adaptado da técnica de `rdev/liquid-glass-react` e
escrito no projeto.

- Só aparece no que flutua ou se opera: a esfera, a navegação, os controles de
  tempo e os avisos que chegam.
- Texto sobre vidro tem sempre um fundo tingido por baixo, para o contraste não
  depender do que passa atrás.
- A distorção na borda é um reforço para os navegadores em que foi conferida.
  Nos outros, o vidro é fosco. Nenhuma informação depende da distorção.
- Com a preferência de reduzir transparência, o vidro vira superfície opaca.

### 3D

`[R:LAN-P4]` Sem biblioteca. Planos reais em perspectiva com CSS e uma lente
própria. A leitura do título pela esfera é uma cópia ampliada do texto recortada
em círculo, e funciona em todo navegador.

### Movimento

`[R:LAN-P5]`

- Existem dois tempos, e um não mexe no outro. O tempo do exercício corre em
  segundos reais, e o scroll nunca o acelera. O scroll só move posição,
  perspectiva e troca de campo.
- A esfera acompanha a página e não para de contar enquanto o scroll a move.
- Não há sequestro de scroll nem animação decorativa em laço.
- O motor para tudo o que está fora da tela e tudo quando a aba vai para
  segundo plano.
- Com movimento reduzido, a página aparece no estado final e a prévia segue a
  regra "Movimento reduzido" do minijogo: texto e contagem, com os mesmos
  tempos.

## Sequência

`[R:LAN-P6]`

| # | Trecho | O que acontece |
|---|---|---|
| 1 | Abertura | Contagem 3, 2, 1 e a esfera em ida e volta, com série e repetição contando. Título lido através do vidro, tempos ajustáveis, Criar conta |
| 2 | Você define | Os seis campos da configuração de tempos, com os limites reais. A esfera encolhe para o lado, ainda no ritmo |
| 3 | Dash | A esfera dá lugar a uma pista em perspectiva, e o ícone vai e volta |
| 4 | Descanso | Trecho quase vazio com a contagem do descanso |
| 5 | Volta para você | Mocks do painel: feedback chegando, adesão por semana, dificuldade média e lista de execuções |
| 6 | O que mantém o paciente | Streak, barra até a próxima consulta com a marca de hoje, e liberação, prazo e perda |
| 7 | A clínica | Equipe, convites, agenda, cobrança com repasse, histórico e modo seguro |
| 8 | Fecho | Contagem final e Criar conta. Link "Sou paciente" |

## A prévia da abertura

- Segue o roteiro comum de uma execução de
  [../modulos/minijogos.md](../modulos/minijogos.md). Não registra nada.
- Começa com a configuração de exemplo dos critérios de aceite do minijogo: 2
  séries, 3 repetições, ida de 4s, volta de 2s e descanso de 10s. `[R:LAN-P7]`
- O visitante ajusta séries, repetições, ida, volta e descanso. Mudar um valor
  recomeça a prévia pela contagem. O intervalo não entra aqui, porque quem o
  aplica é o servidor. `[R:LAN-P7]`
- Na landing os limites são mais curtos que os do minijogo, para a demonstração
  não se arrastar: séries de 1 a 5, repetições de 1 a 10, ida e volta de 1 a
  10s, descanso de 0 a 30s. `[R:LAN-P7]`
- Ao terminar, a prévia para e oferece recomeçar. Ela não gira para sempre.
  `[R:LAN-P5]`
- O visitante pode pausar e continuar.

## Mocks e pendências

`[D:LAN-Q4]` `[R:LAN-P8]`

- Todo mock leva a etiqueta visível "Exemplo". É o que impede um número de
  demonstração de passar por número real, que a regra R12 proíbe.
- Todo mock, e tudo o que é provisório, está numa lista única de pendências no
  código da landing, com o que é e pelo que deve ser trocado. O visitante não a
  vê.
- Ficam de fora enquanto não existirem de verdade: depoimento, preço, logotipo
  de cliente e qualquer métrica.

## Decisões por delegação

Tomadas por mim em 10/10/2026, depois de o Lucas dizer que a landing podia
escolher como se organizar. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| LAN-P1 | Cor | Campos inteiros por trecho: esmeralda 900, esmeralda 50 e navy. Dourado só em recompensa e começo |
| LAN-P2 | Tipografia | Nunito para a voz do jogo, Nunito Sans para a voz clínica, servidas pelo projeto |
| LAN-P3 | Vidro | Adaptado e escrito no projeto; distorção na borda só onde foi conferida; opaco com transparência reduzida |
| LAN-P4 | 3D | CSS e lente própria, sem biblioteca |
| LAN-P5 | Movimento | Tempo do exercício e tempo do scroll separados; nada em laço; tudo para fora da tela |
| LAN-P6 | Sequência | Os oito trechos da tabela |
| LAN-P7 | Prévia da abertura | Configuração de exemplo do minijogo, limites curtos, mudar um valor recomeça |
| LAN-P8 | Mocks | Etiqueta visível "Exemplo" e lista única de pendências no código |
| LAN-P9 | Ícone do Dash | O triângulo da marca. Responde a MIN-Q11 |
| LAN-P10 | Onde a landing é especificada | Neste arquivo, fora do mapa de módulos |
| LAN-P11 | Teste do frontend | O executor de testes do próprio Node, sem dependência nova |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **LAN-A01** Com a configuração de exemplo, a prévia dura 46 segundos depois da contagem
  inicial: 18s, 10s de descanso, 18s.
- **LAN-A02** O descanso não acontece depois da última série.
- **LAN-A03** Mudar um tempo recomeça a prévia pela contagem.
- **LAN-A04** A prévia para sozinha quando a abertura sai da tela e quando a aba vai para
  segundo plano.
- **LAN-A05** Com movimento reduzido, a prévia vai do começo ao fim sem animação contínua.
- **LAN-A06** Com transparência reduzida, nenhuma superfície da página é translúcida.
- **LAN-A07** O título é texto real, lido uma vez só por leitor de tela.
- **LAN-A08** Todo texto tem contraste de pelo menos 4,5:1, e todo alvo de toque tem pelo
  menos 44px.
- **LAN-A09** O `package.json` do frontend não tem biblioteca de animação, 3D ou gráfico.
- **LAN-A10** O código da landing sai num arquivo separado do pacote inicial.
- **LAN-A11** Todo mock da página consta na lista de pendências.

## Situação no código

Medida em 17/10/2026. O produto já tem uma landing (`services/frontend/src/features/landing`,
documentada em `docs/claude/landing.md`) com direção própria: fundo LavaLamp e DotMesh,
`Hero`, `Mockups` e cartão de cadastro. Ela não segue "A contagem". A direção desta
spec existe só como protótipo do trecho 1 (Abertura), preservado em
`docs/referencias/prototipo-landing/`, com o motor em TypeScript, a esfera e o
roteiro testado. O plano é o de
[landing](../../docs/superpowers/plans/2026-10-17-13-landing.md).
