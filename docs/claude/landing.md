# Landing, páginas públicas e efeitos de fundo

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### Tela inicial (`features/landing`)

Rota `/`, pública. **A ordem conta uma história, e não é negociável por
conveniência**: hero (o painel da clínica) → como a clínica trabalha (a trilha) →
o profissional → o paciente (o mini-jogo jogável) → cadastro/login do
fisioterapeuta, que fecha a página. As duas vitrines do meio são os `SHOWCASES`, e a
ordem deles no array É a ordem da narrativa. Rota desconhecida cai aqui, não no
login. Ver "Landing focada na clínica", abaixo.

**Mobile é centralizado e mais espaçado.** Sem a coluna de ilustração, texto
alinhado à esquerda vira uma coluna estreita colada na borda. Abaixo de 760px os
títulos e parágrafos centralizam; listas com ícone mantêm o alinhamento interno à
esquerda (ícone e texto precisam de margem comum) mas o bloco vai para o centro
com `width: fit-content; margin-inline: auto`. Os espaçamentos verticais sobem um
degrau.

**No mobile, "para quem é" era carrossel**; a seção saiu em 17/10/2026, e a
regra geral do fim deste parágrafo continua valendo. Ele usava `scroll-snap`
nativo, sem biblioteca: o gesto, a inércia e a acessibilidade de rolagem vêm
do sistema. Três cartões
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

### Cabeçalho, rodapé e entrada saíram da feature (17/10/2026, spec F9)

As páginas públicas (Privacidade, Termos e a rota não encontrada) usam as mesmas
peças da landing, então elas subiram para o design system com outro nome. Onde
este documento diz `LandingHeader` e `LandingFooter`, leia:

| Antes, em `features/landing` | Agora |
|---|---|
| `components/LandingHeader` | `components/layout/CabecalhoPublico` |
| `components/LandingFooter` | `components/layout/RodapePublico` |
| `components/TextoFlutuante` | `components/ui/TextoFlutuante` |
| `hooks/useCenas`, `useAncoraDeChegada`, `useSessaoExistente` | `src/hooks/` |
| `SECOES_NAV` em `content.ts` | `SECOES_PUBLICAS` em `CabecalhoPublico/secoes.ts` |

- **As âncoras mudam de forma conforme a página.** Na landing são `#secao`
  puras: o navegador rola e dispara `hashchange`, que é o que troca a aba do
  cartão em `#entrar`. Fora dela são `Link` para `/#secao`, sem recarregar o app,
  e o `useAncoraDeChegada` da landing rola até a seção na chegada.
- **A altura do cabeçalho virou token** (`--cp-fim-cabecalho-publico`, 74px e 80px
  a partir de 860px): o hero e a `PaginaDocumento` somam-na ao respiro.
- **A regra do elástico mora no rodapé** (`:global(html):has(.rodape)`), e não
  mais na `.pagina` da landing: onde houver rodapé, a raiz tem a cor dele e o
  `body` fica transparente, então quem usa o rodapé põe `--cp-bg` no próprio
  invólucro.

### Cabeçalho só aparece ao rolar para cima (17/10/2026, vale sobre o que vem abaixo)

A pílula flutuante recolhe acima da tela quando a página desce e volta a qualquer
subida (`.recolhido` no `LandingHeader`, `translateY` com a transição base). Nos
primeiros 120px ela fica sempre visível, e variações de até 4px não contam, para o
tremor do trackpad não a fazer piscar. Nunca recolhe com o menu do celular aberto
(o painel desce dela), e o foco de teclado dentro dela a traz de volta
(`:focus-within`): tabular até um link invisível seria pior do que ela reaparecer.
Medido: 92px de base visível subindo, −16px recolhida descendo.

### Rodapé com a marca gigante (17/10/2026)

A pedido do dono, tudo no eixo do centro: no topo o direito autoral e, abaixo
dele, Privacidade e Termos de uso numa linha (um traço separador foi tentado e
saiu); o topo do rodapé entra em onda (`.onda-so-topo`), no lugar do fio reto;
embaixo a marca toda em branco, palavra e triângulo (o triângulo em absoluto, na
posição do `Logo`, para não tirar a palavra do centro; `line-height: 1` para a
máscara não cortar o pingo do "i"),
como marca d'água, centrada (`clamp(4.5rem, 16vw, 11rem)`, tipografia e tracking do `Logo`).
A palavra fica INTEIRA dentro da página, com folga embaixo, e uma máscara a apaga
de cima para baixo (branco cheio no topo, sumindo na base). Uma versão em que a
borda da página cortava a base da palavra foi recusada. Branco sobre o
fundo do rodapé é contraste baixo de propósito: não é texto a ler, e fica em
`aria-hidden`, porque a marca já está no cabeçalho. Uma primeira versão usava o
`LogoHorizontal` colorido na largura toda; o dono pediu menor, branca e sem o
triângulo. A coluna de
CONTATO saiu: os valores dela ainda eram de trabalho (`CONTATOS` em `content.ts`,
que continua lá) e voltam quando houver canais que alguém atende. Isso revoga a
regra antiga de que o rodapé responde "com quem eu falo" (ver mais abaixo); a outra
pergunta, "o que rege o uso disto", segue respondida pelos documentos. Os links têm
44px de alvo de toque.

### Vitrine do profissional sem aparelho (17/10/2026)

O celular saiu da vitrine do profissional. No lugar, `DetalhesApp` (`mock:
'detalhes'`): três cartões brancos soltos sobre a faixa verde, um para cada item da
lista ao lado. O exercício como é prescrito (vídeo, séries, carga, observação), o
retorno do paciente (nota e comentário) e o modo seguro ligado com o nome mascarado.
A grade de 12 colunas os sobrepõe SÓ nas bordas: o retorno encosta na beira do vídeo
(decorativo) e o modo seguro na quina de baixo do exercício. Nenhum cartão cobre
texto de outro; a primeira versão cobria o comentário e a observação, e foi
refeita. Inclinações e ritmos de flutuação diferentes (6,5 s, 8 s e 7,2 s,
defasados, em `translate` para somar com o `rotate`), parados fora da tela e sob
menos movimento. Abaixo de 30rem o modo seguro ganha duas colunas, senão o rótulo
quebrava. A peça é `aria-hidden`: o texto da seção já diz o mesmo. O `MockTratamento`
e o `JogoIsometria` ficam no repositório, sem uso na landing.

### Marca com gradiente que anda, títulos que flutuam, faixa verde (17/10/2026)

- **Gradiente da marca em movimento** (adaptado do Gradient Text do React Bits,
  variante linear, ida e volta, 8 s por trecho). Vale para as duas formas da marca
  e inclui o triângulo de play. No `Logo` empilhado (HTML), o "PlaY" usa
  `--cp-grad-logo-fluxo` (verde, dourado, verde) com o dobro do tamanho e anda de
  uma ponta à outra; parado, mostra a primeira metade, que é o `--cp-grad-logo`. O
  triângulo é uma máscara sobre o mesmo gradiente, com tamanho 400% e posição
  calibrada para mostrar só a cor do canto do "PlaY" onde ele se apoia, no mesmo
  tempo. No `LogoHorizontal` (SVG), um gradiente só em `userSpaceOnUse` cobre
  "PlaY" e triângulo juntos (o triângulo é um retângulo recortado pelo contorno,
  porque dentro do `scale` o espaço do gradiente seria o do símbolo), e anda por
  `animateTransform` (SMIL, já que gradiente de SVG não anima por CSS). As duas vias
  de menos movimento param tudo: CSS pela media query e por
  `data-reduzir-movimento`, SVG sem renderizar o `animateTransform`.
- **Float ao carregar a seção, uma vez, e depois parado** (adaptado do Scroll Float
  do React Bits, efeito `float`). Quando uma seção chega à tela (o `data-entrou` da
  coreografia das cenas), ela entra INTEIRA: as letras do título sobem flutuando
  (`TextoFlutuante`: começam invisíveis, 55% abaixo e esticadas 12%, assentam em
  0,5 s com uma curva que passa pouco do lugar, 14 ms entre letras com teto de
  300 ms) e os blocos `[data-entra]` das seções `data-flutua` usam o mesmo gesto em
  escala de bloco (`flutuar-bloco` em `global.css`: 1.5rem, 4%, 0,45 s, 60 ms entre
  blocos). A distorção do original (2.3x, vindo de 120% abaixo) e a primeira
  calibragem (0,9 s) foram recusadas por lentas e distorcidas demais; os tempos
  ficam no bloco, não na seção, para o notebook do hero manter os dele. Depois
  disso a seção fica parada; rolar de volta não desfaz. Vale para o hero (título e
  parágrafo), a trilha, as vitrines e o cadastro. O palco do notebook do hero fica
  de fora e mantém o gesto próprio. Duas versões recusadas no mesmo dia: um Fold
  Text que desdobrava as letras, e este mesmo float LIGADO À ROLAGEM, que deixava a
  seção pela metade enquanto ela não subia o bastante ("sem meios-termos, a seção
  carrega inteira"). O traço entre as fases da trilha, que é pseudo-elemento e
  fica fora do `[data-entra]`, entra junto com a seção, para não aparecer sozinho
  antes dela. Sem observador ou com menos movimento, tudo aparece parado. Leitor de
  tela lê o título numa cópia `sr-only`. Sem GSAP: o original custaria ~25 kB no
  pacote inicial.
- **Faixa verde do hero até o cadastro.** O palco do hero escurece para baixo
  (500 → 700 → 800, num degradê de altura fixa de 18rem, com o 800 de cor de fundo
  depois dele, porque o palco desce uma tela além do hero). Logo abaixo, a
  `.faixaVerde` do `LandingPage` leva a trilha da clínica e as DUAS vitrines num
  degradê só (800 → 900), sem fundo próprio nas seções e por isso sem costura
  entre elas. A base dela é em onda (`.onda-so-base`), a entrada orgânica do
  cadastro. São os verdes mais fundos porque o texto em cima é claro: o 800 dá
  5,4:1 com branco; os verdes claros do hero não passam de 3:1. Nós das fases
  brancos com ícone em verde-800, anel do selo na cor do campo, traço do branco ao
  dourado. Nas vitrines (`campo: 'escuro'`, que substituiu o `navy`), texto em
  `--cp-text-on-dark` e ícones em `--cp-green-200`: o 200 como TEXTO dá 3,8:1 sobre
  o verde e não passa.

### Uma borda orgânica só (17/10/2026)

A onda ficou só no TOPO do palco verde do hero (`.onda .onda-so-topo`; a classe
nova em `global.css` zera a altura da onda de baixo). A base do verde e as duas
faixas navy (trilha da clínica e vitrine do paciente) voltaram a ter borda reta:
`Steps` e `Showcase` não usam mais `.onda`. Os pares `onda-b` e `onda-c`
continuam em `global.css`, sem uso.

O hero tem UM respiro (`--respiro` em `.hero`, `clamp(3.5rem, 9vh, 6rem)`), usado
duas vezes: da pílula do cabeçalho até o título e dos botões até o notebook. Iguais,
o texto fica centrado entre as duas peças. Como o cabeçalho é fixo, o topo do hero
soma onde a pílula termina na tela (`--fim-cabecalho`: 74px no celular, 80px a
partir de 860px, o mesmo corte do `LandingHeader`) ao respiro. Medido: 69/71px no
desktop e 73/74px no celular. Mudou a altura da pílula, mude `--fim-cabecalho`.

No celular (até 859px) o hero tem `min-height: 100svh`: mais curto, a faixa navy da
trilha aparecia no pé da tela ao abrir o site. A sobra é verde porque o `.palco`
desce uma tela além do campo (`bottom: -100svh`) e o `.hero` o corta com
`overflow-y: clip`; o topo da faixa continua ancorado no notebook (36% do campo).
No desktop nada muda, porque lá o hero já passa da dobra.

O hero NÃO tem botões (17/10/2026): "Criar conta" e "Ver como funciona" saíram a
pedido do dono. O cadastro continua no "Criar conta" do cabeçalho e na seção de
cadastro no fim da página; a navegação, nas âncoras do cabeçalho. O respiro de baixo
agora vai do parágrafo até o notebook, igual ao de cima (65/67px medidos). O ícone
`expand_more`, que só a seta do "Ver como funciona" usava, saiu da lista do
`Simbolo` e da URL da fonte no `index.html`.

### Ajustes da landing minimalista (17/10/2026)

- **Escala de texto subiu ~5%** em relação à redução logo abaixo (título do hero com
  teto de 3.15rem). Continua abaixo da escala do app.
- **Copy enxuta, passada pelo humanizer.** O texto de cada bloco não repete o que a
  lista logo abaixo já diz: a vitrine do paciente perdeu o item "Um mini-jogo em
  cada exercício" (o texto já fala dele) e ficou com dois. "Leva um minuto" saiu
  do cadastro: era tempo que ninguém mediu. Sem travessão, sem tríade de enfeite.
- **Notebook com os cantos arredondados, em cima e na frente.** Um raio só
  (`--raio-canto` na `.cena`, que tampa e base dividem) = raio da tela + aro,
  concêntrico com a tela. Os cantos de cima da tampa e os da frente da mesa
  arredondam; os da dobradiça ficam retos, onde as duas peças se encontram. O 3D
  acompanha assim: a face plana de cada borda (`.espessura` na tampa, `.frente` na
  base) cobre só o trecho reto entre os raios, e o volume da curva é uma pilha de
  24 fatias com o mesmo contorno (`.fatia`, `.fatiaBase`), pintadas com o mesmo
  degradê da face reta. Duas armadilhas já pisadas: com 4 fatias o passo passava de
  2px e o canto, de frente, lia como uma pilha de chapas; e uma fatia no plano da
  casca da tampa disputava a profundidade com ela e pintava o tampo fechado. Por
  isso as da tampa ficam estritamente entre 0 e 1 da grossura, e as da base vão até
  1 (lá não há plano no fundo). Conferido aberto, fechando e fechado, também
  ampliado 5×. Mudar grossura ou raio não pede mexer nas fatias, que se posicionam
  em fração da grossura.
- **Sem faixa clara ao puxar além do rodapé.** A raiz era `--cp-bg` e o rodapé é
  `--cp-bg-sunken`, então o elástico do navegador mostrava uma faixa mais clara.
  Na landing (`html:has(.pagina)`), `overscroll-behavior-y: none` e a raiz com a
  cor do rodapé, para navegador que ignora a propriedade.
- O subtítulo da trilha ("Tudo num painel só.") ganhou `margin-inline: auto`: o
  `p` global tem `max-width: 65ch`, e a frase curta saía fora do eixo do título.

### Landing minimalista (17/10/2026)

O dono pediu a landing mais limpa. Três mudanças:

- **Hero sobre `--cp-bg` puro.** Saíram também as manchas radiais estáticas que
  tinham substituído o fundo animado (descritas logo abaixo): nada de cor atrás do
  texto. A cor do hero é o notebook.
- **A vitrine do paciente é só texto.** Saíram o celular com o `JogoIsometria` e os
  cartões flutuantes. `mock` virou opcional no `content.ts`; sem ele o `Showcase`
  não renderiza mídia. O `JogoIsometria` continua no repositório, sem uso.
- **Escala de texto menor, só na landing.** `.pagina` redefine `--cp-step-0` a
  `--cp-step-6`, cerca de um degrau abaixo da escala do app (o título do hero quase
  dois: teto de 3rem em vez de 4.4rem). Os componentes não mudaram, e os degraus
  negativos ficaram como estão para não perder legibilidade. Tudo em `rem`, então a
  preferência de tamanho de fonte da conta (`data-tamanho-fonte`) continua valendo.

### Hero sem fundo animado (17/10/2026)

A landing não tem mais canvas nenhum. O hero ganhou um fundo PARADO em CSS
(`.trecho` em `LandingPage.module.css`): três manchas radiais com os tokens
`--cp-lava-*`, verde no canto esquerdo, dourado no direito e verde sob o notebook,
longe do eixo do texto, para que título e parágrafo caiam sobre `--cp-bg` puro.
`GhostFibers` e `LavaLamp` ficam no design system, sem uso, como as duas versões
animadas para comparar; a seção abaixo descreve a das fibras. Voltar a qualquer uma é
repor o componente dentro de `.trecho` com `className` de camada atrás
(`z-index: -1`) e a máscara de borda que saiu junto com a classe `.lava`.

### Ghost Fibers no lugar da lava lamp do hero (17/10/2026, vale sobre o que vem abaixo)

O fundo do hero passou a ser `GhostFibers` (`components/background/GhostFibers`),
adaptado do Ghost Fibers do React Bits (MIT): três fitas de fios pontilhados que
torcem e dobram com profundidade de campo. A `LavaLamp` continua no design system,
mas hoje SEM USO em lugar nenhum: voltar para ela é trocar uma linha no
`LandingPage.tsx` (e repor a leitura de `useTemaAtivo` para a paleta). Se a troca
for aprovada de vez, ela pode sair.

- **Tinta, não luz.** O original é luz com bloom sobre fundo escuro. O hero é claro,
  então ficou só o caminho de "light mode" dele: a luz somada de cada pixel vira
  opacidade de tinta verde (`--cp-green-400` perto, `--cp-green-300` atrás) e as
  dobras e o cintilar acendem em `--cp-gold-400`. Bloom, mouse e pulso de clique
  saíram: o fundo é decorativo e tem `pointer-events: none`.
- **O teto de tinta é 0,42, e é o PARÁGRAFO que manda nele.** Medido: `--cp-text`
  sobre `--cp-green-400` a 42% dá 4,6:1 (piso AA); o título navy fica acima de 9:1.
  A primeira calibragem (green-500 a 80%) deixava o parágrafo em ~3,4:1 no celular,
  onde a fita passa inteira por trás dele. Não suba o teto nem escureça o fio sem
  refazer essa conta.
- **Posição: `centroY` 0,3.** O hero é alto e o notebook ocupa a metade de baixo; o
  eixo das fitas sobe para a altura do título por um deslocamento em NDC, depois da
  projeção, para a perspectiva não mudar. Em tela estreita a fita encolhe até 42%.
- **Custo é de vértice:** 3 × 56 fios × 208 contas (~35 mil instâncias) a 30 fps, menos
  de dois terços do original. Precisa de WebGL2; sem ele, uma faixa diagonal estática
  em `--cp-lava-*`. Segue o contrato de canvas da `LavaLamp` (para fora da tela e com
  a aba oculta, um quadro sob movimento reduzido, limpa o contexto no unmount).
- **Não tem paleta escura.** Com o tema escuro desligado, a landing deixou de ler
  `useTemaAtivo`. Ao religar o tema, as fibras precisam de uma calibragem própria
  para fundo escuro (provavelmente o modo luz + bloom do original).

### Lava lamp só no hero, paciente em navy (17/10/2026, vale sobre o que vem abaixo)

- **A lava lamp é do hero e de mais ninguém.** Havia uma por trecho claro
  (hero, vitrines e cadastro); agora há um `LavaLamp` só na página, atrás do
  `Hero`. O fundo animado abre a página e não compete com o conteúdo das
  seções. A faixa `.recursos` das vitrines continua com o lavado verde, sem
  animação, e o `AuthSection` fica direto sobre `--cp-bg`.
- **A vitrine do paciente saiu do dourado para o navy da trilha da clínica**
  (`campo: 'navy'` em `content.ts`, `.navy` no `Showcase.module.css`), com os
  mesmos tons de texto do `Steps`: título branco, texto em `--cp-green-200`,
  ícones e selo em `--cp-green-300`. O aviso do `CompartilharPaciente` passou de
  navy para `--cp-text-on-dark`. `campo: 'dourado'` deixou de existir: nenhuma
  outra vitrine o usava. O dourado continua como acento pontual (a fase final da
  trilha, o botão do jogo).

### Landing focada na clínica (17/10/2026, vale sobre o que vem abaixo)

O dono pediu a landing com foco na CLÍNICA, mostrando em detalhe o lado do
profissional e o do paciente. A identidade do redesign do mesmo dia fica; mudam
a ordem, o hero e as portas de cadastro.

- **Hero: notebook com o painel de gestão** (`MockPainel`), no palco verde onde
  antes estava o celular com o jogo. Lista de pacientes com o estado de cada um,
  pedido de vínculo esperando aprovação, eventos ao vivo, equipe com a permissão
  de cada profissional e o modo seguro no topo. **Nenhum número agregado**: a
  fileira de indicadores com barra no lugar do valor saiu junto com o gráfico,
  porque retângulo no lugar de conteúdo é o padrão genérico que a crítica do
  impeccable recusa. Progresso de UM paciente fica (é campo de ilustração).
  As colunas do painel aparecem pela largura do próprio mock (`@container` em
  `.tela`): no notebook encolhido do celular sobra só a lista, legível. A
  legenda "Exemplo de tela" sobre o verde é navy (o gradiente não muda de tema).
- **A trilha navy virou o trabalho da clínica** (`Steps`, `#clinica`): montar a
  equipe, aprovar os pacientes, acompanhar pelo histórico. Mesma peça, outro
  conteúdo (`PASSOS`).
- **Duas vitrines, profissional e paciente** (`#profissional`, `#paciente`). As
  âncoras do cabeçalho passaram a ser Clínica, Profissional e Paciente, na ordem
  da página. O paciente usa `arranjo: 'centro'` no campo dourado com o
  `JogoIsometria` jogável (`mock: 'jogo'` no `Showcase`); o painel da clínica ao
  lado do celular continua contando que o que o paciente faz chega na hora.
  `MockJogo` e `MockSequencia` saíram: ilustravam o que agora se joga.
- **"Para quem é" saiu.** As três vitrines que vieram no lugar dele já são os
  três públicos, cada um com a sua tela. A versão não commitada do componente
  está em `git stash list` ("backup: Audiences antes de sair da landing").
- **Um celular só, em toda a página** (`Celular`, segunda rodada do mesmo dia;
  desde 18/10/2026 em `components/ui/Celular`, porque a prévia do exercício no
  painel do profissional também o usa).
  A proporção do iPhone da Magic UI (quase 1:2,04) num aparelho estreito dava
  uma torre de 488px com aro navy de 6px, e o dono leu como "fino, alto e de
  borda grossa". Agora é 10:17 com 16,5rem (~450px de altura), aro de 0,3rem com
  um fio claro de metal, e raio interno igual ao externo menos o aro. O da
  vitrine do profissional chegou a afundar na onda dourada; saiu, porque os dois
  celulares da página precisam ser a mesma peça. O retorno do paciente (nota e
  comentário) continua logo abaixo do cabeçalho do mock: na tela baixa, o que
  fica embaixo é o que o aparelho corta.
- **Os cartões da vitrine do paciente ficam soltos e flutuam; o celular não.**
  Eles encostavam no aparelho e passavam por cima da borda, e a cena embolava.
  Agora há folga (`column-gap`) e cada um flutua no seu ritmo (6,5 s e 8 s,
  defasados), parado fora da tela e sob menos movimento. A flutuação usa a
  propriedade `translate`, separada do `transform` que inclina o cartão: no
  mesmo `transform`, a animação apagaria a inclinação.
- **Notebook em 2.5D, pronto para vídeo** (`MediaFrame`). Tampa reclinada 3°
  com perspectiva, aro mais claro no canto superior esquerdo (a luz do sistema),
  câmera, reflexo no vidro, e embaixo a mesa do teclado em trapézio (teclas como
  textura de baixo contraste e trackpad), a borda frontal com o rebaixo do dedo
  e a sombra de contato. As medidas saem de `cqi` do próprio notebook, e a
  largura desconta os 12% que a base passa da tampa, senão ela sairia da
  goteira no celular. A tela recebe vídeo por `HERO_MIDIA` em `content.ts`
  (instruções de formato ali): `VideoTela` só toca na tela e com a aba em
  primeiro plano, e sob menos movimento fica no `poster` com controles. Sem
  vídeo, segue o mock.
- **O tamanho de fonte do mock segue a tela (`cqi`), não a janela (`vw`).** Com
  `vw`, o celular estreito numa janela larga recebia 19px e o título quebrava em
  quatro linhas. Abaixo de 17rem o selo desce para baixo do título e a dose do
  exercício para baixo do nome.

**O cartão da landing cadastra só fisioterapeuta** (`CadastroForm papelFixo`).
Com um papel só, a ficha de perfil some e fica a foto; o Konami Code continua
acrescentando "Administrador" (`papeis` no `PerfilEImagem`). Não há papel novo no
backend.

**O paciente se cadastra em `/paciente`**, pelo link que o profissional envia.
É o mesmo `CadastroForm` com `papelFixo="paciente"`, no `AuthLayout`, dentro do
`AuthShell` e fora do `ProtectedRoute` (quem chega ainda não tem conta). A seção
de cadastro da landing aponta para lá numa frase ("É paciente?").

**"Enviar link ao paciente"** (`CompartilharPaciente`, na vitrine do paciente):
`navigator.share` onde existe (abre a lista do sistema, por onde o profissional
já fala com o paciente); sem ele, `navigator.clipboard.writeText`; e se a cópia
for negada, o aviso mostra o próprio link para seleção manual. Fechar a lista do
sistema (`AbortError`) não é falha. O aviso é `role="status"` com altura
reservada, para não empurrar o jogo logo abaixo. No painel embutido do app, que
não tem nem share nem permissão de cópia, o terceiro caminho foi o conferido.

**O link "Entrar" do erro de e-mail duplicado é `/#entrar`**, com a barra. Na
landing continua sendo navegação só de hash (dispara `hashchange` e troca a aba);
em `/paciente` ele carrega a landing já no login. `#entrar` sozinho, lá, só mudava
o hash da própria `/paciente`.

**Terceira rodada (17/10/2026), a pedido do dono:**

- **Sem legenda "Exemplo de tela".** Ela marcava o mock como ilustração; o dono
  preferiu a tela limpa.
- **Os dois celulares com as MESMAS medidas, 264 × 504** (11:21). O do
  profissional media isso porque o conteúdo esticava a caixa (o mínimo
  automático do `aspect-ratio`), e o do jogo ficava em 449. Agora a proporção é
  travada com `min-height: 0`, e quem passa da tela é cortado por ela.
- **Toda lista em UMA linha**, até ~30 caracteres, inclusive dentro dos mocks
  (exercícios, eventos ao vivo). O limite está no tipo `Item` de `content.ts`.
- **Botões em relevo sem sombra difusa**, não só a tecla 3D: `neu` e
  `secondary` ficaram com a espessura sólida e um fio de contorno. A luz branca
  do neomorfismo acendia um halo em volta do "Enviar link ao paciente" no campo
  dourado.
- ~~Aparelhos inclinando para longe do ponteiro~~: entrou e saiu no mesmo dia,
  o dono não gostou do efeito (ver "Quarta rodada").
- **Justificado com hífen de verdade** (`hifenizar`, `lib/hifenizacao.ts`). Os
  padrões do TeX para o português (pacote `hyphen`, 2,4 kB gzip na entrada)
  inserem hífens flexíveis, e o navegador mostra o hífen só onde a linha quebra.
  Saiu o `hyphens: auto` com a checagem `sabeHifenizar`: no Chrome do Linux ele
  não hifeniza nada, e cada navegador que hifeniza quebra num lugar diferente.
  Mínimos do LaTeX para o português (2 letras antes, 3 depois), só palavras de 7
  letras ou mais e nunca entre duas vogais. Parágrafos justificados em coluna de
  30rem ou mais, centrados abaixo disso; títulos nunca. O `text-wrap: pretty`
  continua: às vezes ele dispensa uma hifenização para não deixar uma palavra
  sozinha na última linha, a mesma troca que o LaTeX faz.
- **Texto centrado em toda a página**, inclusive na vitrine lado a lado e no
  cadastro de desktop largo, que eram alinhados à esquerda.

**Quarta rodada (17/10/2026):**

- **Sem inclinação no hover.** O `useInclinacao` saiu inteiro.
- **A tampa do notebook fecha com a rolagem** conforme ele sai do hero, e
  reabre na volta (animação ligada à rolagem, `view-timeline`, detalhes no
  `MediaFrame.module.css`). Sem suporte ou com menos movimento, fica aberta.
- **O notebook ganhou grossura e virou 3D de verdade.** Fechada, a tampa era uma
  folha, e pior: girando em 3D sobre uma base desenhada em 2D, ela fechava mais
  larga que a base (medido: 1307 contra 1147px) e parava no ar, acima da mesa.
  Agora tampa e mesa são planos no mesmo espaço 3D (`.cena`, `preserve-3d`),
  com a mesa da profundidade da tampa, e a tampa fechada pousa nela com a mesma
  largura. A grossura são duas faces dobradas a 90°: a borda de cima da tampa e
  a borda da frente da base, que ficam de frente quando ela fecha. A tela some
  pela face de trás (`backface-visibility`) e quem aparece fechado é a casca. A
  perspectiva é em `cqi` (450cqi, olho 40cqi acima da dobradiça) para a
  deformação ser a mesma em qualquer largura; a frente da mesa passa 8% de cada
  lado, e o notebook desconta 20% da largura para ela.
- **A chamada final saiu.** Logo depois do cadastro, ela repetia o convite que a
  pessoa tinha acabado de ver; o cadastro fecha a página.
- **"em casa" no dourado DA PALETA, nas letras.** O texto em `--cp-gold-600`
  (#a86707, o único dourado que passa contraste como texto) lia como marrom, e
  o dourado da marca (#fcd34d) daria 1,4:1. Uma faixa de marca-texto dourada
  atrás de letras navy foi tentada e recusada: o dono quer o dourado NAS
  letras. Ficou a linguagem da tecla 3D: letra `--cp-accent` com contorno navy
  (`-webkit-text-stroke` com `paint-order: stroke fill`, o traço por baixo do
  preenchimento) e espessura sólida navy embaixo, sem desfoque. O contorno
  separa a letra do fundo claro; no escuro o dourado contrasta sozinho.
- **A tampa é uma caixa, e o notebook não tem frestas.** Uma tampa de plano
  único, com a borda de cima subindo acima dela, fechada parecia ter grossura
  só na beirada. Agora a casca de trás (`.costas`) fica recuada pela grossura
  (`--tampa-grossura`), e a borda vai de ponta a ponta ligando as duas. O verde
  do palco aparecia em três lugares, e os três saíram: o recuo de um fio entre
  a mesa e a dobradiça (a casca da tampa fechada já esconde a piscada que ele
  evitava), as pontas da borda recuadas e os cantos grandes da tampa e da mesa,
  que deixavam planos retos sem encontro. Com a tampa a meio caminho, o fundo
  ainda aparece no triângulo das laterais, entre a borda da tampa e a mesa: é a
  perspectiva correta de um notebook entreaberto visto de frente.

**Quinta rodada (17/10/2026):**

- **Tampa e base com cantos externos retos.** Em 3D, qualquer arredondado
  deixava pontas sem encontro entre a frente e a casca.
- **"em casa" na cor do título.** Dourado em qualquer forma (texto 600, faixa
  de marca-texto, letra com contorno e espessura, dourado puro) foi recusado;
  o título é de uma cor só.
- **Os pontos da trilha ficaram flat**, sem halo nem espessura: a fase só se
  lê, e o relevo prometia um botão.
- **Tema escuro:** os campos de cor desceram um degrau (ver `tema-escuro.md`)
  e a lava escura ficou só em verdes fundos.

Custo medido no pacote de entrada, depois das quatro rodadas: JS 84,3 kB e CSS
13,0 kB gzip (antes 85,9 e 12,6). O SDK do Supabase segue fora da entrada.

### Redesign de 17/10/2026 (vale sobre o que vem abaixo)

A landing foi refeita inteira depois de uma crítica com o impeccable, a
taste-skill e a ui-ux-pro-max, e ajustada em duas rodadas com o dono no mesmo
dia. A identidade fica (paleta esmeralda, navy e dourado, neumorfismo, tecla 3D,
lava lamp); mudam composição, cor, tipografia, ícones e movimento. As seções mais
abaixo deste arquivo registram decisões anteriores e continuam valendo onde este
bloco não diz o contrário.

**Direção:** conteúdo centralizado, campos de cor viva com borda orgânica, as
bolhas da lava lamp como textura das seções claras, e o produto (jogar o exercício) no primeiro quadro.

- **Tipografia: Inter no texto, Nunito (a fonte da logo) nos títulos.** A
  Bricolage Grotesque foi tentada e descartada pelo dono no mesmo dia. Escopada em
  `.pagina` até o resto do site seguir a landing. O logotipo lê `--cp-font-brand`.
- **Ícones Material 3** (Material Symbols Rounded) pelo componente `Simbolo`.
  A folha do Google é pedida com `icon_names=`: só os glifos usados, 8,8 kB. Cada
  item de lista tem o ícone DELE (em `content.ts`), não o mesmo conferido verde.
- **Hero.** Coluna centrada, sem etiqueta nem lista de destaques. Embaixo, um
  PALCO verde de ponta a ponta com borda em onda (`.onda`); o
  celular nasce do fundo claro para dentro dele. Já foi faixa reta (cortava o
  hero numa linha dura) e depois bloco de cantos redondos na largura do conteúdo
  (o celular furava o topo e sobrava verde vazio embaixo). Os dois painéis
  ENCOSTAM no celular e passam um pouco por cima da borda dele, em alturas
  diferentes, e a instrução do jogo ("Segure até o anel fechar") mora DENTRO da
  tela, acima da tecla, em vez de legenda solta no verde. No palco, o `JogoIsometria`:
  segurar a tecla enche o anel; completar sobe a série, a sequência (12 → 13,
  número que rola) e o painel da clínica ao lado. A tecla fica logo abaixo do
  anel para caber na primeira dobra de 1440×900 (medido: base em 859px). A
  isometria dura 3 s, não os 30 reais.
- **Aparelhos grandes e de borda fina.** `Celular` (proporção do iPhone da Magic
  UI, em CSS) com 21rem e bezel de 2,4%; o notebook do painel da clínica vai a
  58rem com bezel de 0,9%. A borda grossa da primeira versão fazia a moldura
  disputar com a tela.
- **Cadastro lado a lado a partir de 1100px**, texto grudado no topo enquanto o
  formulário rola. A tentativa antiga falhou por dar MEIA largura ao cartão; aqui
  ele mantém os 40rem.
- **Como funciona é uma trilha de fases** num campo navy com borda em onda: nós com o
  ícone da fase e o número num selo, ligados por um traço estático, o último
  dourado. **A barra que se preenchia com a rolagem saiu**: ela andava na
  horizontal enquanto o dedo descia, e o olho não liga uma coisa à outra.
- **As vitrines não repetem arranjo** (jogo e tratamento lado a lado
  alternando, sequência num campo dourado, clínica centrada com o notebook). O
  arranjo, o campo e o ícone do selo vêm de `content.ts`.
- **Para quem é: a cor do público na CAPA, o corpo claro.** Os três cartões de
  cor cheia saíram (brigavam lado a lado e punham o texto corrido em cima da
  cor). Cada cartão tem raio orgânico, uma capa no gradiente do público que
  termina em onda, com o ícone num seixo branco e o nome curto ("Paciente",
  "Fisioterapeuta", "Clínica"), e um corpo `--cp-surface` com o texto e os itens,
  cujo ícone vem num disco tingido com a cor do público (`color-mix`). As
  linhas são da grade e os cartões as herdam (`subgrid`, 5 linhas: capa, texto e
  os três itens): o conteúdo fica alinhado entre os três cartões, mesmo com
  textos de tamanhos diferentes, e no carrossel também.
- ~~Chamada final em seixo~~: saiu em 17/10/2026 (ver "Quarta rodada").
- **Justificado à moda do LaTeX** só em coluna de 30rem ou mais. A versão deste
  bloco dependia do navegador hifenizar; foi trocada por hífens dos padrões do
  TeX (ver "Terceira rodada", acima).

**Animação: UMA coreografia, orquestrada num lugar só** (substitui "UM momento
orquestrado" e a tentativa de animações ligadas à rolagem do mesmo dia).
`useCenas` é um `IntersectionObserver` para a página inteira: cada `[data-cena]`
ganha `data-revelar` (portão de desempenho dos mocks) e `data-entrou` (para
sempre). Os filhos `[data-entra="gesto"]` entram com a MESMA duração, curva e
passo de escalonamento (`--cp-cena-*` no `theme.css`), escalonados por
`--ordem`; muda só o gesto:

| Onde | Gesto |
|---|---|
| Texto de toda seção | `subir` |
| Palco do hero | `palco` (sobe e cresce) |
| Fases da trilha | `acender`, uma depois da outra |
| Celular das vitrines | `girar` (sobe e se endireita para o lado do texto) |
| Notebook da clínica | `tampa` |
| Chamada final | `aproximar` |

**A seção nunca entra, só o que está dentro dela.** O campo navy abria com
`clip-path` e o dourado em cortina, e os dois nasciam invisíveis: rolando até
eles, a página mostrava um buraco que "estourava" quando o observador disparava
(o defeito relatado na trilha). Faixa de cor é fixa; a forma dela é a onda.

**Borda orgânica** (`.onda` em `global.css`): as faixas de ponta a ponta (palco
do hero, "Como funciona", campo dourado) terminam em onda por `mask`, com uma
onda diferente no topo e na base. São TRÊS pares (`--onda-topo-a…c`,
`--onda-base-a…c` no `:root`), assimétricos, com cristas de altura e largura
diferentes, e cada faixa usa o seu (`.onda`, `.onda-b`, `.onda-c`) com alturas
próprias: a primeira versão tinha UMA onda quase simétrica repetida em toda
faixa, e o dono leu como padrão, não como forma orgânica. A capa de cada público
usa a base de um par diferente. Bloco de cor contido usa o raio orgânico, cada
canto diferente, em três variações (`--cp-radius-organic`, `-2`, `-3`) para
vizinhos não sairem carimbados; controle e formulário seguem no raio regular,
porque forma estranha em campo parece defeito.

Os gestos moram em `global.css`. O estado inicial só se esconde com `.cenas` no
`html` (o observador rodou) e sem pedido de menos movimento por NENHUMA das duas
vias (sistema ou `data-reduzir-movimento`): sem JS, nada fica invisível. Saiu o
`useRevelarAoEntrar`, que era um observador por vitrine.

**Sem pontos, bolhas padronizadas.** O `DotGrid` (grade de pontos com molas,
em canvas 2D) entrou e saiu no mesmo dia: o dono pediu as bolhas no lugar dele.
A lava lamp saiu do hero e cobre os TRÊS trechos claros da página (hero +
cadastro, recursos, públicos + chamada final), uma por trecho, em
`LandingPage`. Elas ROLAM com o conteúdo: uma camada única presa à janela
(`position: fixed`) foi tentada no mesmo dia e rejeitada, porque o fundo ficava
parado enquanto a página corria por cima. Três contextos WebGL, mas cada um para
quando sai da tela, então roda um, às vezes dois. Cada lava se desvanece no
topo e na base do trecho (máscara de 6%), para a bolha cortada no limite não
virar linha reta; as faixas de cor, opacas, ficam entre os trechos. Caíram a
máscara radial e o véu do fim do hero.
O `DotMesh` continua só no cabeçalho do perfil.

Custo medido no pacote de entrada, contra o início do dia: JS 82,17 → 84,04 kB
gzip, CSS 11,17 → 13,37 kB, mais a fonte de ícones (8,8 kB).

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

**Desde 17/10/2026 elas usam o chrome da landing** (`CabecalhoPublico`,
`RodapePublico`) e a mesma entrada: o título flutua com `TextoFlutuante` e o
resumo sobe como bloco. A abertura é centrada como na landing; o corpo, que é
leitura, fica à esquerda. A 404 ficou com uma frase e a entrada em `link` ao lado
da tecla.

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
