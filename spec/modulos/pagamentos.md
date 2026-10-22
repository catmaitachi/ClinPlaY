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
| PAG-04 | A cobrança é real de ponta a ponta, sobre o Mercado Pago em sandbox: nenhum dinheiro circula enquanto as credenciais forem de teste | `[D:M1]` revista em 20/10/2026 |

O texto original diz "cobrado do profissional". A leitura aprovada é cobrado do
paciente. `[D:V11]`

## Regras

### Gateway

`[D:M1]` `[R:PAG-Q1]` O gateway é o **Mercado Pago**, no modo marketplace com o
Checkout Pro (a página de pagamento é a dele, com Pix e cartão). No MVP ele roda em
**sandbox** (`MERCADOPAGO_TESTE=true`, credenciais de teste): nenhum dinheiro circula,
e passar para produção é trocar credenciais. O sistema reage à confirmação do
gateway, nunca ao clique nem à volta do paciente. A porta `GatewayDePagamento` nasce
neste módulo; assinaturas a reaproveita. A demonstração (`?demo=`) segue com um
gateway simulado no navegador. Decisão do grupo, aprovada pelo Lucas em 20/10/2026.

### Conta de recebimento

`[R:PAG-Q4]`

- O responsável **conecta a conta do Mercado Pago da clínica** (autoriza o
  aplicativo do ClinPlaY, por OAuth). O Mercado Pago não repassa a uma chave Pix
  qualquer; é a conexão que faz o valor cair na conta da clínica (PAG-03). Titular e
  documento são os da conta do Mercado Pago, verificados por ele. Autorizar já é a
  aprovação.
- A credencial da clínica só fica guardada cifrada. Trocar de conta não muda o
  destino de uma cobrança já criada: ela guarda a conta que valia quando nasceu.
- Sem conta de recebimento conectada, o servidor recusa registrar preço em um
  acompanhamento daquela clínica.

### Do preço ao início

`[R:PAG-Q5]` `[R:PAG-Q9]` `[R:PAG-Q3]`

1. O profissional cria o acompanhamento com um preço, em reais, maior que
   zero, e já com os exercícios.
2. O acompanhamento passa a "aguardando pagamento" na criação, se o paciente
   tem conta, ou quando o paciente aceita o convite da clínica, se não tem
   (revisto em 22/10/2026, ACO-L1). Os exercícios ficam cadastrados, mas nada
   libera antes do pagamento.
3. A cobrança única, com repasse para a conta da clínica, nasce quando o
   paciente toca em "Pagar", e não na criação: assim uma falha do gateway nunca
   impede o profissional de criar o acompanhamento. Tocar de novo reaproveita a
   cobrança aberta.
4. O paciente paga na página de pagamento, por Pix ou cartão.
5. O aviso de "pago" chega do gateway, e o acompanhamento passa a ativo.
6. Os 7 dias para pagar contam de quando o acompanhamento passou a aguardar o
   pagamento. Passado o prazo, a cobrança aberta expira e o acompanhamento é
   cancelado, com ou sem cobrança criada. O profissional pode criar de novo.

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
| Conta de recebimento | clínica, situação (aprovada, desconectada, revogada), identificação no gateway (a conta do Mercado Pago), credencial cifrada, quem conectou e quando |

## Tempo real

Até o tempo real da fundação existir, as telas releem o pagamento a cada 15
segundos enquanto há resposta do gateway a caminho; quando ele existir, o evento
troca a pergunta e as telas não mudam.

- O pagamento foi confirmado e o acompanhamento começou, para o paciente e para
  o profissional.
- A cobrança expirou.
- O pagamento foi reembolsado.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| PAG-Q1 | Gateway | Mercado Pago em sandbox (revista em 20/10/2026); a porta nasce aqui e assinaturas a reaproveita |
| PAG-Q2 | Taxa da plataforma | Nenhuma no MVP |
| PAG-Q3 | Meios de pagamento | Pix e cartão |
| PAG-Q4 | Conta de recebimento | O responsável conecta a conta do Mercado Pago da clínica (OAuth); sem ela não há preço (revista em 20/10/2026) |
| PAG-Q5 | Única ou recorrente | Única, no início |
| PAG-Q6 | Reembolso | Integral, só pelo responsável, e finaliza o acompanhamento |
| PAG-Q7 | CPF do paciente | Não é pedido no MVP |
| PAG-Q8 | Recebido por fora | O profissional pode marcar, com registro no histórico |
| PAG-Q9 | Prazo para pagar | 7 dias, contados de quando o acompanhamento passou a aguardar o pagamento (revisto em 22/10/2026); depois a cobrança aberta expira e o acompanhamento é cancelado |
| PAG-P1 | Dado de cartão | Nunca é guardado pelo servidor |
| PAG-P2 | Aviso repetido | Sem efeito na segunda vez |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **PAG-A01** Um acompanhamento sem preço começa sem nenhuma cobrança.
- **PAG-A02** Registrar preço numa clínica sem conta de recebimento aprovada é recusado.
- **PAG-A03** Um acompanhamento com preço fica aguardando até a chegada do aviso de pago;
  clicar em aprovar na página de teste não o ativa sozinho.
- **PAG-A04** A confirmação inicia o acompanhamento, e paciente e profissional veem isso sem
  recarregar a página.
- **PAG-A05** O mesmo aviso de pagamento recebido duas vezes não inicia nem cobra duas
  vezes.
- **PAG-A06** O valor pago é destinado à conta da clínica daquele acompanhamento, e a
  nenhuma outra.
- **PAG-A07** Um acompanhamento que aguarda pagamento há mais de 7 dias é cancelado, e a
  cobrança aberta, se houver, expira.
- **PAG-A11** Criar um acompanhamento com preço não cria cobrança; ela nasce quando o
  paciente toca em "Pagar", e tocar de novo reaproveita a mesma.
- **PAG-A08** Marcar como recebido por fora ativa o acompanhamento, cancela a cobrança e
  aparece no histórico.
- **PAG-A09** Um profissional que não é o responsável recebe 403 ao tentar reembolsar.
- **PAG-A10** Reembolsar finaliza o acompanhamento.

## Situação no código

**Implementado em 20/10/2026**, portado do Isaias (repositório da disciplina, commits
`816ea16`, `b1061f8`, `a10962d` e `14dc58b`): `modules/pagamentos` no servidor (migration
V8), a porta `CobrancaDoAcompanhamento` em `acompanhamentos`, e as telas no painel e no
lado do paciente. Os critérios PAG-A01 a PAG-A10 estão em `PagamentoServiceTest` e o
fluxo pelas rotas em `PagamentosIT`. Detalhes em
[`docs/claude/pagamentos.md`](../../docs/claude/pagamentos.md).
