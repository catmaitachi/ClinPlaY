# Telas do paciente: casca, faixa verde, cartela e feedback

Parte do `CLAUDE.md` da raiz. Vale para tudo o que o paciente vê depois de entrar:
início (`/dashboard`), tratamento (`/acompanhamentos/:id`), exercício, feedback,
consultas (`/consultas`) e a barra que liga essas telas ao perfil.

## O pedido (22/10/2026)

Retrabalho completo da visão do paciente, mobile first, com o apelo visual da
landing para carregar a gamificação, mantendo o que fazia sentido no design do
profissional. Espaçado, com respiro, fácil para quem tem mais idade. O Lucas
escolheu, numa rodada do Impeccable, a estrutura "Cartela de carimbos" (contrato
em `.impeccable/surfaces/iniciopacientepage-...md`), a barra fixa embaixo e uma
coluna só também no computador.

## A casca do paciente

- **Uma coluna, centrada, em toda largura.** O `AppLayout` marca a página com
  `data-paciente` e troca `--cp-container` por `--cp-container-narrow` (780px) só
  ali. O `CabecalhoApp` lê o mesmo token, então a marca e o retrato ficam nas
  bordas da coluna sem o cabeçalho saber de paciente.
- **`BarraDoPaciente`** (`components/layout/`): Início, Tratamentos, Consultas e
  Perfil, fixa no pé, cada destino com ícone E nome (ícone sozinho é adivinhação
  para quem tem mais idade). O aceso tem o ícone cheio numa pílula `--cp-tag-bg`.
  Um tratamento aberto acende Tratamentos, de onde ele se abre. A barra reserva o
  próprio espaço no fluxo (`.reserva`), e quem a usa não soma folga embaixo da
  página. **Com quatro abas, "Tratamentos" é a régua**: a margem lateral da barra
  fica curta no celular e o nome segue a largura da tela
  (`clamp(--cp-step--1, 3.7vw, --cp-step-0)`); medido, cabe em 320, 360 e 375px.
  Nome novo ou mais longo na barra, meça de novo nessas três larguras.
- **O retrato do cabeçalho rola com a página** só no paciente
  (`CabecalhoApp retratoFixo={false}`): parado no canto, ele pousava sobre a faixa
  verde e os cartões a cada rolagem. No profissional e na administração ele segue
  fixo, a pedido do Lucas.
- **O perfil fica na casca do app** desde 22/10/2026, para todos os papéis, e o
  paciente vê a barra nele como em qualquer aba. O desenho dele está em
  `docs/claude/perfil-e-conta.md`.
- **Exercício e feedback são telas de foco**, sem barra e sem cabeçalho.

### A rolagem começa no topo (e volta para onde estava)

O app não tinha restauração de rolagem: quem rolava o início e tocava em
Consultas caía no meio da outra página. As telas do paciente montam o
`ScrollRestoration` do React Router (a barra, o exercício e o feedback), com a
chave de `lib/rolagem.ts`: dentro do app, a chave da entrada do histórico (tela
nova no topo, voltar devolve a posição); numa carga de página inteira, o
endereço, porque toda carga chega com a mesma chave `default` e uma tela herdava a
rolagem de outra. O lado do profissional ficou como estava, de propósito.

## A faixa verde (`FaixaVerde`)

É a faixa da landing (`--cp-green-800` a `900`, a mesma da `.faixaVerde`), com
as bordas em onda pela classe global `.onda`. Três regras que quebram calado:

1. **Ela sai da coluna até as bordas da janela** com `margin-inline: calc(50% -
   50vw)` e devolve o conteúdo à coluna com o padding oposto. Os dois lados usam
   o mesmo `vw`, então a barra de rolagem não desalinha nada; o que passa da
   janela é cortado pelo `overflow-x: clip` de quem a usa (a casca do paciente, a
   página do exercício e a do feedback). Tela nova com a faixa fora dessas três
   precisa do `clip`.
2. **O primeiro bloco depois dela sobe e cruza a onda** (`.faixa + *`), como o
   notebook cruza a do hero. A subida desconta o vão entre blocos, que nas páginas
   do paciente é sempre `--cp-space-7`. Página que separar blocos com outro vão
   desalinha o cartão.
3. **As ondas são mais baixas que as da landing.** Na coluna estreita, as de lá
   crescem com a janela e empurravam a tecla "Começar" para baixo da dobra no
   computador. Nas telas de foco, sem cabeçalho, `noTopoDaTela` deixa só a base
   em onda e encosta a faixa no topo da tela.

Todo texto em cima dela é claro (`--cp-white` ou `--cp-text-on-dark`); o link de
voltar do tratamento troca a cor por `--cp-link-cor` e o anel de foco por
`--cp-ring-focus-dark`.

## A cartela de carimbos (`SemanaViva`)

O componente manteve o nome, e a semana virou o cartão de fidelidade: um cartão
branco flat sobre a faixa, a chama dourada com o número, o recorde à direita e sete
casas redondas. **Fez** é o carimbo: tinta `--cp-primary`, borda
`--cp-primary-deep`, um fio branco por dentro (o anel duplo de todo carimbo de
borracha) e um giro fixo por dia da semana, para a mesma casa sair sempre igual.
**Folga** é a casa vazia, **perdeu** a tracejada, **hoje** leva o anel dourado (o
único dourado da tela), com 2px de folga para não encostar na casa vizinha no
celular. Os dias têm três letras (Dom, Seg, Ter...): com uma só, a
semana tinha três S e dois Q.

**O gesto da tela é o carimbo caindo na casa de hoje** quando o paciente volta de um
exercício (feito com feedback ou com "Agora não"): desce um pouco maior (1,3) e
girado 10° a mais e assenta, sem rebote, e a tinta espalha num anel que some. A
primeira versão descia de 1,9 e quicava; a revisão achou demais, e o contrato pede
"escala e giro curtos". Com menos movimento
(do sistema ou da preferência da conta) ele já está lá, e a frase logo abaixo da
cartela ("Feito: Expansão costal. Sua sequência subiu para 5 dias.") diz o mesmo
em texto. "Feito:" vem antes do nome para concordar com qualquer exercício.

O mesmo carimbo, menor, marca o exercício já feito hoje na lista e a dificuldade
escolhida no feedback.

## O início

Só o dia (22/10/2026): a próxima consulta mora na aba Consultas, e a lista de
tratamentos na aba Tratamentos. Numa coluna: a faixa com "Olá, Marina" e a cartela; cruzando a onda, o cartão do
exercício de agora (nome em `--cp-step-4`, a clínica, "2 séries de 3 repetições"
e a duração lado a lado com o ícone na frente, e a tecla "Começar" na largura toda;
o resto mora no preparo, ver "Exercício e feedback"); depois
"Aguardando você" (o que falta pagar, que é uma pendência do dia e por isso fica
também aqui) e "Também hoje" em linhas de 5rem com o play da marca num disco. "Para hoje" ficou só para
o leitor de tela: o cartão já diz o que é, e o título visível empurrava a tecla
para fora da primeira tela do celular. **Medido em 375x812: a tecla termina em 702px
e a barra começa em 735px.** Mexeu no topo do início, meça de novo.

Sem exercício liberado, o mesmo cartão branco diz "Tudo feito por hoje" e quando o
próximo libera; sem tratamento, "Nada para hoje", com a frase do que falta (pagar,
ou esperar um profissional começar).

## A aba Tratamentos (`/tratamentos`)

`TratamentosPage`: a faixa com "Seus tratamentos" e o título do primeiro grupo em
claro (título escuro sobre o verde não lê), e os cartões dele cruzando a onda.
Grupos, nesta ordem e só os que têm item: Aguardando você (falta pagar), Em
andamento, Encerrados (finalizado, cancelado ou recusado). Cada cartão é o
`CartaoDeAcompanhamento` de antes e leva ao tratamento, cujo voltar agora diz
"Tratamentos". Quem não é paciente e abre o endereço volta ao início.

## Tratamento e consultas

As duas abrem com a faixa (título em branco; no tratamento, o voltar, a clínica e
quem atende) e o primeiro cartão cruza a onda. No tratamento, a vista da paciente
é um ramo próprio do `AcompanhamentoPage`; a do profissional não mudou e não lê
mais nada de paciente. Os exercícios ganharam um degrau de letra e raio `2xl`, e
desde 27/10/2026 dizem só o básico: nome, estado, séries e duração. Objetivo,
posição, jogo e frequência foram para o preparo. A
consulta (`ConsultaDoPaciente`, só do paciente) ficou maior: o bloco do calendário,
o título em `--cp-step-1` e "Confirmar presença" na largura toda. Consultas perdeu
o link de voltar ao início, que a barra já dá.

## Exercício e feedback

**O preparo vem antes do jogo** (27/10/2026, pedido do Lucas: o cartão e a lista
dizem o básico, e o detalhe tem um momento seu). `PreparoDoExercicio`, primeira
etapa da `ExecucaoPage`. Duas versões foram recusadas no mesmo dia: a lista de
linhas com ícone e um `Callout` ("péssimo"), e a de quatro linguagens (etiquetas
na faixa, poço de números, blocos de ritmo, notas soltas e aviso), que repetia a
posição e não tinha ordem de leitura ("informações bagunçadas"). A que ficou:

- **Na faixa**, só voltar, nome, objetivo e quem cuida.
- **No cartão, passos na ordem em que o paciente faz**: Posição, Movimento,
  Quanto e Cuidado, todos no mesmo molde (`Passo`: o ícone num disco de 2,75rem,
  título em `--cp-step-1` alinhado ao meio do disco, conteúdo embaixo) e ligados
  por um fio de disco a disco. Um molde só é a regra: informação nova entra como
  passo, nunca como peça de outro desenho.
- **Movimento** leva as instruções e o ritmo: as duas metades lado a lado com o
  nome que o jogo diz ("Estique", "Dobre") e os segundos, cada uma na largura do
  seu tempo (`flex-grow` = segundos). A ida em `--cp-primary-deep` com texto
  branco (AA), a volta em `--cp-tag-bg`.
- **Quanto**: "3 séries de 8 repetições", e embaixo, um por linha, o descanso
  entre as séries e o tempo total.
- **Cuidado** troca o disco e o texto para o trio de aviso.

O vídeo, quando houver, abre o cartão (`VideoDoExercicio` das clínicas). A tecla
"Começar" mora numa barra fixa no pé, a mesma flutuação da `BarraDoPaciente`; o
padding de baixo da página já reserva o lugar dela. **A execução só é pedida ao servidor no "Começar"**: ler e voltar não
cria nada, e enquanto o pedido corre a tecla diz "Preparando…". Feedback pendente
continua desviando para o feedback antes do preparo.

O exercício é a faixa com o nome e as instruções e o minijogo num cartão branco que
cruza a onda. O `Jogador` não mudou, porque ele é também a prévia do profissional.

O feedback tem o pedido do Lucas antes da escala: **"Saber a dificuldade ajuda
Lívia Barros a adaptar o exercício para você."**, num bloco flat em verde de
etiqueta com a lâmpada. O nome vem do acompanhamento, que a execução já carrega e
passa no estado da navegação; sem ele (link direto), a frase diz "o profissional".
A escala de 0 a 5 é uma fileira de seis casas redondas em relevo, com rádios
nativos por baixo (setas do teclado funcionam); a escolhida vira carimbo. **A 375px
cada casa mede 46px**, e é o padding lateral curto do cartão no celular que garante
isso: com o padding de antes elas ficavam em 41px. "Muito fácil" e "Muito difícil" nas pontas; os números do meio não têm
rótulo, porque a spec só define os extremos.

## Piso de letra e o que ficou de fora

Texto que o paciente precisa ler fica em `--cp-step-0` ou acima (o nome dos
destinos da barra é a exceção medida acima: com quatro abas ele desce até
`--cp-step--1` no celular estreito): os dias da cartela, a legenda, o recorde, as pontas da escala e
a linha de clínica e duração das listas. `--cp-step--1` sobrou só em etiqueta
(chip) e no rótulo do campo de observação, que é do design system.

Dois pontos da revisão final ficaram para o Lucas decidir, de propósito:

- **Cartela por tratamento** no lugar da barra dos 7 dias, na página do tratamento.
  A API não manda o estado de cada dia por tratamento (a streak é uma só, de todas
  as clínicas), e montar fez, folga e perdeu no cliente quebraria a regra de só
  exibir o que o servidor decidiu. A barra é decisão de 21/10/2026.
- ~~A capa do perfil na faixa verde~~: feito em 22/10/2026, para todos os papéis
  (`docs/claude/perfil-e-conta.md`).

O resumo com a unidade ("2 séries de 3 repetições") é `resumoParaOPaciente`, em
`formato.ts`; o `resumoDaConfig` sem a unidade continua nas telas do profissional.
