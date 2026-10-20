# Gestão da clínica e folha de pagamento

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão. Cobre a
o item Folha do painel da clínica (`/clinicas/:id/pagamentos`) e a folha de pagamento: contratos, folhas,
contracheques, os lançamentos do RF24 (benefícios e adicionais) e do RF25 (descontos), e
as rescisões do RF27. Os números de RF são os da lista de
requisitos atual, `Artefatos/Requistos.pdf` no repositório da PUC, e não os do
`docs/Documento de Visao.md`, que ficou para trás.

### A folha entrou na spec em 19/10/2026, isolada

A decisão V1 (folha fora) foi revista pelo Lucas ao integrar a `integra/geral`: a folha
fica, atrás da permissão Folha do cargo e fora do núcleo do produto. O módulo da spec é
`spec/modulos/folha.md`; este arquivo guarda as decisões de implementação. O pacote é
`modules/folha` (era `payroll`), e as tabelas nascem da migration `V3`.

### Telas no painel (19/10/2026)

**Na tela, a seção se chama "Pagamentos"** (pedido do Lucas, 20/10/2026): o item do menu,
o título, a permissão no editor de cargos e a URL (`/clinicas/:id/pagamentos`). O código, a
API (`painel.folha`, `/folhas`, `FOLHA`) e este documento continuam dizendo folha, que é o
nome do domínio. Nas frases da tela, "a folha do mês" virou "o mês" ("Abrir o mês", "Este
mês foi fechado").

O front de teste da branch (página "Gestão" com o mapa de áreas, cartões de contracheque)
saiu. A folha é um item do menu do painel, "Pagamentos" (ícone `payments`), que aparece quando
o painel traz a seção `folha` (permissão Folha ou responsável); a rota sem permissão manda
para Acompanhamentos. Sem mapa de áreas e sem "Em breve": o que não existe não aparece.

- **`/clinicas/:id/pagamentos`**: a página Pagamentos. O painel de controle é uma linha só, como o
  da Agenda: o título com o mês logo à direita dele (setas, na URL, `?mes=`, até o mês
  que vem, no mesmo desenho do seletor da Agenda; entra pelo `aoLadoDoTitulo` da
  `BarraDaAba`) e, no lado direito, a situação, a pílula "Incluir contratos novos" (abre
  de novo, que completa) e a pílula "Contratos", que leva à outra página. A
  ação fica à esquerda do que troca de vista, na Folha e na Agenda ("Hoje" antes do
  "Minhas | Da equipe"). Mês sem folha é um poço com a tecla 3D "Abrir a folha"; aberto,
  uma linha por contracheque (benefícios, descontos e líquido em colunas, algarismos
  tabulares) e a linha do total.
- **`/clinicas/:id/pagamentos/:folhaId/contracheques/:id`**: o contracheque, no molde dos
  detalhes do painel. Resumo na ficha lateral (líquido em destaque); no corpo, os blocos
  "Benefícios e adicionais" e "Descontos". Cada lançamento mostra a conta
  (`descreverCalculo`) e o total; tocar na linha abre a edição em janela, e "Lançar"
  (no fim do bloco) também. Uma janela por vez. Erro de valor (teto, líquido negativo)
  aparece embaixo do campo. Remover troca o rodapé da janela por "Remover este
  lançamento?", sem a tecla 3D ao lado do vermelho.
- **`/clinicas/:id/pagamentos/contratos`**: a página Contratos (o menu continua em "Pagamentos").
  Barra com busca por nome ou cargo e a pílula "Pagamentos" para voltar; não há switch entre
  as duas. Uma linha por profissional: "Cadastrar" (sem contrato), "Rescisão" e "Editar"
  (vigente), "Desligado em" e "Ver rescisão" (encerrado), todos pílulas; as que navegam
  são `PilulaLink`.
  Cadastrar e editar abrem em janela; excluir confirma no rodapé da própria janela,
  com a consequência escrita (nada de janela por cima de janela).
- **`/clinicas/:id/pagamentos/rescisoes/:vinculoId`**: desligamento à esquerda (data, motivo,
  aviso indenizado só nos motivos com aviso, FGTS só nos com multa) e o recibo em poço à
  direita. Uma ação por vez: "Calcular" (neumórfico) e, com a conta na tela, "Registrar
  rescisão" (tecla 3D); mexer num campo apaga a conta. Registrada: a conta, "Recalcular" e
  "Desfazer rescisão" com diálogo que avisa do contracheque que não volta sozinho.

Peças novas do design system nascidas aqui: `CampoNumerico` (número em português com a
unidade dentro do campo, erro embaixo) e `Valor` (dinheiro com centavos em tom de apoio e
sinal escrito). A lógica pura fica em `features/folha` (`formato.ts`, `constants.ts`,
`api.ts`, `mensagens.ts`); `lib/numero.ts` lê e formata número digitado.

**Na demo**, a Clínica Movimento (o Rafael é responsável) tem dois contratos, um
profissional sem contrato e a folha do mês aberta. A conta da demo é uma porta enxuta
(`lib/demo/regras/folha.ts`) testada contra os mesmos valores do servidor; divergência
entre os dois é defeito.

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

**Fechar a folha é o RF28 e não existe.** Toda folha nasce e fica aberta; a regra de folha
fechada já está em todas as escritas e testada, para o RF28 só precisar virar o campo.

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
  avos) e hora (um duzentos e vinte avos). Os divisores são os da CLT para mensalista.

O `tipo` continua sendo `FIXO` ou `PERCENTUAL`, como decidido com o Davi: FIXO é reais por
unidade, PERCENTUAL é pontos percentuais da base da unidade. A falta nasce como 100% do dia
por dia de falta; o atraso, 100% da hora por hora. Quem lança pode trocar.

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

**Simplificações deliberadas**, que o RF26 (cálculo com os descontos legais) deve rever: o
benefício é tratado como provento que entra no líquido (o vale pago em cartão, fora do
holerite, não se lança aqui); o DSR sobre horas extras e adicional noturno não é calculado;
e o décimo terceiro é lançado como provento do mês, sem separar primeira e segunda parcela.

### Rescisões (RF27): calcular antes de registrar

O RF27 pede "inserir informações para calcular rescisões contratuais (saldo de salário, aviso
prévio, férias proporcionais e multa rescisória)": os quatro valores da `Rescisao` do
diagrama. A tela fica em `/clinicas/:id/pagamentos/rescisoes/:vinculoId`, e a rescisão é do CONTRATO
(um por contrato), endereçada pelo vínculo como o contrato.

**O que entra é o que a pessoa sabe; o que sai é conta.** Entram a data, o motivo, se o
aviso foi indenizado e, quando há multa, o saldo do FGTS (que mora na Caixa e o sistema não
tem como saber). Saem os quatro valores e os números que os explicam (dias trabalhados no
mês, dias de aviso, avos de férias), todos guardados: são o registro do que foi pago, e
deixam conferir de onde veio cada valor.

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
diagrama; se a clínica quiser, ele entra como provento do RF24), descontos legais (INSS e
IRRF, que são do RF26), a indenização por antecipação de contrato a prazo (art. 479) e a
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
Pelo mesmo motivo, **reduzir o salário de um contrato** que tem contracheque aberto com
descontos que não cabem no salário novo é recusado inteiro (`LIQUIDO_NEGATIVO`, com a
competência).

### O histórico registra que o contracheque mudou, e não o quê

Ação de gestão entra no histórico (regra R8): contrato cadastrado, alterado e excluído,
folha aberta ou completada, contracheque alterado. **O texto não leva valor nem categoria,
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
- O formulário do lançamento troca rótulos pela unidade da categoria ("Dias", "Horas",
  "Percentual da hora") e preenche o cálculo padrão dela; não há prévia de total.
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
- O contracheque lê o salário do contrato, e não guarda uma cópia. Enquanto toda folha é
  aberta isso é o certo (o reajuste refaz as abertas); quando o RF28 fechar folhas, um
  reajuste posterior mudaria o "salário base" mostrado num contracheque fechado, embora os
  totais guardados não mudem. O RF28 deve gravar o salário no fechamento.
- Mudar a admissão de um contrato não tira o contracheque de uma folha aberta em que ele
  deixou de vigorar.
- RF26, RF28, RF29, RF22, RF33 e RF36 são os cartões "Em breve".
- A tabela `rescisoes` também guarda salário (é a mesma conferência de RLS acima).
