# Design system: skills, tipografia, tokens, hover, raio, material, Bezel

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### As skills de design, e qual delas manda

O projeto tem dez skills de design em `.agents/skills/`. Elas **se contradizem
entre si**, e usar todas ao pé da letra é impossível: `minimalist-ui` proíbe
gradiente e sombra, o que apagaria o neumorfismo, a tecla 3D e o
`--cp-grad-logo`, ou seja a identidade inteira. A arbitragem, feita em
03/09/2026, é esta e não se refaz a cada entrega:

**A régua** é o que quatro ou cinco delas dizem junto: `apple-design`,
`emil-design-eng`, `frontend-design`, `design-taste-frontend` e
`redesign-existing-projects`. Onde convergem (tracking por tamanho, `:active` em
tudo que se pressiona, só `transform` e `opacity`, movimento reduzido como
equivalente mais suave e não como ausência, sombra tingida, um acento por tela),
a regra entra sem discussão.

**Descartadas, com motivo:**

- `minimalist-ui`, incompatível com a marca, pelo acima.
- `gpt-taste`, que exige GSAP com ScrollTrigger, pinning e scrubbing. Three.js já
  foi recusado duas vezes aqui por +150 kB gzip num pacote inicial de ~112 kB, e
  GSAP com ScrollTrigger custa a mesma ordem. Restrição medida ganha de exigência
  de skill.
- `brandkit` e `imagegen-frontend-web` geram imagem, não código.

**O cel shading foi construído, visto e descartado** (04/09/2026). A ideia era
trocar o neumorfismo por flat com traço de desenho: contorno navy em tudo, sombra
dura sem desfoque no lugar do par claro/escuro, gradiente em duas bandas com corte
seco e o sombreado da lava lamp quantizado em três faixas. Rodou na landing
inteira, atrás de `?skin=cel`, e a decisão foi não seguir. **Não refaça o
experimento sem um motivo novo**; ele existe no reflog, no commit `88ab0ea`.

Ficam três coisas dele, que valem independentemente do resultado:

1. **A fronteira de camadas do `theme.css` aguenta.** Uma linguagem visual
   inteiramente diferente coube quase toda numa redefinição de camada 2, sem tocar
   em componente. Os poucos lugares que precisaram de regra própria são a lista
   exata de onde a fronteira vaza hoje: o brilho verde desfocado escrito à mão nos
   estados de hover e `:active` do `Button`, o `backdrop-filter` das pílulas do
   cabeçalho, a sombra local do `MediaFrame` e a `Tag`, que é a única peça flat
   sem borda nem sombra e por isso some quando tudo em volta ganha contorno. Se um
   tema escuro entrar um dia, são esses quatro que vão dar trabalho.

   **Entrou, e a previsão estava certa em três dos quatro.** A `Tag` e os véus do
   `Button` viraram papel (`--cp-tag-*`, `--cp-veil-*`); o `backdrop-filter` das
   pílulas precisou de `--cp-bg-rgb`, porque o degradê de queda copiava o
   `--cp-bg` à mão. O brilho verde do `Button` foi o único que NÃO deu trabalho:
   ele carrega o matiz da própria cor da marca, que não muda com o tema.
2. **Seletor por atributo casa por SUBSTRING, e isso já mordeu.** `[class*='tag']`
   pegou `.vantagem` (van-**tag**-em) e transformou as três linhas da lista da
   seção de cadastro em três caixas contornadas. O `global.css` usa a mesma
   técnica em `[class*='glass']` e `[class*='pilula']`; hoje nenhuma delas colide,
   mas seletor novo desse tipo tem de carregar o `_` que o CSS Modules põe antes
   do nome local (`_tag_ab12`), e fechar com `_` quando o nome for curto o
   bastante para ser prefixo de outro.
3. **Nenhum token de sombra pode virar `none`.** Vários componentes compõem
   (`box-shadow: var(--cp-neu-inset), var(--cp-ring-focus)`), e `none` no meio de
   uma lista invalida a declaração inteira — o campo perderia o anel de foco
   junto. O valor para "sem sombra" é `0 0 0 0 transparent`.

**Convergências que só confirmam o que já estava escrito**, e portanto não mudam
nada: a proibição de travessão em texto visível ao usuário
(`design-taste-frontend` §9.G diz o mesmo, e o código está limpo), a proibição de
métrica inventada, e `IntersectionObserver` no lugar de listener de scroll.

**O diagnóstico das dez foi o mesmo**, e vale relembrar antes da próxima entrega:
o problema não era falta de ideia visual, era o sistema declarado aqui não ser
executado. A escala tipográfica existia e quase ninguém a usava; os tokens de
espaço existiam e não escalavam; a regra de hover estava escrita neste arquivo e
o CSS não a aplicava.

### A marca tem fonte própria (`--cp-font-brand`)

O logotipo lia `--cp-font-body`. Enquanto o corpo era Nunito isso não aparecia;
na troca da landing para Inter (17/10/2026), a marca mudaria junto sem ninguém
pedir. `Logo` e `LogoHorizontal` leem `--cp-font-brand`, que é Nunito e não muda
com a tipografia do texto.

### Uma tipografia e uma escala para o site inteiro (17/10/2026, spec F9)

Inter no texto, Nunito nos títulos (`--cp-font-display` aponta para
`--cp-font-brand`) e a escala da landing do degrau 0 ao 6. As três coisas eram um
override da `.pagina` da landing; agora são os valores de `theme.css`, e a
landing não redefine mais nada. A Space Grotesk saiu, inclusive da URL de fontes
do `index.html`.

- **A Inter carrega só de 400 a 700.** Rótulo e botão escritos em 800 ou 900
  (herança da Nunito no corpo) aparecem em 700, como já apareciam no formulário
  da landing. Não amplie a faixa da Inter para "consertar" isso: a hierarquia
  de rótulo já funciona em 700, e cada peso a mais é download.
- **Título de página é Nunito 800**, o peso do título do hero. Os 900 que
  sobraram em títulos foram escritos para a Space Grotesk, que parava em 700, e
  com a Nunito pesariam mais que o hero.
- O corpo ficou entre 14,5 e 16px. Quem precisa de letra maior tem a preferência
  de tamanho de fonte da conta, que escala tudo por `rem`; por isso o piso de
  18px que a spec antiga pedia para a landing deixou de valer.

### Tipografia: um par de tracking e leading POR DEGRAU

`--cp-tracking-N` e `--cp-leading-N` acompanham `--cp-step-N`. Ao escolher um
degrau, use o par do mesmo índice. Não existe mais `--cp-tracking-tight`: um
valor único está errado em algum lugar por definição, e estava, com 1.08 de
entrelinha e -0.025em de letra indo do título do hero (4.4rem) ao `<h3>` de 15px
da zona de risco.

O tracking fica mais NEGATIVO conforme o tamanho sobe (letra se afasta ao
crescer) e volta a positivo no texto miúdo, que precisa de ar. O leading anda no
sentido inverso. `--cp-step--2` existe só para rótulo em caixa alta, onde a
ausência de contraste de altura entre as letras sustenta o tamanho menor.

**Nenhum `font-size` em pixel.** Foram 49 em 21 arquivos, e o efeito era que quem
aumentava a fonte do navegador lia os formulários de auth em 12px de qualquer
jeito. As duas exceções declaradas são `Mockups.module.css`, que é desenho e não
texto para ler, e a geometria do SVG da marca.

**Espaço, raio e alvo de toque em `rem`.** No ajuste padrão de 16px o valor é
idêntico ao px que havia; a 200% a caixa cresce junto com a letra em vez de
apertar o texto contra a borda. O teste que prova isso é pôr
`fontSize = '32px'` no elemento raiz.

O tracking cru que **fica** é o da marca (`Logo`, que precisa bater com o
`LogoHorizontal`, senão a mesma palavra tem duas larguras) e o do campo de código
de seis dígitos, que é espaçamento funcional e não hierarquia.

### `theme.css` tem duas camadas, e a fronteira é a regra

Camada 1 é paleta bruta (`--cp-green-600`); camada 2 é papel semântico
(`--cp-primary`). **Componente lê só da camada 2.** Um tema novo (escuro, alto
contraste) redefine a camada 2 e não toca em componente nenhum; sem a fronteira,
cada componente que lesse `--cp-green-600` direto seria mais um lugar a
consertar.

**O tema escuro entrou em 06/09/2026, e a fronteira pagou o investimento.** Ela
existia havia meses justamente para ele caber depois, e coube: um tema inteiro é
um bloco `[data-tema='escuro']` no fim do `theme.css` que redefine a camada 2, e
**componente nenhum sabe que ele existe**. Ver "Tema escuro" abaixo.

`--cp-shadow-tint` é o navy da marca no CLARO, e TODA sombra do app sai dele:
preto puro sobre fundo frio suja o matiz e lê como cinza morto. No escuro ele vira
preto, porque o navy existe para não sujar um fundo frio e CLARO, e sobre fundo
escuro o que falta à sombra é densidade. Ele está declarado acima da divisa do
arquivo, mas é papel semântico e não paleta: responde "de que cor é uma sombra".

### Hover atrás de ponteiro, resposta sempre

**Toda regra `:hover` vive dentro de `@media (hover: hover) and (pointer: fine)`.**
Num aparelho de toque o `:hover` dispara no toque e GRUDA até o dedo cair em
outro lugar. Eram 31 regras, nenhuma protegida, com a regra já escrita neste
arquivo. Ao escrever hover novo, escreva dentro da guarda.

**O que se pressiona tem `:active`**, entre 100 e 160ms. Peça neomórfica afunda
virando poço (`--cp-neu-pressed`), que é o vocabulário do sistema para
pressionado; o resto usa escala curta. Sem isso, a única confirmação de um toque
é a tela seguinte aparecer.

**Movimento reduzido não apaga a resposta.** O bloco de `prefers-reduced-motion`
do `Button` zerava o `transform` do `:active` junto com o do `:hover`, e deixava
mudo justamente quem pediu menos movimento. O deslocamento sai, o escurecimento
entra. A regra vale para qualquer peça: sob movimento reduzido troca-se o CANAL
do feedback, nunca se remove o feedback.

`prefers-reduced-transparency` e `prefers-contrast` também existem agora, em
`global.css`. Não são o mesmo pedido: a primeira quer superfície opaca, a segunda
quer BORDA, um limite explícito que o relevo neomórfico não dá porque separa por
sombra e não por linha.

### A tecla 3D anda sozinha (17/10/2026)

Ao lado de uma tecla 3D, qualquer outra CAIXA destoa: a espessura da tecla vive
fora da caixa dela, então o vizinho sempre tem outra espessura (o `neu` tem 4px
contra 6), outra altura (o fantasma da chamada final tinha 66px contra 60) ou
outro material (o link plano do cabeçalho). Três regras foram comparadas na
vitrine (espessura por dentro, base compartilhada, tecla sozinha) e a escolhida
foi a mais simples: **a tecla nunca encosta noutra caixa.** A ação secundária ao
lado dela é a variante `link`: texto sublinhado, sem caixa para destoar. Sobre
um campo de cor, o campo escolhe a cor do link por `--cp-link-cor`, e não por uma
classe local, que perderia a disputa de especificidade em silêncio.

O link leva a MESMA `margin-bottom: 6px` das variantes com relevo, mesmo sem ter
espessura: numa linha centrada é isso que alinha o texto dele ao centro da FACE
da tecla, e não ao do conjunto face mais espessura. Medido: os dois centros caem
no mesmo pixel.

Aplicado no site inteiro (17/10/2026): o "Voltar" do cadastro, o "Sair" da
conta desabilitada, o "Cancelar" dos formulários do perfil, dos conselhos e do
recorte de avatar, o "Buscar" de usuários e cupons (vizinho de "Nova conta" e
"Novo cupom") e a entrada da 404. Continuam caixa as ações que NÃO dividem linha
com uma tecla: um botão de apoio sozinho (o "Reenviar link" da recuperação, o
"Sair" da conta em análise) e os grupos só de apoio do painel de usuário e das
linhas de conselho. A regra é de vizinhança, não de variante proibida.

### Data é `DateField`, e não `type="date"` (19/10/2026)

O `<input type="date">` mostra a data no idioma do NAVEGADOR, e não no da página: num
Chrome em inglês, 19 de outubro aparece "10/19/2026", e `lang="pt-BR"` não muda isso.
Achado no teste da admissão do contrato. O `DateField`
(`components/ui/DateField`) é texto com máscara dd/mm/aaaa, `inputMode="numeric"`, e
continua com calendário: o botão abre o seletor nativo de um `type="date"` invisível
(`showPicker`), ancorado embaixo dele. Sem `showPicker`, o botão some e o campo digitado
basta. Por fora a data é ISO, como a do `type="date"`, então trocar um pelo outro não
muda o que vai ao servidor; data que não existe (31/02) é recusada pela validação nativa
do formulário (`setCustomValidity`). Desde 20/10/2026 ele tem `erro`, embaixo do campo e
ligado por `aria-describedby`, como o `CampoNumerico`: a admissão do contrato e o
desligamento da rescisão mostram ali a recusa do servidor.

A máscara da data de nascimento do cadastro (`features/auth/utils/masks.ts`) é a mesma
ideia, mais antiga e dentro da feature; o design system não importa de feature, e por
isso o `DateField` tem a sua. **Pendência**: os campos de data do `/admin` (cupom,
estatísticas, nascimento) e do acompanhamento ainda são `type="date"` e mostram o formato do
navegador. Trocar é mecânico nos controlados; os do `/admin` são não controlados (lidos
por `FormData`), e o `DateField` ainda não tem `name` nem `defaultValue`. O botão do
calendário tem 34px, como o de mostrar senha: abaixo dos 44px do critério, nos dois.

### Raio: a escala tem regra de uso

`pill` para interativo com rótulo, `lg` para campo e poço, `xl` para bloco dentro
de bloco, `2xl` para cartão e seção, `3xl` para superfície grande. Misturar sem
essa regra é o que faz um layout parecer montado por pessoas diferentes.

### Material tem tamanho

`glass` é para chip e pastilha; `glassLg` (blur 30px, sombra de flutuação) para
painel grande. Material não escala com a caixa: o desfoque que dá espessura a uma
pastilha some numa placa de 500px, que passa a ler como retângulo esbranquiçado.

**Vidro nunca empilha sobre vidro.** O cabeçalho da landing ficava translúcido e
o mock do hero é uma superfície de vidro que passa por baixo dele na rolagem:
dois desfoques claros somados e a legibilidade desaba. Quem é a camada de cima
assume a opacidade.

**Chrome flutuante dissolve, não corta.** O fio de 1px sob o cabeçalho virou
máscara de 18px. Borda dura anuncia um limite que não existe; o que existe é
conteúdo passando por baixo de uma camada. O material mudou-se para um `::before`
porque a máscara, no elemento inteiro, apagaria os rótulos junto.

### Profundidade vem de duas alturas, não de sombra mais escura (`Bezel`)

`components/ui/Bezel` é uma placa apoiada dentro de uma bandeja: bandeja em poço,
placa em relevo, raios concêntricos. É a peça que dá profundidade de verdade ao
layout, e a razão é física: **um card solto sobre o fundo tem uma altura só**, e
por isso lê como adesivo por mais sombra que se coloque. Duas superfícies em
alturas diferentes, com um limite visível entre elas, leem como objeto.

**A regra dos raios concêntricos:** o raio interno é o externo MENOS a espessura
da bandeja. Sem isso as curvas não são paralelas, sobra um crescente grosso nos
cantos e fino nos lados, e a peça inteira parece mal encaixada. É a diferença
entre uma moldura e duas caixas empilhadas, e o olho percebe sem saber nomear.

Precisa de dois elementos no DOM, e é por isso que é componente e não variante de
`Surface`: a bandeja e a placa têm padding, fundo e raio próprios.

Onde está: o mock do hero (que antes era vidro e se dissolvia contra o fundo
claro, justamente onde deveria ser o contrapeso do título) e o retrato do perfil.
`fundo` engrossa a bandeja para superfície grande, porque 8px em volta de uma
placa de 600px viram um fio e o encaixe se perde.

### O par de tipografia não se aplica sozinho

O default global de `h1..h4` dá o par do **nível 3** a qualquer título que não
declare o seu. Isso é intencional (cobre o título que ninguém dimensionou), e é
uma armadilha: o título do hero, de 70px, ficou meses com entrelinha de subtítulo
sem ninguém notar, porque nada quebra.

Foram 34 propriedades faltando em 14 arquivos, achadas com uma varredura que
cruza `font-size: var(--cp-step-N)` com a presença de `letter-spacing` e
`line-height` no mesmo bloco. **Título novo declara o par do próprio degrau.**

### A marca tem o gradiente em movimento (17/10/2026)

O "PlaY" e o triângulo de play das duas formas da marca (`Logo` e `LogoHorizontal`)
mostram o gradiente da marca deslizando ida e volta (8 s por trecho), parado sob
qualquer pedido de menos movimento. Parado, ele é exatamente o `--cp-grad-logo` de
sempre. Como cada forma faz isso (CSS no HTML, SMIL e `userSpaceOnUse` no SVG) está
em `docs/claude/landing.md`, "Marca com gradiente que anda". Mexeu no gradiente de
uma, mexa na outra: as duas formas carregam os MESMOS valores.

## Direção visual do produto (17/10/2026, pedido do dono)

O tom é **profissional mesclado com gamificação**: a seriedade de um produto de
saúde para clínica, com o jogo aparecendo em detalhes (a tecla 3D, o play da
marca, o gradiente que anda, as entradas com movimento), nunca como enfeite que
disputa a leitura. Quatro regras práticas, que valem para toda tela nova:

- **Minimalista.** Cada peça precisa justificar o lugar. Fundo limpo, um assunto
  por seção, nada de mancha, textura ou efeito de fundo só para preencher.
- **Pouco texto.** Frase curta, sem repetir no parágrafo o que a lista ou o título
  já dizem. Na dúvida, corte.
- **Ícones para indicar.** Item de lista, ação e estado levam ícone (Material 3 via
  `Simbolo`), porque o ícone diz do que se trata antes da leitura. Ícone
  decorativo sem função, não.
- **Respiro.** Espaçamento generoso entre seções e entre blocos; quando houver
  dúvida entre apertar e respirar, respire.

### `DESIGN.md` na raiz (18/10/2026)

`DESIGN.md` e `.impeccable/design.json` resumem o sistema para quem vai desenhar
uma tela nova (pessoa ou agente). Eles foram **derivados do código entregue**, não
de intenção: quando divergirem de `theme.css` ou dos componentes, vale o código, e
o resumo é refeito. Mudou token, material ou variante de botão, atualize os dois
no mesmo commit.

### Número e dinheiro: `CampoNumerico` e `Valor` (19/10/2026)

Nasceram na folha de pagamento e servem a qualquer tela com número digitado ou dinheiro.

- **`CampoNumerico`**: o campo de texto do sistema com `inputMode="decimal"` e a unidade
  dentro do campo (`prefixo="R$"`, `sufixo="%"`, `"dias"`). Aceita vírgula ou ponto
  (`lib/numero.ts`, `lerNumero`); com "R$", arruma os centavos ao sair. **Não use
  `type="number"`**: o Chrome recusa a vírgula e apaga o que foi digitado. O erro do
  campo (`erro`) aparece embaixo dele, ligado por `aria-describedby`.
- **`Valor`**: dinheiro com algarismos tabulares e centavos em tom de apoio; `sinal`
  escreve + ou − (cor sozinha não chega a quem não a distingue); zero vem sem sinal;
  `destaque` para o número que responde a tela (líquido, total). Coluna de dinheiro
  alinha à direita.

### Formulário e lista que expandem abrem em pop-up (19/10/2026, pedido do dono)

Clicar num botão que abre um formulário ("Lançar desconto", "Trocar senha", "Editar")
ou que expande uma lista ("Ver 2 feedbacks", "Execuções") abre o `Dialogo`, nunca um
painel no lugar ou embaixo do botão. O botão leva `aria-haspopup="dialog"`; o rodapé
segue `AcoesDoDialogo` (link de cancelar antes, tecla 3D por último, ação destrutiva
à esquerda). Uma janela por vez: confirmação de algo feito dentro da janela troca o
rodapé dela, não abre outra por cima. Ficam no lugar: confirmação curta de uma ação
(sem campos), menus de navegação (seletor de clínica, menu do usuário) e seções que
recolhem (o trilho ao vivo).

`Pilula` tem a irmã `PilulaLink` (20/10/2026): a mesma peça quando o gesto é navegar
("Rescisão", "Contratos", "Folha"), um `<Link>` que abre em nova aba e é anunciado como
link. Botão que navega, não: ver `ButtonLink` no `CLAUDE.md`.

As duas embrulham o rótulo num `span[data-rotulo]` e levam o nome em `data-dica` (o
`aria-label`, quando há, senão o texto) (20/10/2026). É o que deixa o console da
`BarraDaAba` encolher a pílula para só o ícone sem perder o nome: o rótulo sai da vista
e fica para o leitor de tela, e a dica mostra o nome ao apontar ou focar. Pílula com
`aria-label` não precisa de `title`: a dica nativa se sobreporia à desenhada.

`SeletorDeMes` (20/10/2026) é o mês de toda tela que se lê por mês (Agenda e
Pagamentos): setas sem caixa, o nome com largura fixa (as setas não andam de "Maio" para
"Setembro") e a `Pilula` "Hoje" (ícone `today`). O nome tem a forma longa e a curta
(`[data-longo]`, `[data-curto]`); a curta só aparece quando o console da `BarraDaAba`
encolhe ao máximo, e a longa continua para o leitor de tela.

### Busca sem resultado é `SemResultado` (20/10/2026, pedido do dono)

Lista que zerou por causa de busca ou filtro usa `components/ui/SemResultado`, e
não uma frase no poço. Ela é diferente da lista vazia ("nenhum paciente ainda"):
lá não há o que procurar; aqui há, e o termo ou o filtro esconderam. Por isso:

- o título repete o termo ("Nada com “x”", cortado em 28 caracteres) e diz se há
  filtro junto; a dica fala o que tentar, e a tela pode trocá-la por `dica`;
- os botões DESFAZEM o que escondeu: "Limpar a busca" (`neu`) e "Tirar o filtro"
  (`link` ao lado dele, `neu` quando sozinho). Sem o callback, o botão não aparece:
  as buscas de formulário do admin (Usuários, Cupons) só mostram o estado;
- a ilustração é a lista que não veio: linhas fantasma tracejadas e a lupa
  passando por elas uma vez. Com movimento reduzido ela já chega parada.

A lista vazia de verdade continua sendo a frase no poço de cada tela.

### Carregamento tem a forma do que vem (21/10/2026)

Lista que carrega mostra o `EsqueletoDeLista` (`components/ui/Esqueleto`): as linhas
da lista do painel no poço (`--cp-bg-sunken`), com o círculo do avatar, o nome, o dado
de baixo e a etiqueta, na altura de cada linha (4.5rem), pulsando de leve e paradas sob
menos movimento. Célula de bento usa a `Reserva` do molde no tamanho do conteúdo dela.
Texto "Carregando…" sozinho não entra: ele não reserva o lugar e a tela salta quando o
dado chega.

### `LineChart` estreito com muitos pontos

Com mais de 6 pontos e o gráfico abaixo de 32rem (contêiner `grafico-linha`), os rótulos
de baixo ficam alternados (o primeiro e o último sempre, o penúltimo nunca, para não
encostar no último). Doze meses no celular viravam "novdezjan". O leitor de tela segue
lendo a descrição de cada ponto.

### `LineChart` sem dado mantém a moldura (22/10/2026)

Sem nenhum valor, o `LineChart` não vira uma frase solta: a moldura fica (a régua de
0% a 100%, as semanas embaixo, a altura) e o aviso entra dentro dela, com o ícone
`monitoring`, um título (`vazio`) e, se houver, uma segunda linha (`vazioDica`). Frase
solta não reserva o lugar, e a célula pulava de 1,5rem para 9rem quando o dado chegava,
o mesmo salto que "Carregamento tem a forma do que vem" proíbe. O aviso manda na altura
do `.plot` (`min-height`, não `height`): com a célula estreita ou a fonte grande ele
quebra em mais linhas e a moldura cresce, em vez de o texto atravessar a régua.

**A linha nunca é desenhada no vazio, nem pontilhada.** Um traço de enfeite na base lê
como 0%, e um morro de exemplo lê como dado: a regra "sem dado, a tela diz que não há
dado" vale também para o desenho. As semanas continuam na lista (`sem dado` para o leitor
de tela) e no rótulo de baixo.

Na adesão por semana (`VistaDoProfissional`, `FichaDaSemana`) o título é "Sem dado ainda"
(o mesmo "Sem dado" da adesão média da clínica) e a dica vem de `dicaDaAdesaoVazia`
(`acompanhamentos/formato.ts`, testada): a semana só tem percentual quando algum exercício
foi feito ou perdeu o prazo (ENG-P1), então o motivo depende da situação. Esperando o
paciente: "Começa quando o paciente aceitar."; esperando o pagamento: "Começa depois do
pagamento."; ativo: "Aparece com a primeira execução ou o primeiro prazo que passar."
Os outros usos do `LineChart` (dificuldade por semana, cadastros, inícios por mês) ganham
a moldura com o `vazio` de sempre e sem dica.
