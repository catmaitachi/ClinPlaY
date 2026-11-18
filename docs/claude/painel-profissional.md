# Painel do profissional

Parte do `CLAUDE.md` da raiz. A spec é `spec/frontend/painel-profissional.md`
(decisão F12, 18/10/2026).

> **21/10/2026: o acompanhamento perdeu a barra até a consulta** (ENG-L1). Onde
> este documento fala da barra (a ficha da semana, a lista simplificada, o
> `BarraCurta`, o "esperado hoje"), vale hoje a **adesão dos últimos 7 dias**,
> que no painel é número com etiqueta (`AdesaoCurta`, na coluna "Adesão 7 dias"); a
> ficha da semana não diz mais "N de M na semana" (22/10/2026): no lugar, duas
> linhas de texto, a situação e o último feedback sem a observação (ver DESIGN.md,
> "Ficha da semana em duas linhas"); `situacaoDaAdesao` (80% e 60%) no chip, na atenção e
> no filtro. A barra (`BarraDaSemana`) é só do paciente: o último ponto do gráfico
> por semana inclui hoje e a barra não, e os dois lado a lado se contradiziam.
> `AteAConsulta` foi redesenhada: a próxima consulta (folha de calendário, ou o
> estado "Sem consulta marcada" com "Marcar consulta"); a barra ao lado só na vista
> do paciente (`comAdesao`). Ver DESIGN.md, "Próxima consulta do acompanhamento". O gráfico de
> adesão por semana não mudou.

### A casca

`features/clinicas/layouts/PainelProfissional` é a rota `/clinicas/:clinicaId`
com filhos. Ela carrega UMA vez a lista de clínicas, o painel da clínica e o trilho
ao vivo, e entrega tudo por contexto (`features/clinicas/contexto.ts`,
`useClinicaAberta`). Toda ação chama `recarregar` e a tela inteira se atualiza da
mesma leitura: a linha, o número do menu e o seletor nunca discordam.

- **Grade:** `menu | conteúdo | trilho` sob o cabeçalho. Menu e trilho grudam e
  rolam por dentro; o conteúdo rola com a página. Abaixo de 60rem, menu e trilho
  somem e entram as abas (`AbasDoCelular`).
- **Menu e trilho se separam do meio por UM fio** (`--cp-border-soft`, o mesmo do
  cabeçalho), no fundo da página, sem caixa. A versão com painel de fio em volta e
  fundo próprio foi recusada na terceira rodada (18/10/2026): pesava. No trilho,
  as seções têm respiro e um fio entre elas. `--cp-border-faint` não serve para
  linha estrutural: sobre `--cp-bg` ele quase some.
- **A marca leva ao início** (`/dashboard`), no painel e no `AppLayout`.
- **O menu responde à própria largura**, por container query (`menu-da-clinica`),
  e não à tela: ele estreita pela escolha da pessoa e pela faixa de 60 a 75rem, e
  a regra de "só ícones" é uma só. O `AlternarModoSeguro` também lê esse contêiner.
- **A ficha e a lista simplificada respondem à largura da lista** (contêineres
  `ficha` e `lista-simplificada`): o meio muda de largura com o menu recolhido e
  com o trilho.
- **Criar e entrar em clínica são janelas** (`PortasDaClinica`, sexta rodada),
  abertas pelo seletor de clínica e pelo início sem clínica. A casca
  `PainelSemClinica` e o `MenuSemClinica` da quarta rodada saíram; os endereços
  antigos levam a `/dashboard`.
- **Barra de rolagem não mexe no tamanho de nada**: menu e trilho reservam o lugar
  dela (`scrollbar-gutter: stable`), e a página também, só com o painel na tela
  (`html:has([data-painel])`), para a landing continuar de ponta a ponta. Fina, na
  cor do fio.
- **A aba entra animada**: os filhos da página (`.conteudo > * > *`) sobem com o
  gesto `flutuar-bloco` da landing, escalonados em 60 ms. Só no mount; o `Outlet`
  tem `key={clinicaId}` para trocar de clínica também remontar. As duas vias de
  menos movimento zeram no `global.css`.
- **O marco `<main>` é da casca**, nas duas cascas (`AppLayout` e o painel): o
  acompanhamento é a mesma tela nos dois lados, e com `<main>` próprio ele ficaria
  aninhado dentro do painel.

### O que não pode quebrar

- **A landing tem uma réplica desta tela** (`features/landing/components/TelaDoPainel`,
  20/10/2026): a aba Acompanhamentos em 1440 por 900, com os valores de
  `PainelProfissional`, `MenuDaClinica`, `FichaDaSemana`, `ListaSimplificada`,
  `TrilhoAoVivo` e `BarraDaAba` copiados à mão (o console em `linha` e a tela
  organizada pela semana desde 20/10/2026; o gráfico de adesão ali é um SVG
  desenhado, sem dados). Mudou o desenho de uma dessas peças, mude a réplica.
  O cabeçalho público também é esta barra, pelo mesmo token de altura
  (`--cp-altura-cabecalho`).

- **Item de menu que o cargo não libera some**, não fica cinza. Quem decide é o
  servidor: o menu sai de `itensDoMenu(painel)`, que olha as seções que vieram.
  Rota de seção não liberada redireciona para Pacientes.
- **O que abre formulário ou expande lista é pop-up** (pedido do Lucas, 19/10/2026,
  que mudou a regra anterior de abrir dentro da linha). "Ver 2 feedbacks", "Marcar
  consulta", "Execuções", "Lançar desconto", editar um lançamento, cadastrar um
  contrato: tudo abre em `Dialogo`, a janela que desce do topo, com o botão marcado
  `aria-haspopup="dialog"`. Nada de painel que desliza ou formulário que nasce no meio
  da lista. Confirmação curta de uma ação (encerrar aparelho, desabilitar a conta)
  não é formulário e continua no lugar. Resolvida a ação, a janela fecha e a lista
  troca por View Transition (`useListaComTransicao`), com a ficha ou a linha
  deslizando para a seção certa.
- **A prioridade de atenção é uma função pura** (`atencao.ts`, com teste):
  feedback não lido, consulta por marcar, atrasado. "Quase em dia" não pede
  atenção; a barra já diz. Desde 20/10/2026 ela não organiza mais a tela de
  Acompanhamentos (ver "A tela de Acompanhamentos é a semana"): decide a ação da
  ficha e a contagem do item no menu.
- **O trilho relê sozinho** (`useAoVivo`, a cada 6 s, só com a aba à vista). Com o
  backend, o tempo real do plano 01 troca o relógio por aviso; a tela não muda.
  O que chega novo acende por um instante e é anunciado numa região `aria-live`.
- **Números em selo usam `--cp-primary-deep`** com texto branco (5:1). O verde da
  marca com branco não passa em contraste em texto pequeno.
- **O cargo não leva dourado.** A coroa do responsável usa o verde dos outros
  cargos; a forma do ícone já os distingue. O dourado da tela fica com o que pede
  ação (as etiquetas de aviso), e um selo de identidade não é recompensa.
- **A ficha não repete.** Com ação ("Ver 4 feedbacks", "Marcar consulta"), o
  link diz o motivo e o texto da situação não o repete; a situação fica só com o
  que o link não diz ("Atrasado", "Esperando entrar"). No painel o rótulo é "Atrasado" (pedido do
  Lucas, 20/10/2026); o cartão do paciente continua "Atrás do previsto", mais
  gentil com quem está sendo cobrado.
- **No celular, o seletor mostra só o nome da clínica**, que é o que diz onde a
  pessoa está; o ícone e o cargo ficam na lista aberta.
- **O cabeçalho logado tem altura fixa** (22/10/2026): 4.5rem no desktop e
  `--cp-altura-cabecalho-celular` (3.75rem) abaixo de 60rem, no painel, na
  administração e no `CabecalhoApp`. No celular a grade do painel é
  `var(--cabeca) 1fr`, e NUNCA `auto auto`: com o `min-height: 100dvh`, a sobra de
  uma página curta ou carregando se dividia entre as duas linhas e o cabeçalho
  chegava a 225px. Na linha do celular, marca de 1.5rem, retrato de 44px, o
  seletor fica com o que sobra e corta o nome, e abaixo de 30rem o selo da demo
  vira só o play (a palavra fica para o leitor de tela).
- **A lista do seletor de clínica, no celular, se pendura na barra do cabeçalho**
  (a `.area` fica `static` e a barra, que é sticky, a contém), de margem a margem.
  Pendurada na borda direita do gatilho, que termina antes do retrato, ela
  crescia para a esquerda e saía da tela.
- **O console da aba (`BarraDaAba`) na pilha não fica sempre no nível 0**
  (22/10/2026): os outros módulos quebram por dentro, mas o período (setas, mês e
  "Hoje") não, e na Agenda ele media 371px num andar de 325. `escolherArranjo`
  pega o primeiro nível em que o período cabe sozinho (com teste), e na pilha o
  compacto só alcança o período: as ações têm o andar inteiro e ficam com o nome.
  O nome do mês reserva 9.5rem ("Novembro de 2026" mede 9rem), não mais 11.
- **Acompanhamentos no celular** (22/10/2026, escolhidas num ensaio): a ficha da
  semana é a "Faixa do dia" e a lista simplificada é a "Coluna de números" (o
  desenho está no DESIGN.md). Tudo mora nas container queries que já existiam
  (`ficha` abaixo de 46rem, `lista-simplificada` abaixo de 40rem); o desktop não
  mudou. O que o TSX ganhou para isso: o ícone da faixa (escondido no
  calendário de pé), `data-vazio` no gráfico sem ponto e `data-situacao` no
  invólucro do `AdesaoCurta`, que a lista lê para colorir o número. A legenda da
  lista é conteúdo gerado com texto alternativo vazio: quem lê a tabela é o
  `thead`. Mudou a ficha, a réplica da landing (`TelaDoPainel`) é de 1440px e não
  precisa acompanhar.
- **No acompanhamento, quem conduz vê o paciente primeiro** (22/10/2026): a foto
  grande, o nome do paciente como `h1` e embaixo o nome do acompanhamento com a
  situação (`CabecaDoTratamento` com `paciente`). O DTO do acompanhamento só traz o
  nome, então a foto vem do painel aberto (a linha da lista, ou o cadastro) e, com a
  permissão de pacientes, a linha "Paciente há N" e o link "Ficha do paciente".
  Fora do painel, ou sem foto, o círculo cai nas iniciais. A vista do paciente não
  mudou: o título é o acompanhamento e a linha embaixo diz a clínica e quem conduz.
- **O modo seguro relê TODAS as consultas abertas** (22/10/2026). O interruptor
  relia só o painel (`aberta.recarregar`), e a página de detalhe (paciente,
  acompanhamento) tem a própria `useConsulta`: ligado o modo, ela seguia com foto,
  contato e observação. Agora ele chama também `relerConsultas()`
  (`hooks/useConsulta.ts`), que faz toda `useConsulta` montada reler; com
  `useUltimoValor`, a tela troca o dado sem piscar o esqueleto. O que muda a
  resposta do servidor sem mudar o caminho usa o mesmo aviso.
- **A ação que fecha a janela da ficha é a tecla 3D** pequena ("Marcar", "Marcar
  como visto"): só uma janela abre por vez, então há no máximo uma tecla na tela.
  A ação mora em `AcaoDoAcompanhamento` (o botão e a janela), fora de qualquer
  desenho de lista.

- **O trilho recolhe por seção** (`clinplay:trilho-fechadas`, `localStorage`). O
  anúncio do que chegou fica FORA das seções, para valer mesmo com elas recolhidas.
- **Pedidos com botões só de ícone**, sempre com `aria-label` ("Aprovar Renata
  Costa") e `title`; o alvo de 44px vem de um `::after` que não engorda a linha.
- **A lista do seletor é enxuta**: ícone do cargo, nome, pendências ou a marca da
  aberta. O cargo por extenso fica no detalhe do profissional.

### Detalhes e edições

- **A aba Clínica junta os dados e as estatísticas** (pedido do Lucas, 21/10/2026).
  Eram duas abas da mesma permissão que repetiam os mesmos números; agora é uma tela
  (`DadosDaClinicaPage`) e a `EstatisticasPage` do painel saiu (a do `/admin` é
  outra e fica). As células, no bento: **Hoje** (as quatro contagens do painel, que
  aparecem na hora e levam à aba delas; quando as estatísticas chegam, cada número
  ganha o detalhe embaixo do nome: "3 atendendo, 1 pedido"), **Adesão** em
  destaque, **Dados**, **Andamento** (os números dos acompanhamentos, só leitura;
  "Ativos" não entra porque está em "Hoje"), **Inícios por mês** e **Quem atende**
  (o `BarChart`, de ponta a ponta: os doze meses não cabem em duas colunas, e o
  gráfico rola na horizontal quando falta largura). Até as estatísticas chegarem,
  cada célula delas segura o lugar com a `Reserva`. O endereço `/estatisticas`
  leva a `/clinica`.
- **Toda tela de detalhe é bento** (pedido do Lucas, 21/10/2026; padronizado no
  mesmo dia): Clínica, Paciente, Profissional, Exercício, Contrato, Contracheque,
  Rescisão e o Acompanhamento (os dois lados) trocaram o quadro de duas colunas
  (`DuasColunas`) por células (`Bento` e `Celula`, no `MoldeDoDetalhe`). `DuasColunas`
  e `Bloco` continuam exportados, mas nenhuma tela os usa mais; tela de detalhe nova
  nasce em bento. As regras:
  - **A célula é superfície lisa** (`--cp-surface`, fio `--cp-border-soft`, raio
    `2xl`), porque só se lê; ela não sobe nem acende no hover. O que leva a algum
    lugar está DENTRO dela (os números de "Hoje", as linhas de acompanhamento), com
    o realce que desliza. Dentro, nada de caixa: caixa dentro de caixa pesa.
  - **Três materiais de célula** (`material`): `superficie`, a branca de leitura (o
    padrão); `fundo`, a mesma no `--cp-bg`, para o que tem peça em relevo dentro (o
    formulário da rescisão: campo afundado e seletor só leem sobre o fundo); e
    `solta`, que só põe no lugar, para bloco que já é cartão (o pagamento, a resposta
    à proposta, os exercícios da paciente, cada um o seu cartão). A `Pilula` passa
    sobre o branco, porque leva o próprio fundo e fio.
  - **Uma célula em destaque por tela**, no verde-claro das etiquetas (`--cp-tag-bg`)
    e sem sombra: o número que importa ali (a adesão na clínica, os acompanhamentos
    ativos no paciente e no profissional, as prescrições ativas no exercício, o
    salário no contrato, o líquido no contracheque), em `NumeroGrande`. A outra
    célula de número ("há 14 dias", "há 6 meses", de `tempoDesde`) fica branca.
  - **Um desenho só para número, nos dois tamanhos** (segunda rodada, pedido do
    Lucas: "está feio como o conteúdo é disposto dentro dos blocos"): o ícone num
    círculo de 2rem NA LINHA do nome, o valor grande embaixo e o detalhe por último.
    Antes o ícone tinha uma linha só dele e cada número ficava alto e vazio. O
    `NumeroGrande` (`icone`, `rotulo`, `valor`, `detalhe`) se divide pela célula: o
    nome em cima, o valor assentado embaixo (o espaço que sobra fica entre os dois),
    e o valor encolhe com a célula (`min(step-5, 12cqi)`), porque dinheiro não cabia
    no degrau 5 numa coluna.
  - **A ficha numa célula a partir de 30rem vai em duas colunas**, com o fio entre
    as linhas de dois; na célula estreita, uma por linha, como antes.
  - **Quem arruma é a página**: cada uma tem `.areas` com `grid-template-areas` por
    consulta de contêiner `bento`, em duas colunas a partir de 30rem e três a partir
    de 46rem. A célula leva a área em `--area`, que só vira `grid-area` a partir de
    30rem E num `Bento` com `className` (`data-arranjo`): uma área nomeada que a
    grade não declara jogava todas as células na mesma linha implícita, umas sobre
    as outras (aconteceu no celular). Sem arranjo (a paciente), as células ficam em
    pilha. Abaixo de 30rem, uma coluna na ordem do DOM, então a ordem do JSX é a do
    celular. Célula opcional (o pagamento) pede dois arranjos, com e sem ela: uma
    área declarada e vazia deixaria o vão da linha.
  - **Arranjar pela altura**: célula que desce por várias linhas ao lado de outras
    curtas sobra vazia embaixo (os dados da clínica, na primeira versão). Lista e
    gráfico largos vão de ponta a ponta; o que tem a altura de dois vizinhos desce
    ao lado deles (os ajustes do exercício, ao lado do vídeo e da dificuldade).
  - **`Numeros` é uma matriz** (terceira rodada, pedido do Lucas: "Hoje" e
    "Andamento" estavam feios, os números soltos num 2 × 2 sem estrutura e um vazio
    embaixo do "Hoje", esticado pelos Dados): sempre dois a dois, de borda a borda da
    célula, divididos por fios em cruz, e cada quadrante com a altura toda
    (`grid-auto-rows: 1fr`, a célula em `auto 1fr`), então o vizinho mais alto não
    deixa vazio. Em cada quadrante, o nome em cima e o valor (degrau 4, que encolhe
    com a célula) assentado embaixo. Em célula estreita (até 26rem) o ícone sobe
    para cima do nome: ao lado, "Acompanhamentos" passava do fio. Só o número que é
    link acende no hover (o realce procura `a.numero`): no "Andamento", que só se
    lê, o realce prometia um clique que não existia (pedido do Lucas). O
    `EditorDePermissoes` abre em duas colunas a partir de 36rem de célula, e o hover
    dele passou a ser `--cp-bg`, porque o branco sumia na célula branca.
  - **O realce que desliza pinta com `--cp-bg` dentro das células** (`--realce-fundo`
    na `.celula`; `--cp-surface` na célula `fundo`): o padrão dele é a superfície, e
    na célula branca o hover das listas e dos números não aparecia.
  - **Exercício**: as peças do `MoldeDoExercicio` soltas em células (vídeo, ajustes,
    dificuldade, instruções e cuidados, estes dois separados pela prop `parte` de
    `OrientacaoDoExercicio`); as janelas de Prévia, Ajustar e os formulários seguem
    no molde. As prescrições ativas saíram da etiqueta da cabeça para a célula de
    destaque. No profissional, "Na clínica desde" e "Acompanhamentos ativos" saíram
    da ficha para as células de número, e a ficha ganhou o cargo. A tabela de tempos
    alinha o valor à direita (o comentário dela já dizia isso) e o rótulo perdeu
    folga: na coluna estreita, "Estique · 3 s" quebrava.
  - **Clínica**: "Inícios por mês" virou `LineChart` (pedido do Lucas), o mesmo da
    adesão; "Quem atende" segue no `BarChart`, porque compara pessoas e não tempo.
  - **Acompanhamento**: no profissional, o pagamento (quando há preço) de ponta a
    ponta, a consulta e a adesão lado a lado e os exercícios numa célula larga com o
    carrossel. O pagamento é desenhado como célula (`PagamentoNoPainel`: superfície
    branca, o título no desenho das células, o valor no degrau 3 e as notas depois de
    um fio); a resposta à proposta e o pagamento da paciente também passaram ao
    branco. Na célula dos exercícios, o cabeçalho ("Exercícios", "Adicionar
    exercício" e as abas do carrossel) fecha numa faixa: o `Carrossel` com `naCelula`
    põe um fio de borda a borda embaixo das abas e mais respiro do lado do item
    (pedido do Lucas: o cabeçalho emendava no nome do exercício e nos gráficos). O
    `PrescricaoDetalhada` perdeu a moldura própria, porque mora nessa célula. Na
    paciente, uma pilha: a resposta à proposta ou o pagamento, a consulta, os
    exercícios (solta) e o histórico. O nome do exercício da paciente pede 10rem
    antes de dividir a linha com o estado; espremido, quebrava palavra por palavra.
  - **Folha**: o contrato tem o salário em destaque, o tempo de casa, a ficha e o
    desligamento; o contracheque, os lançamentos à esquerda com o líquido e o resumo
    ao lado e os descontos legais de ponta a ponta; a rescisão, o desligamento em
    duas colunas (no fundo) e a conta ao lado.

- **Lista leva ao detalhe; detalhe edita ali mesmo.** Pacientes, Profissionais e
  Exercícios seguem o mesmo molde (`pages/secoes.module.css` para as listas,
  `pages/detalhe.module.css` para os detalhes). Editar é um link "Editar" que troca
  a leitura pelo formulário na mesma página; a tecla 3D é o "Salvar".
- **Detalhe do profissional** mostra os tratamentos que ele conduz na clínica
  (`TratamentosVinculados`, o mesmo do detalhe do paciente, com "com {paciente}").
- **Desativar pede confirmação e diz a consequência** (`GestaoDoVinculo`):
  tratamentos suspensos para paciente; tratamentos a repassar para profissional.
  Reativar é direto, porque devolve tudo.
- **Permissões** (`EditorDePermissoes`): uma por linha, com o ícone do item do
  menu que ela abre (`ICONE_DA_PERMISSAO`) e o `Interruptor` do design system, o
  mesmo do modo seguro. Vale no toque: muda na hora, grava e, se o servidor
  recusar, volta. O travado diz por quê; o responsável aparece com tudo ligado e
  travado. Depois de gravar, a chave do componente muda e ele remonta do servidor.
  **Passar a posse** (RF35, 18/11/2026) é pílula na cabeça do detalhe, ao lado de
  "Desativar", só para o responsável (`PassagemDePosse`); quem recebe vê o pedido no
  alto do painel (`PosseRecebida`). As regras estão em "Passagem de posse (RF35)" de
  `clinica-exercicios-tratamentos.md`.
- **Foto do paciente** (`RetratoDoPaciente`): a foto quando o servidor manda
  `avatar`, senão as iniciais. O modo seguro anula `avatar` no servidor (IDE-18);
  a tela não decide nada. Na demo, cinco pacientes têm uma silhueta em SVG.
- **Prévia do exercício** (`PreviaDoExercicio`): um poço com o resumo e "Ver
  prévia"; tocado, o mesmo `Jogador` do paciente roda ali dentro, sem registrar nada.
- **Criar e editar clínica usam o mesmo formulário** (`FormularioDaClinica`),
  genérico na resposta do envio. CNPJ é opcional (CLI-Q1).
- **Histórico tipado**: o ícone sai de `tipo`, e autor e alvo viram link só quando
  o cargo abre a tela de destino (pacientes, profissionais, exercícios); sem a
  permissão, ficam como texto, para não levar a um 403.
- **Agenda** (módulo à parte desde 21/10/2026, `features/agenda/`; o que mudou está
  em `docs/claude/agenda.md`): o calendário do mês (`calendario.ts`, função pura testada;
  `CalendarioDoMes` é uma `<table>` com botões por dia, e por container query vira
  pontos no celular), com as consultas do dia escolhido embaixo
  (`ListaDeConsultas`). A lista por dia saiu na quarta rodada; a chave
  `clinplay:agenda-modo` ficou órfã nos navegadores, sem efeito. Tocar numa consulta
  abre os dados dela (`DetalheDaConsulta`); a de outro profissional só muda com a
  permissão de agenda. "Marcar" e "Horários" ficam na barra da aba.
- **As consultas do dia são um eixo de horas** (o "Relógio do dia", 21/10/2026,
  pedido do Lucas depois do ensaio do trilho, que ficou como estava). A hora cheia
  numa calha de 3rem à esquerda, escrita só na primeira consulta de cada hora, e um
  fio `--cp-border-soft` vertical que liga o dia; a hora nova abre `--cp-space-4`
  de respiro. No dia de hoje, a **marca do agora** (um traço navy de 3px, com a hora
  numa pílula navy e um ponto no fio) fica
  entre a última que passou e a próxima, e anda na virada de cada minuto
  (`useMinutoAtual`, que só liga com consulta hoje e relê ao voltar para a aba; a
  marca é um `li` com `aria-label` "Agora, 14:12", fora de `aria-live`, para o
  leitor de tela não ouvir o relógio). A próxima ganha contorno `--cp-primary` e
  "em 18 min" em `--cp-primary-text` antes do tratamento; a que passou desce um tom
  (`--cp-text-soft`) e continua clicável. Não há "atendida" nem "em andamento": a
  consulta não tem duração nem registro de atendimento, e a tela não inventa. O
  cartão passou a mostrar o tratamento (e "com {profissional}" na de outro). A
  ordem e os estados são `eixoDoDia` (`relogio.ts`, puro e testado); a consulta na
  hora exata ainda é a próxima, com a marca antes dela.
- **Dia sem consulta na Agenda é `DiaSemConsulta`** (20/10/2026, pedido do Lucas),
  e não o `SemResultado`: nada foi escondido, o dia está livre. A peça é a folha
  do próprio dia (mês e número escolhidos, horários tracejados, o play da marca no
  canto), que cai no lugar a cada dia escolhido. O título muda com o tempo ("Hoje
  está livre", "Dia livre", "Nenhuma consulta neste dia" no passado). A saída é
  marcar ou andar: "Marcar neste dia" (em dia que ainda vem; desde 21/10/2026 a
  consulta se marca na Agenda) e "Próxima: qui, 22 de out", que pula ao primeiro
  dia com consulta depois do escolhido (trocando o mês se preciso).
  `ListaDeConsultas` aceita `vazio` como nó por isso.
- **Histórico e Acompanhamentos zerados pela busca usam o `SemResultado`** (ver
  `design-system.md`). No Histórico, o resumo "N registros" do cabeçalho some
  quando zera, para não repetir a frase do estado.
- **Toda aba começa pela `BarraDaAba`** (`components/BarraDaAba`), Agenda
  inclusive. Desde 20/10/2026 (pedido do Lucas: "título numa linha, comandos em
  outra, cara de painel de controle") ela tem DUAS linhas. Em cima, o nome da aba
  como h1 (`TextoFlutuante aoMontar`), com a `etiqueta` do estado ao lado (a folha
  "Aberto" dos Pagamentos: lê-se, não se toca) e, à direita, o mostrador do filtro
  (`filtros.resumo`, "4 registros", fora do console para a resposta aparecer sem
  mexer no arranjo). Embaixo, o **console**: uma placa no fundo da página
  (`--cp-bg`, para o neumorfismo das peças valer), com fio `--cp-border-soft`,
  brilho fino na borda de cima e raio concêntrico ao das pílulas. Dentro, até
  quatro **módulos** na ordem fixa, separados por uma divisória vertical:
  `contexto` (Meus/Da equipe), `consulta` (busca, "Filtros" e o × de limpar), as
  ações (`children`: "Novo", "Convidar") e o `periodo`. A busca é a parte
  elástica (base 0 no flex: com a base natural, o `flex-wrap` quebrava a linha
  mesmo cabendo) e, no console, tem a altura das peças (44px, não os 46.5 do
  campo de formulário), para toda placa medir o mesmo. Sem consulta, o último
  módulo vai para a ponta direita. A prop `aoLadoDoTitulo` saiu.
- **Agenda e Pagamentos têm o mesmo console** (pedido do Lucas: "padronizar"): o
  `SeletorDeMes` do design system (setas, o nome e a pílula "Hoje") no módulo
  `periodo`, sempre na ponta direita; à esquerda, "Minhas/Da equipe" na Agenda e as
  ações da folha em Pagamentos. O `SeletorDeCompetencia` da folha e o seletor
  próprio da Agenda saíram. Na Agenda, o "Hoje" também escolhe o dia; nos
  Pagamentos, volta à competência atual.
- **O console não quebra linha por acaso** (pedido do Lucas: "evitar saltos para
  duas linhas, ou ao menos ficar bonito nesses casos"). `useArranjo` mede a
  largura natural de cada módulo em quatro níveis de compacto (a placa passa um
  instante a `data-medindo`, tudo numa linha e a busca em 9rem, e volta antes da
  pintura) e `escolherArranjo` (`arranjo.ts`, puro e testado) escolhe o desenho.
  Antes de sair da linha, o console ENCOLHE (escolha do Lucas, segunda rodada do
  dia: "tudo no console, compacta"; e "isso deve valer para todos os consoles"):
  nível 1, "Filtros" só no ícone; nível 2, as ações e o "Hoje" também, cada um
  um alvo redondo de 44px com a dica embaixo ao apontar ou focar (`data-dica` da
  `Pilula`, tinta invertida); nível 3, o nome do mês encurta ("Out 2026"). Vale
  para toda pílula nos módulos de ações e de período, então aba nova que use
  `Pilula` já encolhe. Assim, com menu e trilho abertos em 1280, toda aba fica
  numa linha. Só se nem o nível 3 couber (abaixo de ~420 a 560px de placa,
  conforme a aba) vêm os outros desenhos, com os rótulos de volta: `andares` (contexto e ações em cima, a consulta embaixo, de ponta a
  ponta, só quando há os três e nenhum período); `pilha` (um módulo por andar).
  Entre andares, um fio de ponta a ponta da placa no lugar da divisória. Nos
  andares e na pilha a placa é grade SEM `row-gap`: o vão iria também para a
  linha da gaveta fechada (uma trilha não encolhe abaixo de zero) e a placa saía
  20px mais alta; quem abre o vão é a margem de cima de cada módulo. Na pilha estreita (placa
  com menos de 40rem) as peças de contexto e ações esticam para fechar a linha; o
  que só se lê (`span`) não estica. A consulta já reserva 5rem para a contagem e
  o ×, para escolher um filtro não trocar o arranjo. Entre módulos, 8px de cada
  lado da divisória.
- **Os filtros são uma gaveta dentro da placa**, depois de um fio, e deslizam
  (pedido do Lucas: "com animação, não seco"): a linha da grade vai de 0fr a 1fr
  em `--cp-dur-slow`, o conteúdo esmaece junto, e fechada ela mede zero e fica
  `inert`. O respiro da gaveta mora num filho (`.painel` dentro de `.recorte`),
  senão o padding não colapsa. Na linha, a base da gaveta passa 1px da placa: com
  ela exata, a gaveta cabia na primeira linha do flex ao lado de uma consulta de
  base 0 e a esmagava (o Histórico, que só tem consulta, ficou sem console). Ao medir, a gaveta NÃO pode ganhar `display: none`:
  isso apaga o ponto de partida da transição e ela abre seca. `GrupoDeFiltro`
  (radiogroup, não fieldset, porque legenda de fieldset não entra na grade) e
  `LinhaDeFiltro` (para um select) põem o nome numa coluna de 8rem e as opções
  ao lado; com a placa estreita, o nome sobe. No celular o botão fica só no
  ícone.
- **Hover das listas desliza** (`useRealceDeslizante`): menu, menu sem clínica,
  seletor, trilho (consultas e "Feito em casa"), Pacientes, Profissionais,
  Exercícios e `AcompanhamentosVinculados`. Os cartões de Tratamentos mantêm o
  levantar, porque são cartões separados, não linhas de uma lista.
- **A tela de Acompanhamentos é a semana** (pedido do Lucas, 20/10/2026, escolhida
  num ensaio de seis layouts, o "Semana" com a ficha "Agenda"). A lista se organiza
  pela próxima consulta, que é até onde vai a barra de cada paciente
  (`porSemana`, em `semana.ts`, puro e testado), em quatro seções:
  - **Esta semana** (hoje e os seis dias seguintes, da consulta mais próxima),
    título maior que o das outras, uma `FichaDaSemana` por paciente na largura
    toda: à esquerda o bloco de calendário (o dia, o número e a hora; o de hoje
    preenchido em `--cp-primary-deep`), no meio o paciente, "17 de 21 feitas" com
    a situação AO LADO ("Atrasado", "Esperando entrar", "Esperando pagamento", "N feedbacks novos" quando
    não há botão que diga), a barra até a consulta, o último feedback em pontos e a
    ação; à direita o gráfico de engajamento DO TRATAMENTO, a adesão por semana
    (`LineChart`, os `GraficosDto` de cada acompanhamento, carregados por ficha).
    Estreita, o calendário fica ao lado do paciente e o gráfico desce.
  - **Sem consulta marcada** (ícone âmbar): a última passou ou nunca houve uma.
  - **Mais adiante** (ícone `event_upcoming`, verde: ali está tudo em ordem):
    consulta depois da semana.
  - **Encerrados**, recolhidos (abrem sozinhos com busca ou filtro).
  As três últimas são a `ListaSimplificada`, com o título a `--cp-space-5` da
  tabela (mais que os 12px da semana: a tabela traz o próprio cabeçalho logo
  abaixo, e colados os dois títulos se embolavam): uma tabela só com o paciente, a barra
  e a data da próxima consulta ("Por marcar", "Esperando entrar", "Esperando pagamento"); nos encerrados,
  como terminou. Sem botão de ação nela (pedido do Lucas): a ação fica na ficha,
  e quem está ali abre o acompanhamento pelo nome. Quem aguarda aceite e já tem
  consulta entra pela data. A `LinhaDePaciente` e os blocos "Pedem sua atenção" e
  "Em andamento" saíram.
- **Acompanhamentos, Meus e Da equipe:** `acompanhamentosDaEquipe` só vem com a
  permissão de acompanhamentos, e o `Segmentado compacto` só aparece com ela. Na
  equipe, a ficha e a lista põem quem conduz no título ("Lombalgia crônica, com
  Rafael Moreira") e a ação, que é dele, some; o feedback novo vira etiqueta.
  Filtro de engajamento = `situacaoDaAdesao` (a adesão dos últimos 7 dias, ENG-L1).
- **Novo acompanhamento** (`NovoAcompanhamento`, "Novo" na barra), em dois passos
  desde 22/10/2026 (ACO-L1): paciente (a busca da agenda, com "paciente novo" e o
  contato), nome e preço; depois os exercícios. Não há mais proposta: a nota diz se
  começa agora, quando ele pagar ou quando ele entrar pelo convite. Ver
  `docs/claude/convites.md`. Com a permissão de acompanhamentos (RF11, 18/11/2026),
  o primeiro passo ganha **"Quem conduz"** (`SelectField`, "Você" por padrão, os
  colegas da `profissionais-para-acompanhar`), e o segundo diz "Conduzido por
  Fulano" acima da lista. Sem a permissão o campo não aparece; quem decide se ele
  existe é a presença de `acompanhamentosDaEquipe` no painel, a mesma regra do
  "Da equipe".
- **Convidar** (`Convidar`, na barra de Pacientes e de Profissionais): nome, WhatsApp e
  e-mail; o papel vem da aba e a permissão é a dele (CLI-08). Paciente vira paciente
  sem conta na hora. O sistema manda o link; a resposta diz se saiu e oferece "Copiar
  link"; o convite vale 30 dias.
- **Busca nas listas**: `busca.ts` (pura, testada) filtra no navegador o que o
  painel trouxe, sem acento e por palavras. Profissionais também acha pela
  permissão; Exercícios, pelo minijogo. Em Acompanhamentos, com busca, a seção de
  encerrados abre sozinha. Filtros: situação (Pacientes), situação e o que gere
  (Profissionais), minijogo (Exercícios, só com mais de um).
- **As listas usam a largura do meio**: nada de `max-width` na página; a linha
  responde à largura da lista (contêiner `tabela`, `--colunas`) e, larga, espalha
  os dados em colunas alinhadas de linha a linha. Cada linha tem 4.5rem de altura
  mínima: respiro pedido na quarta rodada.
- **Toda tabela tem o cabeçalho padrão** (pedido do Lucas, 20/10/2026): Pacientes,
  Profissionais, Exercícios, Pagamentos, Contratos e a `ListaSimplificada` de
  Acompanhamentos. Nas listas em grade é `secoes.cabecalho` (um `li` com
  `aria-hidden`, na MESMA grade dos registros, um `secoes.rotulo` por coluna e
  `data-direita` nas colunas alinhadas à direita); na `ListaSimplificada` são os
  `th`, com os mesmos valores. O primeiro rótulo ("Paciente", "Profissional",
  "Pessoa") começa no início da linha, em cima da foto, ocupando a coluna dela e a
  do nome (pedido do Lucas). O rótulo é `--cp-step--1`, 700, `--cp-text-soft`, e
  um fio `--cp-border-soft` fecha o cabeçalho. Estreito, as colunas viram texto embaixo do nome e o cabeçalho some.
  Entre colunas, 24px (`--cp-space-6`): "espaço confortável entre os textos". O
  dado não repete o rótulo (Pacientes mostra "9 ago 2026" sob "Desde").
  Profissionais tem as colunas de Pacientes (Desde, Acompanhamentos com "5
  ativos", Situação com Ativo ou Desativado) e a mesma grade; o cargo e as
  permissões ficam no detalhe, e a busca e o filtro continuam achando por elas.
  Exercícios tem só Minijogo e Prescrições ("2 ativas"); séries e intervalo ficam
  no detalhe. Estreito, o minijogo volta para baixo do nome e as prescrições
  dizem do que são ("2 prescrições ativas"), porque ali não há cabeçalho. O
  `.soEstreita` é mais específico dentro do `.registro`, senão o `.chips`,
  declarado depois, o mostraria no largo.
- **O `--modelo` nunca usa `auto` nem `max-content`**: cada linha é uma grade
  própria, e uma coluna que mede o próprio texto muda de largura de linha para
  linha ("Ativo" e "Desativado") e desalinha a tabela do cabeçalho. Mínimo fixo e
  `fr` (Pacientes, Pagamentos e Contratos foram corrigidos assim).
- **Histórico** (`historico.ts`, puro e testado): termo na barra; categoria em
  pílulas com contagem (só as que têm evento) e quem fez, dentro dos filtros.
  Filtrando, quantos registros sobraram aparece à direita do título
  (`filtros.resumo` da `BarraDaAba`). Entre o dia e os eventos, `space-5`; entre dias, `space-6`. O
  tratamento como alvo vira link quando o cargo o abre.
- **Agenda**: "Minhas/Da equipe" é o `Segmentado` `compacto`, no contexto do
  console; o mês e o "Hoje" ficam na ponta direita (`SeletorDeMes`).
- **Tratamento visto pelo profissional** (`VistaDoProfissional`): barra até a
  consulta de ponta a ponta e a adesão por semana embaixo, em coluna. Cada
  exercício (`PrescricaoDetalhada`): minijogo, estado de hoje e tendência
  (`resumo.ts`, testado: 2 últimas notas contra as 2 anteriores) em etiquetas sob
  o nome; largo, duas metades da mesma altura, a ficha e o poço dos números à
  esquerda (grade `auto-fit`, então o poço tem a largura exata da ficha; os
  números em flex, cada um na largura do próprio texto) e o `LineChart`
  `preencher` à direita; instruções e cuidados a um toque, embaixo. Gráfico de
  evolução é LINHA; barra fica para comparar coisas lado a lado.
- **Execuções por exercício** (quinta rodada): a seção única saiu; cada
  `PrescricaoDetalhada` tem, ao lado de "Instruções e cuidados", o botão
  "Execuções N" com "M novas" visível no botão, e a `ListaDeExecucoes`
  (`semExercicio`) abre em janela ("Execuções de Ponte de glúteo", desde 19/10/2026). A nova traz "novo" e o botão redondo de visto à
  esquerda da nota; "Marcar as M como vistas" só com mais de uma. O visto só
  aparece para o profissional do tratamento (`meu`, do servidor).
- **Janelas que descem do topo** (`Dialogo`): renomear, marcar ou trocar a
  consulta (o `FormularioDeConsulta` da agenda: marcar manda só o
  `acompanhamentoId`; trocar remarca a `proximaConsultaId`; só quem conduz) e
  finalizar são pílulas iguais na cabeça (finalizar só muda a
  tinta); ajustar e adicionar exercício usam a janela larga. A regra "nada de
  modal" continua valendo para a ação do momento na lista de Tratamentos.
- **O dia da consulta se escolhe na agenda** (`EscolhaNaAgenda`, pedido do Lucas,
  20/10/2026), em todo marcar e remarcar, que desde 21/10/2026 são um formulário só
  (`features/agenda/components/FormularioDeConsulta`), sempre em janela larga: à
  esquerda o mês do profissional no `CalendarioDoMes` com o `SeletorDeMes`, os dias
  passados desligados (`aPartirDe`); à direita, depois de um fio, o dia escolhido
  por extenso, o que já está marcado nele ("esta consulta" na que está sendo
  trocada) e o horário. O campo de data saiu; o botão fica desligado até haver dia.
  A agenda vem da `minhaAgenda` do painel (`useClinicaAbertaSeHouver`), ou da
  `agendaDaEquipe` filtrada quando se marca para outro profissional (prop
  `consultas`); fora do painel o calendário vem vazio e a escolha funciona igual. A grade é filha do
  contêiner (`.escolha` > `.grade`): um contêiner não consulta a si mesmo.
- **Prévia ao prescrever**: `FormularioDePrescricao` põe o formulário à esquerda
  e, à direita, `PreviaDoExercicio formato="celular"` dentro do `Celular` (que
  saiu da landing para o design system), com os tempos e os nomes da ida e da
  volta do formulário (chave por eles: mudou um, a prévia volta ao início).
  Estreito, o celular desce para antes dos botões.
- **Nomes da ida e da volta** (`CamposDasAcoes`, no exercício da biblioteca e na
  prescrição): `acoes` vai da prescrição ao início da execução, e o `Jogador` os
  mostra no lugar de "Ida" e "Volta" (`rotuloDaFase(fase, acoes)`). Vazio vira o
  padrão no servidor; até 16 letras.
- **Mudar o tratamento** (`podeEditar` vem do servidor: o profissional dele ou
  quem tem a permissão, enquanto proposto ou ativo): renomear e finalizar na
  cabeça (`CabecaDoTratamento`, finalizar com confirmação que diz a
  consequência), ajustar cada exercício e adicionar da biblioteca
  (`FormularioDePrescricao`, que copia os tempos recomendados ao escolher). Tudo
  entra no histórico. Remover exercício ficou de fora: no backend ele é
  `removida_em` (plano 08), e a demo não tem como tirar uma prescrição sem
  reescrever o passado. **"Passar"** (RF11, 18/11/2026) é a pílula do meio, entre
  renomear e finalizar, só com `podeTrocarProfissional`: a janela diz quem conduz
  hoje, que o paciente não aceita de novo e que as consultas marcadas ficam na
  agenda de quem as tinha, e escolhe na equipe ativa menos quem já conduz. As
  regras estão em "Acompanhamentos de outros profissionais (RF11)" de
  `clinica-exercicios-tratamentos.md`.
- **A tela do tratamento avisa o painel** por `useClinicaAbertaSeHouver`: fora do
  painel (paciente) não há contexto, e dentro ele recarrega a lista da clínica.
- **"Acompanhamentos" é o nome na tela** (sexta rodada, a pedido do Lucas; da
  segunda à quinta foi "Tratamentos"), inclusive a permissão `ACOMPANHAMENTOS`, o
  menu, os títulos e as mensagens da demo. O endereço continua `/tratamentos` e
  os nomes no código (`TratamentosPage`, `CabecaDoTratamento`) também: trocar
  quebraria links salvos e não muda nada para quem usa. Landing e páginas
  institucionais ficam como estão ("tratamento de dados" é outro sentido).
- **Cartão do exercício enxuto** (sexta rodada): a receita em duas linhas corridas
  (minijogo, séries, ida e volta com os nomes, descanso; intervalo, duração,
  desde), com o ponto no fim de cada dado para a quebra não começar por ele; os
  três números grandes sem caixa; "Ajustar" é `Pilula`; "Marcar as N como
  vistas" fica na linha do botão de execuções.
- **Popups**: rodapé `AcoesDoDialogo`, com "Cancelar" e a confirmação à direita;
  finalizar confirma com a tecla `perigo`.
- **"Esperado hoje" no fim da barra**: a legenda da `BarraAteAConsulta` é um `<p>`,
  e o global limita parágrafo a 65ch; ela ganhou `max-width: none`.

Sétima rodada (18/10/2026):

- **Menu largo de 16rem** (foi 18 na sétima rodada e voltou a 16 em 21/10/2026):
  "Acompanhamentos" com a contagem não cabia nos 16 com o texto antigo, e a `li` da
  grade crescia até o mínimo do conteúdo, empurrando o item até a borda. A lista é
  `grid-template-columns: minmax(0, 1fr)`: rótulo longo encurta com reticências em
  vez de vazar.
- **Menu compacto** (21/10/2026, pedido do Lucas: "barra lateral muito grande,
  textos grandes e bola de número também"; no degrau -1 ficou pequeno, e subiu meio
  degrau): rótulo entre os degraus -1 e 0 (`calc((step--1 + step-0) / 2)`, uns
  14,8px) em 600 (o ativo em 700), ícone de 1.2, linha de 42px com o alvo de 44px
  por um `::after` que avança 1px sobre o vão de cada lado, e o selo de 22px com o
  número no degrau -2. Com o texto menor, "Acompanhamentos" com o selo cabe em 16rem,
  e o menu voltou a essa largura. A réplica da landing (`TelaDoPainel`) recebeu os
  mesmos valores.
- **"Feito em casa"**: a nota é o `Dificuldade` das execuções (os cinco pontos e o
  número), na segunda linha, à direita, embaixo da hora (que também foi para a
  direita). Sem nota, o exercício usa a linha inteira.
- **"Ver feedbacks" em colunas** (`FeedbacksNovos`, que deixou de usar a
  `ListaDeExecucoes`): dia, exercício, observação, nota e o visto à direita da
  nota; estreito, o dia, a nota e o visto em cima e o resto embaixo. Desde
  19/10/2026 abre em janela ("Feedbacks de Marina Duarte"), e não mais num painel
  que deslizava dentro da linha.
  "Marcar todos como vistos" é `Pilula` com `done_all`.
- **`MoldeDoExercicio`** (19/10/2026, substituiu o `FormularioComCelular`): o
  molde de todo exercício no painel, no desenho de uma página de vídeo (pedido
  do Lucas: "que remeta ao YouTube"). À esquerda, `video` (`VideoDoExercicio`
  no 16:9 dele) e, embaixo, `orientacao` (o `OrientacaoDoExercicio`,
  "Instruções" e "Cuidados" com título e ícone, ou os campos deles). À direita,
  numa lateral (`.lado`, `minmax(17rem, 1fr)` contra `1.75fr`) que desce as duas
  linhas, separada por um fio: `celular` (`CelularDaPrevia`, quando há) e os
  "Ajustes" (`tune`, a `TabelaDeTempos` lida ou os campos). O celular cabe na
  lateral (264px), por isso ele vai lá nas janelas do tratamento, onde ele é o
  assunto. Os títulos têm a altura da pílula (44px), com ou sem "Ajustar". A
  tabela junta séries com repetições ("3 × 8"); ida e volta ficam uma em cada
  linha, para não quebrar na lateral. Cinco lugares: a tela do exercício
  (`quadro`, sem celular), a janela de Ajustar do tratamento, adicionar ao
  acompanhamento (sem vídeo nem orientação: só os ajustes) e criar e editar
  exercício. As duas prévias (a da tela do exercício e a do acompanhamento) não
  usam o molde: são só o celular, solto (`Dialogo` com `semPainel`). Duas variações:
  `metades` (os formulários: colunas do mesmo tamanho, porque os campos pedem
  largura, e sem `celular`: o celular vai para fora do painel pelo
  `NoLadoDoDialogo`, ver `Dialogo` com `comLado`) e `leituraNaLateral` (a tela
  do exercício: as instruções e os cuidados sobem para a lateral, antes dos
  ajustes, e embaixo do vídeo fica `sobVideo`, o `DificuldadeDoExercicio`). Nos formulários de exercício, `topo` leva o nome e o
  minijogo, o campo do link fica embaixo do vídeo, e o vídeo só carrega com um
  link que vira player. Quem decide as colunas é a largura do molde (contêiner
  `molde`, 40rem); estreito, tudo em coluna: o vídeo, a lateral e o que se lê.
  Na lateral, um fio antes de cada parte que vem depois de outra.
  O minijogo se escolhe num `SelectField`, não num `Segmentado`: serão N
  minijogos. Histórico do desenho: prévia e ajustes lado a lado; o celular
  sozinho à esquerda; celular e vídeo lado a lado com o resto embaixo; e este.
- **`Dialogo` com `comLado`** (19/10/2026, pedido do Lucas para o formulário
  aproveitar o painel todo): largo (72rem ou mais), a janela vira só o arranjo,
  sem fundo; o painel (`.miolo`) ganha a superfície e rola sozinho; o lado fica
  à direita, no meio da altura do painel (`align-items: center`; o Lucas pediu
  o centro do painel, não o da tela), com `zoom: 1.2`
  (escala junto o que está dentro). O conteúdo chega lá por portal
  (`NoLadoDoDialogo`, contexto com o nó do lado), então o celular continua
  dentro do formulário no código e roda com o estado dele. Estreito, o lado
  desce para depois dos botões, dentro da janela. O `display: grid` só vale com
  `[open]`, ou a janela fechada apareceria. Usado em editar e novo exercício,
  ajustar e adicionar ao acompanhamento. No molde, a lateral só se divide em
  celular e ajustes quando há celular (`data-com-celular`): sem ele, os ajustes
  do adicionar ficavam espremidos numa coluna `auto`.
- **Dificuldade do exercício** (`DificuldadeDoExercicio`, embaixo do vídeo na
  tela do exercício): a linha de 0 a 5 do `LineChart`, como a do
  acompanhamento, com "média dos pacientes, por semana" ao lado do título. Os
  dados vêm de `dificuldadePorSemana` no detalhe do exercício (8 semanas, todas
  as prescrições do exercício na clínica; a demo calcula das execuções).
- **Exercício** (`ExercicioPage`): a cabeça dos detalhes e o molde num quadro,
  sem `celular` (o Lucas pediu o telefone escondido nessa tela): o vídeo fica
  grande, com a dificuldade embaixo, e o celular abre pela pílula "Prévia", para todos, já rodando,
  numa janela sem painel (`Dialogo` com `semPainel`): o celular solto no meio
  da tela, maior, e a cabeça ("Prévia" e o fechar) numa pílula da largura dele,
  em cima (a janela é `fit-content`; com `width: auto` ela tomava a tela toda).
  "Editar" e "Excluir" são pílulas; excluir
  confirma com a tecla `perigo` e volta à biblioteca. "Novo" (`NovoExercicio`) na
  barra de Exercícios abre o mesmo formulário e, criado, a tela dele.
- **Vídeo em destaque** (`VideoDoExercicio`): palco 16:9 em poço no topo da
  informação, com o player dentro da tela (EXE-Q1), `loading="lazy"`; o endereço
  sai de `lib/video` (YouTube pelo domínio sem cookies, Vimeo pelo número; id fora
  de `[\w-]` não vira player). Sem vídeo, o palco diz isso e, para quem edita,
  convida a adicionar. A demo continua sem vídeo nos exercícios: um link
  inventado tocaria o vídeo de verdade de outra pessoa.
- **Demo**: `POST /api/clinicas/{id}/exercicios` e `DELETE …/exercicios/{id}`,
  com a validação de editar extraída (`validarExercicio`). Excluir arquiva o já
  prescrito (`arquivado`, fora da biblioteca, da contagem e do detalhe) e apaga o
  nunca prescrito; entra no histórico como `EXERCICIO_EXCLUIDO`, sem link.
- **Clínica**: "Editar" é pílula e o formulário abre numa janela larga
  (`FormularioDaClinica naJanela`).

Oitava rodada (18/10/2026):

- **O trilho recolhe pelo cabeçalho**: botão só de ícone no canto
  (`right_panel_close`/`open`), acima dele, escondido abaixo de 60rem (lá o
  trilho é a aba "Ao vivo"). A escolha fica em `clinplay:trilho-recolhido`;
  recolhido, um ponto verde acende no botão quando chega algo novo. O
  `useLateral` do layout serve aos dois lados.
- **Laterais animadas**: a `.painel` transiciona `grid-template-columns` (as
  larguras vêm de variáveis e a grade interpola). O trilho recolhido vai a
  `--trilho: 0px`; o conteúdo dele guarda a largura de aberto
  (`min-width` a partir de `--trilho-aberto`) para ser cortado, não espremido, e
  some com `visibility` atrasada até o fim do movimento, `inert` para o foco. A
  `.painel` ganhou `overflow-x: clip` (o padding do trilho passaria da coluna
  de largura zero); `clip` não quebra o sticky.
- **Exercícios do acompanhamento em carrossel** (`Carrossel`, no design
  system): um por vez na largura toda. Em cima, setas, os nomes como abas (com
  "N novas" para o profissional do acompanhamento) e a posição; o item entra
  deslizando do lado de onde veio. Só o item da vez existe: a altura é a dele,
  e abrir instruções ou execuções não sobrevive à troca (escolha consciente).
- **Trocar de exercício não mexe na rolagem** (21/10/2026, relato do Lucas: clicar
  no nome levava a página ao topo). O item da vez é remontado (`key`), e o
  navegador às vezes mede a página no intervalo entre tirar o item velho e pôr o
  novo; sem nenhum dos dois, a página fica mais curta que a tela e a rolagem cai
  para 0. Reproduzido no tablet (768×1024): de 579 para 0 em quatro de seis
  trocas. Nenhum código nosso lê o layout nesse intervalo, então a correção não
  é tirar uma leitura: `ir()` trava o `min-height` da raiz do `Carrossel` na
  altura atual antes da troca e o solta no quadro seguinte
  (`requestAnimationFrame`, no efeito de `atual`). Com isso, zero pulos em
  tablet, celular e desktop.
- **Vídeo no detalhe**: `PrescricaoDto.exercicio.video`, lido sempre do
  exercício (EXE-Q4); o slide põe o `VideoDoExercicio` à esquerda e a receita
  com os números à direita, e a dificuldade por semana desce para a largura
  toda.
- **Prévia no celular com menos zoom**: `zoom: 0.8` na caixa da prévia em
  formato celular. O `zoom` reduz também a caixa, então a tela segue cheia.

Nona rodada (18/10/2026):

- **Menu sem faixa reservada**: o `scrollbar-gutter: stable` deixava o respiro da
  direita 12px maior que o da esquerda, e `both-edges` dobrava o respiro dos dois
  lados. O menu quase nunca rola: não reserva, e fica com o mesmo padding nos dois
  lados. Só o trilho (que rola sempre que uma seção abre) reserva.
- **Botão do trilho à esquerda do seletor de clínica**, a pedido do Lucas.
- **Slide do exercício, para o profissional** (revisto na mesma rodada, a pedido
  do Lucas): o objetivo, a receita e os números à esquerda e a dificuldade por
  semana à direita, lado a lado e da mesma altura. O que o paciente vê fica junto
  na janela larga da "Prévia" (pílula ao lado de Ajustar): o vídeo, as
  instruções e os cuidados à esquerda e o celular com o exercício já rodando à
  direita (`PreviaDoExercicio jaRodando`), no molde dos formulários de exercício.
  O toggle "Instruções e cuidados" saiu.

Telas de detalhe padronizadas (18/10/2026, o redesenho que o Lucas deixou para
depois na quinta rodada):

- **`MoldeDoDetalhe`**: `Voltar`, `CabecaDoDetalhe` (retrato, título, etiquetas e
  as ações em pílulas à direita), `DuasColunas` (o quadro de fio fino do
  acompanhamento e do exercício: o conteúdo à esquerda e, depois de um fio, a
  ficha à direita, `1.6fr` contra `minmax(16rem, 1fr)`; contêiner `detalhe`, de
  42rem para cima; estreito, a ficha desce com um fio em cima), `Bloco` (título
  com ícone e uma palavra, `icone` obrigatório, e fio entre blocos) e `Ficha`
  (com o mesmo título; uma linha por dado, rótulo pequeno em cima e valor
  embaixo, fio só entre as linhas). Padronizado em 19/10/2026 (pedido do Lucas
  de "padronização e estilo melhor"): paciente ("Acompanhamentos"; ficha
  "Contato", com "Escondido" e o ícone do modo seguro no que ele esconde),
  profissional ("Acompanhamentos" e "Permissões"; ficha "Dados") e a clínica,
  que trocou a barra da aba pela mesma cabeça (nome, `@tag` e se aparece na
  busca; "Editar" em pílula), com "Hoje" (as quatro contagens em linhas: o
  ícone da aba num círculo, o nome e o número grande, com o realce deslizante
  das listas) e a ficha "Dados" (sem nome e tag, que já estão na cabeça). Toda
  lista do detalhe (acompanhamentos, permissões, contagens) e a ficha usam o fio
  `--cp-border-soft`, no item da lista e não no link (o link recua no realce e
  levaria o fio, mais largo que o da ficha). Lado a lado, rótulo e valor não
  cabem na ficha: o e-mail quebrava letra a letra. O exercício usa a cabeça e o
  `MoldeDoExercicio`.
- **Vínculo como pílula**: `GestaoDoVinculo` virou a pílula "Desativar" (perigo)
  na cabeça, com a janela que diz a consequência e confirma com a tecla
  vermelha; "Reativar vínculo" segue direto.
- **Menos densidade** (o Lucas achou o acompanhamento e o "Feito em casa"
  densos demais): o "Feito em casa" agrupa pelo dia (`grupoDoDia`, o rótulo
  dito uma vez) e põe numa linha só os eventos seguidos do mesmo acompanhamento:
  o nome, "· 3" com mais de um e os pontos da nota (a média arredondada, sem o
  número; `Dificuldade semNumero`). Os exercícios vão na dica e no leitor de
  tela. No acompanhamento, a barra até a consulta e a adesão (linha baixa,
  `compacto`) dividem um quadro só, a receita do exercício ficou numa linha
  (séries × repetições, frequência e duração; o resto está no Ajustar e na
  Prévia) e a clínica saiu da linha de dados no painel (é a que está aberta).
- `detalhe.module.css` ficou só com o que o molde não cobre (página, texto, a
  ficha em grade dos tempos, a lista de acompanhamentos e o esqueleto).

Décima rodada (18/10/2026), com uma passada do impeccable no painel:

- **Exercício do acompanhamento**: o objetivo subiu para a cabeça (embaixo das
  etiquetas, nome um passo maior). Largo, a dificuldade por semana à esquerda
  (1,2fr) e, à direita, uma ficha em linhas (rótulo à esquerda, valor à direita,
  fio entre elas) em duas partes, "Receita" (séries, intervalo, por vez) e "Em
  casa" (feito, última vez, dificuldade média). As execuções abrem embaixo de
  tudo, na largura toda, separadas por um fio. Tentativa descartada na mesma
  rodada: as execuções na coluna da direita com o gráfico grudado; o Lucas pediu
  embaixo.
- **`AteAConsulta`**: a consulta e a barra até ela num bloco só (o dia em
  destaque, "Marcar"/"Trocar" ao lado do título para o profissional do
  tratamento, a janela do `FormularioDeConsulta`). Saiu a pílula da cabeça e o
  "Consulta …" da linha de dados; a paciente vê o mesmo bloco, sem a ação. Ao
  lado da adesão, a barra desce para a base e a legenda alinha com o eixo do
  gráfico (`align-content: space-between`).
- **Ritmo das linhas do trilho**: "Feito em casa" e "Consultas de hoje" seguem o
  dos pedidos, nome em cima e detalhe embaixo, o dado à direita. No "Feito em
  casa" o detalhe é o exercício ("Prancha apoiada", "Prancha apoiada · 2 vezes"
  ou "3 exercícios"); nas consultas, primeiro quanto faltava, trocado depois
  pelo tratamento (ver abaixo), e a hora à direita. Os
  dias do "Feito em casa" ficam a `space-5` um do outro.
- **Pacientes**: filtro "Acompanhamento" (qualquer, com ativo, sem ativo). A
  coluna diz "Em acompanhamento", "Em N acompanhamentos" ou "Sem
  acompanhamento", e a tabela aceita `--modelo` para dar a própria grade (a
  coluna tem a largura do texto).
- **Achados da passada**: "Limpar filtros" virou um × ao lado de "Filtros" (o
  texto cortava a dica da busca); os números da aba Clínica fecham em 2 × 2
  (coluna mínima de 12rem; "Acompanhamentos" vazava do cartão). O detector só
  apontou a curva da entrada das abas, que é a mola proposital do tema.

Retorno da décima rodada (18/10/2026):

- **Exercício como tabela**: a cabeça ficou só com o nome e as pílulas. A
  tendência foi para a legenda do gráfico; o objetivo e o estado de hoje entraram
  na tabela, que tem linhas visíveis (`--cp-border-soft`) numa moldura fina e
  cada parte aberta por uma faixa em poço ("Receita": objetivo, séries,
  intervalo, por vez; "Em casa": hoje, feito, última vez, dificuldade média). O
  rótulo fica na largura dele (numa linha) e a coluna da tabela nunca fica mais
  estreita que o conteúdo (`minmax(min-content, 1fr)`).
  **22/10/2026** (pedido do Lucas: separar melhor os detalhes de feedback): a
  tabela continua uma só, para a coluna dos valores ser uma, e "Em casa" se afasta
  da receita pelo respiro (`--cp-space-7` no título, era `--cp-space-6`). Um poço
  em volta de "Em casa" foi testado e saiu (pesado), e duas tabelas desalinhavam os
  valores. O botão "Execuções N · M novas", que ficava centrado embaixo do quadro,
  vem logo depois de "Em casa", com fio em cima e seta: o resumo do que veio de
  casa e o detalhe de cada feedback ficam juntos.
- **Consultas de hoje**: o detalhe embaixo do nome é o tratamento, não quanto
  falta (`faltaPara` saiu). `ConsultaDaAgenda` ganhou `tratamento`, o nome do
  acompanhamento; a demo já manda.
- **"Feito em casa"**: `space-3` a mais entre o título da seção e o primeiro dia.

- **Exercício num quadro** (o Lucas ainda não gostava da tabela emoldurada): o
  gráfico e a tabela ficam num quadro só, o mesmo da consulta com a adesão (fio
  fino, raio 2xl, um fio no meio quando largo). A tabela perdeu moldura e faixas:
  só um fio `--cp-border-soft` entre as linhas e o nome de cada parte em rótulo.
  O fio do meio dos dois quadros passou de `--cp-border-faint` (invisível sobre o
  fundo) para `--cp-border-soft`.
- **A cabeça dentro do quadro**: o nome do exercício e as pílulas Prévia e
  Ajustar entraram no quadro (`.quadro`), em cima do gráfico e da tabela; fora
  dele ficam só o carrossel, em cima, e as execuções, embaixo.

- **Exercícios filtra por acompanhamento** (20/10/2026): "Com acompanhamento" e "Sem
  acompanhamento" pelo `prescricoesAtivas` do exercício, ao lado do filtro de minijogo
  (que só aparece com mais de um minijogo na biblioteca). O mesmo par de Pacientes.

### Rotas

`/dashboard` do profissional é uma porta (`InicioProfissionalPage`): vai à última
clínica aberta (`clinicaAtiva.ts`, `localStorage`), em Tratamentos, ou à primeira;
sem clínica, mostra criar ou entrar. As seções: `tratamentos`, `agenda`,
`pacientes`, `profissionais`, `exercicios`, `pagamentos`, `historico`, `clinica`, `ao-vivo`, com
`/:id` nas quatro primeiras listas que têm detalhe. A `pagamentos` (a folha, 19/10/2026; renomeada em 20/10/2026) tem três
filhas: `pagamentos/contratos`, `pagamentos/:folhaId/contracheques/:id` e
`pagamentos/rescisoes/:vinculoId`; o item aparece com a seção `folha` do painel (permissão
Folha ou responsável). As telas estão em `docs/claude/folha-de-pagamento.md`. `/clinicas/nova` e
`/clinicas/procurar` levam a `/dashboard` (criar e entrar viraram janelas).
- **Aba Clínica** (até 19/10/2026, quando ganhou a cabeça de detalhe): as contagens levam às abas (Tratamentos sempre, porque todo
  profissional a vê); visibilidade na busca e responsável (só o nome) entraram na
  ficha, e as duas seções de texto saíram.
