# Módulo: folha de pagamento

Estado: entrou na spec em 19/10/2026, pela revisão da decisão V1; o cálculo legal, o
fechamento e o PDF (RF26, RF28, RF29) entraram em 20/10/2026, vindos da branch
`financeiroGerente` da Laura. Depende de: `clinicas`.

A folha estava fora (V1, 10/10/2026). A lista de requisitos da disciplina continua
pedindo os RF24 a RF29, e o Davi construiu os RF24, RF25 e RF27 na `integra/geral`. Em
19/10/2026 o Lucas decidiu que ela entra **isolada**: atrás de uma permissão própria do
cargo, fora do núcleo do produto (o tratamento em casa), sem tocar nas regras dos outros
módulos. Os números de RF entre parênteses são os da lista da disciplina; na spec, RF25
é outra coisa (os documentos do administrador, `administracao.md`).

## Objetivo

Dar ao responsável pela clínica um lugar para os contratos de trabalho da equipe, a folha
do mês com benefícios, adicionais, descontos e os descontos legais, o fechamento do mês com
o comprovante de cada pessoa, e o cálculo da rescisão.

## Atores

Profissional com a permissão Folha na clínica, e o responsável (que tem todas).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| FOL-01 | Cadastrar, editar e excluir o contrato de trabalho de cada profissional da clínica (cargo, salário base, admissão); excluir só enquanto ele não entrou em folha | Necessário para os demais |
| FOL-02 | Abrir a folha de uma competência, com um contracheque por contrato vigente; abrir de novo completa com quem entrou depois | (RF24, RF25) |
| FOL-03 | Lançar, editar e remover benefícios e adicionais no contracheque | (RF24) |
| FOL-04 | Lançar, editar e remover descontos no contracheque | (RF25) |
| FOL-05 | Calcular a rescisão (saldo de salário, aviso prévio, férias proporcionais e multa do FGTS), registrar e desfazer; o saldo do FGTS é estimado pelo contrato, ou informado pelo extrato | (RF27) |
| FOL-06 | Calcular os descontos legais de todo contracheque (INSS, IRRF, os do 13º, coparticipação do vale-transporte) e o FGTS do mês, e mostrar a conta de cada um | (RF26) |
| FOL-07 | Fechar a folha do mês: grava o salário e o cargo de cada contracheque e trava os lançamentos; não há reabertura | (RF28) |
| FOL-08 | Baixar o contracheque de cada pessoa em PDF: prévia com o mês aberto, comprovante com ele fechado | (RF29) |

## Regras

- **Nome na tela:** "Pagamentos" (item do menu, título e permissão no editor de cargos;
  20/10/2026). Não confundir com o módulo `pagamentos.md`, que é a cobrança do
  acompanhamento ao paciente.
- **Quem vê:** só a permissão Folha ou o responsável. Quem é da clínica sem a permissão
  recebe 403; quem não é, 404. O item "Folha" do painel some para quem não pode.
- **O servidor faz toda conta**, em `BigDecimal`, arredondando meio centavo para cima uma
  vez no fim. O lançamento guarda a regra (categoria, tipo, valor, quantidade), não o
  resultado: um percentual continua valendo depois de um reajuste. A tela não faz prévia.
- **Bases:** dia = salário ÷ 30, hora = salário ÷ 220, avo = salário ÷ 12. Lançamento é
  em reais por unidade (FIXO) ou percentual da base da unidade. Teto do percentual: 100%
  para desconto, 300% para provento.
- **O líquido nunca fica negativo:** a escrita que o deixaria assim é recusada, e o desconto
  recusado diz quanto ainda cabe.
- **Categorias:** descontos (falta injustificada, atraso, adiantamento, pensão alimentícia,
  outro); proventos (vale-transporte, vale-refeição, plano de saúde, adicional noturno,
  periculosidade, insalubridade, comissão, hora extra, décimo terceiro, outro). "Outro"
  exige descrição. Categoria e motivo são texto no banco (sem `CHECK`), para crescer sem
  quebrar.
- **Rescisão:** calcular não grava; registrar grava exatamente a conta mostrada, encerra o
  contrato e tira da folha aberta o contracheque vazio do mês do desligamento em diante.
  Com lançamentos nele, registrar é recusado. Desfazer devolve o contrato à vigência; o
  contracheque volta abrindo de novo a folha daquele mês.
- **Motivos:** sem justa causa (aviso de 30 dias mais 3 por ano, até 90, e multa de 40%),
  acordo (metade do aviso, multa de 20%), pedido de demissão, fim de contrato a prazo
  (saldo e férias), justa causa (só o saldo).
- **Descontos legais:** as tabelas do INSS e do IRRF ficam no código, por vigência, e valem
  pela competência; tabela antiga não sai. A incidência é da categoria (adicionais entram
  na base, benefícios e adiantamento não, pensão deduz do IRRF, 13º à parte). O FGTS é
  informativo: depósito da clínica, fora do líquido.
- **Atraso conta minutos** (divisor 13.200, 220 × 60); os gravados em horas foram
  convertidos pela migration `V4`.
- **Folha fechada** responde os totais gravados; a rescisão num mês já fechado é recusada.
- **Fora, de propósito:** reabrir a folha, o colaborador baixar o próprio contracheque,
  dependentes de IR, DSR, parcelas do 13º, férias vencidas, arts. 477 e 479, descontos
  legais sobre as verbas da rescisão.
- **Histórico:** registra que contrato e contracheque mudaram, sem valor nem categoria
  (quem lê o histórico tem a permissão Clínica, não a Folha).
- **Vínculo desativado** (CLI-Q6) não apaga contrato nem contracheque: a folha guarda o
  que foi pago.

## Entidades

Contrato de trabalho (do vínculo profissional, um por vínculo), Folha (clínica,
competência, fechada), Contracheque (folha, contrato, três totais), Lançamento
(contracheque, natureza, categoria, descrição, tipo, valor, quantidade), Rescisão (do
contrato: data, motivo, aviso indenizado, saldo do FGTS e os valores calculados).

## Critérios de aceite

- **FOL-A01** Salário de R$ 3.000,00: falta de um dia desconta R$ 100,00; atraso de 120
  minutos, R$ 27,27; hora extra de 10 horas a 150%, R$ 204,55; periculosidade, R$ 900,00.
- **FOL-A02** Admissão em 01/03/2024, desligamento sem justa causa em 18/10/2026 com aviso
  indenizado e FGTS de R$ 6.000,00: R$ 1.800,00 + R$ 3.600,00 + R$ 3.000,00 + R$ 2.400,00 =
  R$ 10.800,00. Por justa causa, R$ 1.800,00.
- **FOL-A03** Um desconto maior que o líquido é recusado e a mensagem diz quanto cabe.
- **FOL-A04** Um profissional sem a permissão Folha não vê o item e recebe 403 na API.
- **FOL-A05** Em outubro de 2026, salário de R$ 3.000,00 desconta R$ 248,60 de INSS e nada
  de IRRF; R$ 6.000,00 desconta R$ 641,51 e R$ 385,10. Acima do teto o INSS fica em R$
  988,09. R$ 4.000,00 paga R$ 114,76 de IRRF em outubro de 2025 e zero em outubro de 2026.
- **FOL-A06** Fechado o mês, um reajuste no contrato não muda o salário nem o líquido
  daquele mês, e lançar nele é recusado.
- **FOL-A07** O PDF de um mês aberto sai com a faixa de prévia; o de um mês fechado, sem.
- **FOL-A08** Sem o extrato, admissão em 01/03/2024 e desligamento sem justa causa em
  18/10/2026 com aviso indenizado, sobre R$ 3.000,00: saldo do FGTS estimado de R$
  8.492,00, multa de R$ 3.396,80.

## Situação no código

Backend completo no módulo `folha` (veio da `integra/geral`, e o RF26, o RF28 e o RF29 da
`financeiroGerente`), com testes de unidade e o `FolhaDePagamentoIT`; tabelas nas migrations
`V3` e `V4`. Telas no painel da clínica (item "Pagamentos"): mês (com o fechamento),
contracheque (com os descontos legais, a conta e o PDF), contratos e rescisão, descritas em
`docs/claude/folha-de-pagamento.md`.
