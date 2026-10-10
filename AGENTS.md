## Configuração do Docker:

O repositório contém multiplos serviços que devem ser executados em containers Docker. O primeiro passo é criar um orquestrador na raiz do projeto, que será responsável por gerenciar os containers.

À partir do diretório `/docker`, crie um `docker-compose.yml` e configure os seguintes serviços:

- **frontend**: Feito em TS com Vite e CSS Modules, presente em  `/services/frontend`
- **backend**: Feito em Java com Spring Boot, presente em `/services/backend`

Obs: Haverá novos micro-serviços adicionados futuramente, como notificações, autenticação, etc. Portanto, o `docker-compose.yml` deve ser configurado de forma a permitir a adição de novos serviços facilmente.

Adicione também aqui as variáveis de ambiente que serão utilizadas pelos serviços, como por exemplo:

* URLs
* Portas
* Database

---

## Frontend: princípios, design system e tela inicial

Esta seção é **documentação viva**: toda decisão relevante de produto, design ou
arquitetura do frontend é registrada aqui no mesmo commit que a implementa. Antes
de começar qualquer mudança, leia-a; ao terminar, atualize-a.

### Os cinco critérios (valem para toda mudança, sem exceção)

1. **Responsividade** — nada de layout pensado só para desktop. Preferir
   `clamp()`, `minmax()` e `auto-fit` a uma media query por breakpoint: a grade
   se resolve sozinha e não há tamanho de tela "não previsto". Ponto de partida
   é o mobile.
2. **Acessibilidade** — contraste AA como piso (os tokens de texto já garantem
   ≥4.5:1 sobre `--cp-bg` e `--cp-surface`), foco visível em tudo que recebe
   foco, alvo de toque de 44px, semântica antes de ARIA, `prefers-reduced-motion`
   respeitado em toda animação — inclusive nas de canvas, que media query nenhuma
   alcança.
3. **Desempenho** — o que não é necessário para a primeira tela não entra no
   pacote inicial (ver "Divisão de código"). Animação fora da viewport é
   desligada, não escondida. Imagem e mídia entram com dimensão reservada.
4. **Organização** — uma pasta por componente (`Componente.tsx`,
   `Componente.module.css`, `index.ts`), feature isolada em `features/`,
   transversal em `lib/` e `hooks/`. Cor, espaço, raio, sombra e duração **só**
   saem de token; componente que inventa valor cru é bug de sistema.
5. **Escalabilidade** — componente novo nasce no design system se for reutilizável,
   e dentro da feature se não for. Conteúdo de página fica em arquivo de dados
   (ver `features/landing/content.ts`), não espalhado no JSX.

**Revisão contínua:** a cada entrega, reservar um momento para varrer o que já
existe à luz dos cinco critérios e propor as correções encontradas. Débito de
design e de acessibilidade não aparece sozinho — ele precisa ser procurado.

### Linguagem visual: flat + neumorfismo + tecla 3D

Paleta: a **original da marca**, verde-esmeralda claro (`#12a97e` e vizinhos),
navy nos títulos, amarelo-dourado no acento e neutros frios. Uma tentativa de
paleta musgo/oliva foi revertida em 01/09/2026: tons claros combinam com a
leveza que a interface precisa passar. Escala fechada em `src/styles/theme.css`
(`--cp-green-50…900`, `--cp-gold-100…600`, `--cp-navy`).

A regra que decide o estilo de cada peça é **função, não gosto**:

| Papel do elemento | Estilo | Exemplos |
|---|---|---|
| Ação **principal** | Tecla 3D gamificada | CTA primário (verde) e o de acento (dourado) |
| O usuário **manipula** | Neomórfico (relevo discreto, afunda ao pressionar) | botão de apoio, campo, aba, card clicável |
| O usuário apenas **lê** | Flat | etiqueta, chip, faixa, rodapé |
| Área que **recebe** conteúdo | Poço (`inset`) | campo, trilho de abas, palco de mídia, painel da seção de cadastro |

O ícone do botão que começa o cadastro é o **`PlayMark`**, o triângulo da marca,
não uma seta genérica: o "Y" de ClinPlaY é um play.

A marca tem duas formas, com os MESMOS valores (Nunito 900, "Clin" em navy,
"PlaY" com `--cp-grad-logo`, triângulo em `--cp-accent-deep` a 30% apoiado no
canto inferior direito do "PlaY"): `Logo` empilha as palavras, `LogoHorizontal`
as põe lado a lado em SVG. A escolha é de PAPEL: onde a marca divide linha com
outra coisa e a quebra estragaria o alinhamento, vai a horizontal (o cabeçalho);
onde ela é assinatura e tem a linha só para si, vai a empilhada e grande (o
rodapé da landing). Mudou a tipografia da marca, mude nos dois.

Duas decisões no SVG que não são detalhe: "Clin" é ancorado pelo FIM e "PlaY"
pelo COMEÇO no mesmo x, então eles se encontram sem ninguém medir texto; e a
posição do triângulo vem da largura MEDIDA de "PlaY" (`getComputedTextLength`,
remedida quando a webfont carrega), não de estimativa. Estimativa errada por
poucos pixels põe o símbolo em cima das letras em vez de encostado nelas.

**A tecla 3D** é a assinatura do produto: espessura sólida embaixo
(`--cp-key-*`), brilho interno no topo (`--cp-key-gloss`), varredura de reflexo
no hover. Ela sobe 2px no hover e desce 5px no clique enquanto a espessura
encolhe para 1px, e a soma dos dois é o que faz o toque parecer físico. A
espessura é `box-shadow`, **nunca `border-bottom`**: borda entra no cálculo de
altura e faria o layout saltar a cada hover. Em compensação, a espessura fica
fora da caixa do elemento e o vizinho de baixo encosta nela: por isso as
variantes com relevo carregam `margin-bottom: 6px`, e toda linha ou pilha de
botões usa `gap` de 16px ou mais.

Três invariantes do neumorfismo:

- **A luz vem sempre do canto superior esquerdo**, no CSS e no shader da lava
  lamp. Uma peça com a luz invertida lê como furo, não como relevo.
- **Ele só funciona sobre `--cp-bg`**. Sobre branco puro a sombra clara some e
  sobra meia sombra suja; `--cp-surface` (branco) é para cards flat.
- **A intensidade é discreta de propósito.** O relevo é dica de manipulação, não
  o assunto da tela; sombra forte faz cada card gritar e foge do resto do site.
  Todos os valores saem dos tokens `--cp-neu-*`: para calibrar o efeito no app
  inteiro, mexa neles e em nada mais.

**Hover não mente.** Elevar um card, trocar sua sombra ou acender um contorno em
volta dele promete um clique. Card que não leva a lugar nenhum (os passos do
"como funciona", os públicos do "para quem é") fica PARADO no hover: quem reage é
só o ornamento interno, o número que se preenche ou o ícone que acende. Elevação
e contorno ficam reservados ao que é de fato clicável.

O **dourado é acento pontual**. Como texto sobre claro só o tom 600
(`--cp-accent-text`) passa em contraste; em botão cheio ele leva texto em navy.
Um chamado dourado por tela.

**Copy**: sem travessão (`—`) em texto visível ao usuário; use vírgula, dois
pontos ou ponto. E nenhuma métrica de resultado inventada (ver "Tela inicial").

### Estrutura do frontend

```
src/
  components/
    background/   LavaLamp (metaballs em raymarching, WebGL), DotMesh
    layout/       AuthLayout, AuthBanner
    ui/           Button/ButtonLink, Surface, Bezel, Tag, Callout, campos, Logo, icons
  features/
    auth/         sessão, cadastro, recuperação
    landing/      tela de apresentação pública
    profile/      perfil do próprio usuário (/perfil)
    institucional/ privacidade, termos e rota não encontrada
    dashboard/
  hooks/          usePrefersReducedMotion, useRevelarAoEntrar, useAvatarPreview
  lib/            supabase, api, storage
  routes/         árvore de rotas + AuthShell + ProtectedRoute
  styles/         theme.css (tokens), global.css, transitions.css
```

`Button` continua com largura 100% por padrão (herança dos formulários de
autenticação); em barra de ação e na landing, use `inline`. Sobre fundo escuro
(o gradiente da marca) o fantasma é `ghostDark`, não `ghost`: o `ghost` escurece
o rótulo no hover, e sobre verde isso APAGA o botão justo quando o usuário aponta
para ele. A variante nasceu no design system em vez de virar um `:hover` local
porque `.ghost:hover:not(:disabled)` tem especificidade maior que uma classe da
página: correção de fora perde a disputa **em silêncio**, e a próxima pessoa
refaz o mesmo remendo. As variantes de **chrome flutuante** vêm em par, e a escolha é de FUNDO, não de
gosto: `onColor` (véu branco translúcido com desfoque) sobre cor, `float`
(superfície opaca com sombra de flutuação) sobre conteúdo. Usar a primeira sobre
branco faz o botão desaparecer, que é literalmente o que aconteceu com o botão de
voltar do perfil ao encolher. Um componente que atravessa os dois fundos troca de
`variant`, não recebe remendo de CSS por fora.

Para **navegar**, use
`ButtonLink`: um `<button onClick={navigate}>` não abre em nova aba nem é
anunciado como link.

**Todo efeito em canvas segue o mesmo contrato** (`LavaLamp` é a referência):
para o laço quando sai da viewport, para com a aba em segundo plano, desenha um
quadro parado sob `prefers-reduced-motion`, limpa tudo no unmount (inclusive o
próprio contexto WebGL) e tem um caminho de degradação sem WebGL. Efeito novo
que não faça isso não entra.

### Divisão de código (a regra que quebra calado)

`/` (a landing) fica **fora** do `AuthProvider`. O provider é um layout route
(`routes/AuthShell.tsx`) carregado por `lazy`, e todas as demais rotas ficam
dentro dele. Motivo: o `AuthProvider` importa o SDK do Supabase (~209 kB, 54 kB
gzip); no topo da árvore ele entraria no pacote inicial de quem só abriu a página
de apresentação. Pacote inicial hoje: ~112 kB gzip.

Quatro consequências que **precisam** ser respeitadas:

1. **Rota nova que leia sessão, perfil ou papel entra dentro do `AuthShell`.**
   Fora dele, `useAuth` lança por não encontrar o contexto.
2. **Não importe `features/auth` (o barrel) fora das rotas de auth**: ele
   reexporta as oito páginas e anula o `lazy` de todas. Importe o arquivo.
3. O formulário da landing (`AuthCard`) não usa `useAuth`; ele chama
   `features/auth/api` direto e entra por `React.lazy`, com um esqueleto do
   mesmo tamanho segurando o espaço. É o que mantém o SDK fora do primeiro
   quadro mesmo com login na página.
4. O cabeçalho descobre se há sessão por `useSessaoExistente`, que faz
   `import()` do Supabase em `requestIdleCallback`. O resultado só troca um
   botão; se falhar, a landing segue como visitante.

**Nenhum arquivo importa de um `index.ts` de barril, nem do próprio design
system** (03/09/2026). A regra do item 2 valia para qualquer barril, não só o de
`features/auth`: importe `components/ui/Button/Button`, não `components/ui`.
O motivo não é a poda de código morto, que o Rollup faz bem, é o **corte dos
pedaços**: o módulo do barril é alcançado tanto pela landing quanto pelas rotas
preguiçosas, então ele cai no pacote de entrada e arrasta consigo tudo o que
reexporta. Medido antes e depois da troca: `TextField`, `PasswordField`,
`GoogleButton`, `Divider` e o CSS deles saíram da entrada e foram para os
pedaços de `LoginForm`/`CadastroForm`, e o primeiro carregamento de `/` caiu de
122.2 kB para 119.4 kB gzip (entrada JS 78.2 → 76.3 kB, CSS 10.1 → 9.1 kB). Os
`index.ts` continuam existindo para descrever a pasta; ninguém importa deles.

As webfonts entram por `<link>` no `index.html`, não por `@import` no CSS:
`@import` remoto serializa dois round-trips no caminho crítico.

### O React Compiler está ligado, e isso impõe uma sintaxe

`babel-plugin-react-compiler` roda no build (`vite.config.ts`). Ele memoiza
componentes e hooks sozinho, o que dispensa `useMemo`/`useCallback` na maior
parte dos casos, mas desiste do **arquivo inteiro** quando encontra uma
construção que ainda não sabe compilar. Desistência silenciosa: nada quebra, a
função só volta a re-renderizar como antes. O que já apareceu aqui (03/09/2026):

1. **`try { } finally { }` — o compilador desiste, e a gente aceita.** É o padrão
   dos sete handlers de envio da autenticação (`finally { setEnviando(false) }`).
   Trocá-lo por uma linha solta depois do `catch` devolve a otimização, e chegou
   a ser feito, mas foi **revertido de propósito**: o `finally` garante o
   desligamento do sinal em TODO caminho de saída, inclusive nos que ainda não
   existem. Sem ele, um `return` acrescentado no meio meses depois deixa o botão
   presto em "Enviando…" para sempre, o usuário não consegue reenviar, e nada no
   código avisa. Memoização de um formulário com uma dúzia de campos vale
   frações de milissegundo; um botão travado no cadastro vale uma conta perdida.
   **Robustez estrutural ganha de otimização quando o preço do erro é
   assimétrico.** Se um dia o compilador passar a suportar `finally`, os sete
   voltam sozinhos.

   O que dá para fazer, e foi feito no cadastro: **conter o estrago**. Com o
   `handleSubmit` morando em `useCadastroForm`, quem perde a otimização é o hook,
   e as 325 linhas de JSX do `CadastroForm` seguem compiladas — antes o
   componente inteiro caía junto. Quando um componente com muito JSX precisar de
   `finally`, mova o handler para um hook.

   Fora de componente e de hook o `finally` é livre e nem aparece no relatório:
   é o caso de `enviarAvatarPendente` (`AuthContext`), função de módulo onde os
   dois caminhos têm `return` e ele é a única forma correta.
2. **Template com tag e interpolação** (`` String.raw`\d{${N}}` ``). Uma linha
   dentro do JSX de `/verificar-email` desligava a página inteira. Virou
   `CODIGO_PATTERN`, constante de módulo em `constants/verificacao.ts`, que é
   onde ela já deveria estar: é derivada de `CODIGO_TAMANHO`.
3. **Nome de método que parece hook.** `gl.useProgram(programa)` casa com
   `use` + maiúscula, e dentro do efeito, depois de um early return, o compilador
   lia "hook chamado condicionalmente". A montagem do programa WebGL virou
   `criarPrograma()`, função de módulo do `LavaLamp`: fora de componente não há
   regra dos hooks para aplicar. Vale para qualquer API externa com esse formato.

**`import()` dinâmico também derruba a otimização, e fica.** É o caso de
`useSessaoExistente`, e o `import()` ali é justamente o que mantém os 209 kB do
SDK fora do primeiro carregamento (ver "Divisão de código"). O hook devolve um
booleano; não há o que memoizar. Trocar a arquitetura de carga por uma
otimização que não muda nada seria péssimo negócio.

**Não espelhe prop em estado com efeito.** `setState` síncrono no corpo de um
`useEffect` gasta um render inteiro antes da primeira pintura, só para consertar
um estado que nasceu errado. Os quatro casos e a saída de cada um:

- `useRevelarAoEntrar`: o fallback "sem `IntersectionObserver`" virou o
  **inicializador** do `useState`.
- `useConselhos`: `carregando` deixou de ser estado e virou **derivação**
  (`ativo && lista === null`). De quebra, `null` (ainda não respondeu) passou a
  se distinguir de `[]` (respondeu que não há conselhos).
- `AuthContext`: o `setLoading(true)` saiu do efeito que reage a `session` e foi
  para dentro do callback do `onAuthStateChange`, junto do `setSession` que o
  motivou — mesma notícia, mesmo lote, um render em vez de dois. **Não** o ponha
  em `carregarPerfil`: `recarregarPerfil` é chamado do meio de um submit, e
  acender `loading` ali apaga a tela do formulário que está enviando.

**Renovação de token NÃO é troca de sessão** (04/09/2026). O `supabase-js` renova
o token sozinho, e renova ao VOLTAR PARA A ABA. Cada renovação dispara o
`onAuthStateChange` com uma sessão nova: mesmo usuário, token novo, objeto novo. O
código tratava isso como sessão trocada, e o efeito era acender `loading` e refazer
o `GET /api/me` toda vez que a pessoa saía da aba e voltava — na tela, isso é
indistinguível de a página ter recarregado sozinha, e foi assim que apareceu.

A correção tem duas metades, e as duas são necessárias: o callback compara o id do
usuário com uma `ref` e só acende `loading` quando ele muda; e o efeito que
carrega o perfil depende do **id**, não do objeto de sessão, porque o objeto é novo
a cada renovação. Isso não afrouxa nada: papel e status são verificados pelo
servidor a cada requisição, e não pelo que o cliente guardou.
- `CompletarPerfilPage`: os campos pré-preenchidos pelo provedor viraram **campos
  "sujos"** — `nomeDigitado ?? doMetadata(...)`. O digitado ganha do provedor sem
  efeito nenhum, e o valor já nasce certo mesmo com a sessão chegando depois.

**Estado que só um efeito acerta depois de montar quase sempre é derivação
disfarçada.** Antes de escrever o efeito, pergunte se o valor pode ser calculado
no render a partir do que já existe.

### Revisão periódica com o React Doctor

`npm run doctor` (`npx react-doctor@latest --verbose`). **Rode a cada entrega**,
junto da varredura dos cinco critérios, e trate o relatório como parte da
revisão, não como enfeite de CI.

Como ler um achado, na ordem — a ferramenta erra, e obedecer sem verificar
estraga código bom:

1. **Busque a receita canônica** antes de tocar no arquivo:
   `curl -sL https://react.doctor/docs/rules/<plugin>/<regra>.md`. A versão `.md`
   traz o *validation prompt* (quando a regra dispara de verdade), a lista de
   falsos positivos conhecidos e o *fix prompt*. A página HTML não serve.
2. **Confirme no código.** Várias regras casam por sintaxe e não modelam
   semântica: já apanhamos de `gl.useProgram` lido como hook e de `setState`
   depois de `await` lido como síncrono.
3. **Meça, quando a regra for de desempenho.** A troca de barris por caminhos
   diretos só entrou porque o build antes e depois mostrou 2,8 kB gzip a menos no
   primeiro carregamento. Sem número, é palpite.
4. **Corrija a causa, nunca o sintoma.** Nada de `eslint-disable` nem de
   `'use no memo'` para calar a saída. Se a decisão certa é manter o código como
   está, ela vira parágrafo aqui, com o porquê.
5. **Registre a decisão neste arquivo** no mesmo commit, achado corrigido ou
   recusado. É o que impede a próxima pessoa de "consertar" de novo o que já foi
   decidido.

Truque útil: quando um achado não some depois de uma correção que parece certa,
reproduza-o num projeto mínimo (um `package.json` com `react` nas dependências e
um arquivo) e vá cortando. Foi assim que se descobriu que reatribuir a variável
do teardown (`removerVisibilidade = null`) cegava o `effect-needs-cleanup`.

**Linha de base MEDIDA: 17 achados, e os 17 são decisões tomadas** (06/09/2026,
depois do tema escuro, que não acrescentou família nenhuma;
`npm run doctor` sobre o código que existe de fato nesta árvore). Achado novo
significa código novo, e merece atenção — mas atenção é ler a QUAL família ele
pertence, não somar um ao contador. Os três que entraram com a task de manter a
conta (`useDesabilitarConta`, `useReativarConta`, `usePreferencias`) e o
`useEditarProfissional`, que entrou com a edição do registro, são todos membros
novos da família `try/finally`, e os quatro já nasceram DENTRO de um hook, que é a
mitigação decidida acima.

| Achado | Onde | Por que fica |
|---|---|---|
| `react-hooks-js/todo` ×7 | handlers de envio da auth (`AuthContext`, `useCadastroForm`, `LoginForm`, `CompletarPerfilPage`, `EsqueciSenhaPage`, `RedefinirSenhaPage`, `VerificarEmailPage`) | `try/finally`, decidido acima |
| `react-hooks-js/todo` ×7 | `useEditarPerfil`, `useEditarProfissional`, `useTrocarSenha`, `useDesabilitarConta`, `useReativarConta`, `usePreferencias`, `ProtectedRoute` | mesmo `try/finally`, e todos contidos menos o último: o envio mora em hook, então o JSX das telas segue compilado |
| `react-hooks-js/todo` ×1 | `useSessaoExistente` | `import()` que segura o SDK fora do pacote inicial |
| `react-hooks-js/set-state-in-effect` ×1 | `AuthContext` | falso positivo: o efeito só chama uma função cujo `setState` vem DEPOIS de um `await`, então nada ali é síncrono. O detector não modela `await` |
| `artifact-baas-authority-surface` | `dist/` | falso positivo: o termo que casa é `providerId`, do SDK do Supabase, não do nosso modelo. O cliente não faz `.from()` em lugar nenhum. Ver "O schema `clinplay` precisa negar por padrão" para o que é risco de verdade |

**Os testes de integração terminam em `IT`, e isso decide QUANDO eles rodam.** O
Surefire só pega `*Test`/`*Tests`, então `SchemaContaIT` e `CicloDaContaIT` ficam
de fora do `mvn test` e são chamados por `-Dtest=`. É de propósito: eles precisam
de `docker/.env` apontando para um Supabase de pé, e quem clonar sem credencial não
deve ver a suíte quebrar por causa deles. O `CicloDaContaIT` é `@Transactional` e
não deixa rastro — verificado depois de rodar: nenhuma linha nova, nenhum
`desabilitado_em`, nenhum e-mail de teste.

Uma armadilha que ele custou a achar, e que vale para qualquer teste que escreva
nestas entidades: **o PK aqui é ATRIBUÍDO** (é o `sub` do JWT), então o Spring Data
não considera a entidade nova e o `save` chama `merge`, que devolve uma CÓPIA
gerenciada e deixa a original destacada. Mutar a original não chega ao banco, e o
teste falha dizendo que o valor não persistiu quando na verdade nunca foi escrito.
Use sempre o RETORNO do `save`.

O `AplicarPreferencias` NÃO gerou achado, e vale dizer por quê: escrever atributo
no `document.documentElement` dentro de um efeito é efeito colateral sobre sistema
externo, que é exatamente o que um efeito deve fazer — diferente de `setState` no
corpo dele, que é o que a regra persegue.

Score não é meta. Um relatório com 16 achados explicados vale mais que um zerado
com uma regra desligada.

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

### Perfil do usuário (`features/profile`)

Rota `/perfil`, dentro do `ProtectedRoute`. É a tela do **próprio** usuário: ela
lê o perfil da sessão e não aceita id na rota. Perfil público de terceiro, quando
existir, nasce como outra rota, com outro endpoint e outro recorte de dados,
porque telefone e nascimento não podem sair para quem não é o dono. O acesso é
pelo link "Meu perfil" no cabeçalho do dashboard, e a saída é um botão de voltar
dentro da própria faixa: a página não usa cabeçalho de aplicação.

**A página é branca de ponta a ponta, e isso muda o vocabulário.** Sem o cinza do
app por baixo, cartão branco não separa nada de branco: quem separa as seções é
um fio em `--cp-border-faint` mais respiro, e nenhuma delas tem caixa. Duas
consequências que valem para qualquer tela futura sobre `--cp-surface`:

- **Peça neomórfica não funciona aqui.** Sobre branco a sombra clara some e sobra
  meia sombra suja. Botão nesta página é `secondary`, que é a mesma peça
  manipulável desenhada para claro, nunca `neu`.
- **A exceção da moldura é a zona de risco**, e é exceção justamente porque é a
  única. Se outra seção ganhar contorno, essa para de significar "cuidado".

**A faixa vai de borda a borda da janela**, e é a única peça da página que ignora
a coluna de conteúdo: o contraste entre a largura dela e a coluna estreita do
texto é o que dá a leitura de capa. A medida da coluna é `--perfil-largura`,
declarada na página e lida pelo cabeçalho: repetida nos dois arquivos, uma das
cópias mudaria sozinha.

O banner **não carrega texto de leitura**. Nome e etiquetas ficam abaixo da
divisa; sobre a cor ficam só a marca d'água do papel e o botão de voltar.

**O botão de voltar é FIXO, e troca de material no caminho** (04/09/2026). Sair
do perfil é a ação que a pessoa pode querer a qualquer altura de uma tela longa,
e preso na capa ele obrigava a rolar de volta ao topo só para desistir de uma
edição. Quatro consequências, e nenhuma é detalhe:

1. **Ele vive FORA da `.faixa`.** Ela tem `overflow: hidden` para recortar a
   malha, e um filho fixo lá dentro passa a ser recortado assim que qualquer
   ancestral criar um bloco de contenção (`transform`, `filter`, `will-change`).
   Aqui fora nada o alcança.
2. **Ele encolhe para só o ícone depois da capa.** Quem decide é uma sentinela
   com `IntersectionObserver` encostada na BASE da faixa, com
   `rootMargin: '-60px'` (o `top` do botão mais o alvo de toque). No topo da
   faixa a sentinela já nasce fora dessa margem e o botão abriria a página
   encolhido, que é o oposto do pretendido. O rótulo continua no DOM, escondido à
   moda do `.sr-only`, porque é ele que dá o nome acessível: um `aria-label` no
   lugar manteria dois textos dizendo a mesma coisa, e um deles envelhece.
3. **A variante troca junto com o tamanho, e é o mais importante dos dois.**
   Expandido ele está sobre o verde, onde `onColor` (véu branco translúcido) é a
   peça certa; compacto ele está sobre o BRANCO da página, onde o mesmo véu
   simplesmente desaparece. Nasceu daí a variante **`float`** do design system:
   superfície opaca, contorno e sombra de flutuação, que é o material de quem
   paira sobre conteúdo. `onColor` e `float` são os dois lados da mesma peça.
4. **A correção foi por `variant`, não por CSS local.** `.onColor:hover:not(:disabled)`
   tem especificidade 0-3-0 e ganharia de qualquer classe da página, em silêncio,
   exatamente como já aconteceu com o `ghost` sobre o gradiente. Trocar a variante
   em React é o que impede a próxima pessoa de refazer o mesmo remendo.

Compacto, ele pousa sobre o conteúdo que passa por baixo. Isso é assumido: é o
comportamento normal de chrome flutuante, e só funciona porque a variante `float`
o faz LER como camada. Foi medido: com o botão compacto (51px a partir do gutter)
sobra folga para o ícone da primeira seção em 1280px, e em 900px eles se cruzam.

**A marca d'água do papel** (`FISIOTERAPEUTA`) é tipografia da capa, não etiqueta:
degradê recortado em `background-clip: text`, que faz a palavra nascer visível e
se dissolver na direção da borda. No desktop ela fica à direita e centrada na
vertical; no mobile ela desce dois degraus de tamanho (em `step-4` estourava os
390px) e passa a dividir a LINHA do botão de voltar, no lado oposto. Quem alinha
os dois é a altura do alvo de toque emprestada como `line-height`, e não um `top`
chutado igual nos dois, e é `line-height` em vez de flexbox porque trocar a caixa
por um contêiner flex tira o texto do fluxo direto do elemento pintado e o
`background-clip` para de recortar.

**O avatar é a peça que costura capa e conteúdo.** Fica à esquerda, alinhado com
a coluna, e sobe metade do próprio corpo sobre a borda da faixa. Ele é filho do
cabeçalho, e não da seção seguinte, porque cruza a fronteira entre as duas:
posicioná-lo de fora exigiria margem negativa em dois lugares que não sabem um do
outro. A subida mora no WRAPPER, não no disco — com a margem no disco, o texto de
apoio da edição era puxado junto e aparecia por cima da foto. E o disco **não**
tem `overflow: hidden`: o badge da câmera é filho dele e ficava cortado ao meio;
quem precisa do recorte é a foto, que o faz com o próprio raio.

Ele não reaproveita o `DiscoAvatar` do cadastro, cujos tamanhos são fixos em 56 e
86px e cuja moldura tracejada é a de um campo vazio. O que ele reaproveita é o
`useAvatarPreview`, que subiu de `features/auth/components/AvatarUpload/` para
`hooks/` ao ganhar o segundo dono: a regra de posse da URL de objeto é o tipo de
coisa que não pode existir em duas cópias.

**A ordem dos dados é a do cadastro** — nome, nascimento, telefone, e-mail — e
não a que daria o layout mais compacto. Quem confere o próprio perfil procura
pelo caminho que já percorreu uma vez. O e-mail é leitura nos DOIS modos, e fica
no mesmo lugar nos dois: ele é a credencial de acesso, e escondê-lo em edição
faria a pessoa procurar o campo que acabou de ver.

**O registro profissional virou editável, e a justificativa antiga venceu**
(06/09/2026). A seção era só leitura e mandava falar com o suporte. Os dois
motivos escritos ali eram bons, e hoje estão resolvidos em outro lugar:

- *"editar esvaziaria a verificação do .GOV"*: registro e conselho agora TRAVAM
  assim que o CPF chega, e quem trava é o SERVIDOR (`PerfilService`), não um campo
  escondido no formulário, que só protegeria o cliente bem comportado. Até a
  verificação, esses dois campos são o que a pessoa digitou no cadastro, e
  digitação errada precisa de conserto. A especialidade é editável nos dois casos,
  por ser declaração de atuação e não credencial.
- *"o registro é único e a colisão falharia com um erro que não diz nada"*: o
  backend devolve `REGISTRO_EM_USO` e a seção traduz esse CÓDIGO (nunca o texto)
  numa frase que diz o que fazer.

O que sobrava era um erro de digitação condenando a pessoa a abrir um chamado.
**Mandar falar com o suporte é aceitável quando o sistema não pode permitir a
mudança, não quando ele apenas não a implementou.**

Cinco decisões de implementação:

1. **É um modo de edição SEPARADO do de dados pessoais**, e a ação dele mora na
   fenda `acao` do `SecaoPerfil` — a primeira seção a usá-la, e o caso de uso para
   o qual ela foi feita. Nome, telefone e foto são identidade; registro e conselho
   são credencial. Num formulário só, quem quisesse trocar o telefone entraria em
   modo de edição de credencial.

   A fenda existia sem CSS desde que foi criada, e ganhou o dela agora. O recuo
   DESCONTA os 6px que a tecla 3D reserva embaixo para a espessura, que mora fora
   da caixa do botão: sem o desconto, a ação fica visivelmente mais longe da
   descrição do que a descrição está do título, num índice em que todo o resto
   respira igual. **Toda peça com relevo posta numa pilha de `gap` uniforme paga
   esse desconto**, senão a régua vertical mente por 6px.
2. **Os dois modos podem ficar abertos ao mesmo tempo, e isso é assumido.** O
   envio de um manda os campos do outro como estão SALVOS, não como estão
   digitados. É o comportamento correto (o que não foi salvo não foi salvo) e é
   exatamente para isso que o bloco profissional é opcional: salvar o telefone não
   pode mexer na credencial, e salvar a credencial não pode desfazer um telefone
   recém-digitado.
3. **`dadosProfissionais` é o único campo OPCIONAL de `PUT /api/me`**, e é a
   exceção declarada à regra de que o endpoint substitui e não faz merge. Os três
   campos são `not null` no banco, então "ausente significa apagar" nem é
   possível; e exigi-los em todo PUT obrigaria um paciente a mandar campos que ele
   não tem. Bloco presente substitui os três de uma vez; ausente não toca em nada.
   O envio manda o perfil inteiro junto, porque o resto do corpo continua
   substituindo. Dentro do bloco os três são obrigatórios, pela mesma razão que os
   quatro campos de preferências são: dois aparelhos gravando metade cada um fazem
   um valor voltar sozinho, sem nada na tela explicando.
4. **`existsByRegistroAndIdNot`**, e não `existsByRegistro`. Sem excluir a própria
   linha, reenviar o mesmo registro acusaria conflito consigo mesmo e travaria a
   edição da especialidade — que é justamente o caminho que precisa continuar
   funcionando na conta verificada.
5. **A trava tem código próprio, `REGISTRO_VERIFICADO`.** A tela nem oferece os
   campos nesse estado, então quem chega lá veio por fora dela: mesma família de
   `CONTA_JA_DESABILITADA`. Recusar em voz alta é melhor que ignorar em silêncio,
   porque ignorado o cliente acharia que gravou. São três os códigos que a seção
   traduz, com `CONSELHO_NAO_ENCONTRADO`.

   Na conta verificada, registro e conselho continuam VISÍVEIS em edição, como
   leitura, com a nota no lugar em que o campo estaria. Sumir com os dois faria
   parecer que a edição os apagou, e eles são a resposta à pergunta que a seção faz.

**A seção se divide entre o que COMPÕE e o que RAMIFICA**, e a divisão saiu de um
achado de complexidade do React Doctor (`no-high-complexity-react-function`), não
de gosto. `Leitura` não tem uma ramificação sequer; `Formulario` carrega TODAS —
a trava, a lista de conselhos que ainda não chegou, o erro do servidor e o envio.
O dono ficou com um `?:`. É o mesmo teste que `LinhaConselho` passou e que uma
quebra em `<Cabecalho />` e `<Corpo />` não passaria, e os dois recebem o hook
inteiro em vez de uma dúzia de `value`/`onChange` — que é o que torna a divisão
vantajosa em vez de piorar o fluxo de dados.

**A comparação da trava é por valor, e o registro não é trimado** — de propósito,
para ficar simétrico com o provisionamento, que também não trima. Trimar só de um
lado faria um registro gravado com espaço no cadastro nunca casar consigo mesmo, e
o dono ficaria preso fora da própria especialidade.

**A lista de conselhos só é pedida quando a edição abre** (`useConselhos(editando)`).
Quem entra no perfil para conferir o telefone não deve pagar uma requisição por uma
lista que não vai ver. Custo medido, antes e depois: o pacote de ENTRADA não mudou
(JS 80,70 kB gzip, CSS 10,22 kB), porque tudo caiu no pedaço do perfil — ele foi de
7,81 para 8,68 kB gzip de JS e de 3,12 para 3,24 kB de CSS. O módulo de
`useConselhos` já era pedaço próprio, dividido com o cadastro.

**Os campos de edição são os mesmos do cadastro**, com as mesmas máscaras e os
mesmos `pattern` de `features/auth/utils/masks`. O `rotuloConselho`, que estava
inline no `ProfessionalFields`, virou `features/auth/utils/conselho.ts` pelo mesmo
motivo: ao ganhar dois donos, formato de dado precisa de fonte única.

**A ordem do envio importa** (`useEditarPerfil`): sobe a foto nova, chama
`PUT /api/me` com os QUATRO campos (o endpoint substitui, não faz merge), e só
então remove o objeto antigo do bucket. Na ordem inversa, uma falha no PUT
deixaria a conta apontando para um arquivo que já não existe. Foto que não sobe
não invalida o resto do formulário, como no cadastro: sai um aviso e os demais
dados são salvos. No fim, `recarregarPerfil()`, que por decisão do `AuthContext`
não acende `loading` e portanto não apaga a tela no meio do envio.

**A zona de risco reúne por consequência, não por assunto.** Sair, trocar senha e
desabilitar a conta respondem à mesma pergunta ("e se eu não quiser mais esta
conta como ela está"), e por isso dividem o único bloco vermelho da tela, no fim
da página. O formulário da troca de senha fica FECHADO por padrão: ninguém abre o
perfil para trocar senha, e um campo de senha sempre aberto convida ao engano.

**"Excluir conta" NÃO existe, e a ausência é decisão de produto** (05/09/2026). O
usuário não exclui a própria conta neste produto: ele desabilita, e quem apaga é
um coletor, sozinho, depois do prazo de retenção. O botão que ficava aqui
prometendo a exclusão saiu inteiro — pior que um "Em breve" é um "Em breve" para
algo que decidimos não ter. O que a exclusão precisava dizer, que o fim é
definitivo, passou para o texto do desabilitar, onde é verdade e chega no momento
em que importa.

**A ordem é a da REVERSIBILIDADE** (04/09/2026), do barato para o definitivo:
sair (custa uma senha digitada de novo), trocar senha (reversível trocando outra
vez) e desabilitar (reversível entrando de novo, mas só até o coletor apagar). É
a ordem que faz o olho descer do barato para o caro.

**Sair leva a mesma tinta vermelha das outras**, e isso é decisão, não descuido: a
moldura promete que TUDO ali dentro mexe no acesso à conta, e um botão neutro no
meio abriria uma segunda regra para explicar dentro de um bloco cuja força vem de
ter uma só. O handler dele não usa `try/finally` e não precisa: quando o `sair` dá
certo, o `ProtectedRoute` deixa de encontrar sessão e a árvore inteira desmonta,
então não há a quem devolver o botão. O `catch` cobre o único caminho em que ela
sobrevive, que é a falha.

**A zona é só os BOTÕES** (04/09/2026). Cada ação já teve título, ícone e um
parágrafo de apoio, num cartão próprio: o bloco ficava do tamanho de uma seção
inteira para oferecer três cliques, e o parágrafo parafraseava o rótulo do botão
logo ao lado ("Excluir conta" / "Encerra a conta e o histórico"). Texto que
repete o botão vizinho não informa, atrasa. Sobraram três botões em linha, cada
um com o ícone que diz o peso da ação, e UMA linha de nota para a zona toda.

O que o parágrafo fazia de útil, avisar até quando dá para voltar atrás, volta no
momento em que importa: na confirmação inline do desabilitar, e depois na tela de
reativar, com a data exata. **Aviso lido meses antes do clique não protege
ninguém.**

A barra é `flex-wrap`, não grade: os rótulos têm larguras muito diferentes, e numa
grade de colunas iguais os curtos ficariam com folga esticada dos lados. No mobile
ela encosta à direita, para se destacar do cabeçalho da seção, que é texto colado
à esquerda logo acima.

### Desabilitar a conta acontece em DUAS etapas (05/09/2026)

| Etapa | Quem faz | O que grava | Efeito |
| --- | --- | --- | --- |
| Desabilitar | o dono da conta | `desabilitadoEm = hoje`, `status = INATIVO` | a linha continua legível pelo JPA |
| Coletar | `ColetorDeContas`, 2 anos depois | `deletadoEm` | a linha some de toda consulta |

**A separação é o que faz a reativação existir, e nasceu de uma armadilha real no
modelo.** `Usuario` carrega `@SQLRestriction("deletado_em is null")`: no instante
em que `deletadoEm` é preenchido, a linha desaparece de `findById`, de
`existsBy*`, de tudo. Se o desabilitar escrevesse ali, três coisas quebrariam de
uma vez — `GET /api/me` responderia 404 e a tela de reativar ficaria sem perfil
para desenhar; o `UsuarioJwtConverter` cairia em `ROLE_SEM_PERFIL`; e o
`ProtectedRoute` mandaria a pessoa para `/completar-perfil`, onde o
`POST /api/perfil` quebra com `duplicate key`, porque a linha continua
fisicamente lá com o e-mail único. É a mesma família do perfil órfão descrito em
"Integridade com `auth.users`". Dois campos, então, com papéis distintos:
**`desabilitadoEm` é a decisão do dono; `deletadoEm` é a execução da máquina.**

**Quem separa "o dono desativou" de "nunca foi liberada" é o campo, nunca o
status.** As duas contas estão em `INATIVO`, e é por isso que o `ProtectedRoute`
testa `desabilitadoEm` ANTES de testar o status: sem essa ordem, quem se
desativou cai em `/conta-em-analise`, que promete uma aprovação que ninguém está
fazendo. A `ContaEmAnalisePage` faz o desvio simétrico, para o caso de alguém
digitar o endereço.

**Só quem está `ATIVO` desabilita, e reativar devolve para `ATIVO`.** Não é
suposição: `/perfil` vive dentro do `ProtectedRoute`, que só deixa passar conta
ativa. Logo não há estado anterior a guardar, e o serviço recusa os dois casos que
só chegam por fora da UI (`CONTA_JA_DESABILITADA`, `CONTA_NAO_ESTA_ATIVA`).

**O prazo de retenção mora em UM lugar**, `Usuario.RETENCAO_APOS_DESABILITAR`, e a
data prevista viaja pronta no `GET /api/me` (`exclusaoPrevistaEm`). O cliente não
recalcula: duas cópias da regra divergem na primeira vez que o prazo mudar. A
única cópia declarada é `RETENCAO_ANOS`, no `constants.ts` do perfil, porque o
aviso precisa do número ANTES de existir data — e ela é espelho, como
`NOME_TAMANHO_MAXIMO` já é.

Ressalva registrada com a decisão: **2 anos é longo para dado de saúde sob LGPD**,
cujo princípio da necessidade pede reter só pelo tempo preciso. É decisão do dono
do produto, tomada com o alerta dado.

**A ordem do envio é uma só:** desabilita no servidor, e só então encerra a
sessão. Na ordem inversa o `signOut` derruba o token que a requisição precisa, e a
conta continuaria ativa com a pessoa convencida de que a desativou — o pior
desfecho possível para esta tela. A volta para a landing é `location.assign` e não
`navigate`: a landing vive FORA do `AuthProvider`, e é justamente a transição que
o roteador não faz sem remontar.

**A confirmação é INLINE e os dois botões são a peça de sempre.** O CSS da pasta
já tinge de vermelho tudo que é botão na zona, de propósito, e por isso NÃO se
criou uma variante `perigo` no design system: `.acao button` tem especificidade
0-1-1 e ganharia dela em silêncio, que é a armadilha descrita em "Chrome
flutuante". O que separa "Cancelar" de "Sim, desabilitar" é a ordem e o rótulo.

**O coletor é `@Scheduled` diário e idempotente de graça:** a consulta não
enxerga o que ele já marcou (o mesmo `@SQLRestriction`), então rodar duas vezes,
ou em duas instâncias, encontra lista vazia na segunda. Não precisa de lock
distribuído. **O que ele NÃO faz é apagar a credencial no GoTrue** — isso exige a
`service_role` key, que ainda não está no backend; até lá o perfil some do
`clinplay` e o login continua existindo em `auth.users`.

### Preferências de apresentação (05/09/2026)

Cinco, e vivem no SERVIDOR, em colunas de `clinplay.usuarios` (`@Embeddable`
`Preferencias`): tamanho de fonte, TEMA, reduzir movimento, alto contraste e
reduzir transparência. No servidor porque seguem a pessoa entre navegadores e
chegam prontas ao app Flutter. O tema entrou em 06/09/2026 e tem seção própria
abaixo — ele é o único tri-estado dos cinco, e o único que não é limpo no logout.

**Elas não entram no `PUT /api/me`.** Aquele endpoint declara
`dadosProfissionais` como o ÚNICO campo opcional dele, exceção à regra de que
substitui e não faz merge; um segundo bloco opcional desfaria a regra. E
preferência se aplica no clique, não ao fim de um formulário. Endpoint próprio:
`PUT /api/me/preferencias`, que substitui o conjunto inteiro — os cinco campos
são obrigatórios, senão dois aparelhos com telas diferentes se sobrescrevem pela
metade e uma preferência volta sozinha sem explicação.

**Não há botão de salvar, e é decisão:** preferência de acessibilidade se confere
OLHANDO o resultado, e quem aumenta a fonte precisa ver a página crescer para
saber se era esse o tamanho. Um "Salvar" no fim obrigaria a escolher às cegas.
Por isso o contexto ganhou `aplicarPreferencias`, que costura no perfil em memória
o que o `PUT` devolveu: com `recarregarPerfil` haveria um `GET` inteiro entre o
clique e o efeito, e nessa peça o intervalo lê como o controle não ter funcionado.

**As três de acessibilidade LIGAM, nunca desligam.** Elas sobrepõem
`prefers-reduced-motion`, `prefers-contrast` e `prefers-reduced-transparency`
para quem não sabe mexer na configuração do SO, e o `global.css` SOMA as duas
condições em vez de trocar uma pela outra: desmarcar o campo não devolve animação
a quem pediu menos movimento no sistema. Isso obriga a duplicar o corpo das três
media queries num bloco por atributo, porque CSS não sabe dizer "media query OU
seletor" — ao mexer numa, mexa no par.

**A escala tipográfica mexe no `font-size` da RAIZ**, e só isso precisa mexer:
nenhum tamanho do projeto é pixel e espaço, raio e alvo de toque estão em `rem`.
São três degraus e não um número livre; quem quer controle fino já tem o do
navegador, que o projeto respeita. A porcentagem mora no CSS, não no enum: o enum
é o contrato entre cliente e servidor, e traduzir nome em medida é apresentação.
Na ficha de cada opção o rótulo é lido NA escala que aplica, e a amostra usa `em`
e não `rem` — com `rem` as três cresceriam juntas depois da escolha e voltariam a
parecer iguais.

**Aplicar do servidor pisca uma vez, e está aceito.** O primeiro quadro sai com o
padrão e o valor entra quando o perfil chega. Quem escreve os atributos na raiz é
`AplicarPreferencias`, componente sem render montado dentro do `AuthProvider` e
fora das páginas — um hook chamado em cada página seria esquecido na próxima que
nascesse. Ele LIMPA os atributos quando não há perfil: sem isso, sair da conta
deixaria a fonte grande ligada na landing para o visitante seguinte da mesma aba.
O caminho para eliminar o piscar é espelhar em `localStorage`, mantendo o servidor
como fonte da verdade; não foi feito porque sincronizar entre aparelhos era o que
se queria da escolha por servidor.

**Custo medido no primeiro carregamento** (antes e depois de tudo acima): CSS de
entrada 10,10 → 10,22 kB gzip, JS de entrada 80,60 → 80,70 kB gzip. A
`ContaDesabilitadaPage` é pedaço próprio, 1,54 kB gzip.

### Tema escuro (06/09/2026)

**Este arquivo recusou o tema escuro por meses, e o argumento continua certo:** o
relevo neomórfico nasce de uma sombra clara MAIS uma escura sobre um fundo MÉDIO,
e inverter tokens não produz isso, produz uma página preta com sombras brancas. O
que mudou não foi o diagnóstico, foi a decisão do dono do produto de pagar a
**segunda calibragem** que o diagnóstico exigia. **O escuro não é uma inversão.**

**A fronteira de camadas pagou o investimento, e isto é medido.** Fora do
`theme.css` havia 3 cores em hexadecimal e 46 `rgba()` crus em 167 arquivos. O
tema inteiro é um bloco `[data-tema='escuro']` que redefine a camada 2, e
**componente nenhum sabe que ele existe** — com uma exceção declarada, o `Hero`,
pelo motivo do último parágrafo desta seção.

**Os oito tokens de relevo se recalibram com TRÊS variáveis.** `--cp-neu-xs` …
`--cp-neu-inset` compõem `var(--cp-neu-light)` e `var(--cp-neu-dark)`, e `var()`
resolve no USO, não na declaração: trocar as três cores reescreve os oito
compostos sozinho, com a mesma geometria. **A calibragem inverte as proporções** —
no claro a luz é forte (branco a 90%) e a sombra é fraca (navy a 8%); no escuro a
luz é fraca (branco a 4,5%) e a sombra é forte (preto a 50%). Branco a 90% sobre
escuro vira um risco de giz na quina de cada peça, e sombra a 8% sobre escuro não
existe.

**O fundo escuro é navy dessaturado (`#212b36`), nunca preto**, por três razões
independentes: o neumorfismo precisa de fundo médio, e sobre preto não há para
onde a sombra escurecer; preto com o verde da marca dá um contraste vibrante que
cansa em sessão longa; e cinza neutro brigaria com os neutros frios do sistema,
que são todos puxados para o azul.

**A ordem das superfícies se inverte, e é o que mais confunde ao editar.** No
claro `--cp-surface` (branco) está ACIMA de `--cp-bg` (cinza); no escuro ele
continua acima e por isso é mais CLARO que o fundo. Quem sobe, clareia. O poço
(`--cp-bg-sunken`) é o mais fundo dos três nos dois temas.

**Contraste MEDIDO, e calibrado para repetir o RITMO do claro**, não para
maximizar: texto branco puro sobre fundo escuro é desconfortável e é o erro mais
comum de tema escuro caseiro. Sobre `--cp-bg` / `--cp-surface`: `--cp-ink`
12,6/10,9 (claro: 12,8/14,3), `--cp-text` 6,9/6,0 (6,2/6,9), `--cp-text-soft`
6,0/5,2 (4,9/5,5), `--cp-text-muted` 5,3/4,6 (4,7/5,2). `--cp-text-faint` continua
sendo a exceção declarada, decorativa e sem texto.

**A escolha é TRI-ESTADO (`SISTEMA`, `CLARO`, `ESCURO`), e isso a separa das
outras quatro preferências.** As três de acessibilidade só LIGAM: a media query do
sistema é um piso que o produto não rebaixa, porque quem a configurou tem uma
necessidade estabelecida. `prefers-color-scheme` não é isso, é gosto — ter o
aparelho no escuro e este produto no claro é escolha legítima. Daí `SISTEMA`
existir, e ser o padrão de toda conta nova.

**A pintura acontece ANTES do primeiro quadro, por um script inline no
`index.html`.** As outras preferências podem piscar; esta não pode. Um quadro
branco antes de escurecer é o defeito mais notado que um tema escuro tem, e ele
acontece justamente com quem abre o produto de madrugada. Módulo nenhum roda a
tempo. Três consequências:

1. **A chave e a regra de resolução estão DUPLICADAS** no script e em
   `lib/tema.ts`. Não há como evitar, e o sintoma de esquecer uma é o tema voltar
   a piscar, sem erro nenhum aparecer. Ao mexer numa, mexa na outra.
2. **O `localStorage` é CACHE DE PINTURA, o servidor é a fonte da verdade.**
   Quando o perfil chega, ele manda e corrige o cache — o que acontece toda vez
   que a pessoa troca o tema em outro aparelho. É o caminho que este arquivo já
   apontava para eliminar o piscar sem abrir mão de sincronizar.
3. **Visitante sem conta também tem tema**, decidido pelo `prefers-color-scheme`.
   A landing vive fora do `AuthProvider` e nunca terá perfil; sem isso, metade do
   produto ficaria clara para sempre.

**Sair da conta NÃO apaga o tema**, e é a exceção às outras quatro. O
`AplicarPreferencias` limpa fonte, movimento, contraste e transparência no logout,
porque deixá-las ligadas para o visitante seguinte da mesma aba seria errado. O
tema é diferente: apagá-lo faria a tela clarear de repente no instante do logout.

**A troca NÃO é animada, e é decisão.** Uma transição global de cor obrigaria todo
elemento a repintar por 200ms, e o único jeito de escrevê-la é um seletor `*`.
Animar só o fundo do `body` seria pior: a página faria fade enquanto cada card
virava de uma vez. A troca acontece uma ou duas vezes na vida de uma conta.

**`color-scheme` é declarado, e não é detalhe:** ele faz barra de rolagem, seletor
de data, autofill e todo controle nativo acompanharem. Sem ele um `<select>`
aberto aparece branco no meio da página escura.

**Oito papéis novos nasceram do que a fronteira não cobria**, e cada um responde a
uma pergunta de função: `--cp-glass-*` (vidro, que no escuro é superfície escura
translúcida — um véu BRANCO sobre conteúdo escuro não lê como vidro, lê como
névoa), `--cp-veil-strong/-soft` (o hover do botão fantasma, que no claro é tinta
escurecendo e no escuro é luz clareando), `--cp-highlight-inset` (o fio de luz no
alto da `Bezel` e do retrato), `--cp-bg-rgb` e `--cp-band-rgb` (o fundo e o lavado
de faixa com alfa, que três arquivos copiavam à mão), `--cp-shimmer`,
`--cp-info-*`, `--cp-tag-*` e `--cp-selected-*`.

**36 tokens de cor NÃO têm valor escuro, e os 36 estão certos:** são a paleta bruta
(camada 1), a cor da marca e seus gradientes, a tecla 3D e o que já era "sobre
escuro". **Se um token de PAPEL aparecer nessa lista, é porque falta o valor
escuro dele** — a varredura está no cabeçalho do bloco escuro do `theme.css`.

**O `Hero` é a única leitura de tema em componente, e ela é justificada.** As cores
do shader da lava lamp são uniformes NUMÉRICOS, e nenhum `var(--cp-*)` chega até
lá: canvas não enxerga token. Por isso existe `useTemaAtivo()`, em `lib/tema.ts`.
**Não o use para escolher cor** — cor sai de token, e é o CSS que troca sozinho
sem ninguém renderizar de novo, que é o ponto inteiro da fronteira.

A paleta escura da lava lamp (`verdeEscuro`) **não é a clara invertida**: é a mesma
restrição resolvida de novo. No claro o título é navy e o perigo é o efeito ficar
ESCURO demais debaixo dele; no escuro o título é quase branco e o perigo se
inverte. Medido: o ponto mais claro que o shader pinta dá **6,7:1 com o título**, e
o lado sombreado fica em 2,3:1 contra o fundo, que é o mínimo para a bolha ainda se
ler como bolha. Clarear `claro` um degrau derruba o título; escurecer `sombra` um
degrau apaga o efeito. O fallback sem WebGL acompanha por `--cp-lava-1…4`.

**Custo medido:** entrada JS 80,69 → 81,35 kB gzip, entrada CSS 10,22 → 10,87 kB.
O pedaço do perfil, que ganhou o seletor, foi de 8,68 para 9,56 kB de JS.

**Duas falhas de contraste PRÉ-EXISTENTES apareceram na medição, e são do tema
CLARO.** Este arquivo afirma que "todo token de texto passa AA (>= 4.5:1) sobre
`--cp-bg` e sobre `--cp-surface`", e isso não é verdade: `--cp-primary-hover`, que
é a cor de todo link do app, dá **3,9:1** sobre `--cp-bg` e 4,3:1 sobre
`--cp-surface`; `--cp-accent-text` dá **4,1:1** sobre `--cp-bg`; e o texto do
`Callout` de sucesso dá **3,9:1** sobre o próprio fundo. No escuro os três passam
com folga (8,3, 10,0 e 8,6). **Não foram corrigidos aqui**: mexer neles muda a cor
de todo link do produto no tema claro, e isso é decisão do dono, não efeito
colateral de uma task de tema escuro.

**A TECLA PRIMÁRIA também não passa AA, e ela é a peça mais usada do produto**
(09/09/2026, medido em pixel sobre captura da tela de administração). A face do
botão verde é `#15b587` e o rótulo é branco: **2,60:1**, contra o piso de 4,5:1 de
texto normal. A espessura embaixo (`--cp-primary-deep`, `#0c7a5b`) dá 5,32:1, mas
ela é sombra e quase não fica atrás de glifo. São 16 usos de `variant="primary"`, e
o mesmo vale para "Criar conta" na landing, "Reativar minha conta" e o botão de
confirmar do recorte de avatar. **Não muda com o tema**: a marca é a mesma nos dois,
e o número medido no claro e no escuro é idêntico.

**Não foi corrigido**, pelo mesmo motivo dos três acima: as saídas são escurecer o
verde da marca ou trocar o rótulo para navy, e as duas mexem na identidade em toda
tela do produto. Vale notar que **a tecla dourada já resolve isso do segundo jeito**
— este arquivo registra que "em botão cheio ele leva texto em navy" —, então o
precedente existe dentro do próprio sistema. É decisão do dono.

Uma armadilha de MEDIÇÃO que apareceu junto, e que vale para qualquer varredura de
contraste futura: um detector que lê `background-color` **não enxerga a tecla**,
porque o material dela é `background-image` (gradiente). Ele atravessa o botão e
compara o rótulo contra o fundo da PÁGINA, o que deu um falso 1,12:1 no claro e
nenhum achado no escuro para o mesmo botão. **Falha que aparece num tema e some no
outro, na mesma peça, é sintoma de detector e não de defeito** — confira em pixel
antes de acreditar.

**`--cp-primary-hover` é um nome que mente, e o escuro expôs isso.** Suas 12
ocorrências são todas `color:`, nenhuma é `background:` — ele é a cor de ÊNFASE de
texto da marca, não o verde do hover de um botão. No escuro ele precisa CLAREAR
(verde-300) em vez de escurecer, o que só faz sentido lido pelo papel real.
Renomear é outro commit, mecânico.

### Home do administrador (`features/admin`)

**A tela foi conferida no tema ESCURO em 09/09/2026, e passou sem uma correção.**
Ela nasceu na branch `feat/auth-supabase`, que não tinha tema escuro, e só o
encontrou no merge — o teste existia justamente para descobrir o que quebraria.
Não quebrou nada: cartões, gráfico, tabela, busca e o cabeçalho adaptaram sozinhos,
porque **nenhum arquivo da feature escreve cor crua**, tudo sai da camada 2. É a
fronteira do `theme.css` pagando o investimento pela terceira vez.

Medido: **uma** falha AA nos dois temas, e é o `.skip-link` (branco sobre o verde da
marca, 3,00:1), que é global e igual em toda tela do produto. A tecla "Novo
conselho" aparece na varredura do tema claro com 1,12:1, e é falso positivo do
detector — ver a armadilha de medição na seção "Tema escuro".

Rota `/admin`, dentro do `ProtectedRoute`. Ela é a HOME de quem administra, e não
uma sub-área do painel: o `DashboardPage` desvia o administrador para cá, porque
quem administra não usa a área de tratamento. É por isso que a tela tem cabeçalho
próprio, com marca e saída, em vez de viver dentro do cromo do app.

**O desvio mora no dashboard, não no login**, e essa é a única posição possível: o
`LoginForm` vive FORA do `AuthProvider` para poder ser montado na landing, então
ele não conhece o papel de quem acabou de entrar. Ensiná-lo a decidir destino por
papel obrigaria a puxar o perfil antes de navegar, e devolveria o SDK do Supabase
para o caminho crítico do cartão.

**A guarda de papel é de TELA, e é conveniência.** O `ProtectedRoute` já garantiu
sessão, e-mail confirmado, perfil provisionado e conta liberada — e o último item
importa mais do que parece, porque administrador NASCE bloqueado: quem chega aqui
já foi aprovado à mão no banco. Falta só comparar o papel, e um componente de rota
só para uma regra usada uma vez seria mais peça que problema. Quem protege os
DADOS é o `SecurityConfig`: `/api/admin/**` inteiro exige `ROLE_ADMINISTRADOR`, num
casador só. Se a linha da tela sumisse, um paciente veria a moldura e nenhum dado.

**O prefixo é a regra de acesso.** Endpoint de administração novo entra sob
`/api/admin/` e herda a exigência. Espalhá-la por método faria o próximo que
alguém acrescentasse nascer aberto para qualquer conta ativa, e ninguém notaria
até alguém tentar.

**As quatro áreas** (conselhos, planos e cupons, usuários, clínicas) ficam em
`constants.ts`, e as três que ainda não existem aparecem **visíveis e inertes**,
com "Em breve" no lugar do número. É a mesma decisão da zona de risco do perfil:
quem chega procurando por "cupons" precisa saber que o lugar é aqui e que ainda
não chegou. E **nada de zero inventado** — numa tela de administração, zero parece
dado, e lacuna dita é mais honesta que número falso. Hover não mente aqui também:
o card da área que existe é link e reage; os outros três ficam parados.

### O cabeçalho das telas logadas é UM só (`components/layout/CabecalhoApp`)

O painel e a administração escreviam o próprio, com a marca, o papel e os mesmos
dois destinos em ordens diferentes. Dois cabeçalhos que fazem a mesma coisa
divergem na primeira mudança, e é sempre o segundo que ninguém lembra de abrir —
a mesma razão pela qual `/login` e `/cadastro` deixaram de existir.

**Ele NÃO tem pílula, e isso é decisão.** Ele já teve uma, copiada da landing.
Casca de chrome existe para segurar o que flutua, e aqui só o retrato flutua: a
marca rola com a página, como qualquer outro conteúdo do topo. Uma pílula em volta
dos dois prometia que a barra inteira acompanha a rolagem, e ela não acompanha — o
material anunciava um comportamento que a peça não tem.

**O que se padroniza é a RÉGUA, não a casca.** A marca começa na goteira, medida:
x=69 num viewport de 1280, o mesmo x do título da página logo abaixo e o mesmo da
landing enquanto a pílula dela não se formou. E o tamanho é o mesmo dos dois lados
do sistema, `height={36}` — a mesma marca em dois tamanhos lê como dois produtos, e
era o que acontecia com os 28 daqui contra os 36 de lá.

**O retrato é `sticky`, não `fixed`, e a troca corrigiu um defeito real.** Ele
precisa parar na borda direita da COLUNA de conteúdo, não na da janela. Com
`fixed`, a largura vem do bloco de contenção inicial — e qualquer contêiner de
rolagem horizontal na página infla esse bloco. No mobile, o gráfico de colunas
rola por dentro e fazia a página medir 647px de bloco numa janela de 390: o
retrato ia parar 233px fora da tela. **Um `<div>` fixo cru, criado na mão, media
os mesmos 647** — o defeito não era do trilho, era da premissa.

`sticky` resolve porque é layout de FLUXO NORMAL: o trilho recebe a largura do pai
como qualquer bloco, e a colagem entra depois. Ele tem `height: 0` para não empurrar
nada e `pointer-events: none` para não comer cliques; só o retrato devolve o
ponteiro. Medido: a borda direita do retrato bate exatamente com a da coluna, em
1280 e em 390, e o topo dele não se move ao rolar.

**A regra geral que fica: elemento `fixed` que precisa se alinhar a uma coluna
centrada é frágil.** A conta por `vw` erra quando a barra de rolagem entra na
medida, e a herança do bloco de contenção erra quando qualquer descendente da
página rola na horizontal. `sticky` num trilho de altura zero não depende de
nenhuma das duas.

**O retrato tem 3rem**, acima do piso de alvo de toque da WCAG. Sem pílula que o
limite, o tamanho maior é o que o faz ler como objeto e não como enfeite do canto —
e por passar dos 44px ele dispensa o truque de esticar o alvo por pseudo-elemento
que a versão dentro da pílula precisava. O material é o de quem PAIRA sobre
conteúdo: superfície opaca, contorno e sombra de flutuação, a mesma escolha da
variante `float` do botão de voltar do perfil, e pela mesma razão.

**O lado esquerdo é uma FENDA, e isso é decisão de arquitetura.** Hoje o
administrador põe só a marca, mas isso não é regra da casca: o fisioterapeuta vai
querer a clínica em que está atendendo, o paciente talvez o tratamento em curso.
Um componente que decidisse o conteúdo por papel viraria um `switch` que cresce a
cada tela nova; a fenda deixa a decisão com quem tem o contexto.

**O papel saiu da barra e foi para dentro do menu.** Ele era uma etiqueta em caixa
alta ocupando a barra em toda tela para dizer uma coisa que se consulta uma vez;
dentro do menu, ele responde à pergunta no momento em que ela é feita, que é
quando a pessoa abre a própria conta. O NOME vai junto: o menu abre de um retrato,
e retrato sem nome ao lado do papel deixa em aberto de quem é a conta — que é
exatamente a pergunta que se faz antes de clicar em "Sair".

**O menu é uma DIVULGAÇÃO, não um `role="menu"`.** O conteúdo é um link e um
botão, dois controles que já sabem o que são. `role="menu"` exigiria navegação por
setas, `role="menuitem"` em cada peça e gerência de foco por índice — obrigações
que o padrão impõe e que, mal cumpridas, deixam a experiência PIOR que a de um
botão que abre um bloco com links dentro. Semântica antes de ARIA.

Ele fecha por três caminhos, e os três são necessários: **Esc** (e o foco VOLTA
para o avatar, senão o teclado é despejado no começo da página), **clique fora** e
a **escolha de um item**. Sem o clique fora, o menu fica aberto atrás do conteúdo
que a pessoa foi clicar; sem o Esc, quem navega por teclado não tem como desistir.

**O clique fora escuta `pointerdown`, não `click`.** Em `click`, o menu ainda está
aberto quando o alvo de baixo recebe o evento, e um clique num link do conteúdo
navegava com o menu por cima.

**As iniciais do fallback são a PRIMEIRA e a ÚLTIMA palavra**, não as duas
primeiras: "Maria de Souza" vira MS e não MD. Preposição não identifica ninguém, e
num círculo só cabem duas letras.

### Ordem, paginação e cache (regras da aplicação, não só do admin)

**A ordem de conselho é natural, e ela mora no MODELO.** `Conselho.POR_NOME_E_REGIAO`
é a ordem de qualquer lista do sistema, e o motivo de existir é que a região é um
número guardado numa coluna de texto: ordenar por `numero` como texto dá 1, 10, 11,
2, 3, porque a comparação alfabética anda dígito a dígito. O comparador extrai o
valor numérico antes de comparar e desempata pelo texto cru, para uma região não
numérica não sumir da ordem nem empatar com outra.

Ela é aplicada em MEMÓRIA, e não no `order by`. Fazê-la no banco exigiria SQL
nativo com `regexp_replace` e um cast, amarrando a consulta ao Postgres para
resolver a ordem de uma tabela com uma linha por região do país — dezoito no
Brasil. **Se essa lista virar milhares de linhas, ela vai precisar de paginação no
servidor ANTES de precisar disso, e aí a ordem volta para o `order by` junto.**

**A regra da paginação é: quem decide onde paginar é a BUSCA.** Paginar no
servidor e buscar no cliente é a combinação que quebra — a busca só encontraria o
que estivesse na página aberta, e o defeito só aparece quando a lista cresce, que é
exatamente quando ninguém está mais olhando. Ou os dois ficam no cliente, ou os
dois vão para o servidor juntos. **Lista que possa passar de algumas centenas nasce
com busca E paginação no servidor**; abaixo disso, os dois no cliente. Conselhos
está no segundo caso: a resposta inteira é menor que o cabeçalho HTTP de uma segunda
requisição.

Duas coisas que a paginação do cliente obriga, e as duas quebrariam caladas:

1. **A página é corrigida na LEITURA, não por um efeito.** Buscar reduz a lista, e
   a página 4 de uma lista que agora tem uma passa a não existir: sem a correção, a
   tabela apareceria vazia com a busca cheia, que é o pior jeito de dizer
   "encontrei". Um efeito faria a mesma coisa um render depois, e nesse render a
   tela mostra o estado errado.
2. **Toda mudança de recorte volta para a primeira página.** Continuar na quarta
   depois de digitar uma busca mostra o quarto pedaço de um resultado cujo começo a
   pessoa ainda não viu.

E uma de aritmética: o `Paginacao` recebe `porPagina` DITO, nunca deduzido de
`total / totalPaginas`. A divisão só recupera o tamanho da página quando ela divide
exato, que é o caso que nunca acontece: 18 itens em 2 páginas davam 9, e a barra
anunciava "1–9" embaixo de dez linhas.

**O cache das listas de apoio fica no CLIENTE** (`lib/cache.ts`), e não num
`@Cacheable` do Spring. O ganho aqui é o round-trip inteiro, não a consulta: a
lista de conselhos tem uma linha por região e a consulta é trivial; o que custa é a
ida e a volta pela rede. Um cache no servidor pouparia a parte barata e traria um
problema novo — com mais de uma instância do backend, a escrita numa não invalida a
memória da outra.

Três detalhes do `criarCache` que não são estilo:

- **Ele guarda a PROMESSA, não o valor.** É o que faz duas telas que pedem a mesma
  lista no mesmo instante dividirem UMA requisição. Guardando o valor, a segunda
  chegaria antes de a primeira resolver, veria o cache vazio e pediria de novo,
  exatamente no caso em que o cache mais deveria servir.
- **A promessa recusada é descartada.** Sem isso, uma falha de rede ficaria
  cacheada e nenhuma tela tentaria de novo dentro do prazo.
- **Quem invalida é quem ESCREVE**, e depois de a requisição resolver: as três
  escritas do admin chamam `invalidarConselhos`. Invalidar antes joga fora um cache
  válido quando a escrita falha. O prazo de cinco minutos é a rede de segurança
  para o que muda em OUTRO lugar (outro administrador, outra aba, o painel do
  Supabase).

**A contagem de fisioterapeutas por conselho é CONTADA a cada leitura**, nunca
guardada numa coluna de total no conselho. Número guardado é número que envelhece,
e o pior defeito possível de uma tela de estatística é um valor que ninguém
consegue provar errado. O custo é uma consulta agrupada (`contarPorConselho`), e
conselho sem nenhum profissional não aparece nela: o zero é inventado pelo serviço
ao cruzar com a lista completa, senão um conselho recém-criado sumiria da tela em
vez de aparecer vazio, que é justamente o estado que o administrador precisa ver.

**A listagem pública de conselhos continua separada da do admin**, e as duas
precisam continuar assim: `GET /api/conselhos` alimenta o formulário de cadastro
antes de existir sessão, e a contagem de profissionais é dado interno que não pode
sair por ali.

**Elemento que troca de `type` entre dois estados precisa trocar de IDENTIDADE
também.** É uma lição geral, e nasceu de um bug real aqui: sem `key` diferente, o
React reconciliava a linha de leitura com a de edição e reaproveitava o mesmo
elemento `<button>`. O "Editar" que recebeu o clique era `type="button"`, e no meio
do despacho do evento ele virava `type="submit"` com `form` apontando para o
formulário da linha; o navegador decide a ação padrão do clique DEPOIS do
despacho, olhando o estado ATUAL do elemento, e submetia o formulário no mesmo
clique que abriu a edição. Com chave diferente, o elemento é trocado em vez de
mutado, e o botão clicado sai do documento ainda como `type="button"`.

**Criar num painel, EDITAR NA LINHA.** Os dois já dividiram o mesmo painel acima
da lista, e a edição desceu para a linha em 04/09/2026: a pessoa decide corrigir
olhando para a linha, e mandar a edição para outro lugar da tela a obriga a
confirmar de memória qual das dez linhas ela estava vendo. É a mesma regra que já
vale no perfil, onde o nome vira campo no lugar do nome, e a mesma da confirmação
de exclusão. Criar continua no painel porque não existe linha onde acontecer, e o
painel fica ACIMA da lista: abaixo dela, só aparecendo depois de rolar a tabela
inteira, ninguém acha.

Isso obriga um detalhe de HTML que quebraria calado: **`<form>` não pode ser filho
de `<tr>` nem de `<tbody>`** — o parser o expulsa da tabela e ele chega ao DOM
vazio, sem os campos. A saída é do próprio HTML: o `<form>` mora fora da tabela e
cada campo se filia a ele pelo atributo `form`. Com isso a validação nativa
continua valendo dentro da linha, que é o que se perderia trocando o envio por um
`onClick`. O id do formulário tem dois donos (quem renderiza e quem filia), então
mora em constante compartilhada: duas cópias divergem na primeira renomeação, e o
sintoma seria mudo — os campos deixariam de pertencer ao formulário, o envio iria
vazio e nenhuma validação reclamaria.

Os campos da linha não têm rótulo visível, e é **a exceção certa ao `aria-label`**:
quem rotula é o CABEÇALHO DA COLUNA, e repetir "Sigla" dentro de vinte linhas de
uma coluna chamada "Conselho" é ruído. A associação entre `<th scope="col">` e a
célula não alcança o controle dentro dela, então o rótulo acessível precisa ser
dito — e ele nomeia o conselho junto, senão vinte campos se anunciam iguais.

**O filtro por UF SAIU, e a busca ficou.** Ele durou pouco, e o motivo de ter
saído vale mais que o de ter entrado: a busca já casa com a UF, então o seletor
era uma segunda maneira de chegar ao mesmo lugar — e ocupava a linha que, no
mobile, o botão de criar precisa dividir com o campo. **Duas ferramentas para o
mesmo recorte não são o dobro de poder, são o dobro de coisa para ler.**

Ele deixou uma regra atrás de si: **campo obrigatório tem placeholder; filtro tem
opção de "tudo".** O placeholder do `SelectField` é `disabled` de propósito,
porque é o pedido de escolha de um campo obrigatório e não um valor; usado como
"Todas" num filtro, ele aparecia na lista e não podia ser selecionado, e quem
filtrasse uma UF ficava preso nela.

**A saída da busca fica junto do campo**, e não só na mensagem de lista vazia:
buscar até sobrar uma linha é tão comum quanto buscar até não sobrar nenhuma, e no
primeiro caso não havia caminho de volta na tela.

**A busca e o botão de criar dividem a linha inclusive no mobile**, sem
`flex-wrap`: quem cede largura é o campo, e o rótulo do botão não encolhe. É a
ordem de prioridade certa entre um campo que aceita qualquer largura e um rótulo
que, encolhido, vira reticências.

**O painel de criação nasce logo abaixo do botão que o abriu.** Ele já ficou acima
do gráfico, a duas dobras de distância: o clique acontecia num canto da tela e a
resposta aparecia em outro, e quem não estava com a página inteira à vista não via
nada acontecer.

**O texto do campo em edição fica onde o texto estava em leitura.** O campo tem
padding e borda próprios, então sem um recuo negativo do tamanho deles a mesma
palavra aparecia 11px à direita ao entrar em edição, e a coluna inteira dava um
passo lateral. A caixa do campo passa a sangrar para dentro do respiro da célula,
que é exatamente a aparência de edição no lugar.

**Todo botão de linha tem a MESMA largura** (`min-width: 7rem`, medido pelo maior
rótulo dos seis). Sem o piso, cada par media o que o rótulo pedia e a coluna de
ações mudava de forma conforme o estado da linha — editar/excluir, salvar/cancelar
e confirmar/cancelar davam três larguras diferentes, e isso lê como a tabela se
mexendo sozinha.

Pelo mesmo motivo a confirmação de exclusão **não tem frase**. "Excluir CREFITO-3?"
repetia o nome que já está na primeira célula da mesma linha e forçava a coluna a
crescer só ali, desalinhando todas as outras. O par de botões no lugar do par de
sempre já diz que a linha mudou de estado, e o vermelho do "Confirmar" diz o
resto; o nome vai no rótulo acessível, para quem ouve a página.

**Botão dentro de célula de tabela: `flex: none` e `margin-bottom: 0`.** Os dois
consertam a mesma impressão de desalinhamento por caminhos diferentes. Sem
`flex: none`, a coluna encolhe para o conteúdo e os botões da linha que tem DOIS
se espremem: o mesmo "Editar" media 95px numa linha e 80px na outra, e largura
diferente para o mesmo botão lê como desalinhamento antes de ler como qualquer
outra coisa. Sem `margin-bottom: 0`, a tecla 3D reserva 6px embaixo para a
espessura e, numa célula centrada verticalmente, empurra a FACE do botão 3px para
cima — o "Salvar" ficava mais alto que o "Editar" da linha de baixo. Numa célula
com respiro de sobra a espessura pode desenhar por cima dele.

**Grupo flex dentro de célula de tabela pede `width: max-content`.** O navegador
calculava a largura mínima do contêiner como a do MAIOR item, e não como a soma
deles, e a coluna nascia estreita demais: o "Excluir" transbordava 12px e o bloco
ganhava uma barra de rolagem horizontal com 12px de nada para rolar. Na mesma
linha de raciocínio, quem absorve a folga da tabela é a PRIMEIRA coluna, com
`width: 100%`; a tentativa anterior era `width: 1%` na coluna de ações para ela
encolher, e o `1%` é um pedido que o navegador atende CONTRA o conteúdo assim que
os botões deixam de poder encolher.

**"Novo conselho" mora na barra da lista, não no cabeçalho da seção.** Ele é ação
sobre a LISTA, como a busca e o filtro; no cabeçalho ele parecia agir sobre a
seção inteira, que também contém o gráfico, onde ele não tem o que fazer.

**Excluir só o que não está em uso**, e a tela não oferece o botão onde a exclusão
seria negada. Oferecer e depois recusar ensina a pessoa a desconfiar dos próprios
botões. A confirmação é INLINE, na própria linha: excluir é irreversível e merece
um segundo ato, mas um diálogo modal para uma linha de tabela cobre justamente a
contagem que a pessoa estava olhando para decidir. E há UMA nota embaixo da tabela
explicando por que algumas linhas não têm o botão, em vez de uma etiqueta "em uso"
repetida em quase toda linha — mesma economia da zona de risco.

**A mensagem de conselho em uso carrega a CONTAGEM**, e é a exceção declarada à
regra de traduzir erro pelo código: um vínculo o administrador resolve movendo o
profissional, duzentos ele nem tenta. O número é a diferença entre um aviso e uma
instrução, e reconstruí-lo no cliente exigiria devolvê-lo num campo à parte só
para reescrever a mesma frase.

**O cabeçalho do gráfico é título e frase, empilhados** — não um rótulo em caixa
alta com dois números soltos ao lado. Na versão anterior a hierarquia saía
trocada: o rótulo era pequeno e apagado, os números eram grandes e escuros, e o
que parecia título era a legenda. A frase ("119 profissionais em 8 conselhos")
resolve as duas coisas de uma vez, e diz mais que os fragmentos: ela entrega a
razão entre os dois números, que dois pares lado a lado obrigavam a calcular de
cabeça. Pelo mesmo argumento, o título da lista deixou de ser etiqueta em caixa
alta: apagado desse jeito, ele desaparecia ao lado dos campos de busca.

**UF e Vinculados são colunas CENTRADAS**, com respiro horizontal maior que o
vertical. Ambas guardam valores curtos e de largura fixa: alinhadas à esquerda elas
flutuavam longe do próprio cabeçalho, à direita o número encostava na coluna
seguinte, e centradas com o respiro padrão as duas se aproximavam a ponto de ler
como uma coluna só de duas partes.

**A estatística é um RETÂNGULO, e a lista vem embaixo dele.** As duas peças já
dividiram a mesma linha, gráfico à esquerda e tabela à direita, e a leitura ficava
pior nas duas: o gráfico espremido em 22rem e a tabela com a coluna de ações
apertada contra a borda. Empilhados, cada um usa a largura inteira da coluna de
conteúdo, que é o que os dois pedem. O cartão é o que separa MEDIDA de TRABALHO:
dentro dele se lê, fora dele se mexe; sem a caixa, gráfico e tabela viravam uma
pilha só e o olho não tinha onde parar entre um assunto e o outro. Ele é
superfície branca, não relevo neomórfico: não é peça manipulável, e relevo ali
prometeria um clique.

**O gráfico é feito à mão** (`components/ui/BarChart`), sem biblioteca: uma barra
é uma div com altura proporcional, e o projeto já recusou Three.js duas vezes e
GSAP uma por peso de pacote. Quatro decisões dele:

- **Colunas, e não barras deitadas.** A primeira versão era horizontal, com um
  argumento bom: rótulo que é nome não precisa girar. O que mudou foi a CAIXA —
  num retângulo de largura cheia, a barra deitada atravessa mil pixels para
  representar 42, e a comparação vira uma corrida de linhas. Em pé, ela acontece
  na altura, que é curta, e a largura sobrando vira espaço entre as colunas.
- **O rótulo encolheu junto, e é o que tornou a virada possível.** Embaixo da
  coluna vai só o que distingue uma da outra (a região e a UF), porque o nome
  completo está na lista logo abaixo: **gráfico compara, lista detalha.** Repetir o
  nome inteiro nos dois obrigaria a girar o texto, que é o defeito que a versão
  deitada evitava.
- **É uma LISTA, e é isso que o torna acessível.** Rótulo e valor são texto de
  verdade no DOM e a coluna é decoração dimensionada por CSS, então o leitor de
  tela lê "CREFITO-3, SP, 12 fisioterapeutas" sem uma linha de ARIA. Desenhar em
  SVG e descrever por `aria-label` obrigaria a manter duas versões do mesmo dado.
- **A proporção é do MAIOR, não do total.** Barra de comparação responde "qual o
  maior e por quanto"; dividir pelo total responde "que fatia cada um é", que é
  pergunta de pizza, e com dez itens deixaria todas curtas e indistinguíveis.

**O gráfico mede TODOS os conselhos, nunca os filtrados.** Filtro é recorte de
trabalho da lista; mudar a base de comparação junto faria a altura das colunas
dizer uma coisa diferente a cada letra digitada na busca.

**Busca e filtro são estado de TELA, e filtram no cliente.** Com a lista na casa
das dezenas, isso responde no mesmo quadro da tecla, e um endpoint de busca só
acrescentaria latência e uma segunda definição de "casa com" para manter em dia.
Se um dia forem milhares, vira parâmetro de consulta e o resto da tela não muda.
Os dois campos só aparecem com mais de um conselho: duas ferramentas acima de uma
lista de dois itens são mais trabalho que a lista. E **"nada encontrado" é estado
diferente de "nada cadastrado"** — confundir os dois faz a pessoa achar que apagou
tudo, e o da busca leva a saída junto, senão quem não percebeu o filtro ligado não
tem como desligá-lo.

**A seção se divide entre o que COMPÕE e o que RAMIFICA** (04/09/2026, depois de o
React Doctor apontar complexidade de fluxo e tamanho). `FormularioConselho`,
`TabelaConselhos` e `LinhaConselho` não são fatias arbitrárias de tela: cada um
some com ramificações — o formulário está atrás de um `aberto`, a tabela carrega
os três estados de "não há tabela" e a linha carrega os dois modos dela mais a
existência do botão de excluir. É o mesmo teste que o `DiscoAvatar` passou e que
uma quebra em `<Cabecalho />` e `<Corpo />` não passaria. Todos recebem o hook
inteiro, e é isso que torna a divisão vantajosa: com uma dúzia de
`value`/`onChange` como props, o fluxo de dados ficaria pior que o problema que a
divisão resolve — que é exatamente a razão pela qual o `CadastroForm` NÃO foi
quebrado.

Uma armadilha de CSS que apareceu aqui: **a regra genérica de célula
(`.tabela th, .tabela td`) tem classe MAIS elemento e ganha de uma classe
sozinha.** O `.numerico` não pegava, e o cabeçalho "Vinculados" ficava numa borda
com os números na outra. Alinhamento de coluna precisa do seletor com o mesmo
peso.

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

### Perfil: a pessoa é o assunto

O nome está em `--cp-step-4` e é a maior peça do cabeçalho. Numa tela de perfil
quem entra procura a pessoa antes de procurar o dado, e a hierarquia tem de dizer
isso antes da leitura começar.

O retrato usa a física da `Bezel` em versão circular: bandeja em poço, placa em
relevo. Um anel branco sozinho separava o disco do fundo mas o deixava chapado,
encostado na página em vez de apoiado nela.

O piso da grade de dados é 16rem, medido: valores menores abriam três colunas na
coluna de conteúdo e sobrava uma célula morta em toda linha.


### Perfil: rótulo à esquerda, conteúdo à direita (`SecaoPerfil`)

A página foi refeita em 03/09/2026 sobre o padrão de página de conta que os
produtos bons convergiram para usar, e a razão é de LEITURA, não de moda: a
coluna da esquerda vira um índice vertical que o olho percorre de cima a baixo
para achar o assunto, sem ler nenhum campo. Numa lista empilhada, achar "onde
troco meu telefone" exige varrer o conteúdo inteiro; aqui exige varrer três
títulos.

O ganho de sobra é geométrico. A versão anterior era uma coluna estreita centrada
numa página larga, com metade da tela vazia dos dois lados. O índice ocupa esse
espaço com informação em vez de com nada.

**A ação da seção mora no índice**, junto do assunto a que pertence, e não
flutuando no canto do conteúdo: proximidade é o que diz a que ela se aplica.

**O cabeçalho usa as MESMAS colunas do corpo** (17rem e o resto), e isso não é
coincidência: com elas iguais, o nome começa exatamente na vertical em que
começam "Nome", "Conselho" e "Trocar senha". A página inteira ganha uma única
linha de leitura, em vez de um cabeçalho que segue uma régua e um corpo que segue
outra. É o tipo de alinhamento que ninguém nota conscientemente e que separa uma
página composta de uma pilha de blocos.

**O ponto de virada é o mesmo nos dois** (`@container (min-width: 52rem)`). Se um
virasse antes do outro, haveria uma faixa de largura em que a página teria duas
réguas diferentes.

A pilha centralizada é o PADRÃO e o desktop é a exceção, não o contrário: abaixo
de 52rem o disco de um lado e o nome do outro viram duas manchas desencontradas.

**O cabeçalho da seção é ícone e título deitados, nos DOIS arranjos** (04/09/2026).
Ele já foi ícone empilhado acima do título, e já foi um bloco centralizado no
mobile; as duas versões caíram pelo mesmo motivo. Empilhado, o índice deixa de ser
índice e vira o cabeçalho da seção logo abaixo, e um cabeçalho centrado sobre
conteúdo alinhado à esquerda (campo, rótulo, valor) faz cada seção parecer torta.
Com o ícone ao lado, o cabeçalho começa na mesma margem do conteúdo.

**O subtítulo por seção foi removido.** Ele não sobreviveu ao próprio teste: o
título já diz do que a seção trata, e a linha extra existia para dar corpo à
coluna do índice, ou seja, para preencher espaço. Texto que existe para ocupar
espaço é texto que o leitor aprende a pular.

**Cada arranjo tem a sua marca de divisa, e só uma:**

- **No mobile, a LISTRA**: um traço vertical de 2px ao lado do nome, em degradê
  mais forte em cima. Com respiro generoso dos dois lados, o cabeçalho passa a
  flutuar entre dois blocos de conteúdo sem dizer a qual pertence; a listra
  resolve isso na altura em que o olho já está. O fio horizontal entre seções
  fica, porque separa conteúdo de conteúdo.
- **No desktop, o FIO DE LIGAÇÃO**: desce do centro do ícone e vai até o ícone da
  seção SEGUINTE, atravessando o respiro entre as duas. É ele que transforma uma
  pilha de blocos numa coluna, porque cada ícone vira uma parada e não uma peça
  solta ao lado de um texto. Lá o fio horizontal SAI: os dois juntos formariam uma
  cruz em cada divisa.

O fio nasce do `.indice`, que é item de grade e por isso é esticado até o fim da
seção sem precisar de altura declarada. Da última seção não sai fio, que apontaria
para uma parada inexistente.

**Ele para a 8px de cada círculo, e o ponto de medida é o `.indice`, não a
`.secao`** (04/09/2026). Ancorado na seção, as duas pontas eram calculadas contra
o `padding-block`, e o resultado é que o fio ATRAVESSAVA os discos: começava
dentro do ícone desta seção e terminava embaixo do ícone da próxima. Na primeira
seção errava por outro tanto ainda, porque `.secao:first-child` tem padding-top
próprio. Ancorado no `.indice`, o topo do elemento É o topo do ícone e nenhum
padding entra na conta: `top` é o ícone mais a folga, e `bottom` desconta a folga
dos dois respiros que separam este ícone do seguinte. É por isso que o respiro é a
variável `--secao-py` e não um número repetido: duas cópias divergem na primeira
vez que alguém o ajusta, e o fio volta a furar o ícone.

A folga não é estética: um fio que morre rente à borda de um disco parece
continuar por dentro dele, e é ela que separa "ligação entre paradas" de "risco
que atravessa".

Os dois traços são em degradê, e não em cor chapada, pela mesma razão: um fio de
opacidade única lê como borda esquecida; um que desvanece lê como marca
proposital.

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

## Autenticação: Supabase Auth

O ClinPlaY usa **Supabase Auth (GoTrue) como IdP único** — não implemente Keycloak.
Implementado na branch `feat/auth-supabase`.

**Arquitetura:**

```
React ──signUp/signIn──> Supabase Auth ──emite JWT ES256──┐
  │                                                        │
  │  Authorization: Bearer <access_token>                   │
  ▼                                                        │
Spring (OAuth2 Resource Server) ──valida via JWKS ─────────┘
  │
  └──JDBC──> Postgres do Supabase, schema `clinplay` (gerado pelo Hibernate)
```

O Supabase é **só o provedor de credencial**: guarda e-mail, senha e sessão, e emite o
token. **Nenhum objeto SQL nosso vive dentro dele** — sem trigger em `auth.users`, sem
*custom access token hook*. O Hibernate é o dono do schema (`ddl-auto=update`) e não
versionaria essas peças, que quebrariam calado na primeira coluna renomeada.

Três princípios inegociáveis:

1. **O frontend fala direto com o Supabase Auth.** O `supabase-js` cuida de login, refresh
   automático e persistência de sessão. O Spring **não** emite nem renova token — só valida.
   Adicionar um provider novo (Google, Apple, magic link, MFA) é mudança só de frontend.
2. **O perfil é criado por endpoint, não por trigger.** O cliente chama `POST /api/perfil`
   depois do signup. É o que faz web e um futuro app Flutter usarem o mesmo caminho.
3. **Papel e status vêm do banco a cada request**, nunca de um claim do token nem do
   `user_metadata` (que o próprio usuário edita). Custa uma consulta por PK e, em troca,
   aprovar ou bloquear uma conta vale no request seguinte.

### Papéis e status

`StatusConta`: `0 = INATIVO`, `1 = ATIVO`, `2 = BLOQUEADO`. `deletadoEm` é soft delete à
parte, independente do status.

**`INATIVO` tem DOIS significados, e quem os separa é `desabilitadoEm`**: conta que
nunca foi liberada (o campo é nulo) e conta que o próprio dono desativou (o campo tem
data). Nenhuma tela deve decidir por status sozinha — ver "Desabilitar a conta acontece
em DUAS etapas".

| Papel | Status ao nascer | Observação |
|---|---|---|
| `PACIENTE` | `ATIVO` | |
| `FISIOTERAPEUTA` | `ATIVO` | **não verificado** enquanto `cpf is null` — o CPF virá da validação via .GOV, nunca de formulário |
| `ADMINISTRADOR` | `BLOQUEADO` | o cadastro é só uma solicitação; a liberação é manual no banco |

Aceitar `ADMINISTRADOR` no provisionamento é seguro justamente porque ele nasce bloqueado.
Por isso o Konami Code em `useAdminUnlock.ts` revela um cadastro que existe de verdade.

Authorities montadas por `UsuarioJwtConverter` a partir do banco:

| Situação | Authority | O que alcança |
|---|---|---|
| Sem perfil | `ROLE_SEM_PERFIL` | só `POST /api/perfil` |
| `BLOQUEADO` / `INATIVO` | `ROLE_BLOQUEADO` / `ROLE_INATIVO` | `GET /api/me`; `ROLE_INATIVO` alcança também `POST /api/me/reativar` |
| `ATIVO` | `ROLE_<papel>` | conforme o papel |

`ROLE_BLOQUEADO` alcança `GET /api/me` de propósito: é o que permite ao app mostrar
"conta em análise" em vez de um 403 sem explicação. Pela mesma lógica `ROLE_INATIVO`
alcança a reativação: sem ela, a conta desabilitada leria o próprio estado e não teria
como sair dele.

### Backend (`services/backend`)

- Spring Boot 4.1 — os starters têm nomes novos:
  `spring-boot-starter-security-oauth2-resource-server`, não a grafia do Boot 3.
- `application.properties`: `ddl-auto=update`, `default_schema=clinplay`,
  `hbm2ddl.create_namespaces=true`, e `jwk-set-uri` **explícito** — o Supabase não publica
  documento OIDC discovery, então `issuer-uri` sozinho falha no startup.
- **`jws-algorithms=ES256` é obrigatório.** Recebendo apenas o `jwk-set-uri`, o
  `NimbusJwtDecoder` assume RS256; como o Supabase assina em ES256, todo token válido
  vira 401 com *"Another algorithm expected, or no matching key(s) found"* — e o sintoma
  aparece longe da causa, como `/api/me` quebrado e cadastro que não conclui.
- `hikari.maximum-pool-size=5`: o Session Pooler do Supabase concede 15 conexões no
  total, e duas instâncias do backend com o padrão (10) esgotam o pool.
- `spring.config.import=optional:file:../../docker/.env[.properties]` faz o `mvnw
  spring-boot:run` local ler o mesmo `.env` do Docker.
- Modelo em `modules/profiles/models`: herança JOINED com `Usuario` na raiz e
  `Paciente` / `Fisioterapeuta` / `Administrador` como filhas. O PK **é o `sub` do JWT** —
  nada de `@GeneratedValue`. `getPapel()` é sobrescrito em cada filha porque a coluna
  discriminadora só volta preenchida depois de reler a linha.
- `modules/councils`: `Conselho` é mantido pelo admin; `GET /api/conselhos` é público
  porque a tela de cadastro precisa dele antes de existir sessão.
- Endpoints: `POST /api/perfil` (idempotente), `GET /api/me`, `PUT /api/me`,
  `PUT /api/me/preferencias`, `POST /api/me/desabilitar`, `POST /api/me/reativar`.
  Desabilitar é `POST` e não `DELETE` porque a conta continua existindo e
  reativável (ver "Desabilitar a conta acontece em DUAS etapas"). **`reativar` é a
  única escrita que uma conta desabilitada alcança**, e por isso tem regra própria
  no `SecurityConfig` (`hasRole("INATIVO")`): o `anyRequest` recusa `ROLE_INATIVO`,
  e sem a linha o botão de reativar responde 403 e a conta fica presa fora do
  produto.
  **A identidade vem sempre do `sub` do JWT** — nunca de um `userId` no corpo.
- Erros saem como `{ codigo, mensagem, campos }` (`ApiExceptionHandler`); o cliente trata
  pelo `codigo`, não pelo texto.
- `ddl-auto=update` nunca remove nem altera coluna. Quando o modelo estabilizar, migrar
  para Flyway.

### Frontend (`services/frontend`)

Estrutura modular (`features/`, `components/ui`, `components/layout`, CSS Modules, um
`index.ts` por pasta). Auth vive em `features/auth/`; só o transversal vai para `lib/`.

- `lib/supabase.ts` — cliente com `autoRefreshToken` e `persistSession`.
- `lib/api.ts` — wrapper de `fetch` que injeta o `Bearer`. **Único ponto que fala com o Spring.**
- `features/auth/api.ts` — tudo que toca `supabase.auth` fica aqui.
- `features/auth/context.ts` / `AuthContext.tsx` / `useAuth.ts` — separados porque o lint
  de fast-refresh exige que um arquivo de componente não exporte outras coisas.
- `routes/ProtectedRoute.tsx` — funil: sessão → e-mail confirmado → perfil → conta
  desabilitada → conta liberada. A checagem de `desabilitadoEm` vem ANTES da de
  status, e a ordem é o ponto: os dois casos são `INATIVO`, e invertê-la manda quem
  se desativou para "conta em análise".

**Verificação de e-mail por código de 6 dígitos**, não por link: no painel, o template
"Confirm signup" usa `{{ .Token }}`. Link exigiria deep link (App Links / Universal Links)
no mobile; código funciona igual em web e app.

Como a confirmação de e-mail é obrigatória, o `signUp` não devolve sessão — os dados do
formulário viajam no `user_metadata` e o `AuthContext` provisiona o perfil sozinho na
primeira vez que encontra sessão sem perfil. Se faltar algo, a UI cai em
`/completar-perfil`.

### O e-mail é espelho do GoTrue, e espelho se reconcilia

**A parte do espelho já está feita** (04/09/2026). O e-mail é CREDENCIAL, e credencial
mora no GoTrue; `clinplay.usuarios.email` é um espelho, guardado porque é útil buscar por
e-mail sem consultar o schema `auth`. Espelho que ninguém atualiza mente, e este mentia
em dois casos que já existiam ANTES de haver tela de troca:

- alguém troca o endereço pelo painel do Supabase e o `GET /api/me` devolve o antigo para
  sempre;
- pior, o antigo continua OCUPANDO a coluna única daqui, e o dia em que alguém se
  cadastrar com ele o provisionamento falha com `duplicate key`. É a mesma família da
  armadilha do perfil órfão da seção seguinte.

`PerfilService.sincronizarEmail` reconcilia a partir do claim do token, na LEITURA e na
escrita. Reconciliar na leitura é o que torna isso auto-curável: não depende de a pessoa
abrir o perfil, não pede endpoint novo e não põe objeto SQL nosso dentro do schema `auth`.
Por isso `buscar` deixou de ser `readOnly`.

**A colisão é checada antes de escrever** (`existsByEmailIgnoreCaseAndIdNot`), e quando
existe a gravação é abandonada com aviso no log. Deixar a violação de unicidade chegar ao
flush marcaria a transação como rollback-only e transformaria o `GET /api/me` num 409: a
pessoa ficaria fora do aplicativo por causa de uma linha que nem é dela. **E-mail
desatualizado numa leitura é muito menos grave que porta trancada.**

**Regra que não se quebra: `email` nunca entra no corpo de `PUT /api/me`.** Quem manda no
endereço é o token. Um campo de e-mail no corpo permitiria trocar credencial por um
endpoint de perfil, e nenhuma validação no cliente conserta isso.

**O fluxo de troca em si ainda não existe, e o desenho dele mora em outro lugar:**
`.Codex/planos/troca-de-email.md`. Ele está separado de propósito — é plano, não
decisão tomada sobre código que existe, e misturar as duas coisas neste arquivo faria
alguém ler intenção como se fosse estado atual.

### Integridade com `auth.users` (não é opcional)

O Hibernate não gera FK entre schemas, então nada liga `clinplay.usuarios` a
`auth.users` por padrão. Sem esse vínculo, apagar uma conta pelo painel do Supabase
**deixa o perfil órfão** — e como `email` é único, o novo cadastro do mesmo e-mail falha
com `duplicate key`, enquanto `GET /api/me` responde 404 porque o `sub` mudou. O usuário
fica travado sem mensagem que ajude.

As FKs abaixo já foram aplicadas no banco e sobrevivem ao `ddl-auto=update`. Se o banco
for recriado do zero, rode de novo:

```sql
alter table clinplay.usuarios
  add constraint fk_usuarios_auth_users
  foreign key (id) references auth.users(id) on delete cascade;
```

As filhas do JOINED (`pacientes`, `fisioterapeutas`, `administradores`) também nascem sem
cascade, e sem ele o delete acima esbarra nelas. Recrie **mantendo o nome gerado pelo
Hibernate** — com outro nome, o `ddl-auto` recria a original no próximo boot e o bloqueio
volta:

```sql
-- descubra os nomes reais e recrie uma a uma
select c.conname, c.conrelid::regclass
from pg_constraint c
join pg_class t on t.oid = c.conrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'clinplay' and c.contype = 'f'
  and c.confrelid = 'clinplay.usuarios'::regclass;

alter table clinplay.pacientes drop constraint "<nome>";
alter table clinplay.pacientes add constraint "<nome>"
  foreign key (id) references clinplay.usuarios(id) on delete cascade;
```

Para achar órfãos que já existam, use alias na tabela alvo — sem ele o `id` do subquery
resolve para `auth.users` e a condição nunca é verdadeira:

```sql
delete from clinplay.usuarios t
where not exists (select 1 from auth.users a where a.id = t.id);
```

### O schema `clinplay` precisa negar por padrão (não é opcional)

A chave publicável vai para o navegador, dentro do pacote, e isso é normal: ela não é
segredo. O que a torna inofensiva é o servidor recusar o que ela pede. Hoje quem recusa é
uma **configuração**, não uma regra: a Data API do Supabase só publica os schemas listados
em *Settings → API → Exposed schemas*, e `clinplay` não está lá. As tabelas em si nascem
do Hibernate com **RLS desligada** e sem nenhuma policy, porque `ddl-auto=update` não
versiona esse tipo de objeto.

Somar `clinplay` àquela lista, um dia, por engano ou para depurar, abre `clinplay.usuarios`
inteira em `GET /rest/v1/usuarios` para qualquer um que leia a chave no bundle. O
consentimento de uma caixa marcada num painel não deveria ser a única barreira, então
negue no próprio banco. Rode uma vez, e de novo se o banco for recriado:

```sql
-- 1) nenhum papel do navegador enxerga o schema
revoke usage on schema clinplay from anon, authenticated;
revoke all on all tables in schema clinplay from anon, authenticated;
alter default privileges in schema clinplay revoke all on tables from anon, authenticated;

-- 2) RLS ligada e SEM policy = nega tudo, mesmo que alguém devolva o grant
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'clinplay' loop
    execute format('alter table clinplay.%I enable row level security', t.tablename);
    execute format('alter table clinplay.%I force row level security', t.tablename);
  end loop;
end $$;
```

O Spring não é afetado: ele conecta como `postgres`, que tem `BYPASSRLS`. E **tabela nova
criada pelo Hibernate nasce fora dessa proteção** — o bloco `do $$` acima é o jeito de
reaplicar; rode-o depois de cada mudança de modelo que crie tabela, até a migração para o
Flyway (onde isso vira migration).

O que fica de fora dessa regra, de propósito, é o **Storage**: o bucket `Avatares` é
público e escrito pelo próprio usuário autenticado, e quem o segura são as policies da
seção seguinte. `auth.users` também fica: ele é do GoTrue, e o cliente só o alcança pelos
endpoints de `/auth/v1`.

### Avatares (Supabase Storage)

O avatar é guardado no bucket **`Avatares`** (com A maiúsculo — o nome diferencia
maiúsculas e precisa bater exatamente com o `bucket_id` das policies e com
`BUCKET_AVATARES` em `lib/storage.ts`) e o que vai para `clinplay.usuarios.avatar` é
apenas a **URL pública** — nunca o binário. Limite de **15 MB**, validado no cliente
(`lib/storage.ts`) e no próprio bucket.

O upload só acontece **depois** que existe sessão: escrever no Storage exige usuário
autenticado, e com a confirmação de e-mail obrigatória não há sessão durante o cadastro.
Por isso o arquivo escolhido em `AvatarUpload` fica em `avatarPendente.ts` (memória) e o
`AuthContext` o envia assim que o perfil é criado. Recarregar a aba antes de confirmar o
e-mail descarta a escolha — de propósito: `File` não é serializável, e a foto pode ser
trocada depois pelo perfil.

Caminho no bucket: `{usuario_id}/avatar-{timestamp}.{ext}`. O prefixo com o id é o que
permite à política dizer "cada um escreve só na própria pasta".

**Passo a passo no painel** (uma vez por projeto):

1. *Storage → New bucket*: nome `Avatares`, marcar **Public bucket**, *File size limit*
   `15 MB`, *Allowed MIME types* `image/jpeg, image/png, image/webp` — sem GIF (ver
   "O avatar é RECORTADO"), e nunca
   `image/*`, que aceitaria SVG com script num bucket de leitura pública.
2. *Storage → Policies → avatares → New policy*, três políticas sobre `storage.objects`:

   ```sql
   -- leitura pública (o bucket público já serve os arquivos, isto cobre o listar)
   create policy "avatares_leitura_publica" on storage.objects
     for select using (bucket_id = 'Avatares');

   -- cada usuário escreve apenas dentro da própria pasta
   create policy "avatares_envio_do_dono" on storage.objects
     for insert to authenticated
     with check (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );

   create policy "avatares_atualizacao_do_dono" on storage.objects
     for update to authenticated
     using (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );

   create policy "avatares_remocao_do_dono" on storage.objects
     for delete to authenticated
     using (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );
   ```

Para apagar um objeto, use sempre a **Storage API** (`supabase.storage.remove`): o
Supabase bloqueia `delete` direto em `storage.objects` com um trigger.

Sem as políticas de escrita, o upload falha com *"new row violates row-level security
policy"* — e, por decisão de projeto, isso **não** quebra o cadastro: o perfil é criado
mesmo assim, só fica sem foto.

### Pendências manuais (no painel do Supabase)

- *URL Configuration*: Site URL `http://localhost:5173`; redirects `/auth/callback` e
  `/redefinir-senha`. Quando houver app, somar `clinplay://auth/callback`.
- *API Keys*: gerar **publishable key** (`sb_publishable_...`) — `anon`/`service_role` são
  legadas. É ela que vai em `VITE_SUPABASE_PUBLISHABLE_KEY`.
- *JWT Keys*: migrar para **signing keys assimétricas (ES256)**, que publicam o JWKS.
- *Email Templates → Confirm signup*: trocar `{{ .ConfirmationURL }}` por `{{ .Token }}`.
- *Email Templates → Change Email Address*: o mesmo, e ele BLOQUEIA a tela de troca de
  e-mail (ver "Troca de e-mail"). Enquanto mandar link, a tela não funciona.
- *Providers*: Email e Google. Clicar num provider não habilitado no painel devolve erro
  do GoTrue, então `ProvedorSocial` (em `features/auth/types.ts`) deve listar apenas os
  que estão realmente ligados.

**Habilitar o Google** (Google Cloud + Supabase):

1. *Google Cloud Console* → **APIs & Services → OAuth consent screen**: tipo **External**,
   nome do app, e-mail de suporte e de contato. Em *Test users*, some os e-mails que vão
   testar enquanto o app estiver em `Testing` — fora dessa lista o login é recusado.
2. **Credentials → Create credentials → OAuth client ID**, tipo **Web application**:
   - *Authorized JavaScript origins*: `http://localhost:5173`
   - *Authorized redirect URIs*: `https://<project-ref>.supabase.co/auth/v1/callback`
     (o callback é do **Supabase**, não do app — errar isso dá `redirect_uri_mismatch`)
3. *Supabase* → **Authentication → Providers → Google**: habilitar e colar *Client ID* e
   *Client Secret*.
4. *Supabase* → **Authentication → URL Configuration**: Site URL `http://localhost:5173` e
   `http://localhost:5173/auth/callback` em *Redirect URLs*. Sem isso o retorno é barrado
   mesmo com o Google aprovando.

Quem entra pelo Google não passa pelo formulário, então o `user_metadata` traz
`full_name`/`name`, `email` e `avatar_url`, mas nunca `tipo`, `telefone` ou `nascimento`.
O provisionamento automático devolve `null` e o `ProtectedRoute` leva a
`/completar-perfil` — que é justamente o caso de uso da tela. Ela pré-preenche o nome e
reaproveita a foto do Google, sem passar pelo nosso bucket.
- *Storage*: criar o bucket `avatares` com as políticas da seção acima.
- *Storage → Avatares → Allowed MIME types*: **tirar `image/gif`**, que ficou de fora
  do cliente em 09/09/2026 (ver "O avatar é RECORTADO"). Enquanto as duas listas
  estiverem desalinhadas nada quebra — o cliente é o mais restritivo dos dois —, mas
  o bucket segue aceitando por uma porta que a interface não abre mais.
- *SQL Editor*: rodar o bloco de **negação por padrão do schema `clinplay`** (revoke +
  RLS forçada). Enquanto ele não rodar, o que separa a chave publicável, que vai no
  bundle, da tabela de usuários é só a caixa *Exposed schemas* do painel.
  **CONFIRMADO PENDENTE em 05/09/2026**, medido no projeto `bokklkmvkttclmbzzsme`:
  `select relrowsecurity from pg_class where oid = 'clinplay.usuarios'::regclass`
  devolve `false`. É a pendência mais urgente desta lista, porque a única barreira
  hoje é uma caixa marcada num painel, e desmarcá-la por engano ou para depurar
  abre `clinplay.usuarios` inteira em `GET /rest/v1/usuarios`.
- **SMTP**: o servidor de e-mail embutido do Supabase só entrega para membros da
  organização e tem rate limit baixo — cadastrar qualquer outro endereço falha com
  `Error sending confirmation email`. Para o cadastro funcionar de verdade, configurar
  SMTP próprio em *Authentication → Emails → SMTP Settings*.
- Rotacionar a senha do Postgres, que esteve em texto plano em `docker/.env`.

### Preparado para o Flutter

Regra de negócio nenhuma no cliente: papel, status, verificação e aprovação vivem no
Spring. A API é stateless (`Bearer` em tudo, sem cookie), o contrato usa UUID, ISO-8601 e
enums como string, e o provisionamento é endpoint. `supabase_flutter` fala com o mesmo
IdP e produz o mesmo JWT — o backend não muda para o app existir.

### Administração de contas, cupons e estatísticas (05/10/2026)

As páginas `/admin/usuarios`, `/admin/cupons` e `/admin/estatisticas` são rotas
preguiçosas dentro do `AuthShell`, `ProtectedRoute` e `AdminLayout`. O layout
compartilha cabeçalho, navegação e guarda de papel. A autorização dos dados
continua no servidor, pelo prefixo `/api/admin/**`.

**Administrador pode criar ou promover outro administrador; depois, a conta é
somente para consulta no painel.** Criação e promoção concedem status `ATIVO`,
e promoção remove a desativação pessoal antes de tornar a conta imutável.
Autocadastro público de administrador continua bloqueado. Toda escrita em conta
existente passa por `gerenciavel`, que trava a linha e recusa alvo administrador,
inclusive recuperação de senha. A troca de papel atualiza o discriminador e a
tabela filha da herança `JOINED` na mesma transação; mudar só `role` corromperia
o carregamento da entidade. Dados profissionais verificados continuam protegidos
na edição do mesmo papel.

**Excluir usuário é exclusão lógica**, com bloqueio e `deletado_em`. A credencial
do Supabase Auth permanece: o provisionamento rejeita o identificador excluído,
em vez de recriar o perfil ao próximo login. Bloqueio administrativo também impede
reativação pelo próprio usuário. A listagem e as estatísticas omitem excluídos.
Busca e paginação de usuários e cupons ficam juntas no servidor; `%`, `_` e barra
invertida da busca são literais, nunca curingas fornecidos pelo cliente.

**Convite e recuperação exigem `SUPABASE_SECRET_KEY` somente no backend.**
`ADMIN_AUTH_REDIRECT_URL` aponta para `/redefinir-senha` e deve constar na lista
de redirects do Supabase; entrega externa depende da configuração de SMTP.
Sem a chave, o painel informa a indisponibilidade dessas ações. O frontend recebe
apenas suas variáveis explícitas no Compose, sem `env_file` contendo credenciais
do banco ou a chave privada. O convite deixa a pessoa definir a própria senha.
O envio externo e a gravação do perfil não formam uma transação distribuída:
metadata permite retomar provisionamento normal após falha de gravação, mas um
administrador nesse caminho permanece bloqueado e exige aprovação fora do painel.
Não afirmar atomicidade entre Supabase Auth e Postgres.

Cupons aceitam percentual ou valor fixo em reais, descrição, habilitação e,
opcionalmente, início/fim, limites total/por clínica e nomes de planos permitidos.
Validação cobre valores positivos, percentual máximo de 100 e datas ordenadas.
São regras cadastradas para uso futuro, sem resgate, checkout ou consumo fictício.
Não existe catálogo de planos nesta entrega. O `ProtegerCupons` executa depois
do Hibernate, revoga acesso de `anon`/`authenticated` e força RLS nas tabelas novas;
isso é alteração persistente de permissões e exige um usuário de banco capaz de
aplicá-la. A aplicação falha ao iniciar se não conseguir protegê-las.

Estatísticas usam dados reais de usuários: totais globais por situação e papel,
além de cadastros mensais pelo `auth.users.created_at`, no fuso de São Paulo.
O período filtra apenas os cadastros, não os totais globais. Padrão de doze meses,
limite de três anos e meses vazios explícitos. Clínicas, tratamentos e uso/receita
de cupons continuam identificados como funcionalidades futuras, sem números.

Edição e confirmação de exclusão ficam junto da linha escolhida; criação fica
acima da lista. No mobile, linhas viram grade e os detalhes das colunas ocultas
aparecem junto do nome. A área do `BarChart` tem `position: relative`: sem isso,
texto `sr-only` absoluto escapava do contêiner de rolagem e alargava a página.
Filtros usam largura mínima de 19rem para comportar o maior rótulo. Consultas
abortam no desmonte e identificam resultados por caminho **e versão**; reabrir um
cadastro não mostra dados de uma leitura anterior enquanto atualiza.

**Verificação desta entrega:** lint e build passaram; entrada JS permaneceu em
82,25 kB gzip nas últimas correções. Revisão visual das três páginas em 1280px e
390px, com capturas e dados sintéticos em `.impeccable/review/`. O último verdict
do revisor resolveu o filtro truncado, sem ampliar o escopo da revisão.

React Doctor final: 23 achados (18 erros do compilador e cinco avisos), com 22
preexistentes nesta árvore e um novo `try/finally` em `useAdminAcao`. Ele permanece
pelo contrato de desligar o envio em todo caminho de saída, contido no hook como
decidido acima; não houve supressões. Os achados novos de complexidade foram
resolvidos separando estado de usuários em `useUsuariosAdmin` e ramificações
coesas em `PainelUsuario`, `CamposProfissionais` e `ConfirmacaoPapel`. A linha de
base de setembro acima é histórica, não o total atual da ferramenta.

Backend: 31 testes passaram em Postgres 18.6 descartável local, incluindo sete
casos de integração administrativa e as suítes de conta/perfil existentes.
`AdministracaoIT` termina em `IT`, requer banco com schemas `auth`/`clinplay`,
credenciais de teste em `auth.users` e roles `anon`/`authenticated`; não roda no
`mvn test` comum. Convites são mockados e as alterações de negócio sofrem rollback;
usuários, cupons e conselhos ficaram vazios após a suíte. Para reproduzir, configure
`DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` e `SUPABASE_URL` de um
ambiente descartável e execute `mvn '-Dtest=*Test,*Tests,AdministracaoIT' test` em
`services/backend`. A inicialização aplica DDL e proteção RLS persistentemente,
mesmo que os métodos de teste façam rollback. Não apontar essa suíte para um banco
compartilhado sem autorização. Avisos anteriores de DDL das preferências
(`columnDefinition` com `not null default` em alteração de tipo) continuam fora
do escopo; não invalidaram os testes.
