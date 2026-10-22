# Módulo: clinicas

Estado: funcional fechado em 10/10/2026. Depende de: `identidade`.

## Objetivo

Dar ao profissional um espaço de trabalho e controlar quem faz parte dele. Cuida
da clínica, da busca, dos vínculos de profissionais e pacientes, das permissões e
do histórico de eventos.

## Atores

Profissional, responsável pela clínica, profissional com permissão, paciente.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| CLI-01 | O profissional cria a própria clínica | `[T]` |
| CLI-02 | Um profissional pode se vincular a várias clínicas e ter várias | `[T]` |
| CLI-03 | Um paciente pode se vincular a várias clínicas | `[T]` |
| CLI-04 | A clínica tem nome, CNPJ, tag, UF, cidade e especialidade | `[DC]` |
| CLI-05 | O responsável altera as informações da clínica | `[T]` |
| CLI-06 | O responsável torna a clínica pública ou privada para pesquisas | `[T]` |
| CLI-07 | O paciente pesquisa clínicas públicas | `[T]` |
| CLI-08 | Quem tem a permissão convida profissionais e pacientes; o sistema envia o link do convite para o contato da pessoa | `[T]` `[D:CLI-L1]` |
| CLI-09 | Uma pessoa solicita vínculo com uma clínica | `[V:RF06]` |
| CLI-10 | Todo vínculo exige uma aprovação: o convite precisa do aceite do convidado, e a solicitação precisa da aprovação da clínica | `[D:V3]` |
| CLI-18 | O profissional cadastra um paciente sem conta, só com nome e contato; ele fica na clínica e pode ser usado na agenda e nos acompanhamentos | `[D:CLI-L1]` |
| CLI-11 | O responsável gerencia as permissões dos outros profissionais | `[T]` |
| CLI-12 | Quem tem permissão aprova e recusa solicitações, vê pacientes e equipe, e ativa ou desativa um vínculo | `[V:RF15]` `[V:RF16]` |
| CLI-13 | A pessoa vê as clínicas a que está vinculada e pode se desvincular | `[V:RF06]` |
| CLI-14 | A clínica tem um histórico de eventos, visível ao responsável e a quem tem permissão | `[D:V6]` `[V:RF18]` |
| CLI-15 | O responsável pode excluir a clínica | `[V:RF17]` |
| CLI-16 | A clínica só fica operante com um plano contratado | `[T]` |
| CLI-17 | O número de profissionais e de pacientes respeita o limite do plano | `[T]` |

## Regras

### Dados da clínica

`[R:CLI-Q1]` `[R:CLI-P5]`

| Campo | Obrigatório | Observação |
|---|---|---|
| Nome | Sim | |
| Tag | Sim | Identificador curto e único, escolhido pelo responsável. De 3 a 30 caracteres: letras minúsculas, números e hífen. É por ela que alguém acha a clínica certa entre nomes parecidos |
| CNPJ | Não | Muito profissional atende sem CNPJ. Quando informado, é validado e único |
| UF e cidade | Sim | |
| Especialidade | Sim | |
| Pública ou privada | Sim | Nasce privada |
| Fuso horário | Sim | Nasce no horário de Brasília. É por ele que os dias viram |

### Estados da clínica

`[R:ASS-Q4]` `[R:ADM-Q3]`

| Estado | Quando | Equipe | Paciente |
|---|---|---|---|
| Operante | Assinatura ativa, em atraso dentro da carência, ou cancelada ainda dentro do período pago | Tudo o que as permissões permitem | Executa e dá feedback |
| Não operante | Sem assinatura, ou assinatura vencida | Só leitura. Pode editar os dados da clínica e contratar plano | Continua executando o que já está prescrito |
| Desativada | O administrador desativou | Sem acesso; vê só o aviso | Sem acesso; acompanhamentos suspensos |

Clínica não operante ou desativada não aparece na busca. O tratamento do
paciente não para por causa do atraso da clínica: é o que justifica a segunda
linha.

### Busca

`[R:CLI-P2]` `[R:CLI-P3]` `[R:CLI-Q5]`

- Paciente e profissional pesquisam clínicas públicas e operantes por nome, tag,
  cidade, UF e especialidade.
- O resultado mostra só nome, tag, cidade, UF e especialidade.
- Clínica privada não aparece na busca e não aceita solicitação: só entra nela
  quem for convidado.

### Paciente da clínica, com ou sem conta

`[D:CLI-L1]` Decisão do Lucas em 22/10/2026: quem o profissional cadastra só com
nome e contato **fica na clínica**, para ser usado de novo, e não só naquela
consulta.

- O **paciente da clínica** é o paciente como a clínica o conhece. Ele tem conta
  (está ligado a uma conta de paciente) ou não tem (é só um nome e um contato:
  telefone, e-mail ou os dois, pelo menos um).
- Quem cria acompanhamento ou marca consulta pode cadastrar um paciente sem
  conta ali mesmo. Quem tem a permissão de pacientes também o cadastra pela
  lista de Pacientes.
- Um mesmo telefone ou e-mail não vira dois pacientes sem conta na mesma
  clínica: o cadastro reaproveita o que já existe.
- O paciente sem conta aparece na lista de Pacientes, com a etiqueta "Sem conta"
  e o estado do convite, e nas buscas de paciente da agenda e do acompanhamento.
- Ele não entra no sistema, não vê nada e não recebe notificação. A única
  mensagem que recebe é o convite.
- Ele não conta no limite de pacientes do plano: passa a contar quando aceita o
  convite, como qualquer vínculo (o limite é conferido na aprovação).
- Editar o contato e convidar o paciente sem conta é de qualquer profissional ativo
  da clínica: o contato só serve para o convite, e ninguém entra sem aceitá-lo. Pela
  lista de Pacientes, o "Convidar" de alguém novo continua sendo da permissão de
  pacientes.

### Vínculos

`[D:V3]` `[R:CLI-P1]` `[D:CLI-L1]` `[R:CLI-Q8]`

| Caminho | Quem começa | Quem aprova |
|---|---|---|
| Convite | Quem tem a permissão de pacientes ou de profissionais, informando nome e contato da pessoa. Criar acompanhamento para um paciente sem conta também convida (ver [acompanhamentos](acompanhamentos.md)) | O convidado, aceitando na página do convite |
| Solicitação | A pessoa, a partir da busca, com uma mensagem opcional | Quem tem a permissão de pacientes (para paciente) ou de profissionais (para profissional) |

- O convite é **um link com código**. O sistema o envia sozinho para o contato
  informado, por e-mail e por WhatsApp, os que houver (o envio é do serviço de
  mensagens, em [notificacoes](notificacoes.md)). Quem convida também pode
  copiar o link e mandar por conta própria, e pode reenviar.
- O envio sai depois que o convite é salvo. Uma falha no envio não desfaz o
  convite: a tela mostra que não foi enviado e oferece reenviar e copiar o link.
- Quem abre o link vê a clínica, quem convidou e, se for paciente, os
  acompanhamentos que o esperam. Sem conta, cria a conta ali, com o papel do
  convite, e o convite é aceito ao fim do cadastro. Com conta, entra e aceita.
- Aceitar o convite de paciente **liga a conta ao paciente sem conta**: o que
  estava no nome dele (acompanhamentos e consultas) passa a ser da conta. Se a
  conta já é paciente da clínica, os dois registros se fundem em um.
- O convite diz o papel esperado. Uma conta de papel diferente vê o motivo e não
  consegue aceitar.
- A tela de quem convida não diz se o contato já tem conta.
- Convite e solicitação pendentes expiram em 30 dias. Reenviar o convite manda o
  mesmo link e renova o prazo. Quem não quer entrar só ignora o convite.
- O limite do plano é conferido no momento da aprovação.
- Não existe pedido duplicado: enquanto um está pendente, outro igual é
  recusado.

### Sair, desativar e reativar

`[R:CLI-Q6]`

- **Desativar** um vínculo é da clínica; **desvincular-se** é da pessoa.
- Vínculo desativado: a pessoa perde o acesso àquela clínica e o vínculo deixa
  de contar no limite do plano. Reativar devolve tudo.
- Paciente desativado: os acompanhamentos dele ficam suspensos.
- Profissional desativado: os acompanhamentos dele continuam ativos para os
  pacientes, e quem tem a permissão de acompanhamentos precisa passá-los para
  outro profissional.
- Paciente que se desvincula: os acompanhamentos dele naquela clínica são
  finalizados.
- Profissional que se desvincula: vale o mesmo que para o desativado.

### Responsável

`[R:CLI-Q2]` `[R:CLI-Q3]` `[R:CLI-Q9]` `[R:CLI-P4]`

- Só um profissional pode ser responsável, e cada clínica tem exatamente um.
- Quem cria a clínica nasce responsável, com vínculo ativo, e conta no limite de
  profissionais.
- A posse pode ser passada para outro profissional com vínculo ativo na clínica,
  e só vale depois do aceite dele.
- O responsável não se desvincula, não é desativado e não desabilita a própria
  conta enquanto for responsável por alguma clínica. Antes, ele passa a posse ou
  exclui a clínica.

### Excluir a clínica

`[R:CLI-Q7]` Só dá para excluir uma clínica sem acompanhamento ativo, aguardando
pagamento ou aguardando o paciente. Excluir cancela a assinatura e desfaz os vínculos. A
clínica some para todos, e os dados são apagados no mesmo prazo de retenção das
contas.

### Permissões dentro da clínica

`[DC]` Cada profissional vinculado tem um conjunto de permissões naquela
clínica:

| Permissão | Dá direito a gerir |
|---|---|
| Dono | Tudo; é o responsável |
| Exercícios | A biblioteca de exercícios e as solicitações de exercício |
| Pacientes | Vínculos, convites e solicitações de pacientes |
| Profissionais | Vínculos, convites, solicitações e permissões da equipe |
| Clínica | Os dados da clínica. Plano, conta de recebimento e reembolso são só do responsável |
| Acompanhamentos | Acompanhamentos de outros profissionais |
| Agenda | A agenda de outros profissionais |
| Folha | Contratos de trabalho, folha do mês e rescisões (ver [folha.md](folha.md)) |

A permissão de folha de pagamento voltou em 19/10/2026, com a folha isolada. `[D:V1]`
Um profissional recém-vinculado nasce sem nenhuma permissão: ele cuida dos
próprios acompanhamentos e da própria agenda. Só o responsável dá e tira a
permissão de profissionais.

### Histórico

`[V:RF13]` `[V:RF14]` `[V:RF15]` `[V:RF16]` O histórico registra, com quem fez e
quando: vínculos aprovados, recusados, desativados e desfeitos; mudanças de
permissão; passagem de posse; criação, edição e arquivamento de exercícios;
solicitações de exercício respondidas; criação, alteração, finalização e troca
de profissional de acompanhamentos; mudanças na agenda de outro profissional;
reembolsos; mudanças de plano. Ele é só de leitura, e vê quem é responsável ou
tem alguma permissão de gestão.

## Entidades

| Entidade | Campos |
|---|---|
| Clínica | nome, tag, CNPJ, UF, cidade, especialidade, pública ou privada, fuso horário, desativada pelo administrador |
| Vínculo de profissional | clínica, profissional, permissões, ativo |
| Paciente da clínica | clínica, conta do paciente (opcional), nome, telefone e e-mail (do paciente sem conta), ativo, criado em |
| Pedido de vínculo | clínica, direção (convite ou solicitação), papel, código do link, contato do convidado (e-mail, telefone) e, no convite de paciente, o paciente da clínica sem conta; ou a conta de quem pediu; situação (pendente, aprovado, recusado, expirado, cancelado), mensagem, resposta, quando foi enviado e o resultado do envio, quem aceitou e quando, datas |
| Passagem de posse | clínica, de quem, para quem, situação |
| Evento de histórico | clínica, tipo, entidade afetada, descrição, quem fez, quando |

## Tempo real

- Convite aceito chega a quem convidou.
- Solicitação recebida e solicitação respondida.
- Permissão alterada.
- Vínculo ativado, desativado ou desfeito.
- Dados ou estado da clínica alterados.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| CLI-Q1 | O que é a tag | Identificador curto e único da clínica, escolhido pelo responsável |
| CLI-Q2 | Mais de um responsável; passar a posse | Um só. A posse pode ser passada, com aceite de quem recebe |
| CLI-Q3 | Responsável desabilita a conta | Não pode enquanto for responsável; antes passa a posse ou exclui a clínica |
| CLI-Q4 | Convidar quem não tem conta | Revista em 22/10/2026 pela CLI-L1: o sistema envia o link do convite para o contato |
| CLI-Q5 | Profissional pesquisa e solicita vínculo | Sim, igual ao paciente |
| CLI-Q6 | Vínculo desativado | Perde o acesso à clínica. Paciente: acompanhamentos suspensos. Profissional: acompanhamentos seguem e precisam ser passados a outro |
| CLI-Q7 | Excluir clínica | Só sem acompanhamento em aberto; cancela a assinatura e desfaz os vínculos |
| CLI-Q8 | Pedidos expiram | Em 30 dias |
| CLI-Q9 | Gestor que não é profissional | Não existe. Só profissional é responsável |
| CLI-P1 | Convite e solicitação | A mesma entidade, com direção diferente |
| CLI-P2 | Clínica privada | Fora da busca, só por convite |
| CLI-P3 | Filtros da busca | Nome, tag, cidade, UF e especialidade |
| CLI-P4 | Saída do responsável | Só depois de passar a posse |
| CLI-P5 | CNPJ e fuso | CNPJ opcional; cada clínica tem um fuso, que nasce no horário de Brasília |
| CLI-L1 | Paciente sem conta e convite (Lucas, 22/10/2026) | O paciente cadastrado só com nome e contato fica na clínica; o convite é um link enviado pelo sistema por e-mail e WhatsApp, aceito na página do convite, para paciente e para profissional |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **CLI-A01** Um convite enviado não cria vínculo; o vínculo só existe depois do aceite.
- **CLI-A02** Uma solicitação não cria vínculo até ser aprovada por quem tem a permissão.
- **CLI-A03** Quem cria a conta pelo link do convite fica vinculado à clínica ao terminar o
  cadastro, sem outro passo.
- **CLI-A04** A resposta de convidar não diz se o contato já tem conta.
- **CLI-A05** Uma clínica privada não aparece na busca e recusa solicitação.
- **CLI-A06** Uma clínica não operante não aparece na busca.
- **CLI-A07** Um profissional sem a permissão de pacientes recebe 403 ao tentar aprovar a
  solicitação de um paciente, mesmo chamando a API direto.
- **CLI-A08** Mudar a permissão de um profissional vale na requisição seguinte dele e
  aparece no histórico.
- **CLI-A09** Aprovar um vínculo que estouraria o limite do plano é recusado.
- **CLI-A10** Um pedido pendente há mais de 30 dias aparece como expirado e não pode ser
  aprovado.
- **CLI-A11** O responsável recebe erro ao tentar se desvincular ou desabilitar a conta sem
  passar a posse.
- **CLI-A12** A posse só muda depois do aceite de quem a recebe.
- **CLI-A13** Excluir uma clínica com acompanhamento ativo é recusado.
- **CLI-A14** Numa clínica não operante, a equipe recebe erro ao criar exercício, vínculo ou
  acompanhamento, e o paciente continua conseguindo executar.
- **CLI-A15** O convite aceito aparece para quem convidou sem recarregar a página.
- **CLI-A16** Um paciente sem conta cadastrado com nome e telefone aparece na lista de
  Pacientes e na busca da agenda; cadastrar outro com o mesmo telefone reaproveita o
  primeiro.
- **CLI-A17** Aceitar o convite com uma conta que já é paciente da clínica funde os dois
  registros, com os acompanhamentos e as consultas dos dois.
- **CLI-A18** Uma conta de papel diferente do convite recebe erro ao aceitar.
- **CLI-A19** Uma falha no envio não desfaz o convite, e o link continua disponível para
  copiar e reenviar.

## Situação no código

Medida em 17/10/2026. Na `main` o módulo não existe. A branch
`feat/clinica-exercicios-tratamentos` (`08a9d5d`, ainda não integrada) o entrega
quase todo no modelo do diagrama de classes do grupo. O plano é o de
[clínicas](../../docs/superpowers/plans/2026-10-17-03-clinicas.md), que parte dela.

| Requisito | Situação na branch | Lacuna |
|---|---|---|
| CLI-01, CLI-02, CLI-03 | Atende | |
| CLI-04 | Parcial | CNPJ é obrigatório; a spec o quer opcional; não há fuso |
| CLI-05 | Atende | |
| CLI-06, CLI-07 | Ausente | Não há clínica pública nem busca |
| CLI-08 | Parcial | Convite por link com código, prazo e limite de usos; não há convite dirigido a um e-mail |
| CLI-09, CLI-10 | Parcial | Solicitação por tag com aprovação, mas sem expiração e sem restrição a clínica pública |
| CLI-11, CLI-12 | Atende | Permissões com três travas contra escalada; a de folha fica desde 19/10/2026 (ver `folha.md`) |
| CLI-13 | Parcial | Sair e remover existem, mas são bloqueados quando há tratamento; a spec desativa e finaliza |
| CLI-14 | Parcial | Histórico existe; descrição em texto e tipos diferentes dos da spec |
| CLI-15 | Parcial | O responsável exclui; falta recusar com acompanhamento em aberto e a passagem de posse |
| CLI-16, CLI-17 | Ausente | Depende de `assinaturas` |
| Tempo real | Ausente | |
