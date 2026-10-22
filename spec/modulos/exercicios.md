# Módulo: exercicios

Estado: funcional fechado em 10/10/2026. Depende de: `clinicas`, `minijogos`.

## Objetivo

Manter a biblioteca de exercícios de cada clínica, de onde saem as prescrições.

## Atores

Profissional com permissão de exercícios, profissional sem essa permissão.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| EXE-01 | A clínica cadastra quantos exercícios quiser, dentro do escopo dela | `[T]` |
| EXE-02 | O exercício tem detalhes importantes, vídeo de apoio, um minijogo vinculado e os tempos recomendados | `[T]` |
| EXE-03 | O profissional com permissão cria, edita e exclui exercícios | `[V:RF14]` |
| EXE-04 | O profissional sem permissão solicita a criação ou a edição de um exercício, e quem tem permissão aprova ou recusa | `[D:V4]` |
| EXE-05 | Criação, edição e exclusão de exercício entram no histórico da clínica | `[V:RF14]` `[D:V6]` |
| EXE-06 | A quantidade de exercícios respeita o limite do plano | `[T]` |
| EXE-07 | O exercício de uma clínica não aparece nem pode ser prescrito em outra | `[T]` |

## Regras

### Campos do exercício

`[R:EXE-Q2]` `[R:EXE-Q1]`

| Campo | Obrigatório | Observação |
|---|---|---|
| Nome | Sim | Único dentro da clínica |
| Instruções | Sim | Texto com o passo a passo |
| Cuidados | Não | Texto com o que evitar e quando parar |
| Vídeo | Não | Link do YouTube ou do Vimeo, exibido dentro da tela. Não há envio de arquivo no MVP |
| Minijogo | Sim | Bolha ou Dash |
| Tempos recomendados | Sim | A configuração de tempos completa, incluindo descanso e frequência (na tela, "Frequência"; no código, `intervaloDias`) |
| Posição | Não | Deitado, sentado, em pé ou "Outra": nome livre (2 a 24 caracteres) e um ícone de uma lista fechada de 7. Decisão do Lucas, 22/10/2026 |

O servidor só aceita link de vídeo dos dois serviços listados.

### O que a prescrição copia e o que ela lê

`[R:EXE-Q4]`

- **Copiado no momento da prescrição:** minijogo, tempos e posição. Editar o exercício
  depois não muda o que já foi prescrito. A posição, como os tempos, o profissional
  pode trocar para o paciente no Ajustar (22/10/2026).
- **Lido sempre do exercício:** nome, instruções, cuidados e vídeo. Corrigir um
  texto ou trocar o vídeo aparece para todos os pacientes que têm aquele
  exercício.

### Excluir é arquivar

`[R:EXE-Q3]` Um exercício que já foi prescrito alguma vez não é apagado: ele é
arquivado. Some da biblioteca, não pode ser prescrito de novo e continua
funcionando nos acompanhamentos em que já está. Exercício arquivado não conta no
limite do plano. Um exercício nunca prescrito é apagado de verdade.

### Solicitação de exercício

`[R:EXE-P1]`

- O profissional sem a permissão preenche o exercício inteiro (para criação) ou
  a versão alterada (para edição) e envia com uma mensagem.
- Quem tem a permissão aprova ou recusa, com uma resposta opcional. Aprovar
  publica o exercício ou aplica a edição exatamente como foi proposta.
- A solicitação pendente pode ser cancelada por quem pediu.
- O limite do plano é conferido na aprovação, não no pedido.

### Fora do MVP

- Copiar um exercício para outra clínica. `[R:EXE-Q5]`
- Biblioteca inicial pronta: a clínica nova começa vazia. `[R:EXE-Q6]`

## Entidades

| Entidade | Campos |
|---|---|
| Exercício | clínica, nome, instruções, cuidados, link do vídeo, minijogo, configuração de tempos recomendada, arquivado |
| Solicitação de exercício | clínica, quem pediu, tipo (criação ou edição), exercício alvo (na edição), conteúdo proposto, situação (pendente, aprovada, recusada, cancelada), mensagem, resposta, datas |

## Tempo real

- Exercício criado, editado ou arquivado, para a equipe da clínica.
- Texto ou vídeo alterado, para os pacientes que têm o exercício prescrito.
- Solicitação recebida e solicitação respondida.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| EXE-Q1 | Vídeo enviado ou link | Link do YouTube ou do Vimeo. Sem envio de arquivo no MVP, então vídeo não ocupa espaço nem conta no plano |
| EXE-Q2 | Campos do exercício | Nome, instruções, cuidados, vídeo, minijogo, tempos recomendados e posição (opcional, 22/10/2026) |
| EXE-Q3 | Excluir exercício em uso | Arquiva; segue valendo onde já está prescrito |
| EXE-Q4 | Editar altera prescrições existentes? | Texto e vídeo sim; minijogo e tempos não |
| EXE-Q5 | Copiar para outra clínica | Fora do MVP |
| EXE-Q6 | Biblioteca inicial | Vazia |
| EXE-P1 | Formato da solicitação | Carrega o exercício proposto inteiro; aprovar publica como está |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **EXE-A01** Um profissional sem a permissão recebe 403 ao criar um exercício direto; a
  solicitação dele fica pendente e não aparece na biblioteca.
- **EXE-A02** Aprovar a solicitação publica o exercício e registra no histórico quem pediu e
  quem aprovou.
- **EXE-A03** Um exercício da clínica A não aparece na biblioteca da clínica B, e a API
  recusa prescrevê-lo lá.
- **EXE-A04** Um link de vídeo de outro serviço é recusado.
- **EXE-A05** Editar os tempos recomendados de um exercício não muda os tempos de uma
  prescrição já feita.
- **EXE-A06** Editar as instruções de um exercício muda o que o paciente lê numa prescrição
  já feita.
- **EXE-A07** Excluir um exercício prescrito o tira da biblioteca, e o paciente continua
  executando.
- **EXE-A08** Com o limite de exercícios do plano atingido, criar ou aprovar mais um é
  recusado; arquivar um libera a vaga.
- **EXE-A09** O exercício novo aparece para os outros profissionais da clínica sem
  recarregar a página.

## Situação no código

Medida em 17/10/2026. Na `main` o módulo não existe. A branch
`feat/clinica-exercicios-tratamentos` (`08a9d5d`, ainda não integrada) entrega a
biblioteca, as propostas e a fila de aprovação. O plano é o de
[exercícios](../../docs/superpowers/plans/2026-10-17-06-exercicios.md), que parte dela.

| Requisito | Situação na branch | Lacuna |
|---|---|---|
| EXE-01, EXE-03, EXE-07 | Atende | |
| EXE-02 | Parcial | Seis jogos de protótipo no lugar de Bolha e Dash; `descricao` única, sem cuidados; vídeo livre; configuração com `tempoDescanso` entre repetições e sem intervalo em dias |
| EXE-04 | Parcial | A proposta existe (situação `PROPOSTO` mais solicitação do tipo `EXERCICIO`); falta cancelar e conferir na aprovação |
| EXE-05 | Parcial | Criação, edição e exclusão no histórico; faltam arquivamento e resposta de solicitação |
| EXE-06 | Ausente | Sem limite do plano |
| Excluir é arquivar | Diverge | Excluir apaga e leva as prescrições (cascata) |
| Cache, tempo real | Ausente | |

Na demonstração do painel (18/10/2026, sétima rodada), criar, editar e excluir
seguem a spec: excluir arquiva o que já foi prescrito e apaga o que nunca foi
(EXE-Q3), e o vídeo toca dentro da tela, pelo player do YouTube (domínio sem
cookies) ou do Vimeo.
