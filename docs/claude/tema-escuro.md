# Tema escuro

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### DESLIGADO por ora (17/10/2026)

O tema escuro está desligado: o produto pinta sempre o claro, seja qual for a
escolha guardada ou o modo do sistema. O interruptor é `TEMA_ESCURO_LIGADO` em
`lib/tema.ts`, espelhado por `var ligado` no script inline do `index.html` (a
mesma duplicação descrita abaixo). Com ele em `false`, a escolha de tema some de
`/perfil`, mas continua sendo lida e salva no servidor, e o bloco
`[data-tema='escuro']` do `theme.css` fica intacto. Religar é trocar os dois para
`true`; nada mais precisa voltar.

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

### Os campos de cor da landing no escuro (17/10/2026)

O escuro herdava os campos do claro, e a landing virava três manchas: o palco
verde aceso (`--cp-grad-banner`), o dourado ofuscante da vitrine do paciente
(`--cp-grad-accent`) e a trilha navy (`--cp-grad-moss`) sumindo num fundo também
navy. Os três ganharam valor próprio no bloco `[data-tema='escuro']`: o verde
desce para 900→700, o dourado perde o tom claro de cima (navy sobre ele segue
acima de 7:1) e a trilha fica MAIS FUNDA que o fundo, puxada para o
verde-petróleo, para voltar a ler como faixa. A regra geral: **campo de cor no
escuro desce um degrau, e campo navy desce abaixo do fundo**, nunca fica igual a
ele.

A lava da landing no escuro (`verdeEscuro`) perdeu o acento dourado: verde-600
com dourado-600 misturava em verde-oliva, que lia como lama sobre o navy. Agora
são só verdes 700/800/900, mais fundos e com mais contraste com o título.

