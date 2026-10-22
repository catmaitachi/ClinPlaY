# Administração, cabeçalho logado, ordem, paginação e cache

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### Home do administrador (`features/admin`)

**21/10/2026, segunda rodada (pedido do Lucas):** as Estatísticas entraram na Visão geral
(`/admin/estatisticas` leva a `/admin`), com os acompanhamentos ativos do sistema em
destaque (só o número) e as clínicas contadas; nasceram as abas **Clínicas**
(`/admin/clinicas`: lista com busca e situação, janela com cadastro, contagens, assinatura
e desativar/reativar, ADM-Q3) e **Receita** (`/admin/receita`: a receita das assinaturas
por mês, com o `SeletorDeMes`; o Lucas aprovou trazer a receita, que a spec deixava fora do
MVP). No celular a aba "Visão geral" se chama "Geral" (`curto`). A demo responde tudo
(`lib/demo/admin.ts`, planos e cobranças de exemplo).

**O backend responde o mesmo contrato** (`modules/admin`, testado em `ClinicasAdminIT`):

- `GET /api/admin/clinicas?busca=&situacao=&pagina=&porPagina=` (`ClinicasAdminService`):
  cadastro, responsável (o vínculo de dono ativo, por `lateral ... limit 1` para a linha
  nunca repetir) e as quatro contagens por subconsulta; a busca acha por nome, @tag,
  cidade, CNPJ ou responsável. Sem nome de paciente nem dado de saúde (ADM-Q2).
  `criadaEm`, `desativadaEm` e `assinatura` vão nulos, porque o servidor ainda não guarda
  a data nem tem desativação ou assinaturas, e `gestaoDisponivel: false` faz a janela
  esconder Desativar e Reativar e dizer por quê. `situacao=DESATIVADA` devolve zero.
- As estatísticas ganharam `clinicas` (total, ativas, desativadas, profissionais e
  pacientes com vínculo ativo) e `acompanhamentosAtivos` (situação `ATIVO`, a mesma de
  `Acompanhamento.isAtivo`). `desativadas` é zero de verdade, e não dado ausente.
- `GET /api/admin/receita` responde só `{ "disponivel": false }` até existir o módulo de
  assinaturas (plano 04); a tela troca o bento por uma célula que diz isso.

Falta: desativar e reativar no servidor (migração `desativada_em`, bloqueio de acesso da
equipe E do paciente, que hoje lê os acompanhamentos sem passar pelo `AcessoClinica`, e
sair da busca), e a receita de verdade, que depende das assinaturas.

**JDK:** o Lombok do projeto não compila no JDK 27 da máquina; use o 21
(`JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home`), o mesmo da
imagem `eclipse-temurin:21-jdk`.

**Desde 21/10/2026 o administrador tem o desenho do painel do profissional** (pedido
do Lucas: "condizente com o design system, igual à tela do profissional"). O que
mudou, e vale sobre o resto desta seção onde divergir:

- **A casca É a do painel.** O `AdminLayout` importa os estilos de `PainelProfissional`,
  `CabecaDoPainel`, `MenuDaClinica` e `AbasDoCelular`, em vez de copiá-los: o cabeçalho
  com a marca e o retrato, o menu lateral com ícone e palavra (que recolhe, com a mesma
  chave `clinplay:menu-recolhido`), o conteúdo no meio e, abaixo de 60rem, as cinco áreas
  em abas embaixo, sem "Mais". Sem trilho ao vivo (`data-trilho-recolhido` fixo), que é
  do trabalho clínico. Mudou a casca do painel, muda a do admin junto. O `CabecalhoApp`
  e a barra de abas no topo saíram daqui.
- **Cinco áreas no menu** (`NAVEGACAO_ADMIN`, com ícone): Visão geral, Usuários,
  **Conselhos** (saiu da home para `/admin/conselhos`, como cada seção do painel tem a
  sua), Cupons e Estatísticas. Os cartões de áreas (`AreasAdmin`) e a seção de conselhos
  da home saíram: quem navega é o menu.
- **Toda página começa pela `BarraDaAba`**: o título e o console. Em Usuários, a busca
  e os filtros de papel e situação (`GrupoDeFiltro`) vão ao servidor; a busca espera uma
  pausa de 300ms na digitação (`useBuscaAdiada`) em vez do botão "Buscar". As ações do
  console são `Pilula` ("Nova conta", "Novo cupom", "Novo conselho").
- **As listas são as do painel** (`clinicas/pages/secoes.module.css`): avatar, nome com o
  dado de baixo, colunas alinhadas pelo cabeçalho padrão e a etiqueta à direita, com o
  realce que desliza. A linha de Usuários e de Cupons é um BOTÃO que abre a janela do
  cadastro (`pages/listas.module.css` tira a cara de botão). Excluir um cupom passou para
  dentro da janela dele, com confirmação no lugar; no conselho, a confirmação continua
  na linha. As ações da conta, na janela, são pílulas com ícone.
- **Visão geral e Estatísticas são bento** (`Bento`, `Celula`, `NumeroGrande`, `Numeros`,
  `Reserva`): as contas com acesso em destaque, a matriz das contas por papel (levando a
  Usuários), conselhos, cupons, clínicas ("Em breve", dito e não zerado) e os cadastros
  por mês em `LineChart`. Em Estatísticas, o período fica na célula dos cadastros, com o
  `DateField` (o `type="date"` saiu daqui e dos formulários de conta e de cupom).
- **O carregamento tem a forma do que vem**: listas com o `EsqueletoDeLista` (as linhas
  da lista no poço, pulsando de leve), células com a `Reserva` no tamanho do conteúdo e a
  janela da conta com o formulário em esqueleto. Nada de "Carregando…" em texto.
- **A demo responde a administração** (`lib/demo/admin.ts`, ver `demo.md`): é como a
  tela se vê e se confere sem login.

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

Rota `/admin`, dentro do `AuthShell` e do `ProtectedRoute`. Ela é a HOME de quem
administra: o `DashboardPage` desvia o administrador para cá, porque quem
administra não usa a área de tratamento. O `AdminLayout` compartilhado mantém o
`CabecalhoApp`, a marca, a navegação e a introdução das quatro páginas; o conteúdo
de cada uma entra pelo `Outlet`.

**O desvio mora no dashboard, não no login**, e essa é a única posição possível: o
`LoginForm` vive FORA do `AuthProvider` para poder ser montado na landing, então
ele não conhece o papel de quem acabou de entrar. Ensiná-lo a decidir destino por
papel obrigaria a puxar o perfil antes de navegar, e devolveria o SDK do Supabase
para o caminho crítico do cartão.

**A guarda de papel mora no `AdminLayout` compartilhado, e é conveniência.** O
`ProtectedRoute` garante sessão, e-mail confirmado, perfil provisionado e conta
liberada; o layout compara o papel antes de montar as consultas das páginas. O
administrador vindo do AUTOCADASTRO nasce bloqueado e exige liberação manual.
Conta criada por convite administrativo ou promovida pelo painel recebe acesso
ativo; depois disso fica somente para consulta no painel. Quem protege os DADOS
é o `SecurityConfig`: `/api/admin/**` inteiro exige `ROLE_ADMINISTRADOR`, num
casador só. O servidor também recusa alterações, status, recuperação e exclusão
de administradores já existentes.

**O prefixo é a regra de acesso.** Endpoint de administração novo entra sob
`/api/admin/` e herda a exigência. Espalhá-la por método faria o próximo que
alguém acrescentasse nascer aberto para qualquer conta ativa, e ninguém notaria
até alguém tentar.

**As cinco áreas** (conselhos, cupons, usuários, clínicas e estatísticas) ficam em
`constants.ts`. Conselhos permanece na home, com contagem real e âncora; usuários,
cupons e estatísticas têm páginas próprias e links com "Acessar" quando o cartão
não apresenta contagem. Clínicas continua **visível e inerte**, com "Em breve".
Nada de zero inventado: numa tela de administração, zero parece dado. Hover não
mente aqui também: apenas os cartões com destino reagem ao ponteiro.

### Extensão administrativa conferida em 05/10/2026

`/admin/usuarios`, `/admin/cupons` e `/admin/estatisticas` são rotas `lazy` dentro
do mesmo `AdminLayout`, `AuthShell` e `ProtectedRoute`. A extensão reutiliza os
tokens, os campos, os botões, a paginação e o gráfico existentes, sem trocar a
identidade visual. O corpo usa Nunito e os títulos herdam Space Grotesk do sistema
vigente. `admin.module.css` concentra os padrões comuns, compostos pelos módulos
das páginas e componentes; os formulários usam grade `auto-fit`, e as tabelas
reúnem papel/situação ou desconto/validade na primeira célula quando o contêiner
encolhe. O filtro de situação reserva largura para "Desativada pelo usuário".

**Usuários:** busca por nome/e-mail, filtros por papel e situação e paginação no
servidor. O cadastro consultado abre junto da linha; conta nova abre um painel
antes da lista. O painel cria por convite, edita dados e papel, ativa/desativa,
bloqueia/desbloqueia, solicita recuperação e confirma exclusão lógica. Criar ou
promover administrador é permitido e concede acesso ativo; consultar uma conta
que já é administradora desabilita os campos e remove as ações de gestão. A troca
de papel pede confirmação, e registro/conselho verificados permanecem protegidos.
Criação e recuperação dependem das credenciais administrativas configuradas;
quando faltam, a tela informa a indisponibilidade e desabilita essas ações.

**Cupons:** CRUD com busca e paginação no servidor, desconto percentual ou em
reais, habilitação, datas, limites total/por clínica e planos opcionais. Campos
vazios de data e limite significam ausência de restrição. Os planos são nomes
separados por vírgula até existir catálogo. Estas regras ficam registradas para
contratação futura; esta entrega não aplica desconto em checkout nem conta usos.

**Estatísticas:** os totais e gráficos vêm da API de usuários, incluem
administradores e excluem contas logicamente excluídas. Há totais por situação,
distribuição por papel e cadastros mensais; o período altera apenas o gráfico de
cadastros, com últimos 12 meses como padrão. Clínicas, tratamentos, cupons e
receita continuam placeholders explícitos, sem métricas inventadas.

As capturas em `.impeccable/review/` usam dados sintéticos de revisão, inclusive
os números nos gráficos. Elas não documentam métricas de produção. A conferência
visual abrange desktop e mobile nas três páginas, com captura adicional do filtro
de situação longo. O handoff do documenter está em
`.impeccable/review/documentation.md`; o sistema vigente foi preservado.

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

**Criar e editar abrem em janela (19/10/2026).** O Lucas pediu que tudo o que abre
formulário seja pop-up: conselhos, cupons e o cadastro de usuário abrem em
`Dialogo`, e a edição em linha descrita abaixo (com o `<form>` filiado pelo atributo
`form`) saiu. O texto fica como registro da armadilha do HTML, que vale para qualquer
tabela com campo.

**(Até 19/10/2026) Criar num painel, EDITAR NA LINHA.** Os dois já dividiram o mesmo painel acima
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
