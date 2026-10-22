# Módulo: notificacoes

Estado: funcional fechado em 10/10/2026. Depende de: `acompanhamentos`.

## Objetivo

Lembrar o paciente de fazer o exercício quando ele fica disponível, sem virar
ruído.

## Atores

Paciente.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| NOT-01 | O paciente pode optar por receber notificação push de lembrete para realizar os exercícios quando estiverem disponíveis | `[T]` |
| NOT-02 | O sistema toma cuidado para não acumular muitas notificações | `[T]` |
| NOT-03 | As preferências de notificação têm opções gerais, da conta, e específicas, por clínica | `[D:V13]` `[V:RF07]` |
| NOT-04 | "Disponível" quer dizer que o intervalo do exercício passou e ele foi liberado | `[D:ACO-Q1]` |
| NOT-05 | O envio serve à web na primeira versão e ao app depois, sem o resto do módulo mudar | `[D:S1]` |
| NOT-06 | O sistema manda mensagens ao usuário pelos contatos dele, por e-mail e por WhatsApp, num serviço só | `[D:NOT-L1]` |
| NOT-07 | O usuário só recebe notificação num contato confirmado; o convite para quem ainda não tem conta é a exceção | `[D:NOT-L1]` |

## Regras

### Um lembrete por dia

`[R:NOT-Q2]` `[R:NOT-Q3]` `[R:NOT-Q7]`

Como os intervalos são em dias e viram à meia-noite, tudo o que libera num dia
libera junto. Por isso a regra de não acumular é simples:

- O paciente recebe **no máximo um lembrete por dia**, no horário que ele
  escolheu. O padrão é 9h, no fuso do aparelho dele.
- O lembrete só sai se, naquele horário, existir pelo menos um exercício
  liberado e ainda não feito.
- Ele é um só, para todas as clínicas e todos os exercícios. Um lembrete novo
  substitui o do dia anterior que não foi aberto, em vez de empilhar.
- Quando algum prazo acaba naquele dia, o texto avisa que a streak está em
  jogo. Não existe uma segunda notificação para isso.

### Preferências

`[D:V13]` `[R:NOT-P1]` `[R:NOT-P2]` `[R:NOT-Q6]`

| Nível | Opções |
|---|---|
| Geral, da conta | Lembretes ligados ou desligados; horário do lembrete |
| Específica, por clínica | Lembretes daquela clínica ligados ou desligados |

- O padrão é desligado. Só recebe quem optou.
- Com o geral desligado, nada sai. Com o geral ligado, a opção da clínica
  decide se os exercícios dela entram na conta do lembrete.
- Os tipos "avisos financeiros" e "novidades" do diagrama antigo não existem no
  MVP.

### Canal

`[D:S1]` `[R:NOT-Q1]` `[R:NOT-Q5]`

- No MVP o lembrete é o push do navegador. No iPhone ele só funciona com o site
  adicionado à tela de início, e a tela de preferências explica como fazer isso.
- A permissão do navegador é pedida só quando o paciente liga os lembretes,
  nunca ao abrir o site.
- Cada aparelho em que o paciente ligou os lembretes recebe.
- Não há lembrete por e-mail nem por WhatsApp no MVP.

### Mensagens por e-mail e WhatsApp

`[D:NOT-L1]` Decisão do Lucas em 22/10/2026.

- Um **serviço de mensagens** manda texto ao usuário pelos contatos dele, com
  dois canais: **e-mail** (pelo Resend) e **WhatsApp** (pela Meta Cloud API, com
  modelos de mensagem aprovados). Não há SMS.
- Ele tem dois usos:
  - **Convite**, para quem ainda não tem conta: vai para o contato que quem
    convidou informou, em todo canal que houver, sem confirmação (ver
    [clinicas](clinicas.md)).
  - **Notificação**, para quem tem conta: vai só para os contatos
    **confirmados** da conta. Contato não confirmado não recebe nada.
- O e-mail nasce confirmado: o cadastro só termina com o código enviado a ele.
  O telefone é confirmado no perfil, com um código de 6 dígitos enviado pelo
  WhatsApp, válido por 10 minutos, com limite de tentativas e de reenvios.
- Trocar o e-mail ou o telefone desconfirma o contato trocado.
- Sem o canal configurado (desenvolvimento, testes, demonstração), o envio só é
  registrado, e quem enviou vê que não saiu.
- O lembrete diário continua sendo push. Que notificações usam e-mail e
  WhatsApp, e se o paciente escolhe o canal, fica para quando cada uma for
  desenhada.

### Texto

`[R:NOT-P3]` A notificação aparece na tela bloqueada, então o texto não diz o
nome da clínica, do exercício nem do profissional. Ele diz só que há exercícios
para hoje e, quando for o caso, a streak.

### Profissional

`[R:NOT-Q4]` O profissional não recebe push no MVP. Ele vê o que chega em tempo
real dentro do sistema, com marcas do que ainda não viu.

## Entidades

| Entidade | Campos |
|---|---|
| Preferência de notificação | conta, clínica (vazia quando é a geral), lembretes ligados, horário (só na geral) |
| Inscrição de push | conta, aparelho, endereço de entrega, criada em |
| Contato confirmado | na conta: quando o e-mail e o telefone foram confirmados |
| Código de confirmação | conta, telefone, código (guardado como hash), validade, tentativas, enviado em |

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| NOT-Q1 | Push do navegador com a limitação do iPhone, ou esperar o app | Push do navegador já no MVP, com a explicação na tela |
| NOT-Q2 | Regra de não acumular | No máximo um lembrete por dia, que substitui o anterior |
| NOT-Q3 | Horário | O paciente escolhe; o padrão é 9h |
| NOT-Q4 | Push para o profissional | Não no MVP |
| NOT-Q5 | Outros canais | Revista em 22/10/2026 pela NOT-L1: e-mail e WhatsApp, pelo serviço de mensagens |
| NOT-L1 | Serviço de mensagens (Lucas, 22/10/2026) | E-mail pelo Resend e WhatsApp pela Meta Cloud API; notificação só em contato confirmado; o convite para quem não tem conta é a exceção; telefone confirmado por código pelo WhatsApp no perfil |
| NOT-Q6 | Avisos financeiros e novidades | Fora do MVP |
| NOT-Q7 | Lembrete de streak | Não há notificação separada; o lembrete do dia menciona a streak |
| NOT-P1 | Padrão | Desligado |
| NOT-P2 | Geral e específica | O geral desligado cala tudo; ligado, a opção de cada clínica decide |
| NOT-P3 | Texto da notificação | Sem nome de clínica, exercício ou profissional |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **NOT-A01** Um paciente que não optou não recebe nenhum push.
- **NOT-A02** Um paciente com exercícios liberados em três clínicas recebe um lembrete só.
- **NOT-A03** Sem nenhum exercício liberado e não feito no horário escolhido, nenhum
  lembrete sai.
- **NOT-A04** Desligar os lembretes de uma clínica tira os exercícios dela da conta; se só
  ela tinha exercício liberado, nenhum lembrete sai.
- **NOT-A05** Um exercício cujo intervalo ainda não passou não gera lembrete.
- **NOT-A06** Um exercício de acompanhamento suspenso não gera lembrete.
- **NOT-A07** O lembrete de hoje substitui o de ontem que não foi aberto.
- **NOT-A08** O texto da notificação não contém o nome de nenhuma clínica, exercício ou
  profissional.
- **NOT-A09** O navegador só pede a permissão de notificação depois de o paciente ligar os
  lembretes.
- **NOT-A10** Uma notificação para uma conta com o telefone não confirmado não sai pelo
  WhatsApp; com o e-mail confirmado, sai pelo e-mail.
- **NOT-A11** O convite para quem não tem conta sai pelo e-mail e pelo WhatsApp informados,
  sem confirmação.
- **NOT-A12** O código certo, dentro de 10 minutos, confirma o telefone; o errado, o
  vencido ou o que passou do limite de tentativas é recusado.
- **NOT-A13** Trocar o telefone desconfirma o telefone.

## Situação no código

O serviço de mensagens e o contato confirmado (NOT-06, NOT-07, NOT-A10 a NOT-A13) estão
feitos desde 22/10/2026: `modules/mensagens` e `docs/claude/mensagens.md`. O lembrete por
push (NOT-01 a NOT-05) continua ausente:

Medida em 17/10/2026 sobre `services/`: **módulo ausente**. Não há entidade, rota
de API nem tela. O que se aproveita: a tela de preferências (`features/profile/components/PreferenciasSecao`) é o lugar onde entram as opções de lembrete. O plano é o de
[notificacoes](../../docs/superpowers/plans/2026-10-17-11-notificacoes.md).
