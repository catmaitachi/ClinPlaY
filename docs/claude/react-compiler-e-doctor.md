# React Compiler e React Doctor

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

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
