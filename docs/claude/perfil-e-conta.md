# Perfil, conta e preferências

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### Perfil do usuário (`features/profile`)

Rota `/perfil`, dentro do `ProtectedRoute` e, desde 22/10/2026, dentro da casca
do app (`AppLayout`): o cabeçalho com a marca e o retrato no topo e, para o
paciente, a barra de baixo. É a tela do **próprio** usuário: ela lê o perfil da
sessão e não aceita id na rota. Perfil público de terceiro, quando existir, nasce
como outra rota, com outro endpoint e outro recorte de dados, porque telefone e
nascimento não podem sair para quem não é o dono. O acesso é pelo "Meu perfil" do
menu do retrato e, no paciente, pela aba Perfil.

### O perfil no design do site (22/10/2026, pedido do Lucas, para todos os papéis)

A página era branca de ponta a ponta, com uma capa verde de malha de pontos, a
marca d'água do papel em letra grande, um botão de voltar fixo que encolhia ao
rolar e as seções num índice à esquerda ligado por um fio. O Lucas pediu o perfil
"mais de acordo com o design do site", e ele passou a usar o vocabulário das
outras telas:

- **Fundo médio do app e uma coluna estreita** (`--cp-container-narrow`), para
  todo papel.
- **No topo, a `FaixaVerde`** (a faixa da landing, a mesma das telas do paciente):
  o retrato à esquerda, o nome em branco (`--cp-step-4`), o tipo de conta numa
  linha de texto claro e, no fim da linha, "Editar perfil" no véu branco
  (`onColor`), a peça do sistema para botão sobre cor. É um flex que quebra: no
  celular o botão desce para a linha de baixo sozinho, sem ponto de virada.
- **Cada seção é um cartão branco** (`SecaoPerfil`): o ícone num disco em verde
  de etiqueta, o título em Nunito 800 (`--cp-step-2`) e a ação à direita, na mesma
  linha. O primeiro cartão sobe sobre a onda da faixa. O conteúdo das seções foi
  desenhado para fundo branco (botão `secondary`, fio claro entre linhas) e
  continuou valendo: só a caixa em volta mudou.
- **A zona de risco é o próprio cartão com a moldura vermelha**
  (`SecaoPerfil tom="perigo"`), e não mais uma caixa dentro da seção.

O que saiu, e por quê: o botão de voltar (a casca já leva para fora, pela marca e,
no paciente, pela barra), a malha de pontos e a marca d'água (o papel virou uma
linha de texto, que é dado), e o retrato cruzando a borda da capa (a faixa já tem
o cartão cruzando a onda; dois cruzamentos competiam).

**Em edição**, o nome vira um campo branco no mesmo tamanho e lugar do título, com
o anel de foco claro (`--cp-ring-focus-dark`) sobre o verde; o aviso de tamanho da
foto fica em texto claro e o erro dela numa pílula `--cp-danger-bg`, porque o
vermelho de texto não lê sobre a faixa. A câmera do retrato tem um anel branco que
a separa do verde.

**O retrato mantém a física da `Bezel`** em versão circular (bandeja em poço,
placa em relevo, anel branco), e não reaproveita o `DiscoAvatar` do cadastro, cujos
tamanhos são fixos e cuja moldura tracejada é a de um campo vazio. O que ele
reaproveita é o `useAvatarPreview` (`hooks/`): a regra de posse da URL de objeto
não pode existir em duas cópias. O disco **não** tem `overflow: hidden`: o selo da
câmera é filho dele e ficaria cortado; quem precisa do recorte é a foto, com o
próprio raio.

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
conta como ela está"), e por isso dividem o único cartão vermelho da tela, no fim
da página. O formulário da troca de senha abre em janela (desde 19/10/2026, quando o
Lucas pediu pop-up para tudo o que abre formulário): ninguém abre o perfil para
trocar senha, e um campo de senha sempre aberto convida ao engano.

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

**O responsável por uma clínica não desabilita** (CLI-A11, 18/11/2026): o serviço
pergunta aos `VetoDeDesabilitacao` de outros módulos antes de escrever, e a área
clínica responde 409 `RESPONSAVEL_POR_CLINICA` enquanto a pessoa for dona de alguma
clínica. A zona de risco mostra a frase do servidor só para esse código (ela diz qual
clínica e o que fazer); os outros erros seguem com a frase genérica. Ver "Passagem de
posse (RF35)" em `clinica-exercicios-tratamentos.md`.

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

### Perfil: a pessoa é o assunto

O nome está em `--cp-step-4` e é o maior texto da página. Numa tela de perfil quem
entra procura a pessoa antes de procurar o dado, e a hierarquia tem de dizer isso
antes da leitura começar.

O piso da grade de dados é 16rem, medido: valores menores abriam três colunas e
sobrava uma célula morta em toda linha.

O índice à esquerda com o fio de ligação entre as seções (03 e 04/09/2026) saiu em
22/10/2026, com o resto do desenho antigo: o perfil agora é uma coluna de cartões,
como o resto do site, e a ação de cada seção mora na linha do título dela.

### Aparelhos conectados (19/10/2026)

Seção entre Preferências e Zona de risco (`components/Dispositivos`, `hooks/useDispositivos`,
funções puras em `dispositivos.ts` com teste). É conferência de uso, como as preferências,
mas a ação dela tira acesso, como as da zona: por isso a posição.

- Uma linha por aparelho: ícone do tipo num poço, "Chrome no Windows" (nomes de listas
  fechadas do servidor, nunca o User-Agent cru), último acesso relativo e IP com algarismos
  tabulares. O aparelho atual vem primeiro, com o selo flat "Este aparelho" e sem botão:
  sair dele é o "Sair da conta" da zona de risco.
- **Encerrar confirma na própria linha**: a `Pilula` de perigo vira Cancelar (`link`) e
  Encerrar (`perigo`), no mesmo lugar. Um diálogo cobriria o nome e o último acesso que a
  pessoa precisa reler para ter certeza de que aquele não é o dela.
- **"Encerrar todos os outros" usa diálogo**, porque age na lista inteira e a consequência
  precisa de uma frase.
- Nenhuma tecla 3D: nada aqui é a ação principal da página.
- Coluna estreita (`@container` abaixo de 26rem): a ação desce para baixo do texto.
- Na demo, três aparelhos fictícios com IPs de faixas de documentação (RFC 5737).
