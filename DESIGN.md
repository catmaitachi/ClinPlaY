---
name: ClinPlaY
description: Fisioterapia que continua em casa. Profissional na leitura, jogo nos detalhes.
colors:
  emerald-50: "#eefaf6"
  emerald-100: "#d6f3e9"
  emerald-200: "#a9e7d3"
  emerald-300: "#6ed8b8"
  emerald-400: "#2bc492"
  emerald-bright: "#16b98a"
  emerald: "#12a97e"
  emerald-700: "#0e8a66"
  emerald-deep: "#0c7a5b"
  emerald-900: "#075640"
  gold-100: "#fff6e9"
  gold-200: "#fdeec0"
  gold-bright: "#ffd34d"
  gold: "#fcd34d"
  gold-deep: "#f59e0b"
  gold-text: "#a86707"
  key-gold-thickness: "#c47d05"
  navy: "#1f2b3a"
  white: "#ffffff"
  cool-mist: "#eef3f4"
  cool-well: "#e3ebed"
  field-bg: "#f5f8fa"
  text-body: "#4d5b6b"
  text-soft: "#5b6b7c"
  text-muted: "#5e6e7c"
  text-faint: "#b7c4ce"
  text-on-dark: "#eaf6f2"
  border: "#e3eaef"
  border-soft: "#dce4e9"
  border-faint: "#edf1f4"
  warn-bg: "#fff6e9"
  warn-border: "#f6d8a8"
  warn-text: "#8a6212"
  danger-bg: "#fdecec"
  danger-border: "#f5c2c2"
  danger-text: "#9b2c2c"
  success-bg: "#e8f7f1"
  success-border: "#cbeadf"
typography:
  display:
    fontFamily: "Nunito, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(2.05rem, 1.56rem + 2.1vw, 3.15rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Nunito, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.52rem, 1.3rem + 0.95vw, 2.1rem)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.026em"
  title:
    fontFamily: "Nunito, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.26rem, 1.15rem + 0.5vw, 1.52rem)"
    fontWeight: 800
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  title-sm:
    fontFamily: "Nunito, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.1rem, 1.04rem + 0.32vw, 1.3rem)"
    fontWeight: 800
    lineHeight: 1.26
    letterSpacing: "-0.014em"
  body:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(0.91rem, 0.88rem + 0.12vw, 0.99rem)"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(0.78rem, 0.76rem + 0.12vw, 0.86rem)"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.008em"
  label-caps:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(0.7rem, 0.68rem + 0.1vw, 0.76rem)"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  sm: "0.75rem"
  md: "0.875rem"
  lg: "1.125rem"
  xl: "1.5rem"
  2xl: "2rem"
  3xl: "2.75rem"
  pill: "62.5rem"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4rem"
  "9": "6rem"
  "10": "8rem"
  gutter: "clamp(1.5rem, 4.5vw, 3.5rem)"
  section-y: "clamp(5.5rem, 9vw, 9.25rem)"
components:
  button-primary:
    backgroundColor: "{colors.emerald}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "14px 22px"
    height: "2.75rem"
  button-accent:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "14px 22px"
    height: "2.75rem"
  button-neu:
    backgroundColor: "{colors.cool-mist}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "14px 22px"
    height: "2.75rem"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "14px 22px"
    height: "2.75rem"
  button-link:
    textColor: "{colors.emerald-deep}"
    padding: "14px 6px"
    height: "2.75rem"
  button-float:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
  field:
    backgroundColor: "{colors.field-bg}"
    textColor: "{colors.navy}"
    rounded: "{rounded.lg}"
    padding: "13px 14px 13px 46px"
    height: "2.75rem"
  field-focus:
    backgroundColor: "{colors.white}"
  card-relief:
    backgroundColor: "{colors.cool-mist}"
    rounded: "{rounded.2xl}"
    padding: "{spacing.5}"
  list-row:
    backgroundColor: "{colors.cool-mist}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
    height: "2.75rem"
  well:
    backgroundColor: "{colors.cool-well}"
    rounded: "{rounded.2xl}"
  card-flat:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.2xl}"
  status-chip-ok:
    backgroundColor: "{colors.emerald-100}"
    textColor: "{colors.emerald-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  status-chip-behind:
    backgroundColor: "{colors.warn-bg}"
    textColor: "{colors.warn-text}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  status-chip-neutral:
    backgroundColor: "{colors.cool-well}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
---

# Design System: ClinPlaY

Fonte normativa dos valores: `services/frontend/src/styles/theme.css`. Este arquivo descreve o sistema como ele foi entregue (branch `feat/design-system-no-app`, HEAD `c3b5f38`), mais as telas do paciente de 22/10/2026 (`docs/claude/paciente.md`). Onde um documento e o código discordam, vale o código. Em CSS, use sempre o token `--cp-*` de **camada 2** (papel), nunca a paleta bruta nem o hex.

## Overview

**Creative North Star: "A clínica de bolso que se joga"**

ClinPlaY tem a seriedade de um produto de saúde para clínica, com o jogo aparecendo só nos detalhes: a tecla 3D que afunda, o triângulo de play da marca, o gradiente que anda no logotipo, a cartela que se carimba. O jogo nunca disputa a leitura. A tela é minimalista, tem pouco texto, usa ícone para indicar item, ação e estado, e respira muito: na dúvida entre apertar e respirar, respire.

O fundo é um cinza-frio médio-claro (`--cp-bg`), e o material de cada peça vem da **função**, nunca do gosto: o que é ação principal vira tecla 3D, o que se manipula ganha relevo neomórfico discreto, o que só se lê fica flat e o que recebe conteúdo é um poço. A luz vem sempre do canto superior esquerdo. Verde-esmeralda claro faz a ação e o "feito", navy faz os títulos, e o dourado aparece uma vez por tela como recompensa.

O tema escuro existe como segunda calibragem completa da camada 2 (`[data-tema='escuro']`), mas está **desligado** desde 17/10/2026 (`TEMA_ESCURO_LIGADO = false` em `lib/tema.ts`). Tela nova não precisa de nada para ele além de ler só tokens de papel.

**Key Characteristics:**
- Fundo cinza-frio médio, onde o neumorfismo funciona; branco só para card flat e conteúdo de contraste máximo.
- Material por função: tecla 3D, relevo, flat, poço.
- Inter no texto, Nunito 800 nos títulos e na marca, uma escala fluida para o site inteiro.
- Esmeralda para ação e conquista, navy para título, dourado como um único chamado por tela.
- Ícones Material Symbols Rounded em toda indicação; nenhum ícone decorativo.
- Movimento curto e físico, com feedback que troca de canal (nunca some) sob movimento reduzido.

## Colors

Paleta fixa da marca (esmeralda, navy, dourado) sobre neutros frios puxados para o azul; nenhum preto puro, nem em sombra.

### Primary
- **Esmeralda da marca** (`emerald`, `--cp-primary`): preenchimento da tecla primária, tinta do carimbo da cartela e da escala do feedback, preenchimento das barras, marca de check, opção ativa do `Segmentado`. Branco sobre ele dá só 3:1, então ele carrega texto apenas em peso de botão e tamanho de rótulo grande.
- **Esmeralda brilhante** (`emerald-bright`, `--cp-primary-bright`): topo do degradê vertical da tecla primária.
- **Esmeralda profundo** (`emerald-deep`, `--cp-primary-deep` e `--cp-primary-text`): a espessura da tecla 3D e, como texto, o único verde que passa AA (5,3:1 sobre branco). Ícones de detalhe e links usam `--cp-primary-text`.
- **Verde fundo da faixa** (`emerald-deep` para `emerald-900`, `--cp-green-800` a `900`): o degradê vertical da faixa da landing e da `FaixaVerde`. O 800 dá 5,4:1 com branco, e todo texto em cima é claro (`--cp-white`, `--cp-text-on-dark`).
- **Escala esmeralda 50 a 900** (`--cp-green-*`): só a camada 2 lê dela. 50 e 100 viram fundos de seleção e etiqueta (`--cp-selected-bg`, `--cp-tag-bg`); 700 é texto de estado (`--cp-info-text`, `--cp-success-text`).

### Secondary
- **Dourado da marca** (`gold`, `--cp-accent`): a tecla de acento (com texto navy, nunca branco: 1,8:1) e o anel externo da casa de hoje na cartela.
- **Dourado fundo** (`gold-deep`, `--cp-accent-deep`): a chama da streak, a borda da casa de hoje (vazia) e o triângulo do logotipo (a 30%).
- **Dourado de texto** (`gold-text`, `--cp-accent-text`): o único dourado legível como texto sobre claro.

### Neutral
- **Navy** (`navy`, `--cp-ink`): títulos e números de destaque; também a tinta de toda sombra (`--cp-shadow-tint`).
- **Névoa fria** (`cool-mist`, `--cp-bg`): fundo do app e base de toda peça em relevo.
- **Poço frio** (`cool-well`, `--cp-bg-sunken`): trilhos, poços e etiqueta neutra.
- **Painel lateral** (`--cp-painel-lateral`, `--cp-surface` a 45% sobre `--cp-bg`): um tom acima da base, hoje o fundo do calendário da agenda. Menu e trilho do painel do profissional NÃO usam caixa: um fio `--cp-border-soft` os separa do meio (a versão em painel foi recusada em 18/10/2026). Linha estrutural é `--cp-border-soft`; `--cp-border-faint` some sobre `--cp-bg` e fica para divisória interna de lista.
- **Branco** (`--cp-surface`): card flat, foco de campo, núcleo do `Bezel`.
- **Texto** (`--cp-text` ~6:1, `--cp-text-soft` ~4,9:1, `--cp-text-muted` ~4,7:1, o piso legível). `--cp-text-faint` é decorativo (separador, ícone inerte) e nunca carrega texto.
- **Bordas** (`--cp-border`, `--cp-border-soft` para o fio das peças em relevo, `--cp-border-faint` para divisória de lista).
- **Estados** (`--cp-info-*`, `--cp-success-*`, `--cp-warn-*`, `--cp-danger-*`): trio fundo, borda, texto, usados pelo `Callout` e pelos chips de situação.

### Named Rules
**The Two Layers Rule.** Componente lê só papéis (`--cp-primary`, `--cp-text`, `--cp-surface`). Quem lê `--cp-green-600` direto quebra o tema escuro e qualquer recalibragem futura.

**The One Gold Call Rule.** Um chamado dourado por tela. No início do paciente ele é a cartela (a chama em `--cp-accent-deep` e o anel de hoje em `--cp-accent`); por isso a etiqueta "Último dia" é neutra e não dourada. Texto dourado só em `--cp-accent-text`.

**The Tinted Shadow Rule.** Toda sombra sai de `rgba(var(--cp-shadow-tint), α)`, o navy da marca. Preto puro sobre fundo frio lê como sujeira.

## Typography

**Display Font:** Nunito 800 (com system-ui), via `--cp-font-display`, que aponta para `--cp-font-brand`
**Body Font:** Inter 400 a 700 (com system-ui, -apple-system, Segoe UI)
**Icon Font:** Material Symbols Rounded, peso 500, opsz 24, FILL 0 ou 1

**Character:** A Nunito arredondada dá o calor e o jogo nos títulos e na marca; a Inter segura a leitura com sobriedade clínica.

### Hierarchy
- **Display** (Nunito 800, `--cp-step-6`, leading 1.02): título do hero da landing.
- **Headline** (Nunito 800, `--cp-step-4`, leading 1.1): título de página do app ("Olá, Marina"). `--cp-step-5` é o número grande de destaque (a contagem da streak, com `tabular-nums`).
- **Title** (Nunito 800, `--cp-step-3`, leading 1.16): título de bloco e nome do exercício em destaque. `--cp-step-2` (title-sm) para subtítulo de seção ("Para hoje") e título de cartão.
- **Body** (Inter 400, `--cp-step-0`, leading 1.6): texto corrido, com teto global de `65ch` em `<p>`. O corpo fica entre 14,5 e 16px; quem precisa de letra maior usa a preferência de tamanho de fonte da conta, que escala tudo por `rem`.
- **Label** (Inter 700, `--cp-step--1`): rótulo de campo, metadado, legenda, chip. Botão escreve 800, mas a Inter carrega só até 700 e é isso que renderiza.
- **Label caps** (Inter 700, `--cp-step--2`, `--cp-tracking-caps`, caixa alta): só rótulo de estado curto (etiqueta "novo", "em breve", rótulo de campo num mock).

### Named Rules
**The Paired Step Rule.** Quem escolhe `--cp-step-N` declara também `--cp-tracking-N` e `--cp-leading-N` do mesmo índice. O padrão global de `h1..h4` dá o par do nível 3 e esconde o erro.

**The Patient Floor Rule.** Texto que o paciente precisa ler fica em `--cp-step-0` ou acima (destinos da barra, dias da cartela, legenda, recorde, pontas da escala, linha de clínica e duração). `--cp-step--1` só em chip e no rótulo de campo do design system.

**The Rem Only Rule.** Nenhum `font-size`, espaço, raio ou alvo de toque em pixel. As únicas exceções são o desenho dos mocks da landing e a geometria SVG da marca.

## Layout

- **Mobile primeiro, grade que se resolve sozinha.** `repeat(auto-fit, minmax(min(100%, 22rem), 1fr))` antes de media query; uma media query entra só para fixar proporção em tela larga.
- **Contêiner:** `--cp-container` (1240px) e `--cp-container-narrow` (780px), com `--cp-gutter` fluido nas laterais.
- **Ritmo:** escala de 4px em `rem` (`--cp-space-1` a `--cp-space-10`). Dentro de card, `space-3` a `space-5`; entre blocos de uma página, `space-6` a `space-7`; entre colunas, `space-8`; entre seções de página pública, `--cp-section-y`.
- **Pilha de botões** com `gap` de 16px ou mais, porque a espessura da tecla vive fora da caixa.
- **Casca do paciente:** uma coluna centrada em toda largura, também no computador. `data-paciente` troca `--cp-container` por `--cp-container-narrow` (o cabeçalho lê o mesmo token) e corta o excesso com `overflow-x: clip`. Os blocos se separam por `--cp-space-7`. A `BarraDoPaciente` reserva o próprio espaço no pé; exercício e feedback são telas de foco, sem barra e sem cabeçalho. O início é só o dia; consultas e tratamentos têm abas próprias.
- **Primeira tela do paciente (375x812):** cabeçalho, faixa verde com o cumprimento e a cartela, o cartão do exercício de agora cruzando a onda com "Começar"; depois "Aguardando você", "Também hoje", a próxima consulta e os tratamentos. "Para hoje" fica só para o leitor de tela. A tecla termina acima da barra (medido: 702px contra 735px); mexeu no topo, meça de novo.
- **Esqueleto do mesmo tamanho** do que vem, para nada pular ao carregar. Mídia entra com dimensão reservada.
- Cabeçalho público fixo: o topo de página pública soma `--cp-fim-cabecalho-publico` ao próprio respiro.

## Elevation & Depth

Sistema híbrido: profundidade por relevo neomórfico discreto e por poço, com a luz sempre do canto superior esquerdo; espessura sólida só em botão; sombra projetada só para o que paira sobre o conteúdo. O relevo é dica de manipulação, não o assunto da tela, e só funciona sobre `--cp-bg`.

### Shadow Vocabulary
- **Relevo xs a lg** (`--cp-neu-xs`, `--cp-neu-sm`, `--cp-neu-md`, `--cp-neu-lg`): par luz branca acima e à esquerda, sombra navy abaixo e à direita. `xs` em linha e cartão de lista, `sm` no núcleo do `Bezel` e no hover da casa da escala, `md` em `Surface raised`.
- **Relevo hover** (`--cp-neu-hover`): a peça clicável sobe.
- **Pressionado** (`--cp-neu-pressed`): a peça afunda virando poço; é o vocabulário de "pressionado" de todo o sistema.
- **Poço** (`--cp-neu-inset`): trilho, campo, trilho das barras, estado vazio, esqueleto.
- **Tecla** (`--cp-key-primary`, `--cp-key-accent`, com `-hover` e `-active`, mais `--cp-key-gloss`): espessura sólida vertical de 6px (8px no hover, 1px pressionada) e brilho interno no topo.
- **Flutuação** (`--cp-shadow-card`, `--cp-shadow-float`): vidro, botão `float`, `Surface moss`. Nas telas do paciente, `--cp-shadow-card` na cartela e `--cp-shadow-float` no cartão branco que cruza a onda. A `BarraDoPaciente` leva a mesma flutuação virada para cima.
- **Foco** (`--cp-ring-focus`, `--cp-ring-focus-dark` sobre cor).

### Named Rules
**The Top-Left Light Rule.** A luz vem sempre do canto superior esquerdo, no CSS e no shader da lava lamp. Peça com luz invertida lê como furo.

**The Mid-Tone Ground Rule.** Neumorfismo só sobre `--cp-bg`. Sobre branco a luz some e sobra meia sombra suja; branco é para card flat.

**The Two Heights Rule.** Profundidade de verdade vem de duas alturas (bandeja em poço e placa em relevo, o `Bezel`), não de sombra mais escura. Raio interno igual ao externo menos a espessura da bandeja.

**The Never None Rule.** Token de sombra nunca vira `none`: as declarações compõem (`var(--cp-neu-inset), var(--cp-ring-focus)`) e `none` invalida a lista. "Sem sombra" é `0 0 0 0 transparent`.

## Shapes

Formas macias e arredondadas, com regra de uso por papel e tudo em `rem` para o raio crescer com a caixa:
- **Pílula** (`--cp-radius-pill`): tudo que é interativo e tem rótulo (botão, aba, etiqueta, chip, trilho de barra).
- **lg** (18px): campo, poço pequeno, opção de segmentado.
- **xl** (24px): bloco dentro de bloco, linha de lista, trilho do segmentado.
- **2xl** (32px): cartão e seção (cartão do exercício, cartão de acompanhamento, cartela, linha do dia do paciente).
- **3xl** (44px): superfície grande e palco de mídia (`Bezel fundo`).
- **Círculo**: casas e carimbos da cartela, casas da escala do feedback, disco do play, avatar.
- **Orgânico** (`--cp-radius-organic`, `-2`, `-3`): só blocos de cor que se leem na landing, nunca controle ou campo; vizinhos usam variações diferentes.

Fio de 1px `--cp-border-soft` em volta das peças em relevo; tracejado só na casa "perdeu". A onda (classe global `.onda`) é a única borda orgânica fora da landing, e só na faixa verde.

## Components

### Buttons
Tátil e físico; a tecla é a assinatura do produto. Importe `components/ui/Button/Button`, nunca o barril.
- **Shape:** pílula, altura mínima de 44px, `14px 22px` (`sm`: `9px 16px`; `lg`: `18px 32px`). Largura 100% por padrão; em barra de ação e landing, `inline`.
- **Primary (tecla 3D verde):** degradê vertical `--cp-primary-bright` para `--cp-primary`, rótulo branco, espessura `--cp-key-primary` mais `--cp-key-gloss`, nenhuma sombra projetada. Hover sobe 2px, a espessura vai a 8px e um reflexo diagonal cruza a face; clique desce 5px e a espessura vai a 1px. Uma por tela ou por bloco; no início do paciente, "Começar" (`lg`, na largura toda) só no cartão do exercício de agora; "Confirmar presença" também vai na largura toda.
- **Accent (tecla 3D dourada):** degradê `--cp-accent-bright` para `--cp-accent-deep`, rótulo navy. Conta como o chamado dourado da tela.
- **Neu e Secondary (apoio):** `--cp-bg` (neu) ou `--cp-surface` (secondary, sobre card claro ou campo de cor), espessura de 4px em `--cp-border-soft` com fio interno, sobe 2px no hover e desce 3px no clique.
- **Link:** texto sublinhado (2px, deslocamento 5px) em `--cp-link-cor`, padrão `--cp-primary-text`. É a ação secundária ao lado de uma tecla, e leva a mesma `margin-bottom: 6px` para alinhar ao centro da face.
- **Ghost e ghostDark:** sem superfície; `ghostDark` clareia em vez de escurecer, para uso sobre o gradiente da marca.
- **onColor e float (chrome flutuante):** a escolha é de fundo. `onColor` é véu branco translúcido com desfoque, sobre cor; `float` é superfície opaca com `--cp-shadow-float`, sobre conteúdo. Componente que atravessa os dois fundos troca de variante.
- **Navegar** é `ButtonLink`, nunca `<button onClick={navigate}>`. O ícone de começar cadastro é o `PlayMark`, não uma seta.
- **Reduced motion:** sem deslocamento e sem reflexo; o clique escurece (`brightness(0.93)`).

### Chips and Status
- **Chip de situação** (pílula, label 700): "Em dia" em `--cp-tag-bg`/`--cp-tag-text`; "Quase em dia" neutro em `--cp-bg-sunken`/`--cp-ink`; "Atrás do previsto" em `--cp-warn-bg`/`--cp-warn-text`. Sem dado, sem chip.
- **Etiqueta do exercício:** "Último dia" neutra com ícone de relógio (urgência, não recompensa); atenção em verde de etiqueta.
- **`Tag`:** etiqueta flat em caixa alta para informação (`green`, `gold`, `onDark`, `moss`). Só lê, nunca reage.
- **`Segmentado`:** trilho em poço (`xl`), opções dentro dele (`lg`, 44px), a escolhida sai do poço em `--cp-primary` com rótulo branco.

### Cards / Containers
- **Placa em relevo** (cartão de acompanhamento clicável): `--cp-bg`, raio 2xl, fio `--cp-border-soft`, `--cp-neu-xs` ou `--cp-neu-sm`, padding `--cp-space-5`.
- **Cartão que cruza a onda** (exercício de agora, primeiro bloco do tratamento e das consultas, palco do minijogo, cartão do feedback): `--cp-surface`, raio 2xl, `--cp-shadow-float`. No exercício de agora: nome em Nunito 800 `--cp-step-4`, a clínica, séries e duração lado a lado com o ícone verde na frente e a tecla "Começar"; o detalhe (vídeo, como fazer, posição, cuidados) fica no preparo, o mesmo cartão antes do minijogo, com a tecla presa ao pé da tela. Só a tecla age; o cartão não é clicável. Sem exercício, o mesmo cartão diz "Tudo feito por hoje" ou "Nada para hoje".
- **Linha do dia** ("Também hoje"): inteira clicável, `--cp-bg`, raio 2xl, 5rem mínimo, fio `--cp-border-soft`, `--cp-neu-xs`, o play da marca num disco `--cp-tag-bg` de 3rem à esquerda.
- **Linha feita** (já feito hoje): flat, fio contínuo `--cp-border-soft`, com um carimbo pequeno no lugar do play.
- **Aviso flat de apoio** (o porquê do feedback): `--cp-tag-bg`, texto `--cp-tag-text` 600 em `--cp-step-0`, raio xl, o ícone (`lightbulb`) num disco branco. Só se lê.
- **Poço** (`Surface sunken`, estado vazio): `--cp-neu-inset`, raio 2xl.
- **`Surface`:** `raised` (relevo), `sunken` (poço), `flat` (branco com fio), `glass`/`glassLg` (vidro; pastilha versus painel grande), `moss` (gradiente navy). `interactive` só no que é clicável.
- **`Bezel`:** bandeja em poço com placa branca em relevo e raios concêntricos; `fundo` para superfície grande.
- **`Callout`:** faixa flat de estado (`info`, `sucesso`, `aviso`, `erro`), raio lg, ícone alinhado à primeira linha.

### Gráficos
- **`BarChart`** compara coisas lado a lado; **`LineChart`** mostra o que anda no tempo (adesão e dificuldade por semana). Os dois deixam o dado em texto no DOM, uma lista lida pelo leitor de tela, e o desenho é decoração.
- **Linha:** traço `--cp-primary` de 2,5px que não estica, área embaixo em `--cp-primary` a 12%, régua tracejada em `--cp-border-soft` com o valor em `--cp-text-muted`, marcador vazado e o último ponto cheio. Valor ausente interrompe a linha em vez de cair a zero. `compacto` mostra só o último valor e, com mais de cinco pontos, só o primeiro e o último rótulo. `preencher` estica a área na altura do contêiner (o gráfico ao lado de uma ficha, da altura dela), sem ficar menor que a de sempre.

### Inputs / Fields
- **`CampoDeBusca`:** o mesmo poço dos campos, lupa à esquerda, "limpar" de 44px à direita quando há termo; rótulo só para o leitor de tela. No painel, é o primeiro item da barra da aba.
- **`Interruptor`:** `<button role="switch">` com o conteúdo à esquerda e o trilho à direita (poço; ligado, `--cp-primary`, com o botão branco deslizando). Vale no toque; para o que só vale depois de "Salvar", caixa de seleção. Travado, o trilho a 55%. O botão vai e volta com um quique de desenho animado (estica no caminho, passa do ponto e assenta, 0,5 s), só depois de um toque.
- **`Segmentado`:** a escolhida é UMA pílula verde que desliza de opção em opção com o mesmo quique (curva que passa do ponto); ao montar, nasce no lugar. **`compacto`:** o trilho inteiro mede 44px, para dividir uma barra com um botão comum na mesma altura.
- **Barra da aba (painel do profissional):** a primeira linha de toda aba, na ordem nome da aba (título com `TextoFlutuante aoMontar`), busca (a peça que encolhe), "Filtros" (pílula em relevo que afunda quando aberta, com contador verde), "Limpar filtros" ao lado quando algum vale, ações à direita. Abertos, cada filtro é uma linha: o nome numa coluna de 8rem e as pílulas-rádio ao lado.
- **Recuo do campo:** 14px dos dois lados; com ícone à esquerda (`comIcone`), 46px. Os 46px fixos de antes deixavam um vão na frente do texto em todo campo sem ícone.
- **`EcoDoTexto`:** nos campos de texto livre (`TextField` de tipos digitáveis, `CampoDeBusca`, `TextAreaField`), a letra que acabou de entrar sobe com o `flutuar` do título da landing, encurtado (0,32 s). O campo fica com o texto transparente (cursor e seleção continuam dele) e o eco desenha as letras por cima, copiando caixa e tipografia. Fora com menos movimento, em senha, data e hora, e quando o navegador preenche sozinho.
- **Style:** `--cp-field-bg`, fio `--cp-border`, raio lg, `--cp-neu-inset`, 44px mínimo, ícone à esquerda, valor em Inter 600 `--cp-step-0`.
- **Focus:** borda `--cp-primary`, fundo `--cp-surface`, `--cp-neu-inset` mais `--cp-ring-focus` (o poço não sai da superfície).
- **Label:** Inter 700 `--cp-step--1` em `--cp-text`; dica em `--cp-text-muted`.

### Janelas e listas
- **`Pilula`:** a ação de apoio de uma tela (Ajustar, Convidar, Novo, Renomear): pílula em relevo discreto com ícone verde, que afunda no toque. `tom="perigo"` muda só a tinta. A tecla 3D fica para a confirmação.
- **`Button perigo`:** a tecla 3D em vermelho (`--cp-danger-solid`, espessura `--cp-key-danger`), só para confirmar o que não se desfaz.
- **`AcoesDoDialogo`:** o rodapé de toda janela, à direita, "Cancelar" (link) antes e a confirmação (tecla) no canto.
- **`Dialogo`:** o `<dialog>` nativo em modo modal, que desce do topo (3rem, `--cp-dur-slow`) e para a `--cp-space-6` dele; fundo escurecido a 35% do tom das sombras; fecha com Esc, no "x" e tocando fora. `estreito` (32rem) para uma pergunta ou um campo; `largo` (60rem) para formulário com prévia. Com `comLado`, há um espaço fora do painel, à direita (`NoLadoDoDialogo`, por portal): largo, o painel rola sozinho e o lado fica parado no meio da altura dele, maior (`zoom: 1.2`); estreito, o lado desce para depois dos botões. É onde fica o celular dos formulários de exercício. Com `semPainel`, não há painel: o conteúdo fica solto no meio da tela (maior, `zoom: 1.2`, só onde sobra tela) e a cabeça vira uma pílula da largura dele, em cima, com o título e o fechar; são as prévias, só do celular, na tela do exercício e no acompanhamento. O conteúdo só existe aberto. No painel, as ações do tratamento (renomear, finalizar, marcar ou trocar a consulta, ajustar e adicionar exercício) abrem nele.
- **`useRealceDeslizante`:** o hover de lista é UM fundo (`::before` do contêiner) que desliza de item em item (`--cp-dur-base`), em vez de apagar num e acender no outro; chegando de fora, aparece já no lugar. Só com ponteiro fino. O item não pinta fundo no hover. `--realce-fundo` e `--realce-raio` ajustam ao contexto.
- **`Celular`:** a moldura de aparelho da landing, agora no design system: a prévia do exercício no painel roda dentro dela, com os degraus grandes de tipografia descidos ao tamanho de celular. Todo exercício no painel usa o mesmo molde (`MoldeDoExercicio`): o desenho de uma página de vídeo: o vídeo grande à esquerda, com as instruções e os cuidados embaixo, e uma lateral à direita, separada por um fio, com o celular (quando há) e os "Ajustes" (os tempos, lidos ou editados), todos com o mesmo título de ícone e uma palavra. Na página do exercício a leitura sobe para a lateral, antes dos ajustes, e embaixo do vídeo fica a dificuldade por semana; nos formulários as duas colunas ficam do mesmo tamanho e o celular sai para o lado da janela, na página do exercício, nas janelas de Prévia e Ajustar e nos formulários. Escolha entre muitas opções que vão crescer (o minijogo) é lista (`SelectField`), não `Segmentado`.
- **`Carrossel`:** um item por vez na largura toda, para o que pede respiro (os exercícios do acompanhamento). Setas redondas em relevo nas pontas, os nomes no meio como abas (o escolhido afunda no poço, como no menu, e encurta com reticências no celular), a posição "2/4"; o item entra deslizando do lado de onde veio (`--cp-dur-slow`). Semântica e teclado de abas.
- **Laterais do painel:** abrem e recolhem deslizando (a grade interpola as colunas, `--cp-dur-slow`); o conteúdo é cortado, não espremido. Paradas com menos movimento.
- **Molde do detalhe:** toda tela de detalhe (e a aba Clínica) tem a cabeça com retrato, título, etiquetas e pílulas à direita; embaixo, o conteúdo em blocos separados por fio e, à direita, a coluna lateral que gruda ao rolar: a ficha flat (rótulo pequeno em cima, valor embaixo) ou o celular com a prévia. Estreito, a lateral desce.
- **Ritmo de linha do trilho:** toda linha do trilho ao vivo tem o mesmo desenho, nome em cima (ink 600) e detalhe embaixo (`--cp-text-soft`: o tipo, o exercício, o tratamento), e à direita o dado (pontos da nota, hora) ou a ação (aprovar, recusar). Seção nova no trilho segue o mesmo ritmo.
- **Quadro de leitura:** gráfico e dados de um mesmo assunto ficam num quadro só (fio `--cp-border-soft`, `--cp-radius-2xl`, `--cp-space-5` de respiro, sem relevo); largo, lado a lado com um fio `--cp-border-soft` no meio. Os dados vão numa tabela sem moldura: só um fio entre as linhas, rótulo (`--cp-text-soft`, numa linha) à esquerda e valor (ink 700, `tabular-nums`) à direita, cada parte aberta pelo nome dela em rótulo. Usado na visão geral do acompanhamento e em cada exercício, que leva a própria cabeça (nome e pílulas) dentro do quadro, e nos detalhes de paciente, profissional e clínica (`MoldeDoDetalhe`): o conteúdo à esquerda e a ficha à direita, depois de um fio. Toda parte abre com um ícone na cor da marca e uma palavra (Nunito 800, `--cp-step-1`); toda lista do detalhe e a ficha são linhas com o fio `--cp-border-soft` só entre elas; na ficha, estreita, o rótulo vai em cima do valor.
- **Palco de vídeo:** poço 16:9 (`--cp-bg-sunken`, `--cp-neu-inset`, `--cp-radius-xl`) com o player dentro; o espaço fica reservado antes de carregar. Vazio, ícone e uma frase no centro.

### Navigation
- **Cabeçalho do app** (`CabecalhoApp`): `LogoHorizontal` à esquerda, avatar circular à direita. Páginas públicas usam `CabecalhoPublico`, a mesma barra do painel do profissional (de ponta a ponta, `--cp-bg` opaco, fio `--cp-border-soft` embaixo, altura `--cp-altura-cabecalho`), que some ao descer e volta ao subir, e `RodapePublico` com o `Logo` empilhado.
- **Marca:** "Clin" em navy, "PlaY" em `--cp-grad-logo` (deslizando 8 s por trecho, parado sob movimento reduzido), triângulo em `--cp-accent-deep` no alfa `--cp-logo-mark-alfa`. As duas formas carregam os mesmos valores.
- **`BarraDoPaciente`:** fixa no pé, `--cp-surface` com fio `--cp-border-soft` em cima, 4.75rem mais a margem do gesto de casa, na largura da coluna estreita. Quatro destinos (Início, Tratamentos, Consultas, Perfil), cada um com ícone E nome em Inter 700, `--cp-text-soft`, no tamanho `clamp(--cp-step--1, 3.7vw, --cp-step-0)`: com quatro abas, "Tratamentos" é a régua (cabe de 320px para cima). O aceso fica em `--cp-primary-text` com o ícone cheio numa pílula `--cp-tag-bg`; um tratamento aberto acende Tratamentos. Só o paciente a vê, também no perfil. Monta o `ScrollRestoration` com a chave de `lib/rolagem.ts`.
- **Retrato do cabeçalho:** fixo no canto (sticky) para profissional e administração; no paciente ele rola com a página (`CabecalhoApp retratoFixo={false}`), porque parado pousava sobre a faixa e os cartões.
- **Perfil (todos os papéis, 22/10/2026):** dentro da casca do app, na coluna estreita, com a `FaixaVerde` no topo (retrato com a física da `Bezel`, nome em branco `--cp-step-4`, o tipo de conta em texto claro e "Editar perfil" em `onColor` no fim da linha) e cada seção num cartão branco (`SecaoPerfil`: ícone num disco `--cp-tag-*`, título Nunito 800 `--cp-step-2`, ação na linha do título). A zona de risco é o cartão com moldura `--cp-danger-border` e véu de `--cp-danger-bg`. Sem botão de voltar, malha de pontos nem marca d'água do papel.
- **`FaixaVerde`:** a faixa verde da landing no topo de toda tela do paciente, de borda a borda da janela (`margin-inline: calc(50% - 50vw)` e o padding oposto), com ondas mais baixas que as da landing. Título em `--cp-white`, o resto em `--cp-text-on-dark`; o voltar do tratamento troca `--cp-link-cor` e usa `--cp-ring-focus-dark`. O bloco seguinte sobe sobre a onda de baixo (`--sobe` mais `--cp-space-7`). `noTopoDaTela` nas telas de foco: só a base em onda.
- **Barra da demonstração:** pílula navy flutuante no rodapé com links sublinhados.

### Cartela de carimbos (signature)
A semana do paciente (`SemanaViva`) é um cartão de fidelidade: cartão branco flat sobre a faixa verde (raio 2xl, `--cp-shadow-card`, sem relevo, não reage). Em cima, a chama em `--cp-accent-deep`, o número em Nunito 800 `--cp-step-5` e o recorde à direita. Sete casas redondas de até 3.25rem, com o dia em três letras (Dom, Seg, Ter) em `--cp-step-0`. **Fez:** o carimbo, tinta `--cp-primary`, borda `--cp-primary-deep`, um fio branco por dentro e um giro fixo por dia da semana. **Folga:** casa vazia, anel de 2px em `--cp-text-muted`. **Perdeu:** o mesmo anel, tracejado. **Hoje:** anel `--cp-accent` de 3px com 2px de folga; vazia, a borda vai a `--cp-accent-deep`; o dia em navy 800. Legenda com os três estados.

**O gesto da tela:** na volta de um exercício, o carimbo cai na casa de hoje, de 1,3 e 10° a mais até o lugar, `--cp-dur-slow` com `--cp-ease-out`, sem rebote, e a tinta espalha num anel que some. Com menos movimento (do sistema ou da conta) ele já está lá, e a frase na faixa diz o mesmo ("Feito: <exercício>. ..."). O mesmo carimbo, menor, marca a linha feita e a nota escolhida no feedback.

### Escala de dificuldade do feedback
Seis casas redondas de 0 a 5 numa fileira (46px a 375px; o padding lateral curto do cartão é o que garante isso), em relevo (`--cp-bg`, fio, `--cp-neu-xs`) com o número em Nunito 800 `--cp-step-3`; afundam no toque. Por baixo, rádios nativos (setas do teclado funcionam). A escolhida vira carimbo, com giro fixo e uma queda curta (`--cp-dur-base`). "Muito fácil" e "Muito difícil" nas pontas, em `--cp-step-0`; os números do meio não têm rótulo. Antes da escala, o aviso flat com a lâmpada.

### Adesão dos últimos 7 dias (no lugar da barra até a consulta, 21/10/2026)
O acompanhamento não tem fim. O andamento é a adesão dos 7 dias completos antes de hoje. Para o profissional, o número com o chip de situação (`AdesaoCurta`); para o paciente, a `BarraDaSemana` (`features/engajamento`): trilho em poço em pílula (12px; 18px na versão grande), preenchimento `--cp-primary` por `scaleX` que enche ao montar (parado com menos movimento), e `--cp-warn-text` quando está atrás do previsto (abaixo de 60%), com o texto dizendo o mesmo. Sem marca de "esperado hoje": a janela é toda passado. Legenda com o percentual (Nunito 800 na grande) e "N de M nos últimos 7 dias" em `--cp-text-soft`. Sem execução prevista, uma frase no lugar da barra. O chip de situação (Em dia, Quase em dia, Atrasado) continua onde já estava.

### Próxima consulta do acompanhamento (signature)
A célula de cima do acompanhamento tem duas metades, lado a lado com um fio no meio a partir de 40rem de célula (container query), uma sobre a outra abaixo disso. À esquerda, a consulta, que enche a célula (revisto em 22/10/2026): o rótulo em cima com a ação ("Trocar" ou "Marcar consulta", em pílula) no canto, sem alargar a linha do rótulo, que fica na mesma altura do rótulo da célula vizinha; embaixo, uma folha de calendário de destacar que estica na altura da célula, flat com fio (a faixa do mês em cima, em `--cp-bg-sunken`; o número em Nunito 800 `--cp-step-5`; o dia da semana embaixo, em caixa alta; a de hoje com a faixa e o fio em `--cp-primary-deep`, a faixa dizendo "hoje"), ao lado dela, no alto, a data por extenso em Nunito 800 e o horário de início e fim com o relógio verde; no pé, depois de um fio de ponta a ponta e rente ao dia da semana da folha, "em 3 dias" num chip neutro (verde de etiqueta amanhã; hoje o chip some, porque a folha já diz) e a confirmação do paciente ("Presença confirmada" em `--cp-tag-text` com o check; para quem atende, "Ainda sem confirmação do paciente" discreto quando a consulta é até amanhã). Sem consulta, a folha vira um poço vazio da mesma altura, com o calendário riscado, "Sem consulta marcada" e uma frase do que fazer. À direita, só na vista do paciente, "Últimos 7 dias" com a `BarraDaSemana` grande; na do profissional a consulta ocupa a célula inteira.

### Ficha da semana em duas linhas
Na ficha de Acompanhamentos (22/10/2026, escolhida num ensaio entre seis versões; substitui o balão do último feedback), o meio é texto, sem caixa nem etiqueta: a foto à esquerda e, ao lado dela e alinhadas ao nome, separadas do nome e do tratamento por um respiro (16px), a situação (texto 700: "N feedbacks novos" em `--cp-primary-text` com um ponto verde na frente, "Atrasado" em `--cp-warn-text`, "Aguardando aceite" neutro, separados por "·"; a linha some sem nada a dizer), o último feedback ("Último: exercício, quando" e a nota em pontos, sem a observação, que fica na janela de feedbacks) e a ação como texto sublinhado (`AcaoDoAcompanhamento comoLink`, alvo de 44px por margem negativa). Embaixo da foto não fica nada, e o bloco começa no topo da ficha: a foto, o nome e o tratamento ficam no mesmo lugar em toda ficha, qualquer que seja o tamanho do andamento embaixo. No celular (contêiner `ficha` abaixo de 46rem) vale a **"Faixa do dia"** (22/10/2026, escolhida num ensaio de três fichas): a data é a faixa do topo da ficha, de ponta a ponta e centrada (ícone, "Sáb 24 · 17:00"), em poço (`--cp-bg-sunken` com `--cp-neu-inset`) ou em `--cp-primary-deep` no dia de hoje; embaixo, a foto ao lado do nome sem recuo, o último feedback some, a situação e a ação vêm centradas e o gráfico fica baixo (`--altura` de 3.5rem no `LineChart`), sem legenda visível e fora da ficha quando não há dado.

Na lista simplificada, abaixo de 40rem, vale a **"Coluna de números"** (mesmo ensaio): o paciente à esquerda e, à direita, numa coluna, a adesão dos 7 dias em número (`--cp-warn-text` quando atrasado; o nome da situação fica para o leitor de tela) e embaixo a próxima consulta. O nome das colunas aparece uma vez, numa legenda acima da lista, e não em cada linha.

### Busca de paciente da agenda
Combobox: o campo é o poço de sempre com a lupa; a lista entra no fluxo como um segundo poço (`--cp-bg-sunken`, `--cp-neu-inset`, raio xl) e a opção ativa sai dele em relevo `--cp-neu-xs`. A última opção, a do paciente novo ("Marcar “nome”, paciente novo" na agenda; "Acompanhar “nome”, paciente novo" no acompanhamento), fica depois de um fio, com o ícone em `--cp-tag-*` e o texto em `--cp-primary-text`. Quem não tem conta diz "Sem conta" antes da linha de baixo. Escolhido, vira uma linha flat com "Trocar" sublinhado. A mesma busca serve à agenda e ao novo acompanhamento.

### Convite de quem não tem conta (22/10/2026)
- **`CelulaDoConvite`**: o bloco do pagamento com outro tom. Ícone `hourglass_top` num quadrado `--cp-warn-bg`/`--cp-warn-text` (espera, sem alarme), título Nunito 800 ("Esperando Paula entrar"), frase do que acontece quando ela entrar; depois de um fio, o estado do envio em `--cp-step--1` (verde de etiqueta com check quando saiu, texto suave com o envelope quando não) e as pílulas "Reenviar" e "Copiar link" à direita, que descem quando falta largura. Superfície branca e fio, como as células. Telefone com espaço e hífen inquebráveis.
- **Chip de Pacientes**: "Sem conta", "Convite enviado" e "Convite venceu" no dourado de aviso (`data-tom='espera'`), ao lado do verde de "Ativo".
- **`CamposDoContato`**: WhatsApp e e-mail lado a lado (`auto-fit`, 13rem), a dica "Pelo menos um dos dois. O convite vai para os dois." no lugar do erro.
- **Página do convite** (`/convite/:codigo`): a coluna centrada do `AuthLayout`, sem cartão por baixo. Marca, título em Nunito 800 `--cp-step-3` com `text-wrap: balance` ("Rafael Moreira, da Clínica Movimento, convidou você"), uma frase; a clínica num bloco flat branco com o ícone em `--cp-tag-*`; o que espera o paciente em linhas com fio; a tecla 3D "Aceitar convite" (ou "Criar minha conta" com "Já tenho conta" em link) e a validade em texto suave.
- **Novo acompanhamento em dois passos**: o passo num chip flat ("1 de 2") antes do que ele pede; no segundo, os exercícios em linhas com fio (número em círculo `--cp-tag-*`, nome, resumo; "Ajustar" e "Tirar" como link), a lista vazia num poço com o ícone do exercício, e a nota do desfecho num bloco `--cp-bg` com o ícone do caminho (check, pagamento ou envelope). A janela é estreita e só fica larga, com o celular ao lado, enquanto um exercício está aberto.

## Do's and Don'ts

### Do:
- **Do** escolher o material pela função: tecla 3D para a ação principal, relevo para o que se manipula, flat para o que se lê, poço para o que recebe conteúdo.
- **Do** pôr a ação secundária ao lado de uma tecla 3D como variante `link`.
- **Do** escrever todo `:hover` dentro de `@media (hover: hover) and (pointer: fine)` e dar `:active` de 100 a 160ms a tudo que se pressiona (peça em relevo afunda em `--cp-neu-pressed`).
- **Do** manter parado no hover o card que não leva a lugar nenhum; só o ornamento interno reage.
- **Do** usar tracejado só para "perdeu"; linha feita usa fio contínuo.
- **Do** reordenar no lugar com View Transitions (`--cp-dur-slower`, `--cp-ease-out`) e trocar por mudança instantânea sob movimento reduzido.
- **Do** respeitar o teto de 300ms para resposta a ação (`--cp-dur-fast` 120ms, `--cp-dur-base` 220ms); `slow` e `slower` só para revelação.
- **Do** seguir o contrato do `LavaLamp` em todo efeito de canvas: para fora da tela e com a aba oculta, quadro parado sob movimento reduzido, limpeza no unmount, caminho sem WebGL.
- **Do** dar um ícone Material (`Simbolo`, nome registrado também no `index.html`) a item de lista, ação e estado.
- **Do** escrever copy em pt-BR, frase curta, sem travessão; vírgula, dois pontos ou ponto.

### Don't:
- **Don't** pôr outra caixa (neu, secondary, ghost) encostada numa tecla 3D.
- **Don't** dar sombra projetada ou halo colorido a botão em relevo; o volume é só a espessura.
- **Don't** fazer espessura com `border-bottom`; ela é `box-shadow`, para o layout não saltar.
- **Don't** usar espessura sólida (deslocamento duro) fora de botão; card, chip e painel usam relevo, poço ou flat.
- **Don't** usar mais de um chamado dourado por tela, nem dourado como texto fora de `--cp-accent-text`.
- **Don't** aplicar neumorfismo sobre branco nem inverter a luz.
- **Don't** empilhar vidro sobre vidro; a camada de cima assume a opacidade.
- **Don't** usar `--cp-text-faint` para texto.
- **Don't** inventar métrica de resultado, cliente ou depoimento; dado de demonstração é identificado como fictício.
- **Don't** adicionar biblioteca de animação, 3D ou gráfico.
- **Don't** usar ícone decorativo sem função, mancha ou textura de fundo só para preencher.
