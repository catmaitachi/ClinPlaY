# Módulo: pagamentos

Estado: funcional fechado em 10/10/2026. Depende de: `acompanhamentos`,
`assinaturas`.

## Objetivo

Cobrar do paciente o preço que o profissional registrou para o acompanhamento e
entregar o valor à clínica.

## Atores

Profissional (registra o preço), paciente (paga), responsável pela clínica
(recebe e reembolsa).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| PAG-01 | Registrar o preço do acompanhamento é opcional para o profissional | `[T]` |
| PAG-02 | Havendo preço, ele é cobrado do paciente para o acompanhamento começar | `[T]` `[D:V11]` |
| PAG-03 | O valor é enviado para a conta da clínica | `[T]` |
| PAG-04 | A cobrança é real de ponta a ponta, mas no MVP roda sobre o gateway simulado | `[D:M1]` |

O texto original diz "cobrado do profissional". A leitura aprovada é cobrado do
paciente. `[D:V11]`

## Regras

### Gateway

`[D:M1]` `[R:PAG-Q1]` Este módulo usa a porta do gateway definida em
[assinaturas](assinaturas.md). No MVP ela é simulada: a página de pagamento é de
teste, nenhum dinheiro circula, e o sistema reage só ao aviso do gateway.

### Conta de recebimento

`[R:PAG-Q4]`

- O responsável cadastra a conta de recebimento da clínica: titular, documento e
  chave Pix.
- No gateway simulado ela é aprovada na hora. Com um gateway de verdade, a
  aprovação passa a depender dele.
- Sem conta de recebimento aprovada, o servidor recusa registrar preço em um
  acompanhamento daquela clínica.

### Do preço ao início

`[R:PAG-Q5]` `[R:PAG-Q9]` `[R:PAG-Q3]`

1. O profissional propõe o acompanhamento com um preço, em reais, maior que
   zero.
2. O paciente aceita. O acompanhamento passa a "aguardando pagamento" e uma
   cobrança única é criada, com repasse para a conta da clínica.
3. O paciente paga na página de pagamento, por Pix ou cartão.
4. O aviso de "pago" chega do gateway, e o acompanhamento passa a ativo.
5. Se a cobrança não for paga em 7 dias, ela expira e o acompanhamento é
   cancelado. O profissional pode propor de novo.

A cobrança é uma só, no início. Não há cobrança recorrente por acompanhamento no
MVP.

### Valor e taxa

`[R:PAG-Q2]` A plataforma não retém taxa no MVP: o valor inteiro vai para a
clínica.

### Recebido fora da plataforma

`[R:PAG-Q8]` Enquanto o acompanhamento está aguardando pagamento, o profissional
pode marcar que recebeu por fora. A cobrança é cancelada, o acompanhamento passa
a ativo, e o histórico da clínica registra quem marcou. O pagamento fica com o
método "fora da plataforma".

### Reembolso

`[R:PAG-Q6]`

- Só o responsável reembolsa.
- O reembolso é sempre do valor inteiro.
- Reembolsar finaliza o acompanhamento e entra no histórico.
- Pagamento marcado como recebido por fora não tem reembolso pela plataforma.

### Dados do paciente

`[R:PAG-Q7]` O paciente não informa CPF no MVP. Se o gateway de verdade exigir,
o CPF passa a ser pedido na hora de pagar, não no cadastro.

### Outras regras

- O servidor nunca guarda dado de cartão. `[R:PAG-P1]`
- O mesmo aviso recebido duas vezes não tem efeito na segunda. `[R:PAG-P2]`
- O paciente vê os próprios pagamentos. O responsável vê os da clínica. O
  profissional vê a situação do pagamento dos acompanhamentos dele.

## Entidades

| Entidade | Campos |
|---|---|
| Pagamento | acompanhamento, valor, método (Pix, cartão, fora da plataforma), situação (pendente, pago, expirado, cancelado, reembolsado), pago em, identificação no gateway |
| Conta de recebimento | clínica, titular, documento, chave Pix, situação, identificação no gateway |

## Tempo real

- O pagamento foi confirmado e o acompanhamento começou, para o paciente e para
  o profissional.
- A cobrança expirou.
- O pagamento foi reembolsado.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| PAG-Q1 | Gateway | A mesma porta de `assinaturas`, simulada no MVP |
| PAG-Q2 | Taxa da plataforma | Nenhuma no MVP |
| PAG-Q3 | Meios de pagamento | Pix e cartão |
| PAG-Q4 | Conta de recebimento | O responsável cadastra titular, documento e chave Pix; sem ela aprovada não há preço |
| PAG-Q5 | Única ou recorrente | Única, no início |
| PAG-Q6 | Reembolso | Integral, só pelo responsável, e finaliza o acompanhamento |
| PAG-Q7 | CPF do paciente | Não é pedido no MVP |
| PAG-Q8 | Recebido por fora | O profissional pode marcar, com registro no histórico |
| PAG-Q9 | Prazo para pagar | 7 dias; depois a cobrança expira e o acompanhamento é cancelado |
| PAG-P1 | Dado de cartão | Nunca é guardado pelo servidor |
| PAG-P2 | Aviso repetido | Sem efeito na segunda vez |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **PAG-A01** Um acompanhamento sem preço começa, depois do aceite, sem nenhuma cobrança.
- **PAG-A02** Registrar preço numa clínica sem conta de recebimento aprovada é recusado.
- **PAG-A03** Um acompanhamento com preço fica aguardando até a chegada do aviso de pago;
  clicar em aprovar na página de teste não o ativa sozinho.
- **PAG-A04** A confirmação inicia o acompanhamento, e paciente e profissional veem isso sem
  recarregar a página.
- **PAG-A05** O mesmo aviso de pagamento recebido duas vezes não inicia nem cobra duas
  vezes.
- **PAG-A06** O valor pago é destinado à conta da clínica daquele acompanhamento, e a
  nenhuma outra.
- **PAG-A07** Uma cobrança sem pagamento por 7 dias expira, e o acompanhamento passa a
  cancelado.
- **PAG-A08** Marcar como recebido por fora ativa o acompanhamento, cancela a cobrança e
  aparece no histórico.
- **PAG-A09** Um profissional que não é o responsável recebe 403 ao tentar reembolsar.
- **PAG-A10** Reembolsar finaliza o acompanhamento.

## Situação no código

Medida em 17/10/2026 sobre `services/`: **módulo ausente**. Não há entidade, rota
de API nem tela. O que se aproveita: nada de domínio. O plano é o de
[pagamentos](../../docs/superpowers/plans/2026-10-17-10-pagamentos.md).
