# Módulo: assinaturas

Estado: funcional fechado em 10/10/2026. Depende de: `clinicas`.

## Objetivo

Definir o que cada clínica pode usar e cobrar por isso. Cuida do catálogo de
planos, dos limites, da assinatura que torna a clínica operante e dos cupons. É
também onde nasce a porta do gateway de pagamento, que `pagamentos` reaproveita.

## Atores

Responsável pela clínica, administrador.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| ASS-01 | O administrador mantém o catálogo de planos: cria, vê, atualiza e exclui | `[D:V7]` `[V:RF19]` |
| ASS-02 | O plano define o preço e a quantidade de profissionais, pacientes, acompanhamentos, exercícios e demais informações que ocupem espaço no banco | `[T]` |
| ASS-03 | O responsável contrata um plano para a clínica ficar operante | `[T]` |
| ASS-04 | Um cupom de desconto pode ser aplicado à assinatura | `[T]` |
| ASS-05 | O cupom é percentual ou de valor fixo, tem vigência, limite total de usos, limite de usos por clínica, pode valer só para alguns planos e pode ser desativado | `[D:P9]` |
| ASS-06 | O cupom se liga a planos do catálogo, e cada uso é contado | `[D:P9]` |
| ASS-07 | O servidor recusa a ação que estoura um limite do plano | `[T]` `[D:A7]` |
| ASS-08 | A cobrança é real de ponta a ponta, mas no MVP roda sobre um gateway simulado | `[D:M1]` |

## Regras

### Gateway: porta única, implementação simulada

`[D:M1]` `[R:ASS-Q1]`

Todo o resto do sistema fala com o gateway por uma porta só, com estas
operações:

| Operação | Usada por |
|---|---|
| Criar e cancelar assinatura recorrente | `assinaturas` |
| Criar cobrança única com repasse para a conta de uma clínica | `pagamentos` |
| Cadastrar a conta de recebimento de uma clínica | `pagamentos` |
| Reembolsar uma cobrança | `pagamentos` |
| Receber avisos: pago, recusado, reembolsado, renovação paga, renovação falhou | os dois |

No MVP a porta tem uma implementação **simulada**:

- Cada cobrança ganha uma página de pagamento de teste, com os botões de aprovar
  e recusar, e os meios Pix e cartão como rótulos.
- Aprovar ou recusar dispara o mesmo aviso que um gateway de verdade mandaria. O
  sistema reage só ao aviso, nunca ao clique: assim o caminho testado é o mesmo
  que vai valer depois.
- Renovações são aprovadas sozinhas. Um controle de teste permite forçar a falha
  de uma renovação.
- Nenhum dinheiro circula. Enquanto o gateway simulado está ligado, toda tela de
  pagamento mostra que o ambiente é de teste.

Trocar pelo gateway de verdade é escrever outra implementação da mesma porta.
As regras deste módulo e de `pagamentos` não mudam. Qual gateway será é decisão
para quando o MVP estiver de pé.

### Planos

`[R:ASS-Q3]` `[R:ASS-Q6]` `[R:ASS-Q9]` `[R:ASS-P2]`

- Um plano tem nome, descrição, preço mensal e quatro limites: profissionais,
  pacientes, acompanhamentos e exercícios. Não há limite de armazenamento no
  MVP, porque vídeo é link.
- Preço zero é permitido. É assim que o administrador oferece um plano gratuito,
  se quiser. Não existe período de teste.
- Um plano com assinatura vigente não é excluído: ele é retirado do catálogo e
  deixa de aceitar contratação nova.
- Preço novo vale para cada assinatura na renovação seguinte dela.
- Limite de um plano com assinatura vigente pode aumentar, mas não diminuir.
  Para reduzir, cria-se outro plano.

### O que conta em cada limite

`[R:ASS-Q5]`

| Limite | Conta |
|---|---|
| Profissionais | Vínculos de profissional ativos, incluindo o responsável |
| Pacientes | Vínculos de paciente ativos |
| Acompanhamentos | Os que estão em aberto: propostos, aguardando pagamento e ativos. A conferência é feita quando o profissional propõe |
| Exercícios | Os não arquivados |

O responsável vê o plano atual e quanto de cada limite já usou. `[R:ASS-P1]`

### Assinatura

`[R:ASS-Q2]` `[R:ASS-Q4]` `[R:ASS-Q7]`

| Situação | Quando | Clínica |
|---|---|---|
| Aguardando pagamento | O responsável escolheu um plano pago e ainda não pagou | Não operante |
| Ativa | Pagamento confirmado, ou plano de preço zero | Operante |
| Em atraso | Uma renovação falhou; dura 7 dias | Operante, com aviso ao responsável |
| Vencida | A carência acabou sem pagamento, ou o período cancelado terminou | Não operante |
| Cancelada | O responsável cancelou | Operante até o fim do período já pago |

- O ciclo é mensal e renova sozinho.
- Só o responsável contrata, troca e cancela.
- Trocar de plano vale na hora e abre um ciclo novo, com o preço cheio do plano
  novo. Não há crédito do período anterior no MVP.
- Trocar para um plano com limite menor que o uso atual é recusado, e a resposta
  diz o que excede.
- O que acontece com a equipe e os pacientes de uma clínica não operante está em
  [clinicas](clinicas.md), em "Estados da clínica".

### Cupom

`[D:P9]` `[R:ASS-Q8]` `[R:ASS-P3]`

- O cupom é informado na contratação ou na troca de plano.
- O desconto vale só na primeira cobrança daquele ciclo novo. As renovações
  cobram o preço cheio.
- É recusado o cupom desativado, fora da vigência, com o limite total atingido,
  com o limite daquela clínica atingido, ou que não vale para o plano escolhido.
- Data vazia e limite vazio querem dizer sem restrição.
- O valor com desconto nunca fica abaixo de zero.
- O uso é contado quando o pagamento é confirmado, não quando o código é
  digitado.

### Fora do MVP

Nota fiscal `[R:ASS-Q10]`, cobrança anual, período de teste e cálculo
proporcional na troca de plano.

## Entidades

| Entidade | Campos |
|---|---|
| Plano | nome, descrição, preço mensal, máximo de profissionais, de pacientes, de acompanhamentos, de exercícios, no catálogo |
| Assinatura | clínica, plano, início do ciclo, fim do ciclo, situação, identificação no gateway |
| Cobrança de assinatura | assinatura, valor cheio, desconto, valor cobrado, cupom, situação, paga em |
| Cupom | código, descrição, tipo, valor do desconto, início, fim, limite total, limite por clínica, ativo, planos a que se aplica |
| Uso de cupom | cupom, clínica, cobrança, quando |

## Tempo real

- A clínica passa a ser operante, ou deixa de ser.
- A assinatura entrou em atraso.
- Um limite do plano foi atingido.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| ASS-Q1 | Gateway e meios | Porta única com implementação simulada no MVP; Pix e cartão como rótulos. O gateway de verdade se escolhe depois |
| ASS-Q2 | Ciclo | Mensal, com renovação automática |
| ASS-Q3 | Plano gratuito ou teste | Plano de preço zero é permitido; não há período de teste |
| ASS-Q4 | Assinatura vencida | 7 dias de carência, depois a clínica deixa de ser operante: equipe só lê, paciente segue executando |
| ASS-Q5 | O que os limites contam | Itens ativos |
| ASS-Q6 | "Demais informações que ocupam espaço" | No MVP, só os quatro limites. Vídeo é link e não ocupa espaço |
| ASS-Q7 | Trocar para plano menor | Recusado enquanto o uso exceder o plano novo |
| ASS-Q8 | Duração do desconto | Só a primeira cobrança |
| ASS-Q9 | Mudar preço ou limite de plano em uso | Preço vale na renovação seguinte; limite só aumenta |
| ASS-Q10 | Nota fiscal | Fora do MVP |
| ASS-P1 | Tela de consumo | O responsável vê quanto usou de cada limite |
| ASS-P2 | Excluir plano em uso | Retira do catálogo em vez de excluir |
| ASS-P3 | Cupom sem data ou limite | Sem restrição |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **ASS-A01** A clínica só é operante com a assinatura ativa, em atraso, ou cancelada ainda
  dentro do período pago. Em qualquer outra situação ela não é operante.
- **ASS-A02** Contratar um plano de preço zero torna a clínica operante sem passar pela
  página de pagamento.
- **ASS-A03** Clicar em aprovar na página de teste não muda nada sozinho: a assinatura só
  fica ativa quando o aviso do gateway chega.
- **ASS-A04** O mesmo aviso recebido duas vezes não cobra nem ativa duas vezes.
- **ASS-A05** Contratar com um cupom válido cobra o valor com desconto e soma um uso quando
  o pagamento é confirmado; a renovação seguinte cobra o preço cheio.
- **ASS-A06** Um cupom fora da vigência, desativado, esgotado ou de outro plano é recusado,
  com um código de erro diferente para cada caso.
- **ASS-A07** Uma renovação que falha deixa a assinatura em atraso; 7 dias depois, sem
  pagamento, a clínica deixa de ser operante.
- **ASS-A08** Com o limite de exercícios atingido, criar mais um exercício é recusado pelo
  servidor.
- **ASS-A09** Trocar para um plano menor que o uso atual é recusado, e a resposta lista o
  que excede.
- **ASS-A10** Reduzir o limite de um plano com assinatura vigente é recusado.
- **ASS-A11** A clínica vê a mudança de operante para não operante sem recarregar a página.
- **ASS-A12** Com o gateway simulado ligado, toda tela de pagamento mostra o aviso de
  ambiente de teste.

## Situação no código

Medida em 17/10/2026 sobre `services/`. O plano é o de
[assinaturas](../../docs/superpowers/plans/2026-10-17-04-assinaturas.md).

| Requisito | Situação | Evidência e lacuna |
|---|---|---|
| ASS-01, ASS-02, ASS-03, ASS-07, ASS-08 | Ausente | Não há plano, assinatura, limite nem gateway |
| ASS-04, ASS-05 | Parcial | `Cupom` tem tipo, desconto, vigência, limites e ativo, com `@Check` no banco; a administração faz o CRUD (`/api/admin/cupons`) |
| ASS-06 | Divergente | `Cupom.planos` é uma lista de nomes (`cupom_planos.plano`), sem chave para um plano; não existe `UsoDeCupom` |

O que se aproveita: as regras de consistência do cupom (percentual até 100, início
antes do fim, limite por clínica não maior que o total) já estão no `@Check` e em
`CupomRequestTest`, e viram migration.
