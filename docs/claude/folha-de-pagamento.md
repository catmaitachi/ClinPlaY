# Gestão da clínica e folha de pagamento

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão. Cobre a
o item Pagamentos do painel da clínica (`/clinicas/:id/pagamentos`) e a folha de pagamento:
contratos, folhas, contracheques, os lançamentos do RF24 (benefícios e adicionais) e do RF25
(descontos), o cálculo do salário do RF26 (descontos legais e líquido final), as rescisões do
RF27, o fechamento do mês do RF28 e o contracheque em PDF do RF29. Os números de RF são os da
lista de
requisitos atual, `Artefatos/Requistos.pdf` no repositório da PUC, e não os do
`docs/Documento de Visao.md`, que ficou para trás.

### A folha entrou na spec em 19/10/2026, isolada

A decisão V1 (folha fora) foi revista pelo Lucas ao integrar a `integra/geral`: a folha
fica, atrás da permissão Folha do cargo e fora do núcleo do produto. O módulo da spec é
`spec/modulos/folha.md`; este arquivo guarda as decisões de implementação. O pacote é
`modules/folha` (era `payroll`), e as tabelas nascem da migration `V3`.

**O RF26, o RF28 e o RF29 entraram em 20/10/2026**, vindos da branch `financeiroGerente` da
Laura (merge, com a autoria dela no histórico): o backend dela inteiro, as funções puras do
front (`calculo.ts`, `lancamento.ts`, o `descreverCalculo` novo) e o `DateField`. O front de
teste dela (a página do gerente, o mapa e os cartões) não entrou; as telas foram refeitas no
painel (ver "Telas no painel"). As colunas novas vêm da migration `V4`.

### Telas no painel (19/10/2026)

**Atualização (21/10/2026): o item passou a se chamar "Financeiro" (ícone `account_balance`); "Pagamentos" agora é o recebimento pelo Mercado Pago (`pagamentos.md`).**

**Na tela, a seção se chama "Pagamentos"** (pedido do Lucas, 20/10/2026): o item do menu,
o título, a permissão no editor de cargos e a URL (`/clinicas/:id/pagamentos`). O código, a
API (`painel.folha`, `/folhas`, `FOLHA`) e este documento continuam dizendo folha, que é o
nome do domínio. Nas frases da tela, "a folha do mês" virou "o mês" ("Abrir o mês", "Este
mês foi fechado").

O front de teste da branch (página "Gestão" com o mapa de áreas, cartões de contracheque)
saiu. A folha é um item do menu do painel, "Pagamentos" (ícone `payments`), que aparece quando
o painel traz a seção `folha` (permissão Folha ou responsável); a rota sem permissão manda
para Acompanhamentos. Sem mapa de áreas e sem "Em breve": o que não existe não aparece.

- **`/clinicas/:id/pagamentos`**: a página Pagamentos. O painel de controle é o da
  `BarraDaAba` (ver `painel-profissional.md`). Na linha do título, a situação
  ("Aberto"/"Fechado", no masculino: é o mês) como `etiqueta` ao lado do nome (20/10/2026: o que não é comando
  saiu do console). No console, à esquerda, "Incluir contratos novos" (abre de novo, que
  completa) e "Fechar o mês" (RF28), que no console apertado ficam só no ícone, com a
  dica; na ponta direita, o mês no `SeletorDeMes`, o mesmo da Agenda (setas, na URL,
  `?mes=`, até o mês que vem, e "Hoje", que volta à competência atual). Mês sem folha é um poço com a tecla 3D "Abrir o mês"; aberto,
  uma linha por contracheque (proventos, descontos e líquido em colunas, algarismos
  tabulares), a linha do total e, embaixo dela, quieto, o "FGTS a depositar pela clínica".
  - **Os totais vêm do servidor** (`folha.totais`, 20/10/2026): a linha do total deixou de
    somar no cliente. Era a última conta de dinheiro da tela.
  - **A coluna é "Proventos", e não "Benefícios"**: o `totalProventos` do servidor sempre
    incluiu o salário. A demo antiga o deixava de fora (e somava o salário no líquido à
    parte), e por isso o rótulo parecia certo nela e mentiria com o servidor. A porta nova
    da demo segue o servidor, e o rótulo também. No contracheque, a ficha diz "Proventos,
    com o salário".
  - **A linha do total não tem realce** (20/10/2026): ela não leva a lugar nenhum. O realce
    deslizante segue só `a.registro`; o total mantém o recuo das linhas para o fio ter a
    mesma largura.
  - **"Fechar o mês"** só aparece com o mês aberto e alguém nele, e abre um `Dialogo` que
    diz o que trava (os lançamentos, o salário e o cargo gravados como estão) e que não há
    como reabrir; no rodapé, "Cancelar" e a tecla 3D. A confirmação guarda o mês em que foi
    pedida: trocar de mês pelas setas a descarta. Fechado, some toda ação de escrita, e o
    aviso diz que o PDF de cada contracheque é o comprovante.
- **`/clinicas/:id/pagamentos/:folhaId/contracheques/:id`**: o contracheque, no molde dos
  detalhes do painel. Resumo na ficha lateral (líquido em destaque e o FGTS do mês, que é
  da clínica); no corpo, os blocos "Benefícios e adicionais", "Descontos" e "Descontos
  legais". Cada lançamento mostra a conta (`descreverCalculo`) e o total; tocar na linha
  abre a edição em janela, e "Lançar" (no fim do bloco) também. Uma janela por vez. Erro
  de valor (teto, líquido negativo) aparece embaixo do campo. Remover troca o rodapé da
  janela por "Remover este lançamento?", sem a tecla 3D ao lado do vermelho.
  - **O cálculo do salário (RF26) mora aqui, e não numa página à parte** (decisão do
    Lucas, 20/10/2026; a Laura tinha a `CalculoPage`). O bloco "Descontos legais" é só de
    leitura, na mesma linha dos lançamentos (`LinhaDeValor`): INSS, imposto de renda, os do
    13º e a coparticipação do vale-transporte, cada um com o `resumo` de `linhasLegais`.
    "Ver a conta" abre a `MemoriaDaConta` num `Dialogo`, na ordem do holerite: proventos
    (com `efeitoNaBase`), os legais com a conta inteira, os outros descontos, os totais num
    poço e a nota do FGTS com as tabelas usadas.
  - **O PDF (RF29) fica na cabeça**, uma `Pilula` com `picture_as_pdf` que diz o que sai
    antes do clique: "Prévia em PDF" com o mês aberto, "Baixar PDF" com ele fechado. O
    arquivo vem por `apiArquivo` e sai por `salvarArquivo`, com o nome de
    `nomeDoContracheque`.
  - **O formulário pede o que a categoria é** (a `forma`, lógica da Laura em
    `lancamento.ts`): a falta pede dias, o atraso minutos, a hora extra as horas e o
    adicional (50% vira 150% no pedido), o vale o valor por dia e os dias. Tudo em
    `CampoNumerico`, com a unidade dentro do campo, e a `dica` da categoria embaixo. O erro
    de digitação diz o campo e aparece embaixo dele (`lerCampos` devolve `campo`). A
    descrição só aparece em "outro", onde é obrigatória, ou num lançamento antigo que já a
    tem.
- **`/clinicas/:id/contratos`**: a aba Contratos, item próprio do menu logo depois de
  Pagamentos (pedido do Lucas, 20/10/2026), com a mesma permissão (Folha). O endereço de
  antes, `pagamentos/contratos`, leva até ela. No console, a busca por nome ou cargo e
  "Cadastrar" (`CadastrarContrato`, desde 20/10/2026, pedido do Lucas: antes era um botão
  em cada linha sem contrato), que abre em janela a escolha da pessoa entre as da equipe
  sem contrato e, embaixo, o formulário. Uma linha por profissional, com Pessoa, Salário
  base, Admissão e Situação (Vigente, Desligado, Sem contrato); a linha inteira leva à
  página do contrato.
- **`/clinicas/:id/contratos/:vinculoId`** (`ContratoPage`, 20/10/2026): uma página por
  contrato, no molde dos detalhes do painel (`MoldeDoDetalhe`). Na cabeça, a foto, o
  nome, o cargo e a situação, e as ações: "Editar" (o formulário em janela; excluir
  confirma no rodapé da própria janela, com a consequência escrita) e "Rescisão", ou só
  "Ver rescisão" para quem já saiu. No corpo, em bento desde 21/10/2026 (ver
  "Toda tela de detalhe é bento" em `painel-profissional.md`): o salário em destaque,
  o tempo de casa, a ficha do contrato e o desligamento (o resumo da rescisão
  registrada, ou o que ela calcula). O contracheque e a rescisão também são bento. Sem
  contrato (21/10/2026, pedido do Lucas), a página não manda mais para a aba: uma
  célula diz que a pessoa ainda não tem contrato, por que importa (sem contrato
  vigente, ela não entra na folha do mês), mostra em etiquetas o que o contrato
  guarda (cargo, salário base, admissão) e cadastra ali mesmo, com a tecla 3D, na
  mesma janela do `FormularioDeContrato`. Desligado continua mostrando o contrato
  antigo e o resumo da rescisão. Sem
  contrato, a página diz isso e aponta o "Cadastrar" da aba. Não há rota de API por
  contrato: a página relê a lista e acha pelo vínculo.
- **`/clinicas/:id/contratos/:vinculoId/rescisao`** (antes `pagamentos/rescisoes/…` e
  `contratos/rescisoes/…`, que redirecionam; o "voltar" leva ao contrato): desligamento à esquerda (data no
  `DateField`, motivo, aviso indenizado só nos motivos com aviso e, nos com multa, o saldo
  do FGTS num `Segmentado`: "Calcular pelo contrato", o padrão, ou "Informar o do
  extrato", que abre o campo) e o recibo em poço à direita. O recibo diz de onde veio a
  base da multa ("sobre R$ 8.492,00 estimados pelo contrato", "do extrato") e, estimada,
  que ela fica abaixo do extrato pelos juros. A recusa de desligar num mês já fechado
  aparece embaixo da data. Uma ação por vez: "Calcular" (neumórfico) e, com a conta na tela, "Registrar
  rescisão" (tecla 3D); mexer num campo apaga a conta. Registrada: a conta, "Recalcular" e
  "Desfazer rescisão" com diálogo que avisa do contracheque que não volta sozinho.

Peças novas do design system nascidas aqui: `CampoNumerico` (número em português com a
unidade dentro do campo, erro embaixo), `Valor` (dinheiro com centavos em tom de apoio e
sinal escrito) e, da Laura, o `DateField` (dd/mm/aaaa em qualquer navegador), que ganhou o
`erro` embaixo do campo, como o `CampoNumerico`. Admissão e desligamento usam ele. Ícone
novo: `picture_as_pdf`. A lógica pura fica em `features/folha` (`formato.ts`, `constants.ts`,
`api.ts`, `mensagens.ts`); `lib/numero.ts` lê e formata número digitado.

**Na demo**, a Clínica Movimento (o Rafael é responsável) tem dois contratos, um
profissional sem contrato e a folha do mês aberta. A conta da demo é uma porta enxuta
(`lib/demo/regras/folha.ts`, com `calcularSalario` e as tabelas do INSS e do IRRF desde
20/10/2026) testada contra os mesmos valores do servidor, inclusive os do
`CalculoDoSalarioTest`; divergência entre os dois é defeito. A demo fecha o mês de verdade
(com as mesmas recusas). **O PDF da demo é um arquivo fixo**
(`public/demo/contracheque-exemplo.pdf`), gerado uma vez pelo `ContrachequePdf` com os
números iniciais da Ana: não há servidor para desenhá-lo, e uma segunda cópia do desenho no
navegador seria a segunda cópia de conta que a folha evita. Ele sai com a faixa de prévia,
e é o mesmo para qualquer pessoa da demo. Mudou a conta da demo, gere-o de novo.

**Custo medido** (`vite build`, 20/10/2026): `ContrachequePage` 9,60 kB gzip de JS,
`RescisaoPage` 3,90 kB, `FolhaDoMesPage` 3,04 kB, `ContratosPage` 2,89 kB e o `DateField`
1,16 kB à parte. O pacote de entrada foi de 87,52 para 87,58 kB gzip (o `apiArquivo`).

### A cadeia é a do diagrama, inteira, e o contrato veio junto

`FolhaPagamento` (clínica, competência, fechada) → `Contracheque` (folha, contrato, três
totais) → `LancamentoFolha`. O `ContratoTrabalho` (cargo, salário base, admissão,
demissão) é do vínculo, um por vínculo.

**Manter contrato não é um RF da lista, e existe porque sem ele nenhum dos três RFs da
folha que dependem de salário teria sobre o que calcular.** É o mínimo: criar, editar e
excluir (só o que nunca entrou numa folha). A demissão não se edita no contrato; ela é
consequência da rescisão (RF27).

**Com isso a folha funciona sem dado de exemplo.** Um fisioterapeuta sozinho cria a
clínica, cadastra o próprio contrato, abre a folha do mês e lança descontos: é o caminho
de teste manual mais curto. Uma versão anterior desta entrega tinha um endpoint de dados de
exemplo ligado por variável de ambiente; ele saiu, porque o fluxo real ficou mais curto que
ele.

### Abrir a folha cria os contracheques, e abrir de novo completa

`POST /folhas` com a competência cria a folha e um contracheque para cada contrato que
vigora em algum dia do mês. Na mesma competência e com a folha aberta, a chamada
**completa** a folha com quem foi contratado depois (200 em vez de 201) e não mexe no que já
estava: é o mesmo gesto, sem um segundo botão para a mesma ideia. Folha fechada recusa
(`FOLHA_FECHADA`), e folha nova sem contrato vigente também (`SEM_CONTRATOS`), para não
nascer vazia.

A competência vai de janeiro de 2000 ao mês que vem, no fuso de São Paulo (regra R14; a
clínica ainda não tem fuso próprio). Na tela são setas de mês a mês, e não
`<input type="month">`, que Firefox e Safari de desktop mostram como texto livre.

Folha fechada (RF28, seção própria abaixo) não completa: `FOLHA_FECHADA`.

### O lançamento guarda a REGRA, e o servidor faz a conta

O lançamento guarda categoria, tipo, valor e quantidade, e não o resultado em reais: uma
pensão de 20% tem de continuar valendo 20% do salário novo depois de um reajuste. O total
sai de `LancamentoFolha.total`, e os três totais do contracheque são regravados a cada
escrita, a partir das linhas do banco. **Nenhum total entra pelo corpo da requisição**, e a
tela não mostra prévia de total: uma segunda cópia da regra de arredondamento divergiria
no centavo.

**A categoria é um campo a mais em relação ao diagrama**, e a razão é o texto do RF25:
"faltas injustificadas, atrasos, adiantamentos salariais e pensão alimentícia". Com só
descrição livre, a falta seria um percentual digitado à mão (3,33% por dia, com o centavo
perdido na dízima). A categoria decide duas coisas que não podem ficar com o cliente:

- a **natureza** (falta nunca é provento), e o endpoint de descontos recusa a categoria da
  outra (`CATEGORIA_INVALIDA`);
- a **unidade da quantidade**, que é a base do percentual: mês (o salário), dia (um trinta
  avos), hora (um duzentos e vinte avos) e minuto (um sessenta avos da hora). Os divisores
  são os da CLT para mensalista.

O `tipo` continua sendo `FIXO` ou `PERCENTUAL`, como decidido com o Davi: FIXO é reais por
unidade, PERCENTUAL é pontos percentuais da base da unidade. A falta é 100% do dia por dia
de falta; o atraso, 100% do minuto por minuto.

**O atraso conta MINUTOS (19/10/2026)**, e não horas. Atraso se anota em minutos, e 10
minutos em horas é a dízima 0,1666..., que a quantidade de duas casas arredondaria para
0,17 e cobraria centavos a mais. A unidade `MINUTO` tem divisor 13.200 (220 × 60), e a
conta continua sendo uma fração só. **Atraso lançado antes disso foi gravado em horas** e
seria lido como minutos (uma hora viraria um minuto). A migration `V4` converte, uma vez:
`quantidade * 60` no atraso em percentual (o atraso em reais não depende da unidade e fica
como está).

**O formulário pede o que a categoria é, e não tipo, valor e quantidade** (19/10/2026).
Perguntar "valor por hora" de um atraso fazia a pessoa calcular o que o servidor já sabe
calcular (a hora é o salário dividido por 220), e o mais provável era errar. Cada categoria
tem uma `forma` em `constants.ts`, e `lancamento.ts` traduz os campos para o pedido de
sempre:

| Forma | Categorias | O que se digita | O que vai ao servidor |
|---|---|---|---|
| `quantidade` | falta, atraso, 13º | dias, minutos, meses | 100% da unidade × quantidade |
| `horas` | hora extra, adicional noturno | horas e o adicional (50%, 20%) | hora extra: 100 + adicional; noturno: o adicional |
| `porDia` | vale-transporte, vale-refeição | valor por dia e dias | FIXO × dias |
| `valor` | plano de saúde, insalubridade, comissão | valor no mês | FIXO × 1 |
| `valorOuPercentual` | adiantamento, pensão, periculosidade, "outro" | em reais ou % do salário | o escolhido × 1 |

Cada uma traz uma `dica` embaixo dos campos quando a regra não é óbvia (a tolerância de 10
minutos por dia do art. 58, os 30% da periculosidade). **O lançamento que não cabe na forma
da categoria** (uma hora extra lançada em reais, um plano de saúde vezes dois) é editado
com os campos genéricos, como foi lançado, com uma nota dizendo isso: convertê-lo calado
mudaria o valor ao salvar. A lista descreve cada linha nas mesmas palavras ("30 minutos",
"10 horas com adicional de 50%", "R$ 35,00 por dia × 22"), e um valor em reais no mês não
tem frase, porque seria o próprio total repetido.

**A conta é uma fração arredondada uma vez, no fim**: salário × valor × quantidade ÷ (100 ×
divisor), em `BigDecimal`, meio centavo para cima. Três faltas sobre R$ 2.000 dão R$ 200,00,
e não 200,01 (arredondando a diária antes) nem 199,98 (truncando). A `quantidade` é
`BigDecimal`, e o diagrama diz `double`: ela multiplica dinheiro, e meia hora tem de ser
exatamente meia.

"Outro desconto" pede descrição (`DESCRICAO_OBRIGATORIA`); nas categorias nomeadas ela é
complemento opcional. O percentual de desconto vai até 100% da base.

### A categoria é TEXTO no banco, e é a lição mais útil desta área

**O Hibernate 7 cria um `CHECK (coluna in (...))` com os valores do enum para toda coluna
de enum, e o `ddl-auto=update` nunca reescreve esse `CHECK`.** Num banco que nasceu com as
categorias de descontos, as de benefícios (RF24) seriam recusadas pelo próprio Postgres
(`violates check constraint "lancamentos_folha_categoria_check"`). Nada no código avisa: o
teste de unidade passa, e quem quebra é o banco de quem já tinha a versão anterior.

Nem `@Enumerated(STRING)` nem `AttributeConverter` escapam: com conversor ele ainda enxerga
o enum e gera o mesmo `CHECK` (testado). O que escapa é mapear a coluna como `String` e
expor o enum só nos acessores, que é o que `LancamentoFolha.categoria` faz. `natureza` e
`tipo` continuam com o `CHECK`, porque são listas fechadas de dois valores.

Quem achou foi o `FolhaDePagamentoIT`, que é o único teste que enxerga o DDL de verdade, e
ele agora confere que a categoria não tem `CHECK`. **A regra vale para o resto do sistema:**
enum que vai crescer (o `TipoEvento` do histórico é o próximo candidato) precisa do mesmo
tratamento, ou de um `alter table ... drop constraint` no dia em que crescer. Com o Flyway
(fase 0 do plano), isso vira migration.

### Benefícios e adicionais (RF24) são proventos, num caminho próprio

O RF24 pede "benefícios (vale-transporte, vale-refeição, plano de saúde) e adicionais
(noturno, periculosidade, insalubridade, comissões, horas extra, décimo terceiro)". São as
dez categorias de natureza `PROVENTO` (as nove do texto e "outro provento"), lançadas por
`/contracheques/{id}/proventos`, gêmeo do caminho de descontos: mesmo serviço, mesmas
portas, e cada caminho recusa a categoria do outro. A natureza nunca viaja no corpo.

As unidades fazem a conta legal sem a pessoa dividir nada:

| Categoria | Padrão | Conta |
|---|---|---|
| Hora extra | 150% da hora | salário ÷ 220 × 1,5 × horas |
| Adicional noturno | 20% da hora | salário ÷ 220 × 0,2 × horas |
| Periculosidade | 30% do salário | CLT, art. 193 |
| Décimo terceiro | 100% de 1/12 por mês | salário ÷ 12 × avos (meses) |
| Insalubridade | em reais | a base legal é o salário mínimo (art. 192), que o sistema não guarda |
| Vales, plano, comissão | em reais | valor × quantidade (35 reais × 22 dias, por exemplo) |

O teto do percentual de provento é 300% da base (hora extra de domingo paga 200%, com
folga). **Tirar um provento pode deixar o líquido negativo**, quando ele sustentava os
descontos, e a remoção é recusada (`LIQUIDO_NEGATIVO`) com a linha intacta.

**Simplificações deliberadas**: o benefício é tratado como provento que entra no líquido (o
vale pago em cartão, fora do holerite, não se lança aqui); o DSR sobre horas extras e
adicional noturno não é calculado; e o décimo terceiro é lançado como provento do mês, sem
separar primeira e segunda parcela. O RF26 reviu o que dependia dele: benefício fica fora da
base do INSS e do IRRF, e o 13º tem INSS e IRRF à parte (ver a seção do RF26).

### Cálculo do salário (RF26): os descontos legais entram no líquido

O RF26 pede que o gerente veja "o cálculo feito pelo sistema dos proventos, descontos
legais e valor líquido final com base nas regras contratuais e eventos do mês". O salário
em si já se mantinha pelo contrato; o que faltava era a conta. **Os descontos legais passaram
a fazer parte de todo contracheque**: os três totais do diagrama (`totalProventos`,
`totalDescontos`, `valorLiquido`) agora incluem INSS e IRRF, e o líquido é o final. Não há
lançamento "INSS" nem coluna nova: o legal é CONTA, como o salário base, que também não é
lançamento.

**Uma cópia só da regra: `CalculoDoSalario`** (modelo puro, sem banco e sem Spring, como a
`Rescisao`). O `Contracheque.recalcular` grava os totais saídos dele a cada escrita, e a
leitura (`ContrachequeResponse`) refaz a mesma conta com as mesmas entradas (salário,
linhas, competência) para montar a memória de cálculo, e responde os totais DELA, não os das
colunas. Para folha aberta dá o mesmo número; a diferença é que a tela nunca mostra um total
que não fecha com as linhas embaixo dele (contracheque gravado antes do RF26 tinha o líquido
sem INSS, e a próxima escrita regrava). A folha fechada (RF28) responde o gravado.

**A incidência é da categoria** (`Incidencia`, no `CategoriaLancamento`, ao lado da
natureza e da unidade), e não escolha de quem lança:

| Categoria | Incidência | Efeito |
|---|---|---|
| Adicionais, hora extra, comissão, "outro provento" | `REMUNERACAO` | somam na base do INSS, do IRRF e do FGTS |
| Falta, atraso | `REMUNERACAO` | tiram da base (reduzem o salário pago) |
| Pensão alimentícia | `DEDUCAO_IR` | dedução legal do IRRF; não mexe no INSS |
| 13º | `DECIMO_TERCEIRO` | INSS e IRRF calculados à parte; FGTS junto |
| Vales, plano, adiantamento, "outro desconto" | `NENHUMA` | fora das bases (benefício não é salário; adiantamento é salário já pago) |

"Outro provento" presume-se salário (CLT, art. 457) até alguém dizer o contrário. A
incidência vai na resposta de cada lançamento, para a memória dizer "fora da base do INSS"
sem a tela guardar uma cópia da tabela.

**As tabelas moram no código** (`TabelasLegais`), por vigência, e as antigas ficam: a folha
de um mês passado se calcula com a tabela daquele mês. São lei, mudam uma ou duas vezes por
ano, e uma tabela no banco pediria uma tela para um dado que nenhuma clínica deve editar.
Tabela nova é um commit. Hoje: INSS de 2024, 2025 e 2026 (Portaria Interministerial MPS/MF
nº 13/2026: 7,5% até R$ 1.621,00, 9%, 12% e 14% até o teto de R$ 8.475,55) e IRRF de
fevereiro de 2024, maio de 2025 e janeiro de 2026 (a mesma tabela de 2025, com a redução da
Lei 15.270/2025). A tabela vale pela COMPETÊNCIA (a lei olha o mês do pagamento; os dois só
diferem na virada de tabela). Competência anterior à primeira vigência usa a primeira.

**A conta, na ordem do holerite**, cada valor uma fração arredondada uma vez, meio centavo
para cima:

1. **INSS** sobre a remuneração (salário, adicionais, menos faltas e atrasos), até o teto,
   como `base × alíquota − parcela a deduzir`. As faixas guardam a parcela porque é assim
   que a tela mostra a conta numa linha que fecha no centavo; somar parcelas arredondadas
   faixa a faixa erraria um centavo em boa parte dos salários. O teste confere que as
   parcelas são as das faixas.
2. **IRRF** sobre a remuneração menos o MAIOR entre as deduções legais (INSS mais pensão) e
   o desconto simplificado (R$ 607,20): o imposto só cresce com a base, e a lei deixa ficar
   com o que pagar menos. Depois da tabela, a **redução de 2026** (art. 3º-A da Lei 9.250),
   que olha o rendimento BRUTO: zera até R$ 5.000, decresce até R$ 7.350
   (`978,62 − 0,133145 × rendimento`) e nunca passa do imposto.
3. **13º**, quando lançado: INSS e IRRF à parte, porque o IRRF dele é exclusivo na fonte. Só
   com as deduções legais (o desconto simplificado é da incidência mensal), e com a redução,
   que vale para ele também (§3º do mesmo artigo).
4. **Vale-transporte**: 6% do salário BASE, até o valor do vale lançado (Lei 7.418).
5. **FGTS**: 8% da remuneração mais o 13º, sem teto. Informativo: é depósito da clínica e
   não sai do líquido. A folha soma o de todos (`totais.fgts`).

Conferências feitas à mão e presas no `CalculoDoSalarioTest`: R$ 3.000 dá INSS de R$ 248,60
e IRRF zero; R$ 6.000 dá R$ 641,51 e R$ 385,10 (imposto de R$ 564,85 menos R$ 179,75 de
redução); acima do teto o INSS para em R$ 988,09; a mesma pessoa com R$ 4.000 paga R$ 114,76
de IRRF em outubro de 2025 e zero em outubro de 2026.

**Simplificações deliberadas:** não há dedução por dependente (o diagrama não guarda
dependentes; o desconto simplificado cobre o caso comum, e quem tem dependentes e ganha
mais de R$ 5.000 paga um pouco a mais aqui que na vida real); o 13º não separa as parcelas
(a 1ª, sem desconto, não existe como gesto); o vale-transporte não é proporcional aos dias de
falta; as verbas da rescisão não têm descontos legais.

**A folha devolve os totais do mês** (`totais`: proventos, descontos, líquido a pagar e FGTS
a depositar), somados em `BigDecimal` no servidor: somar dinheiro na tela seria a segunda
cópia de conta que a folha evita.

- **`calculo.ts` só escreve**: transforma o `Calculo` do servidor em frases ("R$ 3.000,00 ×
  12% − R$ 111,40") e não soma, multiplica nem arredonda dinheiro.
- Na tela o cálculo mora no contracheque, e não numa página à parte (ver "Telas no
  painel"): é uma LEITURA da folha, e mudar o resultado é mudar o contrato ou os
  lançamentos. Os descontos legais estão dentro do total de descontos; sem eles as linhas
  não fechariam com o número de cima.

### Fechar a folha (RF28): o mês vira registro

O RF28 pede que o gerente "encerre a folha do mês, bloqueando alterações nos lançamentos".
É `POST /folhas/{id}/fechamento`, um recurso e não um PATCH em `fechada`: não é um campo que
se edita, é um evento que grava e não volta atrás. São o `calcular()` e o `fechar()` da
`FolhaPagamento` no diagrama.

**Fechar grava o salário e o cargo de cada contracheque** (`salarioNoFechamento`,
`cargoNoFechamento`) e faz a conta uma última vez com as linhas do banco. **São dois campos a
mais em relação ao diagrama**, pela razão dos totais guardados: fechada, a folha é o registro
do que foi pago, e um reajuste no contrato depois disso não pode mudar o salário de um mês
que passou. Os percentuais dos lançamentos (falta, pensão) são sobre o salário, então sem a
foto até o total de uma falta mudaria. `Contracheque.getSalarioBase()` escolhe entre a foto e
o contrato, e todo cálculo passa por ele. Os campos são nulos com a folha aberta, e o
`ddl-auto` acrescenta coluna que aceita nulo sem problema.

**Folha fechada responde os totais GRAVADOS** (`Contracheque.totais`), e não a conta refeita:
se um dia alguém corrigir a tabela de um mês passado, o que foi pago não muda na tela. A
memória de cálculo continua vindo da conta (com o salário gravado) e bate com os totais,
porque as entradas congelaram: as linhas não mudam, o salário está gravado e **a vigência de
uma tabela publicada nunca se edita** (tabela nova é vigência nova, ver o RF26).

**Regras**, todas testadas:

- só quem tem `adminFolha` (ou é dono) fecha, e a folha é buscada pelo par com a clínica;
- folha já fechada recusa (`FOLHA_FECHADA`), e folha sem contracheque também (`FOLHA_VAZIA`):
  não há o que registrar, e fechada ela impediria completar o mês;
- a folha e os contracheques ficam travados (`PESSIMISTIC_WRITE`) durante o fechamento. A
  trava dos contracheques é a mesma que um lançamento pega antes de escrever: quem lança
  espera o fechamento e então lê a folha fechada. A da folha é a mesma que "abrir de novo"
  pega, e por isso completar e fechar ao mesmo tempo não põe um contracheque sem salário
  gravado numa folha fechada. A trava dos contracheques não usa `join fetch`, que no
  Postgres travaria também as linhas juntadas (o perfil de cada pessoa);
- **não há reabertura**. A tela pede confirmação dizendo o que trava (ver "Pendências").

**O fechamento mudou a rescisão (RF27):** desligar alguém num mês cuja folha já fechou com o
salário dessa pessoa é recusado (`DESLIGAMENTO_EM_FOLHA_FECHADA`, com a competência na
mensagem): o contracheque fechado pagou o mês inteiro, e a rescisão pagaria os mesmos dias de
novo como saldo de salário. A recusa vem já na simulação. Mês fechado ANTES do desligamento
não impede.

O histórico ganha "Folha de outubro de 2026 fechada com N contracheques.", com o tipo
`FINALIZOU`, que o `TipoEvento` já tinha: nenhum valor novo no enum, e por isso nenhum
`CHECK` desatualizado no banco.

**Na tela**, ver "Telas no painel": fechar pede confirmação dizendo o que trava, e fechado
o mês toda ação de escrita some.

### Contracheque em PDF (RF29): o comprovante, desenhado no servidor

O RF29 pede "baixar comprovante de pagamento detalhado em formato PDF para cada
colaborador". É `GET /contracheques/{id}/pdf`, o `gerarPDF()` do `Contracheque` no diagrama.

**O PDF é gerado no servidor** (`ContrachequePdf`), com o **Apache PDFBox 3** (licença Apache,
a mesma do Spring; o iText é AGPL). Não é a impressão do navegador: um segundo desenho do
holerite no cliente seria a segunda cópia de conta que a folha evita, e "salvar como PDF"
depende de cada navegador. Os números são exatamente os da tela: o PDF recebe o
`CalculoDoSalario` e os totais que o contracheque mostra, e só desenha.

**O desenho é o de um holerite**: a clínica (nome e CNPJ), "Recibo de pagamento de salário" e
a competência; o colaborador (nome, cargo, admissão, salário base); a tabela Descrição,
Referência, Proventos e Descontos, na ordem salário, proventos, descontos legais (INSS, IRRF,
os do 13º, a coparticipação do vale) e outros descontos; os totais e o líquido; as bases
(INSS, IRRF, FGTS) e o FGTS do mês; as tabelas usadas; a declaração de recebimento com linhas
para data e assinatura. Cores da marca: navy nos títulos, o verde no fio e no líquido, o
dourado só na faixa de prévia. A tabela quebra página quando o mês tem muitos lançamentos,
com o cabeçalho repetido e as páginas numeradas.

**Folha aberta gera PRÉVIA**, com uma faixa dizendo que os valores podem mudar até o
fechamento; folha fechada gera o comprovante. Na tela, o botão diz qual dos dois sai
("Prévia em PDF" ou "Baixar PDF") antes do clique.

Decisões que não são detalhe:

- **As fontes são as 14 padrão do PDF** (Helvetica), que não vão embutidas e cobrem o
  português inteiro (Windows-1252). O que não couber nelas (um nome em outro alfabeto, um
  emoji) sai como "?" em vez de derrubar o documento, e o sinal de menos e os travessões
  viram hífen. São criadas por documento, e não estáticas: a fonte guarda cache de larguras,
  e duas requisições simultâneas dividiriam o mesmo mapa.
- **O PDF não é guardado**: é desenhado a cada pedido. O de um mês fechado sai sempre igual,
  menos a hora no rodapé.
- **`Cache-Control: no-store`**, porque é salário, e **sem `produces`** no mapeamento: uma
  recusa sai como o JSON de erro de sempre, que um `produces = application/pdf` recusaria a
  quem pediu PDF.
- Os rótulos das categorias no PDF moram no enum (`CategoriaLancamento.getRotulo`), porque o
  PDF é desenhado no servidor e não alcança os da tela (`CATEGORIAS`). Mudou um, mude o outro.

**O download na tela** passa pelo `apiArquivo` (`lib/api.ts`), irmão do `api` com a mesma
sessão e os mesmos erros, mas devolvendo `Blob`; e pelo `salvarArquivo` (`lib/arquivo.ts`),
que entrega o blob por um link temporário com `download`. Navegar até o endereço do PDF não
serviria, porque a navegação não leva o `Authorization`. Pelo mesmo motivo o nome do arquivo
é montado na tela (`nomeDoContracheque`), igual ao do servidor: o `Content-Disposition` só
vale numa navegação. A URL do blob é revogada um segundo depois do clique; revogar na hora
cancela o download em alguns navegadores.

**Testado**: o `ContrachequePdfTest` gera o arquivo e o lê de volta com o próprio PDFBox,
conferindo o TEXTO (clínica, pessoa, cada linha e valor, líquido, prévia, quebra de página,
letra fora da fonte). O documento também foi renderizado em imagem e conferido a olho, com os
valores refeitos à mão (Laura, 19/10/2026).

### Rescisões (RF27): calcular antes de registrar

O RF27 pede "inserir informações para calcular rescisões contratuais (saldo de salário, aviso
prévio, férias proporcionais e multa rescisória)": os quatro valores da `Rescisao` do
diagrama. A tela fica em `/clinicas/:id/contratos/:vinculoId/rescisao`, e a rescisão é do CONTRATO
(um por contrato), endereçada pelo vínculo como o contrato.

**O que entra é o que a pessoa sabe; o que sai é conta.** Entram a data, o motivo e se o
aviso foi indenizado. Saem os quatro valores e os números que os explicam (dias
trabalhados no mês, dias de aviso, avos de férias), todos guardados: são o registro do que
foi pago, e deixam conferir de onde veio cada valor.

**As férias são as proporcionais, e não há nada a preencher sobre elas.** O RF27 as lista
entre os quatro valores, e a CLT as deve em todo desligamento menos a justa causa; o
resultado diz "Férias proporcionais e 1/3".

**O saldo do FGTS é estimado pelo contrato (19/10/2026)**, a menos que se informe o do
extrato. Antes era obrigatório digitá-lo, e ninguém sabe esse número de cabeça. Sem ele no
pedido, `Rescisao.estimarFgts` soma os depósitos de 8%, da admissão ao desligamento:

- mês com contracheque **fechado**: o FGTS daquele contracheque (o do RF26, com o salário
  gravado no fechamento, os adicionais, as faltas e o 13º lançado nele);
- mês sem ele: 8% do salário do contrato, mais um doze avos de 13º (que também tem FGTS);
  no mês da admissão, só os dias trabalhados, no mês comercial de 30 dias;
- o mês do desligamento: 8% do saldo de salário e do aviso indenizado (Súmula 305 do TST).
  Férias indenizadas não têm FGTS (OJ 195 da SDI-1).

Cada mês é arredondado sozinho, como o depósito de verdade. A estimativa fica ABAIXO do
extrato pelos juros e pela correção da Caixa, e pelos salários de antes de um reajuste (o
contrato só guarda o atual); fica um pouco acima quando um 13º lançado numa folha fechada
pagou meses que a estimativa já contou. Por isso a tela oferece "Informar o do extrato", e
o resultado diz de onde veio a base ("sobre R$ 8.492,00 estimados"). A `Rescisao` ganhou
`saldoFgtsEstimado`, um campo a mais em relação ao diagrama: sem ele, o recálculo não
saberia se refaz a estimativa (o contrato pode ter mudado) ou mantém o número digitado.
O erro `FGTS_OBRIGATORIO` deixou de existir. Testado em `CalculoDaRescisaoTest`
(31 meses de R$ 260,00 mais R$ 432,00 do último mês dão R$ 8.492,00) e, com uma folha
fechada de verdade, em `RescisaoServiceTest`.

| Motivo | Saldo | Aviso (se indenizado) | Férias + 1/3 | Multa do FGTS |
|---|---|---|---|---|
| Sem justa causa | sim | 30 dias + 3 por ano, até 90 | sim | 40% |
| Acordo (art. 484-A) | sim | metade | sim | 20% |
| Pedido de demissão | sim | não | sim | não |
| Fim de contrato a prazo | sim | não | sim | não |
| Justa causa | sim | não | não (Súmula 171) | não |

O mês comercial tem 30 dias (desligar no dia 31 não paga um dia a mais); o aviso indenizado
projeta o fim do contrato e conta nos avos de férias (art. 487, §1º); a fração de 15 dias
ou mais conta como mês. Cada valor é uma fração arredondada uma vez, como nos lançamentos.

**Simular não grava** (`POST /rescisoes/{vinculo}/simulacao`), e existe porque registrar
tem consequência. Na tela, "Calcular" mostra a conta do servidor, e o botão de registrar só
aparece com ela na tela e grava EXATAMENTE o pedido que a produziu: mexer em qualquer campo
apaga a conta, para nunca se registrar um valor que não se viu.

**Registrar encerra o contrato.** Três consequências, todas testadas contra o banco:

1. o contrato ganha a demissão e deixa de aceitar edição e exclusão (`CONTRATO_ENCERRADO`):
   o salário dele é a base da conta já feita, e excluí-lo levaria a rescisão junto pela
   cascata. A trava de exclusão foi achada no teste de ponta a ponta: a rescisão tira o
   contracheque do mês, e sem ela o contrato encerrado ficava livre para sair;
2. **o mês do desligamento sai da folha**: o saldo de salário dele é pago na rescisão, e um
   contracheque normal pagaria os mesmos dias de novo. O contracheque desse mês (ou de mês
   posterior) em folha ABERTA sai junto, se estiver vazio; com lançamento, a rescisão é
   recusada (`CONTRACHEQUE_COM_LANCAMENTOS`), porque apagá-lo levaria um desconto ou um
   benefício que alguém lançou de propósito. Folha fechada não muda;
3. desfazer devolve o contrato à vigência. O contracheque não volta sozinho: abrir de novo a
   folha daquele mês a completa, que é o gesto que já existe para isso.

**O que fica de fora, e é simplificação deliberada:** férias VENCIDAS de períodos
anteriores (supõe-se gozadas), o 13º proporcional (não está entre os quatro valores do
diagrama; se a clínica quiser, ele entra como provento do RF24), descontos legais sobre as
verbas rescisórias (o RF26 calcula os do contracheque, não os da rescisão), a indenização por antecipação de contrato a prazo (art. 479) e a
multa por atraso no pagamento (art. 477). O motivo é texto no banco, pela lição da categoria.

### As quatro portas de toda escrita, nesta ordem

1. a pessoa tem a permissão Folha (`adminFolha` na entidade, `FOLHA` no enum) ou é dona NESTA clínica, conferido no `AcessoClinica`;
2. o contracheque é desta clínica, buscado pelo par e **travado** até o fim da transação;
3. a folha dele está aberta;
4. depois da mudança, o líquido não fica negativo.

As duas primeiras vêm antes de qualquer leitura: "folha fechada" dito a quem nem é da
clínica confirmaria que o contracheque existe. A trava é dos totais: sem ela, duas pessoas
lançando ao mesmo tempo somariam cada uma só o próprio lançamento, e a última gravação
apagaria o total da outra.

**Líquido negativo é recusado**, e não aceito com aviso: contracheque negativo diria que a
pessoa deve à clínica por ter trabalhado, e não é um estado que a folha possa fechar. A
recusa do desconto diz quanto cabe (`DESCONTO_EXCEDE_PROVENTOS` leva o teto na mensagem, a
exceção declarada à regra de traduzir pelo código, como a contagem de `CONSELHO_EM_USO`).
Desde o RF26 o teto é o líquido do contracheque SEM o desconto, com INSS e IRRF refeitos:
exato para o adiantamento, e um teto seguro para falta, atraso e pensão, que também baixam
o INSS ou o IRRF (um pouco mais caberia).
Pelo mesmo motivo, **reduzir o salário de um contrato** que tem contracheque aberto com
descontos que não cabem no salário novo é recusado inteiro (`LIQUIDO_NEGATIVO`, com a
competência).

### O histórico registra que o contracheque mudou, e não o quê

Ação de gestão entra no histórico (regra R8): contrato cadastrado, alterado e excluído,
folha aberta, completada ou fechada, contracheque alterado. Baixar o PDF não entra: é
leitura. **O texto não leva valor nem categoria,
de propósito.** O histórico é lido por quem tem a permissão de CLÍNICA, que não é a de
FOLHA, e "pensão alimentícia de R$ 900 para a Ana" entregaria salário e vida familiar a
quem só cuida do cadastro da clínica.

### Frontend (`features/clinica/gestao`): o front de teste SAIU em 19/10/2026

A lógica pura (tipos, chamadas, categorias, motivos, formato e mensagens) foi para
`features/folha`; as páginas, os cartões e o mapa de áreas saíram. As telas da folha no
painel da spec estão descritas na seção "Telas no painel" quando existirem. O texto abaixo
fica como registro.

Subpasta da área clínica, e não feature própria: ela vive dentro do `ClinicaLayout` e usa a
clínica aberta dele (`useClinicaAtual`). Tem os próprios `types`, `api`, `constants`,
`formato` e `mensagens`, para a folha não inchar os arquivos da área clínica (e para as
branches que mexem nos dois lados não colidirem no mesmo arquivo).

- **A folha escolhida é derivada**: sem escolha explícita, é a mais recente da lista. Um
  efeito que a preenchesse quando a lista chegasse gastaria um render mostrando "nenhuma".
- **O contracheque devolvido entra por cima do detalhe** (`useFolha`). Toda escrita de
  lançamento devolve o contracheque somado; reler a folha inteira apagaria todos os cartões
  enquanto a resposta não volta. A substituição tem a chave da folha, então trocar de
  competência a descarta sem efeito nenhum.
- **Lançamentos são lista, não tabela**, porque a edição acontece no lugar da linha e um
  `<form>` não pode ser filho de `<tr>`. O item em edição troca de chave (`editar-…`), pela
  lição do botão que trocava de `type` em `admin-e-listas.md`. Os contratos são tabela, com a
  edição numa linha a mais embaixo, como as permissões na tela de equipe.
- A guarda de permissão da folha é de TELA e é conveniência, como a do `/admin`. Ela mora
  num componente à parte para os hooks da folha só existirem para quem pode usá-la.
- `adminFolha` entrou na lista de permissões da tela de equipe ("Folha"), que antes a
  escondia por não haver nada que a usasse.
- Ícones novos no `Simbolo` (e no `index.html`, na mesma ordem alfabética): `calculate`,
  `leaderboard`, `money_off`, `payments`, `picture_as_pdf`, `redeem`, `work_off`. Os
  cartões inertes do mapa já usam os do RF24 e do RF27, para as branches deles não
  precisarem mexer de novo na lista.

**Custo medido** (`vite build`, 18/10/2026): `FolhaPage` 9,49 kB gzip de JS, `GestaoPage`
1,70 kB; nada da folha entra no pacote de entrada.

**Testado no navegador de ponta a ponta** (19/10/2026), com login real num GoTrue local:
mapa da gestão, contrato, abrir a folha, lançar, editar e remover desconto e provento, a recusa
de desconto acima do líquido, e calcular, registrar e desfazer a rescisão. O teste achou três
coisas, corrigidas: os botões da tabela de contratos empilhavam na célula, o contrato
encerrado ainda podia ser excluído, e a folha sem contracheque não dizia nada.

**React Doctor** (19/10/2026, com tudo integrado): nenhum achado nos arquivos da gestão. O único
que apareceu, o inicializador de estado do mês em `SecaoFolha`, foi corrigido. Os outros
achados do relatório são de código anterior a esta área.

### Pendências

- **Tabelas novas** (`contratos_trabalho`, `folhas_pagamento`, `contracheques`,
  `lancamentos_folha`) nascem com a RLS fechada sozinha na subida (`NegacaoPorPadrao`). Elas
  guardam salário: confira com
  `select relname, relrowsecurity from pg_class where relname in ('contratos_trabalho','folhas_pagamento','contracheques','lancamentos_folha','rescisoes')`.
- **Tirar alguém da equipe leva o contrato e os contracheques dele** (cascata, pela regra
  "toda FK nova tem `@OnDelete`" da área clínica). Se o grupo quiser guardar o histórico de
  pagamento de quem saiu, o caminho é a mesma trava que os tratamentos usam
  (`TratamentosDoVinculo`), com uma interface `ContratosDoVinculo`.
- **Não há reabertura de folha.** Para desfazer um fechamento por engano, falta decidir quem
  pode (o dono? o administrador do sistema?) e o que acontece com o comprovante que já saiu.
  O ponto de partida técnico é limpar `salarioNoFechamento` e `cargoNoFechamento`, virar o
  `fechada` e registrar no histórico.
- **O colaborador não baixa o próprio contracheque**: o RF29 é do gerente. Abrir isso ao
  profissional é uma porta nova (pelo vínculo dele, sem `adminFolha`) e uma decisão de
  privacidade do grupo.
- O comprovante não tem CPF: o do fisioterapeuta é nulo até a validação pelo .GOV, e o
  documento não deveria depender dele.
- **O `FolhaDePagamentoIT` fecha a folha pela API** contra o Postgres descartável dos testes
  (`BancoDeTesteIT`, com as migrations de verdade): a foto do salário no banco, o reajuste
  sem efeito no mês fechado, o PDF (tipo, nome e assinatura `%PDF-`), a recusa da rescisão
  em mês fechado e o FGTS estimado sem o extrato. Verde em 20/10/2026, com a suíte inteira
  (279 testes).
- **Atrasos antigos**: a `V4` converte para minutos o atraso em percentual que já estava
  gravado em horas. No banco do grupo, ela roda uma vez só, pelo Flyway; quem rodou à mão o
  `update` antigo do doc da Laura precisa avisar antes, ou a conversão acontece duas vezes.
- **Tabelas de 2027**: quando a portaria do INSS e a tabela do IRRF de 2027 saírem, é
  acrescentar as vigências em `TabelasLegais` (sem tirar as antigas) e um caso no
  `CalculoDoSalarioTest`. Até lá, 2027 usa as de 2026.
- **Dependentes de IR** não existem no diagrama. Se o grupo quiser o IRRF exato para quem
  ganha acima de R$ 5.000 e tem dependentes, o campo entra no diagrama primeiro (no contrato
  ou no perfil do profissional) e a dedução é R$ 189,59 por dependente, somada ao INSS e à
  pensão em `CalculoDoSalario.irrf`.
- Mudar a admissão de um contrato não tira o contracheque de uma folha aberta em que ele
  deixou de vigorar.
- A tabela `rescisoes` também guarda salário (é a mesma conferência de RLS acima).
