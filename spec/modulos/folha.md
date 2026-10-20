# Módulo: folha de pagamento

Estado: entrou na spec em 19/10/2026, pela revisão da decisão V1. Depende de: `clinicas`.

A folha estava fora (V1, 10/10/2026). A lista de requisitos da disciplina continua
pedindo os RF24 a RF29, e o Davi construiu os RF24, RF25 e RF27 na `integra/geral`. Em
19/10/2026 o Lucas decidiu que ela entra **isolada**: atrás de uma permissão própria do
cargo, fora do núcleo do produto (o tratamento em casa), sem tocar nas regras dos outros
módulos. Os números de RF entre parênteses são os da lista da disciplina; na spec, RF25
é outra coisa (os documentos do administrador, `administracao.md`).

## Objetivo

Dar ao responsável pela clínica um lugar para os contratos de trabalho da equipe, a folha
do mês com benefícios, adicionais e descontos, e o cálculo da rescisão.

## Atores

Profissional com a permissão Folha na clínica, e o responsável (que tem todas).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| FOL-01 | Cadastrar, editar e excluir o contrato de trabalho de cada profissional da clínica (cargo, salário base, admissão); excluir só enquanto ele não entrou em folha | Necessário para os demais |
| FOL-02 | Abrir a folha de uma competência, com um contracheque por contrato vigente; abrir de novo completa com quem entrou depois | (RF24, RF25) |
| FOL-03 | Lançar, editar e remover benefícios e adicionais no contracheque | (RF24) |
| FOL-04 | Lançar, editar e remover descontos no contracheque | (RF25) |
| FOL-05 | Calcular a rescisão (saldo de salário, aviso prévio, férias proporcionais e multa do FGTS), registrar e desfazer | (RF27) |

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
- **Fora, de propósito:** fechar a folha e o contracheque em PDF (RF28, RF29), INSS e IRRF
  (RF26), DSR, parcelas do 13º, férias vencidas, arts. 477 e 479.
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

- **FOL-A01** Salário de R$ 3.000,00: falta de um dia desconta R$ 100,00; atraso de 2
  horas, R$ 27,27; hora extra de 10 horas a 150%, R$ 204,55; periculosidade, R$ 900,00.
- **FOL-A02** Admissão em 01/03/2024, desligamento sem justa causa em 18/10/2026 com aviso
  indenizado e FGTS de R$ 6.000,00: R$ 1.800,00 + R$ 3.600,00 + R$ 3.000,00 + R$ 2.400,00 =
  R$ 10.800,00. Por justa causa, R$ 1.800,00.
- **FOL-A03** Um desconto maior que o líquido é recusado e a mensagem diz quanto cabe.
- **FOL-A04** Um profissional sem a permissão Folha não vê o item e recebe 403 na API.

## Situação no código

Backend completo no módulo `folha` (veio da `integra/geral`), com testes de unidade e o
`FolhaDePagamentoIT`; tabelas na migration `V3`. Telas no painel da clínica (item
"Folha"): mês, contracheque, contratos e rescisão, descritas em
`docs/claude/folha-de-pagamento.md`.
