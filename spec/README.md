# Spec do ClinPlaY

Esta pasta descreve o ClinPlaY a que o repositório precisa chegar. O código que
já existe em `services/` é a base e não será refeito: a spec diz o alvo, o
[plano](../docs/superpowers/plans/2026-10-17-00-plano-mestre.md) diz o que falta
para chegar nele e em que ordem.

A spec só aponta para fora de si em dois lugares: os planos, que são o caminho
entre ela e o código, e o diagrama de classes da raiz do repositório.

## Como spec, código e documentação viva se relacionam

| Fonte | Papel |
|---|---|
| `spec/` | O que o sistema deve ser. Muda ANTES do código |
| `docs/superpowers/plans/` | O caminho da situação atual até a spec, em tarefas verificáveis |
| `CLAUDE.md` e `docs/claude/` | As decisões do que já está implementado, por área. Continuam sendo atualizadas no mesmo commit que o código |
| `services/` | A verdade sobre o que roda hoje |

Quando o código ou um documento de `docs/claude/` diverge da spec, **vale a
spec**, e a divergência vira tarefa no plano. Cada divergência conhecida está
listada na seção 3 do plano mestre. Ao fechar uma tarefa que resolve uma
divergência, o documento de `docs/claude/` correspondente é corrigido no mesmo
commit, para as duas fontes não se contradizerem por muito tempo.

## Estado

A parte funcional está fechada desde 10/10/2026: o QUE o sistema faz está
decidido, sem pergunta em aberto. Em 17/10/2026 a decisão de refazer do zero foi
abandonada (ver A11 em [decisoes.md](decisoes.md)) e a spec passou a ser o alvo
de uma evolução do código existente.

O COMO de cada módulo (endpoints, tabelas, telas, testes) está no plano do
módulo, em `docs/superpowers/plans/`. Ele cumpre o papel da "spec técnica" que
esta pasta previa para cada módulo.

O MVP são os 12 módulos. A cobrança funciona de ponta a ponta sobre um gateway
simulado.

## Como ler

| Arquivo | O que contém |
|---|---|
| [00-sistema.md](00-sistema.md) | Objetivo, atores, glossário, mapa de módulos, modelo de domínio, regras transversais, arquitetura, limites, critérios de sucesso |
| [decisoes.md](decisoes.md) | Registro de cada decisão: o que veio do código e dos documentos anteriores, o que o Lucas respondeu, o que foi delegado |
| [modulos/](modulos/) | Um arquivo por módulo: requisitos, regras, entidades, tempo real, decisões por delegação, critérios de aceite e a situação no código |
| [frontend/](frontend/) | Spec de frontend: a [identidade visual](frontend/identidade-visual.md) do produto, a [landing](frontend/landing.md) e a [demonstração](frontend/demo.md) |
| [marca/](marca/) | Arquivos da logo e valores fixos da marca. **Não podem ser alterados.** |

## Módulos, na ordem de construção

A coluna "Código" é a situação em 17/10/2026, medida no repositório (o detalhe
está na seção "Situação no código" de cada módulo).

| # | Módulo | Código | Plano |
|---|---|---|---|
| 1 | [plataforma](modulos/plataforma.md) | Parcial: API stateless, JWT, erro padronizado, agendador. Falta Flyway, RLS por migration, Redis, STOMP | [fase 0](../docs/superpowers/plans/2026-10-17-01-fase0-fundacao-e-qualidade.md) |
| 2 | [identidade](modulos/identidade.md) | Parcial: cadastro, login, perfil, preferências, desabilitar, conselhos. Falta estados explícitos, aceite de documentos, modo seguro, dispositivos na main, aprovação de administrador | [identidade](../docs/superpowers/plans/2026-10-17-02-identidade.md) |
| 3 | [clinicas](modulos/clinicas.md) | Na `main`, ausente. A branch `feat/clinica-exercicios-tratamentos` (não integrada) entrega quase tudo, no modelo do diagrama do grupo | [clinicas](../docs/superpowers/plans/2026-10-17-03-clinicas.md) |
| 4 | [assinaturas](modulos/assinaturas.md) | Mínimo: só o CRUD de cupons | [assinaturas](../docs/superpowers/plans/2026-10-17-04-assinaturas.md) |
| 5 | [minijogos](modulos/minijogos.md) | Ausente (o roteiro de tempos existe no protótipo da landing; a branch da clínica tem um enum de seis jogos de protótipo, sem código) | [minijogos](../docs/superpowers/plans/2026-10-17-05-minijogos.md) |
| 6 | [exercicios](modulos/exercicios.md) | Na `main`, ausente. Biblioteca e propostas na branch da clínica, com outros minijogos e outra configuração de tempos | [exercicios](../docs/superpowers/plans/2026-10-17-06-exercicios.md) |
| 7 | [agenda](modulos/agenda.md) | Ausente | [agenda](../docs/superpowers/plans/2026-10-17-07-agenda.md) |
| 8 | [acompanhamentos](modulos/acompanhamentos.md) | Na `main`, ausente. `Tratamento` e `Prescricao` na branch da clínica, sem aceite, intervalo, execução nem feedback | [acompanhamentos](../docs/superpowers/plans/2026-10-17-08-acompanhamentos.md) |
| 9 | [engajamento](modulos/engajamento.md) | Ausente | [engajamento](../docs/superpowers/plans/2026-10-17-09-engajamento.md) |
| 10 | [pagamentos](modulos/pagamentos.md) | Ausente | [pagamentos](../docs/superpowers/plans/2026-10-17-10-pagamentos.md) |
| 11 | [notificacoes](modulos/notificacoes.md) | Ausente | [notificacoes](../docs/superpowers/plans/2026-10-17-11-notificacoes.md) |
| 12 | [administracao](modulos/administracao.md) | Parcial: usuários, conselhos, cupons, estatísticas de contas | [administracao](../docs/superpowers/plans/2026-10-17-12-administracao.md) |
| 13 | [folha](modulos/folha.md) | Backend completo (módulo `folha`, migration V3) e telas no painel, desde 19/10/2026. Isolada atrás da permissão Folha `[D:V1]` | sem plano próprio: integrada pela `integra/geral` |
| | [landing](frontend/landing.md) | Construída e aprovada em 17/10/2026; falta a carga sob demanda e a lista de pendências | [landing](../docs/superpowers/plans/2026-10-17-13-landing.md) |

## Como cada afirmação é marcada

Toda afirmação da spec tem uma origem, e a origem diz quanto ela vale:

| Marca | Origem | Vale como |
|---|---|---|
| `[T]` | Texto do Lucas de 10/10/2026 | Requisito |
| `[D:x]` | Decisão aprovada ou pergunta respondida pelo Lucas, com o id em [decisoes.md](decisoes.md) | Requisito |
| `[R:x]` | Decisão que o Claude tomou por delegação do Lucas em 10/10/2026. O id está na seção "Decisões por delegação" do arquivo onde a pergunta nasceu | Requisito, até o Lucas reclamar |
| `[V:RFnn]` | Documento de Visão (`docs/Documento de Visao.md`): item que não contradiz o texto novo, ou que contradizia e foi mantido por decisão | Requisito |
| `[DC]` | Diagrama de classes (`Diagrama de Classes - Clinplay.png`, na raiz do repositório) | Ponto de partida do modelo |

A diferença entre `[D:x]` e `[R:x]` importa na hora de mudar: uma `[R:x]` foi
escolha minha, e trocá-la não contraria nada que o Lucas tenha dito.

## Regras de decisão

1. **O que vem do código ou dos documentos anteriores** só entra aqui depois do
   "sim" do Lucas, e ganha uma linha em [decisoes.md](decisoes.md).
2. **Pergunta em aberto**, enquanto durar o MVP: o Claude decide o mais sensato,
   registra na seção "Decisões por delegação" do módulo e segue. Só sobe para o
   Lucas o que for muito estrutural.
3. **Correção:** quando o Lucas discorda de uma decisão delegada, a linha é
   corrigida no módulo e a correção é datada em [decisoes.md](decisoes.md).

## Fluxo de trabalho

1. Para cada módulo, na ordem: ler o plano dele, escrever o teste que falha,
   implementar, registrar a decisão no documento de `docs/claude/` da área.
2. A spec muda ANTES do código. Descobriu que o modelo precisa mudar, mude aqui
   primeiro e ajuste o plano.
3. Cada critério de aceite vira pelo menos um teste automatizado.
4. Cada módulo termina com os critérios de aceite dele verdes e com a seção
   "Situação no código" atualizada.
