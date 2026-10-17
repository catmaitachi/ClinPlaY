# Landing, páginas públicas e efeitos de fundo

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### Tela inicial (`features/landing`)

Rota `/`, pública. **A ordem conta uma história, e não é negociável por
conveniência**: hero (a promessa) → cadastro/login → como funciona (o fluxo) →
mini-jogo (o que torna a plataforma diferente) → tratamento (o que ela entrega no
dia a dia) → sequência (o que sustenta a rotina) → clínica (o lado de quem
administra) → para quem é → chamada final. Os quatro do meio são os `SHOWCASES`,
e a ordem deles no array É a ordem da narrativa. Rota desconhecida cai aqui, não
no login.

**Mobile é centralizado e mais espaçado.** Sem a coluna de ilustração, texto
alinhado à esquerda vira uma coluna estreita colada na borda. Abaixo de 760px os
títulos e parágrafos centralizam; listas com ícone mantêm o alinhamento interno à
esquerda (ícone e texto precisam de margem comum) mas o bloco vai para o centro
com `width: fit-content; margin-inline: auto`. Os espaçamentos verticais sobem um
degrau.

**No mobile, "para quem é" é carrossel** (`scroll-snap` nativo, sem biblioteca:
o gesto, a inércia e a acessibilidade de rolagem vêm do sistema). Três cartões
altos empilhados viram uma coluna que ninguém termina de rolar. O destaque do
cartão da vez NÃO usa `hover`, que não existe no toque: um `IntersectionObserver`
marca `data-ativo` no mais visível, e é ele que acende o ícone e alimenta os
indicadores, que também navegam. Regra geral para o mobile: se o feedback depende
de `hover`, ele não existe ali; use posição, entrada na tela ou toque.

- **Conteúdo em `content.ts`**: texto, itens e caminho de mídia. Revisar copy ou
  trocar um GIF não exige abrir JSX, e o ponto de troca para i18n/CMS já existe.
- **Nenhuma métrica inventada.** O produto ainda não mede adesão; número
  fabricado em landing de saúde destrói a confiança na primeira pergunta do
  cliente. Quando houver dado real, ele entra em `content.ts`.
- **Os GIFs das funcionalidades**: preencher `midia` e `midiaAlt` do showcase em
  `content.ts`. Enquanto `midia` for `undefined`, o `MediaFrame` mostra um mock
  da tela feito em HTML/CSS (peso zero, nítido em qualquer densidade) e a legenda
  "Exemplo de tela". A moldura tem `aspect-ratio` fixo nos dois casos, e é isso
  que impede o salto de layout quando o GIF carrega.
- **Inversão de lado dos showcases é feita em CSS (`order`)**, nunca na ordem do
  JSX: no mobile e no leitor de tela a sequência continua título, texto, tela.
  A alternância começa pelo lado da TELA: `invertido = indice % 2 === 0`, então
  o primeiro bloco ("Execução") põe a tela à esquerda. Começando pelo texto, o
  bloco encostava no cabeçalho da seção, que já é texto alinhado à esquerda, e
  as duas colunas de palavras se somavam numa única mancha.

**Seção de cadastro/login (`AuthSection` + `AuthCard`).** Coluna única
centralizada: título, e abaixo o cartão. Uma tentativa de pôr texto de um lado e
formulário do outro foi desfeita, porque o cadastro completo (avatar, papéis,
campos de conselho) não cabe em meia largura sem quebrar em alguma tela.

**A troca entre "Criar conta" e "Entrar" é animada em duas partes que dizem a
mesma coisa**: a pastilha verde da aba ativa é UM elemento absoluto que desliza
(`transform`) até a aba escolhida, e o formulário entra pelo lado dela (cadastro
pela esquerda, login pela direita). Duas pastilhas acendendo e apagando em
lugares diferentes o olho só percebe depois de acontecido; um objeto que se move
ele acompanha.

O que **não** se anima é a altura do painel, e a razão é estrutural: os dois
formulários têm alturas muito diferentes, e interpolar altura exige
`overflow: hidden`, que é justamente o que come o anel de foco dos campos (ver
"Nenhum `overflow: hidden|clip` no caminho de um campo"). A altura acompanha de
imediato e só o conteúdo faz fade. A `key={modo}` no wrapper do painel é o que
reinicia a animação a cada troca; tudo dentro de
`prefers-reduced-motion: no-preference`.

**O formulário não é reimplementado.** `features/auth/components/CadastroForm` e
`LoginForm` são os MESMOS componentes usados em `/cadastro` e `/login`, com todos
os campos, máscaras, validações, requisitos de senha, avatar, campos
profissionais e o desbloqueio administrativo. O `AuthCard` da landing é só a
casca com as abas, e as páginas de auth são a casca com o banner. Duplicar o
formulário faria uma das duas cópias ficar para trás na próxima regra de
negócio, e é sempre a que ninguém lembrou de abrir.

**Componente grande se divide entre o que SABE e o que MOSTRA, não em fatias de
tela** (03/09/2026). O `CadastroForm` passou de 411 para 325 linhas movendo os
treze `useState`, as trocas de etapa e o `handleSubmit` para
`useCadastroForm` — o mesmo corte que `useAvatarPreview` fez no `AvatarUpload`.
A alternativa óbvia, quebrar o JSX em `<DadosPessoais />` e `<Credencial />`,
foi descartada: cada pedaço precisaria de uma dúzia de `value`/`onChange` como
props, e o fluxo de dados ficaria pior do que o problema que resolve. O hook
devolve um objeto, o JSX continua sendo um lugar só, e a regra de negócio passa
a ser legível sem rolar por trezentas linhas de campo.

Peça de JSX só vira componente próprio quando é **coesa e some com
ramificações**, como o `DiscoAvatar`, que concentra toda a diferença de tamanho
entre os dois layouts do avatar. Componente interno assim fica na pasta do dono
e compartilha o CSS module dele; no design system entra apenas o que outra
feature vai usar.

**Perfil e foto andam juntos, perfil primeiro** (`PerfilEImagem`). Os dois
respondem à mesma pergunta ("quem é você") e são os únicos campos que não são
texto digitado. O perfil vem antes porque é ele que decide o que o formulário
pede adiante. Ficam lado a lado quando há largura e empilham quando não há, pelo
`auto-fit` da grade.

O seletor é feito de **fichas**, não de switch: cada opção é uma peça solta com
ícone, e a escolhida se pinta de verde-claro com contorno e marca de conferido.
O cartão já tem o switch "Criar conta / Entrar" logo acima, e repetir a mesma
peça a dois centímetros de distância fazia as duas se confundirem, mesmo fazendo
coisas diferentes. Um `<select>` também foi tentado e descartado: com duas ou
três opções, esconder as alternativas atrás de um menu custa um clique e não
economiza espaço. Por baixo são `<input type="radio">` de verdade, escondidos
com `.sr-only`, o que preserva setas do teclado e o agrupamento do `fieldset`.

**O campo de avatar é um campo.** Mesmo fundo, borda, raio, altura mínima e poço
neomórfico dos inputs de texto, com anel de foco na linha inteira; o disco fica
tracejado enquanto está vazio e sólido quando há imagem, e o "+" tem a espessura
da tecla 3D. Antes era uma caixa plana com regras próprias e destoava de tudo em
volta.

**O avatar é RECORTADO por quem o escolhe** (09/09/2026). Antes o arquivo subia
inteiro e quem cortava era o `object-fit: cover` de quem o mostrava: o navegador
pegava o centro geométrico e descartava o resto. Numa foto em pé, ou em qualquer
uma em que a pessoa não esteja no meio, o avatar saía cortado no lugar errado e
não havia nada na tela para corrigir. **O corte é decisão de quem está na foto.**

O `RecorteAvatar` é um `<dialog>` NATIVO, e a escolha não é de gosto: ele dá
camada superior, armadilha de foco, devolução do foco ao fechar e Esc sem uma
linha nossa. As três primeiras são exatamente o que uma sobreposição caseira erra,
e erra em silêncio — a tela parece certa e o teclado escapa para trás dela.

Cinco decisões que não são detalhe:

1. **O círculo é GUIA; o arquivo gravado é QUADRADO.** Quem arredonda é o
   `border-radius` de cada tela, como já era. Gravar o círculo com cantos
   transparentes amarraria o arquivo a UMA apresentação: o dia em que um avatar
   quadrado for preciso (uma lista densa, um e-mail), ele teria buracos nos cantos.
2. **A janela do recorte é MEDIDA, não uma constante repetida.** Ela é `clamp()` e
   muda com a largura da tela; o JS lê a caixa por `ResizeObserver`. Duas cópias do
   número divergiriam na primeira vez que alguém ajustasse o CSS, e o sintoma seria
   gravar um pedaço diferente do que o círculo mostrou — o pior defeito possível
   aqui, porque esta tela existe para prometer o contrário.
3. **A conta mora em `lib/imagem.ts`, sem React.** O componente cuida do gesto e da
   tela; o limite do arrasto, a área gravada e o desenho no canvas são funções
   puras, conferíveis sem montar árvore nenhuma.
4. **A saída é normalizada em WEBP, com teto de 512px** (`AVATAR_LADO`). WEBP porque
   preserva transparência (um PNG recortado em JPEG viraria quadrado com fundo
   preto) e comprime melhor que PNG para foto. **512 é TETO, não meta: o recorte
   nunca AMPLIA** — esticar um retrato de 200px geraria um arquivo maior que o
   original e mais borrado. Medido: um PNG de 400×1200 sai em 896 bytes.
5. **`touch-action: none` na janela é obrigatório.** Sem ele o arrasto do dedo vira
   rolagem da página e a foto não sai do lugar no celular, que é justamente onde
   mais se usa isto.

**GIF saiu da lista de formatos**, e a ausência é decisão. Todo avatar passa pelo
canvas, e um GIF animado entraria mexendo e sairia parado. As saídas eram achatá-lo
em silêncio ou abrir uma exceção no fluxo só para ele; recusar na porta é mais
honesto que as duas, porque a pessoa descobre no instante da escolha e não depois
de o avatar estar salvo. **A lista do cliente precisa bater com os *Allowed MIME
types* do bucket** — desalinhadas, o arquivo passa aqui e é recusado lá, com um erro
que não diz nada.

**O diálogo é carregado SOB DEMANDA** (`RecorteAvatarSobDemanda`). Ele custa 3,3 kB
gzip de JS mais 0,9 de CSS, e não existe até alguém escolher um arquivo — um ato
deliberado que a maior parte de quem abre o cadastro não pratica. Importado direto,
ele caía no pedaço compartilhado entre o cartão da landing e o perfil. Medido: com o
`lazy`, a entrada não se move (81,73 kB gzip, o mesmo de antes da funcionalidade).

**Agora são DUAS URLs de objeto, com vidas diferentes**, e confundi-las vaza
justamente o arquivo grande: a do ORIGINAL (a foto de 8 MB) morre quando o recorte
termina ou é cancelado; a do RECORTADO (poucos kB) vive até a próxima troca ou o
desmonte. Vale a mesma regra de posse do parágrafo abaixo.

**A URL de objeto do preview tem UM dono, e ele é uma ref** (03/09/2026).
`URL.createObjectURL` segura o arquivo inteiro na memória até alguém revogar, e
nada o coleta sozinho. A versão anterior criava e revogava DENTRO do updater do
`useState`; updater precisa ser puro, e o StrictMode executa cada um duas vezes
justamente para expor isso, então nasciam DUAS URLs por foto escolhida, o React
guardava a segunda e a primeira ficava viva até a aba fechar. Com o limite de
15 MB, trocar de foto algumas vezes durante o cadastro segurava dezenas de
megabytes que nada mais alcançava. Hoje quem cria e revoga é o handler, que é
evento e pode ter efeito colateral, e a ref guarda a URL viva para o desmonte
encontrar (`useAvatarPreview`). Regra geral: **efeito colateral em evento ou em
efeito, nunca em updater de estado nem no render**.

**Um `<label>` para um controle só.** Os campos (`TextField`, `PasswordField`,
`SelectField`) envolviam a linha inteira num `<label>` — e dentro dela vivem o
input E um botão (o olho da senha, o chevron que abre a lista). Dois controles
sob o mesmo rótulo deixam o nome acessível ambíguo e fazem o clique no botão
disparar também a ativação do label. A forma correta, e a que os três usam:
`<div class="field">` como caixa, `<label class="label" htmlFor>` só no texto, e
o `.control` como irmão. O CSS não mudou uma linha: `.field` e `.label` já eram
`display: block`.

**Nada de `autoFocus` ao carregar a página.** Saiu do campo de código em
`/verificar-email`, que era o único. A tela tem um propósito só, o que parece
justificar, mas o foco automático rouba o começo da leitura: quem usa leitor de
tela chega no campo sem ouvir para QUAL e-mail o código foi enviado, que é a
informação que evita digitar o código do e-mail errado. No celular, o teclado
sobe por cima do texto antes de ele ser lido. Um Tab ou um toque resolve.

**Contêiner que vira pai de blocos herda a responsabilidade do `gap`.** Ao
introduzir o painel de etapas, perfil, foto e grade deixaram de ser filhos
diretos do `<form>` e perderam o `gap` dele, colando um no outro. Sempre que um
wrapper novo entrar no meio de um formulário, ele precisa repetir o empilhamento
que o pai fazia.

**Estado é conteúdo, não rodapé colorido.** Nas telas de conta ("o link
expirou", "o código foi enviado") o estado costuma ser a informação principal, e
por isso existe o `Callout` (`components/ui`): bloco com ícone que diz o tom
antes da frase ser lida, em quatro variações (info, sucesso, aviso, erro). Ele é
FLAT: informa e não se clica. Mensagem de erro que aparece depois de uma ação
leva `role="alert"`, para o leitor de tela anunciar sem o foco sair do campo.

Quando o estado invalida o formulário inteiro, ele toma a tela toda e leva a
saída junto: `/redefinir-senha` com link expirado mostra o aviso e o botão de
pedir outro, em vez de um alerta vermelho sobre campos que não iriam funcionar.
Pela mesma lógica, `/esqueci-senha` troca de estado depois do envio, com contagem
para reenviar, em vez de só acrescentar um aviso abaixo do formulário.

**Nenhum `overflow: hidden|clip` no caminho de um campo.** O anel de foco é
`box-shadow`, que vive fora da caixa do input: qualquer recorte de um ancestral o
corta rente à borda e o campo focado parece cortado na lateral. Foi o que
aconteceu com o painel de etapas do cadastro, resolvido com folga em vez de
recorte.

**O cadastro de fisioterapeuta é sequencial.** Dados pessoais primeiro; o botão
diz "Continuar" e, em vez de enviar, desliza para os dados de conselho. Tudo numa
tela só dava um formulário longo demais, e a parte profissional só interessa a uma
fração de quem se cadastra. Duas consequências de implementação: só a etapa atual
fica montada (campo `required` escondido trava o `submit` do Chrome com "elemento
não focável"), e é justamente por isso que a validação nativa do navegador valida
a etapa certa sozinha, sem código de validação por etapa. Trocar de papel volta
para a etapa 1.

**O cartão da landing não manda ninguém para outra página.** Ele É o cadastro
completo, então todo botão de entrar ou criar conta na landing (cabeçalho, menu
mobile, hero, chamada final, rodapé) é ÂNCORA para a seção, não rota: `#comecar`
abre o cartão no cadastro e `#entrar` abre no login. O `AuthCard` lê o hash de
forma síncrona no primeiro render (para não piscar de um formulário para o outro)
e escuta `hashchange`, porque clicar em "Entrar" com a seção já visível não
remonta nada.

**`/login` e `/cadastro` deixaram de ser telas** (04/09/2026). Manter uma segunda
cópia da mesma porta significava dois lugares para toda regra de conta nova, e a
segunda é sempre a que alguém esquece de abrir. Elas continuam existindo como
REDIRECIONAMENTO para `/#entrar` e `/#comecar`, e isso não é zelo excessivo: o
endereço está em favorito de quem testou, em link de e-mail e em print que já
circulou, e devolver "página não encontrada" para um endereço que funcionava
ontem é pior que a duplicata que se quis remover. As duas rotas de
redirecionamento ficam FORA do `AuthShell`, porque trocar de URL não precisa de
sessão e lá dentro elas puxariam o SDK do Supabase.

Três coisas que a remoção obrigou, e as três quebrariam caladas:

1. **Chegar em `/#entrar` tem de PARAR em `#entrar`** (`useAncoraDeChegada`). O
   navegador só rola sozinho quando o alvo já existe no documento, e aqui ele
   nunca existe a tempo: na carga direta o HTML servido está vazio, e vindo de
   outra rota a navegação é `history.pushState`, que não rola nada nem dispara
   `hashchange`. Sem o hook, quem o `ProtectedRoute` manda para o login chega no
   TOPO da landing, com o cartão aberto na aba certa a duas dobras de distância.
   A rolagem é `behavior: 'instant'`: chegar a um endereço é estar lá, não ser
   levado numa viagem de duas dobras — e de quebra dispensa a discussão de
   movimento reduzido, porque não há movimento.
   O hook NÃO usa `requestAnimationFrame`. O quadro de espera parecia prudente
   (deixar a altura assentar antes de medir), mas **rAF não roda em aba de
   segundo plano**, que é exatamente o caso de quem abre o link de um e-mail numa
   aba nova. `useEffect` já roda depois da pintura.
2. **Link de dentro da landing para o cartão é `<a href="#entrar">`, nunca
   `<Link to="/#entrar">`.** O `Link` navega por `pushState`, que não dispara
   `hashchange`, e o `AuthCard` escuta exatamente esse evento: a URL mudaria e a
   aba ficaria onde estava, sem erro nenhum aparecer. `Link` e `Navigate` só
   servem para vir de OUTRA rota, onde a landing monta do zero e lê o hash no
   inicializador do `useState`. Foi o caso do link "Entrar" do erro de e-mail
   duplicado no `CadastroForm`.
3. **O erro do `/auth/callback` mudou de leitor.** Ele viaja no `state` da
   navegação e era a antiga `/login` que o lia e repassava ao `LoginForm`; agora
   quem lê é o `AuthCard`. Sem isso, "Login cancelado. Você não autorizou o
   acesso." simplesmente sumiria.

**A espera do `/auth/callback` é a marca com um peso em órbita** (04/09/2026), e
não o esqueleto do `ProtectedRoute`. Esqueleto promete a FORMA da página que vem,
e desta tela não vem página nenhuma: ela existe para trocar de lugar assim que o
`supabase-js` termina de consumir o token da URL, e o destino tanto pode ser o
painel quanto o login com um recado de erro. Desenhar a moldura de um dos dois
seria mentir metade das vezes.

Ela reaproveitava aquele módulo por importação direta, e o resultado é o tipo de
defeito que sobrevive meses: quando o `ProtectedRoute` trocou o disco girando pelo
esqueleto, a classe `.spinner` deixou de existir e `.texto` virou uma BARRA de
esqueleto. A página passou a renderizar um `<span>` vazio e a frase "Concluindo
login…" dentro de uma caixa de 32rem por 1rem. CSS Modules não tem checagem de
tipo, então nada quebrou, e a tela dura menos de um segundo e só aparece no login
social. **Tela emprestada de outra tela quebra calada; agora ela tem módulo
próprio.**

A animação é um PÊNDULO, não um disco girando, e a diferença está toda na
velocidade: o ponto começa no alto, que é o equilíbrio instável, acelera caindo
até embaixo e desacelera subindo de volta. São duas curvas declaradas dentro dos
keyframes, uma por meia volta. Elas foram calibradas medindo o ângulo ao longo do
ciclo, não no olho: o primeiro par testado deixava o ponto a 61° depois de 37% do
ciclo e depois varria 240° em 375ms, e essa chicotada lê como falha de quadro, não
como física. O par escolhido chega a 42° em um quarto do ciclo e a 318° em três
quartos.

Sob `prefers-reduced-motion` a órbita sai e entra um pulso de opacidade no anel,
que não é vestibular. Isso exige `!important`, e não é gambiarra: o corte global de
movimento em `global.css` zera `animation-duration` com `!important` sobre o
seletor `*`, de especificidade zero, e uma classe ganha dele. **Sem esse detalhe,
toda alternativa de movimento reduzido que este projeto escrever vai nascer morta**,
e a pessoa que pediu menos movimento recebe uma tela de espera parada, que é o
oposto de informar.

**A grade dos campos segue o tamanho esperado da entrada, não a ordem deles**:
nome e e-mail são longos (2 colunas), telefone e nascimento são curtos e de
tamanho fixo (1 coluna), senha é média mas precisa caber o botão de olho e os
requisitos (2 colunas). Na largura cheia isso fecha duas linhas exatas. Campo
curto esticado com largura de campo longo é o que faz formulário parecer
desalinhado. As colunas são decididas por `@container` sobre `.gradeWrap`, nunca
por media query: o mesmo componente roda no painel de 40% da tela em `/cadastro`
e no cartão largo da landing, e o viewport não diz nada sobre isso. Quem usar
`.fields` fora do `CadastroForm` precisa envolver com `.gradeWrap`, senão a
consulta não encontra container e tudo cai em uma coluna.

O botão de envio fica **dentro** da grade (`.acao`): solto no fluxo, num
contêiner largo, ele viraria uma barra da largura inteira do cartão. O **login**
tem a própria grade pela mesma razão, e abre em duas colunas quando há espaço
(e-mail | senha, "Entrar" | "Entrar com Google"), escondendo o separador "ou",
que só serve para separar o que está empilhado.

**As telas de conta que sobraram são coluna centrada, sem banner** (04/09/2026).
O `AuthLayout` nasceu 40/60 para o login e o cadastro, onde a coluna de venda ao
lado do formulário é o padrão do gênero: era a primeira tela de quem ainda estava
decidindo. As cinco que ficaram (verificar e-mail, completar perfil, conta em
análise, esqueci e redefinir senha) são etapas de um funil que a pessoa JÁ entrou,
e vender para quem já comprou é ruído. Pior: "Confirme seu e-mail e comece a
jogar" ao lado de um campo de seis dígitos rouba a atenção do único ato que a tela
pede.

Duas peças ficaram sem dono e saíram junto: o componente `AuthBanner` e o arquivo
`styles/transitions.css` inteiro, cujas duas transições nomeadas (`auth-form` e
`auth-banner-text`) existiam só para o deslize entre login e cadastro. O CSS de
entrada caiu de 10,57 kB para 10,34 kB gzip.

O fundo é `--cp-bg` e o conteúdo se apoia direto nele, sem cartão branco. Não é
economia de caixa: os campos são POÇOS neomórficos, e o relevo do sistema nasce
de uma sombra clara mais uma escura sobre um fundo MÉDIO. A versão anterior punha
o painel em `--cp-surface` no desktop e em transparente no mobile, então o mesmo
campo tinha dois materiais dependendo da largura da tela.

Os dois formulários falam com `features/auth/api` direto, **não** com `useAuth`:
é isso que permite montá-los na landing, que vive fora do `AuthProvider`. As
funções da api não dependem de contexto. O CSS compartilhado das telas de auth
mora em `features/auth/styles/authForm.module.css`.

**Nunca use `content-visibility: auto` em seção com decoração que transborda.**
Ele implica `contain: paint`, que recorta tudo fora da caixa. Já aconteceu com as
auras das telas de exemplo (removidas depois), que apareciam cortadas numa linha
reta no fim de cada bloco; a regra continua valendo para qualquer coisa que passe
da caixa de propósito, a começar pela lava lamp do hero. A economia de
renderização não paga esse preço.

**Cabeçalho e topo.** O header da landing é `position: fixed`, não `sticky`:
sticky ocupa espaço no fluxo, e era esse espaço que aparecia como uma faixa
branca acima do hero. Quem compensa a altura é o `padding-top` do hero. A lava
lamp termina em máscara radial de três paradas MAIS um véu em degradê até
`--cp-bg`: com a máscara sozinha, o corte do efeito aparecia como um anel.

**O cabeçalho é UMA PÍLULA, e ela se forma na rolagem** (04/09/2026). Marca,
âncoras de seção e ações moram na mesma peça, que ocupa a largura do CONTEÚDO e
portanto tem as pontas nas goteiras: a mesma régua do hero, das seções e do
rodapé. No topo da página não há material nenhum, exatamente como na faixa que
existiu antes dela; a pílula aparece em volta do conteúdo no primeiro pixel de
rolagem e some quando a página volta ao zero. Abrir o menu no mobile também a
forma: um painel opaco pendurado embaixo de uma marca sem caixa parece ter saído
do nada.

Ela nasceu como TRÊS ilhas separadas, no mesmo dia. A versão de uma só resolve o
que aquela deixava em aberto: num monitor largo, três objetos pequenos espalhados
por 1240px leem como peças perdidas, e não como um cabeçalho.

**O espaçamento é uniforme, à moda da Dynamic Island**, e essa é a decisão que
manda em todas as medidas da peça:

1. **A folga é UM número nos quatro lados, e a ALTURA é derivada dela.** A pílula
   não declara altura nenhuma: ela é o conteúdo mais duas folgas. A primeira
   versão tinha `min-height` e padding só na horizontal, e o resultado eram 24px
   de recuo nos lados contra 7px em cima e embaixo — três vezes mais folga numa
   direção que na outra, que é exatamente o que uma casca em volta de conteúdo não
   pode ter.
2. **A folga se mede pela peça mais alta, e no desktop ela tem 50px, não 44.** A
   espessura da tecla 3D é `box-shadow` e mora FORA da caixa do botão, mas dentro
   da pílula. Medir pela face deixaria a tecla furando a folga de baixo. Com
   `--ilha-folga` em 8px, o resultado medido é 9px idênticos nos quatro lados do
   CTA (8 de padding mais 1 de borda), no desktop e no mobile.
3. **O vão entre os grupos é a MESMA folga.** Um vão diferente do recuo daria à
   pílula duas unidades de espaço e nenhuma explicação para a diferença.
4. **Os raios saem concêntricos de graça.** Casca e conteúdo são os dois
   totalmente arredondados, e com a mesma folga em volta as curvas ficam
   paralelas sozinhas: o raio interno é o externo menos a folga. É a mesma física
   da `Bezel`, e é o que impede o crescente grosso nos cantos e fino nos lados que
   denuncia duas caixas empilhadas.
5. **Peça mais baixa fica centrada, e isso não é falha de uniformidade.** A marca
   tem 36px e fica com 9px na lateral contra 13 em cima e embaixo. Igualar exigiria
   esticar o logotipo, e a Dynamic Island faz o mesmo: a folga é entre a casca e o
   conteúdo mais alto, não entre a casca e cada peça.
6. **A marca leva RECUO PRÓPRIO, e é a única peça que leva.** A folga uniforme
   funciona entre duas cápsulas, cujas curvas correm paralelas; a marca não é
   cápsula, é palavra, e a 9px da ponta arredondada ela lê como espremida mesmo
   medindo exatamente o mesmo que o botão do outro lado. É compensação ÓTICA: a
   folga se mede até a FORMA do conteúdo, e conteúdo sem forma pede mais ar. Os
   12px somados dão 21px do glifo até a borda, da ordem do recuo interno do ícone
   do menu (11px dentro de um alvo de 44), e as duas pontas da pílula ficam com o
   mesmo ar visual. O deslocamento de saída desconta a folga MAIS o recuo, senão a
   marca fora da pílula não pousa na goteira.

Quatro decisões de estrutura que a pílula obriga:

1. **A `.barra` não é a pílula.** Ela é só o alinhamento com a página (largura do
   contêiner e goteira). Se fosse a pílula, a goteira viraria padding dela e o
   material se esticaria de ponta a ponta da janela com o conteúdo afundado 56px
   para dentro: faixa de novo, com as pontas arredondadas.
2. **A grade é `1fr auto 1fr`, não flex com `margin-left: auto`.** Com as duas
   colunas laterais iguais por definição, as âncoras ficam centradas na PÍLULA.
   Centradas no que sobra entre uma marca de 160px e um par de botões de 200px,
   ficam visivelmente tortas para a esquerda, e o defeito só aparece quando se
   mede.
3. **O `.header` é `pointer-events: none`, e a pílula devolve o seu.** Sem isso,
   uma faixa invisível de 92px atravessaria o topo do hero comendo cliques em tudo
   o que passa por baixo dela.
4. **A correção de posição é `transform`, não `padding`.** A pílula tem padding, e
   o que está dentro dela nasce recuado: sem correção, a marca abriria a página 8px
   para dentro da goteira, desalinhada do título do hero, que começa exatamente
   nela. Deslocar a caixa é trabalho de compositor; animar padding remede a linha
   inteira a cada quadro. Fora da pílula, a marca fica na goteira; ao se formar,
   ela desliza para dentro. **O deslize É o efeito.** O deslocamento mora numa
   VARIÁVEL porque `transform` é uma propriedade só, e o hover e o `:active`
   precisam repetir a parte horizontal — sem isso, apontar para a marca com a
   pílula formada a jogaria 8px para o lado.

Duas notas de transição, que valem para qualquer chrome que apareça e suma:
**a borda tem largura sempre, e só a cor entra e sai** (aparecer a largura junto
mudaria a caixa em 2px e o conteúdo saltaria no meio da transição); e **a sombra
apagada tem a MESMA geometria da acesa, com alfa zero**, porque entre `none` e uma
sombra a transição salta em vez de correr. **O desfoque entra de uma vez, sem
transição**: `backdrop-filter` com raio zero já custa uma raiz de composição por
quadro, e pagá-la enquanto ninguém a vê, no topo de uma página que roda um shader
WebGL, é caro à toa; o salto some atrás do fundo que aparece junto.

Saíram com a faixa o `::before` de material e o `::after` de queda de cor (ver
"Chrome flutuante"), e o `scroll-padding-top` do `html` passou a `7rem`, que é o
cabeçalho de 92px mais respiro. O cabeçalho é a pílula de 68px (a tecla de 50 mais
duas folgas de 8 mais a borda) somada aos 12px de respiro dos dois lados; ele
muda de altura sempre que a folga ou a peça mais alta mudarem, e o
`scroll-padding-top` tem de acompanhar, senão a âncora clicada para atrás dele.

**O rodapé responde a duas perguntas, e a nenhuma outra** (04/09/2026). Ele tinha
três colunas de links: "Plataforma" (as âncoras das seções), "Contato" e "Conta"
(entrar, criar conta, recuperar senha). Duas saíram, pelo mesmo motivo:
**repetição**. As âncoras já moram no cabeçalho, que é fixo e portanto está na
tela no instante em que alguém termina de ler o rodapé; entrar e criar conta
acontecem NESTA página, no cartão da seção de cadastro, com botão em quatro
lugares. Link de rodapé que duplica caminho existente não acrescenta caminho,
acrescenta lugar para esquecer de atualizar.

Saíram junto as duas frases de efeito ("Reabilitação acompanhada de perto…" e
"Feito para quem trata e para quem se trata"). Elas não diziam nada que a página
acima já não dissesse melhor, e assinatura de rodapé é o lugar clássico onde
texto assim se acumula sem ninguém reler.

Sobraram as duas perguntas que de fato levam alguém ao fim de uma página, "com
quem eu falo" e "o que rege o uso disto", e daí as duas colunas. Os DOCUMENTOS
subiram da linha de base para coluna própria: a justificativa antiga era não
competirem com a navegação do produto logo acima, e sem essa navegação não há
competição. Num produto que trata dado de saúde eles não são miudeza de rodapé.

O direito autoral passou a viver debaixo da marca, que é onde uma assinatura leva
a data, e com isso o rodapé perdeu a faixa de base inteira, com borda própria,
que existia para carregar uma linha curta. Altura em 1280px: de 436px para 271px.

Uma armadilha de CSS que apareceu aqui e vale para qualquer lugar: **`grid` com
`repeat(auto-fit, minmax(…, auto))` dentro de uma faixa `auto` resolve sempre em
UMA coluna.** O bloco não tem largura definida para o `auto-fit` medir, e as duas
listas empilharam uma sobre a outra num rodapé com meia tela vazia ao lado. Com
duas listas curtas, `flex` com `wrap` é a peça certa.

**Exemplos de tela** (`MediaFrame`): a moldura flutua devagar, e só isso.

A `Aura` que ficava atrás dela — geometria em SVG (pontos, anéis, grade, barras,
uma por bloco) mais um halo desfocado, derivando em outro ritmo para produzir
paralaxe sem cálculo no scroll — foi **removida em 02/09/2026**: o showcase agora
é a tela sobre o fundo da página, sem ornamento. Está no histórico do git.

Fica a lição, que vale para o próximo ornamento: o problema não era a aura, era o
acúmulo. Com a lava lamp no hero, o halo do `MediaFrame` e a geometria por trás,
cada seção pedia atenção em duas ou três camadas ao mesmo tempo, e o assunto da
página — a tela do produto — disputava espaço com a moldura dela.

**Animação: UM momento orquestrado, não um por seção** (03/09/2026). A landing
teve, até esta data, entrada com fade e deslocamento em quatro seções, via
`useRevelarAoEntrar`. Saiu. Entrada assim em toda seção é o default genérico que
denuncia página gerada, e o efeito de acumular quatro delas é o oposto do que
cada uma pretendia: em vez de dar ritmo, some com o ritmo, porque nada se
destaca quando tudo entra igual. Sobrou a cascata de entrada do hero, e ela
basta.

O que **ficou** é a vida própria dentro dos mocks (barra que cresce, colunas que
sobem, calendário que acende, alvo que pulsa), presa a
`animation-play-state: paused` sob `[data-revelar='false']`: elas ficam paradas
no primeiro quadro até a seção entrar na tela, para não rodarem longe dos olhos.
`[data-revelar]` é atributo, então o CSS de um módulo alcança o ancestral de
outro sem classe compartilhada.

A distinção é a lição: `useRevelarAoEntrar` fazia DUAS coisas no mesmo atributo,
uma de estilo (a entrada) e uma de desempenho (o gate). Só a primeira era o
problema. Por isso o hook continua no `Showcase`, que é quem contém os mocks, e
saiu inteiro do `Steps`, do `Audiences` e do `AuthSection`, onde só servia à
entrada.

### O que a landing não faz mais

- **Etiqueta em caixa alta acima de todo título.** Três das seis só repetiam o
  rótulo do menu ("Para quem é", "Como funciona", "Recursos") e saíram. Ficam as
  três que acrescentam o que o título não diz: a categoria no hero, o esforço
  estimado no cadastro e o nome de cada vitrine. Rótulo acima de TODO título é
  template; acima de alguns, é informação.
- **Métrica inventada dentro do mock.** A regra estava escrita aqui e o mock da
  clínica a violava por dentro, com "76% de adesão média" sobre "128 pacientes
  ativos". Os indicadores agora mostram a forma do painel, com rótulo e uma barra
  no lugar do valor. Os números de UM paciente numa tela de exemplo (68% do
  tratamento, 92% de precisão, 12 dias seguidos) ficam: aquilo era resultado
  agregado do produto, isto é campo preenchido de uma ilustração.

### Correções da crítica de 17/10/2026

Uma crítica com o impeccable e o inspector da taste-skill achou defeitos que não
eram de gosto. Eles foram corrigidos antes de qualquer mudança visual, para não
se misturarem a ela:

- **Vão triplo acima do cartão de cadastro.** As âncoras `#comecar` e `#entrar`
  eram filhas da grade `.conteudo`, e cada uma ganhava o `gap`: ~168px mortos. Elas
  moram agora DENTRO do `.cartao`, ainda coladas nele.
- **`ghostDark` invisível no toque.** A cor base estava dentro da guarda de hover,
  então em aparelho de toque o "Já tenho conta" herdava o verde e dava ~1,3:1
  sobre o gradiente. Só o `:hover` fica dentro da guarda.
- **O palco cortava o mock no celular.** `overflow: hidden` faz do `.palco` um
  contêiner de rolagem, e contêiner de rolagem perde o mínimo automático do
  `aspect-ratio`: o 4:3 ficava mais baixo que o mock e cortava a legenda da
  sequência e o placar do jogo. Com `overflow: clip` o palco cresce até caber e
  continua recortando a mídia nos cantos.
- **A sequência se desmentia.** O mock dizia "12 dias seguidos" e a maior corrente
  acesa tinha 5. Agora os 12 últimos dias até hoje estão acesos.
- **Contraste:** `--cp-tag-text` passou a `--cp-green-800` (3,7 → 4,5:1 sobre
  `--cp-green-100`), o rodapé passou de `--cp-text-muted` a `--cp-text-soft` (o fundo
  dele é mais escuro que `--cp-bg`) e o `.skip-link` usa `--cp-primary-deep`.
- **Copy que prometia o que não existe.** "Paciente, fisioterapeuta ou clínica"
  saiu (o cadastro não tem caminho de clínica) e "Criar conta grátis" virou "Criar
  conta" (não existe modelo comercial que sustente "grátis").

**Continua aberto, e é decisão do dono:** texto branco sobre o verde da marca. É
o mesmo caso da tecla primária registrado em `tema-escuro.md` (2,6:1), e vale
também para o parágrafo da chamada final (branco a 86% sobre o gradiente, 2,6:1).

### Páginas que faltavam (`features/institucional`)

`/privacidade`, `/termos` e a tela de rota não encontrada, todas fora do
`AuthShell` porque ninguém precisa de sessão para ler uma política. O `*` deixou
de ser `Navigate` para a landing: o redirecionamento mudo fazia a pessoa achar
que tinha clicado no link errado e apagava da barra o endereço digitado antes de
ela poder conferir o próprio erro.

O texto dos dois documentos descreve o que o produto de fato coleta, lido do
modelo, e traz aviso de documento em preparação. **A redação jurídica definitiva
é do dono do produto**, e encher a página de cláusula não validada, num produto
de saúde, passaria a impressão falsa de que o assunto já foi resolvido.

**`.skip-link` é global**, com quatro donos: landing, autenticação, perfil e as
páginas de texto. Ele não é `.sr-only`, que esconderia o link até no foco: sai da
tela por `transform`, que mantém o elemento focável, e volta no `:focus-visible`.

### A landing não usa o mesmo arranjo duas vezes seguidas

O hero é texto à esquerda com peça à direita. A seção de cadastro logo abaixo
usava o mesmo arranjo, e o resultado era as duas primeiras dobras da página lerem
como a mesma tela duas vezes, com a segunda perdendo o impacto que a primeira
teve. Ela voltou a ser **coluna única centralizada**, que é o que este arquivo já
mandava e o código tinha deixado de fazer.

**A largura do cartão é derivada, não escolhida.** 54rem é onde a grade do
cadastro chega às quatro colunas (`@container` de 780px sobre `.gradeWrap` mais o
padding do cartão). Em 520px, o valor anterior, a grade voltava a UMA coluna e o
cadastro completo virava uma torre de campos que ninguém rola até o fim. O
formulário fecha em duas linhas em vez de doze.

O `text-align: center` da seção **não entra no cartão**: rótulo centralizado sobre
campo alinhado à esquerda desalinha os dois, e num formulário o rótulo tem de
começar exatamente onde começa o texto que ele descreve.

### Passo de processo não é card

"Como funciona" eram três cards iguais em linha, que é o arranjo mais previsível
que existe para a seção. O problema não é estético: **card comunica "peça separada
e equivalente"**, e passo de um processo é o oposto disso, é o mesmo caminho em
ordem. Agora são três linhas numeradas separadas por fio.

O ganho de sobra é o numeral: solto do card, ele pode ser grande de verdade e
virar o elemento gráfico da seção. Em contorno, não preenchido, porque preenchido
ele competiria com o título do passo, que é quem precisa ser lido primeiro.

### Formulário é sequência

A grade do cadastro teve uma faixa de QUATRO colunas para contêiner largo, e ela
foi removida em 03/09/2026. Ela punha nome e e-mail lado a lado e juntava
telefone, nascimento e senha numa linha só: o olho zigue-zagueia e a ordem do
cadastro se perde.

A única divisão que ajuda é a de dois campos curtos que naturalmente formam par
(telefone e nascimento, de tamanho fixo). **Largura sobrando vira respiro, não
mais colunas.** O cartão da landing acompanha, em 40rem, que é a faixa de duas
colunas do `@container`: ele já esteve em 520px (grade de uma coluna, cadastro
virando torre) e em 54rem (as quatro colunas), e o ponto certo é o do meio.

### Chrome flutuante: material e queda são camadas separadas

O cabeçalho da landing teve, por um dia, o material numa camada só, esticada 18px
abaixo da barra, dissolvida por máscara, MAIS uma sombra projetada. Três coisas
davam errado:

1. A sombra saía da caixa do `.header`, mas o material terminava 18px mais
   abaixo. Ela emanava de uma linha que não era a borda visível, e o que se via
   era um borrão atravessando o próprio material.
2. `backdrop-filter` sob máscara que desvanece produz uma faixa PARCIALMENTE
   desfocada, que o olho lê como sujeira e não como material.
3. As duas se contradiziam: a máscara diz "não há borda aqui", a sombra diz "há,
   e ela projeta".

A correção foram duas camadas com papéis separados: `::before` o material, com
borda inferior nítida e desfoque só onde ele é material; `::after` uma queda de
cor abaixo da barra, sem desfoque e sem sombra. **Regra geral: desfoque e máscara
de desvanecimento não se sobrepõem, e borda dissolvida não projeta sombra.**

As duas camadas **saíram em 04/09/2026**, junto com a faixa: o cabeçalho virou
três ilhas (ver "Cabeçalho e topo"). Elas existiam para dissolver a BORDA de uma
peça que ia de ponta a ponta, e ilha não tem borda inferior a dissolver — ela
termina onde termina, e o conteúdo passa por fora dela, não por baixo de uma
linha. A regra geral continua valendo para todo chrome que seja FAIXA, que é o
caso do próximo que aparecer.

### Efeitos de fundo

**Lava lamp** (`components/background/LavaLamp`), no hero. Metaballs em
**raymarching de SDF**, WebGL puro, sem dependência: custa ~4 kB gzip no pacote.
Three.js já foi descartado duas vezes aqui e a conta não muda — +150 kB gzip
para decoração é caro demais numa landing cujo pacote inicial é orçamento.

A implementação está dividida em três arquivos e a divisão é a decisão mais
útil dela: `shaders.ts` tem a matemática da cena, `bolhas.ts` tem a coreografia,
`LavaLamp.tsx` tem o ciclo de vida. Ajustar ritmo ou dispersão é mexer em
TypeScript legível, não em GLSL.

**A técnica.** Cada bolha é uma esfera em função de distância com sinal, e a
cena é a **união suave** delas: `opSmoothUnion` no lugar do `min` cru é o que
cria o pescoço de goma quando duas se aproximam. É essa função, e só ela, que
separa "lava lamp" de "bolinhas passeando". O raio de cada pixel avança por
sphere tracing (passo = distância até a superfície mais próxima, o maior passo
seguro), e a normal sai do gradiente do campo em esquema de tetraedro: quatro
amostras, cobradas **uma vez, depois do laço**, só para o pixel que ficou dentro
da silhueta. Essas quatro amostras são o trecho mais caro do quadro.

O sombreamento é um **degradê contínuo** entre sombra e luz, e a bolha sai lisa.
O exemplo que originou o efeito sombreava por PONTILHADO (cada pixel escolhendo
um dos dois tons, com probabilidade igual à intensidade da luz) e foi assim que
esta versão nasceu; o pontilhado saiu por dois motivos que se somam. Ele granula
o fundo atrás de um título que precisa ser lido, e **não sobrevive à escala de
render**: ruído interpolado num upscale vira borrão, enquanto degradê sobe de
resolução de graça. Pontilhado nítido exigiria desenhar o canvas em 100%, que é
o oposto do que o raymarching permite pagar.

**Calibração (medida, não chutada).** Três números foram ajustados olhando quadro
renderizado, e os três já estiveram errados:

- *Velocidade.* O exemplo de referência atravessava a tela em ~3s: agitação, e
  rouba a atenção do texto por cima. Aqui a travessia leva de 24 a 34 segundos,
  o que dá cerca de 18% da altura da tela a cada 5 segundos. A faixa tem parede
  dos dois lados: a versão anterior deste efeito já teve ciclo de dois minutos e
  parecia uma imagem parada.
- *Correlação entre x e y.* Distribuindo as bolhas pelo índice nos DOIS eixos, a
  mais à esquerda era sempre a mais baixa e a mais à direita sempre a mais alta:
  o campo inteiro se organizava numa faixa diagonal com dois cantos
  permanentemente vazios. O passo 4 sobre 9 bolhas (coprimos) espalha na vertical
  sem repetir a ordem da horizontal.
- *Cobertura.* Calibrada por medição, não no olho: as bolhas ocupam de 21% a 27%
  da tela. Abaixo disso o hero fica vazio; bem acima, elas se encontram o tempo
  todo e o campo vira a mancha única que a versão anterior levou meses para
  perder.

**Translucidez, e ela varia com a luz.** As bolhas não têm opacidade uniforme:
o lado iluminado quase se dissolve em `--cp-bg` (`ALFA_LUZ`) e o sombreado
sustenta a forma (`ALFA_SOMBRA`). Opacidade uniforme só deixaria a bolha
desbotada; variando com a luz, ela passa a se ler como os relevos neomórficos do
resto do app, onde o volume vem da sombra e não do contorno. A silhueta também
não é cortada: `MACIEZ` a dissolve pelo cosseno entre a normal e a visão, o que
tira a borda dura sem esvaziar o miolo.

**Paleta e contraste.** As cores saem de `theme.css`, mas a escolha é restrita
por acessibilidade e não por gosto: o título do hero é navy e passa por cima do
efeito, então o ponto **mais escuro** do shader precisa manter AA com ele. O pior
caso é o lado sombreado no seu alfa máximo, `--cp-green-400` a 85% sobre
`--cp-bg`, e dá 7.1:1 com `--cp-navy` — a translucidez MELHOROU o contraste, que
sem ela era 6.4:1. Subir `ALFA_SOMBRA` ou escurecer `SOMBRA` mexe direto nesse
número; qualquer tom mais fundo que green-400 está proibido ali. O dourado
(`--cp-gold-200`) entra só na parte de cima e só no lado iluminado — um chamado
dourado por tela.

**Guardas de desempenho.** Raymarching custa, por pixel, dezenas de passos vezes
nove esferas: ordens de grandeza acima de um degradê. Por isso:

- Canvas desenhado a 62% e esticado pelo CSS, com **DPR travado em 1**.
- **Teto de 620 mil pixels por quadro.** Contar pixels em vez de confiar na
  porcentagem é o que impede um monitor 4K de pedir quatro vezes o trabalho de um
  notebook para exibir a mesma coisa: acima do teto, a escala pedida cede.
- Trava de 30 fps, `powerPreference: 'low-power'`, e o alcance máximo do raio, que
  é o que barateia o pixel de FUNDO — e fundo é a maior parte da tela.
- O tempo da animação é **da cena, não do relógio**: só avança com o laço
  rodando. Voltar para a aba depois de dez minutos continua de onde parou, em vez
  de teletransportar as bolhas.

**Duas armadilhas ao editar o GLSL.** É GLSL ES 1.00 (WebGL 1 e 2): não existe
construtor de array (`vec3[N](...)` é da 3.00). E o shader vive num template
literal do TypeScript, então **nenhuma crase pode aparecer nos comentários**.

**A luz vem sempre do canto superior esquerdo**, no shader como no CSS. Uma peça
com a luz invertida lê como furo no meio de uma página cheia de relevos.

**Ao julgar o efeito, desconfie primeiro do CSS que o atenua.** A máscara do hero
já apagou metade de um shader que estava correto: uma versão começava a
desvanecer a 26% do raio e já estava a meia opacidade no meio do caminho. O
defeito aparecia no canvas e a causa estava fora dele.

**Malha de pontos** (`DotMesh`): removida em 02/09/2026 junto com a primeira lava
lamp, e **de volta em 03/09/2026 só na chamada final da landing** (`FinalCTA`).
O banner de auth e o `AuthLayout` do mobile continuam apenas com o gradiente da
marca: o efeito voltou onde ele resolve um problema (o último convite da página
era um retângulo de cor parado), não nos três lugares em que estava.

Ela é canvas 2D e custa **1 kB gzip medido** no pacote inicial (entrada JS
78.3 → 79.3 kB gzip, antes e depois). A volta **não** foi uma restauração do
arquivo antigo: aquela versão rodava `requestAnimationFrame` do mount ao unmount,
sem parar fora da viewport, sem parar com a aba em segundo plano e sem olhar para
`prefers-reduced-motion`. Ela agora cumpre o contrato de canvas inteiro, com o
mesmo desenho de ciclo de vida do `LavaLamp` (tempo da cena em vez do relógio,
teardown único que todas as saídas devolvem).

Duas armadilhas dela, que valem para qualquer canvas dentro de um bloco
arredondado: o ponteiro é lido do `window`, porque a área do efeito é
`pointer-events: none` e evento nenhum chega até ela (a versão antiga escutava no
próprio host e a reação ao ponteiro simplesmente nunca acontecia); e o canvas é
uma camada de composição, que nem sempre obedece ao `overflow: hidden`
arredondado de um ancestral — o efeito vazava um fio abaixo da borda inferior do
bloco. A correção é dos dois lados: `border-radius: inherit` no canvas e
`isolation: isolate` no bloco que recorta.

O texto nunca fica direto sobre um efeito: ele se apoia em superfícies próprias
(vidro, branco, poço). Contraste de texto não pode depender de onde a bolha está
no momento — e foi essa regra que permitiu arrancar e trocar o fundo inteiro
duas vezes sem tocar em uma linha de conteúdo.

---
