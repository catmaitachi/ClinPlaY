# Painel do profissional

Decisão F12 (18/10/2026). O Lucas achou o painel antigo ruim de usar: uma lista
de clínicas, depois a clínica com abas, e cada ação a vários cliques. O desenho
pedido é o do notebook do hero da landing. Uma segunda rodada de retorno, no
mesmo dia, refinou o trilho e o seletor e pediu as páginas de detalhe, a agenda
em calendário e o histórico com ícones. A terceira, também no mesmo dia, tirou as
caixas das laterais, pôs busca nas listas e filtros no histórico, e pediu o
tratamento detalhado e editável, com gráficos de linha. O texto abaixo já está
nessa versão.

## O que é

O profissional trabalha sempre DENTRO de uma clínica. Desktop primeiro, porque é
onde o trabalho clínico acontece, e adaptado ao celular.

```
┌──────────────────────────────────────────────────────────────┐
│ ClinPlaY                        [♛ Clínica Movimento ⌄] (RM) │
├────────────┬────────────────────────────────┬────────────────┤
│ Pacientes 5│ Pacientes      5 pedem atenção │ Pedidos  2     │
│ Agenda    1│ Pedem sua atenção              │ Consultas hoje │
│ Exercícios │ [EF Eduardo ▬▬▬|  67% 4 novos  │ Feito em casa  │
│ Equipe     │            [Ver feedback]]     │  • agora ...   │
│ Histórico  │ Em andamento ...               │                │
│ Clínica    │ Encerrados ⌄                   │                │
│ Modo seguro│                                │                │
│ Recolher   │                                │                │
└────────────┴────────────────────────────────┴────────────────┘
```

- **Cabeçalho:** a marca; à direita, alinhados a ela, o seletor de clínica (só o
  nome, fio simples, ponto quando OUTRA clínica pede atenção) e o retrato. A lista
  do seletor tem ícone do cargo, nome e o número de pendências (ou a marca da
  aberta), e termina em "Criar uma clínica" e "Entrar em uma clínica". Trocar
  mantém a seção.
- **A marca** leva ao início (`/dashboard`).
- **Menu lateral** (sem caixa: um fio o separa do conteúdo): só o que
  o cargo libera; o que não é permitido some. Tratamentos e Agenda sempre;
  Pacientes, Profissionais, Exercícios, Histórico e Clínica conforme o cargo. No
  pé, separados por fio, o modo seguro (sem descrição) e "Recolher menu" (só
  ícones, lembrado no navegador). Entre 60rem e 75rem o menu já nasce recolhido.
- **Conteúdo:** a clínica abre em **Tratamentos**, em três blocos: "Pedem sua
  atenção" (feedback não lido, consulta por marcar, atrás do previsto, nessa
  ordem), "Em andamento" (consulta mais próxima primeiro) e "Encerrados", fechado.
  Cada linha mostra a barra até a consulta com a marca do esperado hoje, o motivo
  e a ação do momento, que abre DENTRO da linha: "Ver feedback" (lê e marca como
  visto) ou "Marcar consulta" (dia e horário). Resolvida, a linha desliza para o
  bloco certo. A linha inteira leva ao acompanhamento, que abre no meio sem tirar
  o menu nem o trilho.
- **Trilho ao vivo** (sem caixa, separado do conteúdo por um fio; seções com
  respiro e um fio entre elas): cada seção recolhe e expande, e a
  escolha fica lembrada. Pedidos para entrar (aprovar e recusar em botões só de
  ícone, para quem tem a permissão), consultas de hoje e "Feito em casa", em duas
  linhas por evento (quem e quando; exercício e nota), com o que chega novo aceso
  por um instante e anunciado ao leitor de tela.
- **Busca:** Tratamentos, Pacientes, Profissionais e Exercícios têm um campo de
  busca à direita do título (sem acento, por palavras). As listas usam a largura
  do meio, com os dados em colunas quando há espaço.
- **Pacientes, Profissionais e Exercícios:** listas em que cada item abre a página
  de detalhe. Paciente: contato (escondido no modo seguro), tratamentos na clínica
  e o vínculo (desativar pede confirmação e diz a consequência). Profissional:
  dados, permissões (CLI-11: só quem tem a de profissionais; a de profissionais só
  o responsável; nunca as do responsável nem as próprias) e o vínculo. Exercício:
  a caixa de prévia do minijogo nos tempos recomendados, instruções, cuidados,
  tempos e vídeo, editável por quem tem a permissão.
- **Agenda:** calendário do mês por padrão (hoje marcado; o dia escolhido mostra a
  lista dele), ou lista por dia; a escolha fica lembrada. Com a permissão de
  agenda, "Minhas" ou "Da equipe". Os dois seletores ficam na faixa do mês, à
  esquerda do "Hoje".
- **Histórico:** por dia, em linha do tempo, com o ícone da ação. Filtra por
  categoria (vínculos, permissões, tratamentos, exercícios, clínica), por quem fez
  e por termo. O nome de quem fez e o do alvo levam à gestão do profissional, do
  paciente, do exercício ou ao tratamento quando o cargo abre essa tela.
- **Tratamento:** a barra até a consulta e a adesão por semana lado a lado, em
  linha. Cada exercício mostra tempos, intervalo, objetivo, o estado de hoje,
  quantas vezes foi feito, a dificuldade média e a tendência, as instruções e os
  cuidados, e a própria linha de dificuldade por semana. O profissional do
  tratamento, ou quem tem a permissão de acompanhamentos, renomeia, ajusta cada
  exercício (vale dali em diante, ACO-Q8), adiciona exercício da biblioteca (com
  os tempos recomendados já preenchidos) e finaliza com confirmação. Tudo entra
  no histórico.
- **Clínica:** dados completos (tag, CNPJ opcional, cidade, fuso), visibilidade na
  busca, responsável e contagens de hoje; quem tem a permissão de clínica edita.
- **Celular:** abas embaixo (Tratamentos, Agenda, Ao vivo, Mais). "Ao vivo" é o
  trilho; "Mais" tem o resto do menu e o modo seguro. O seletor fica no cabeçalho.
- **Sem clínica:** o início mostra as duas portas, criar ou entrar.

## Endereços

`/clinicas/{id}/tratamentos` e `/tratamentos/{acompanhamentoId}`, `/agenda`,
`/pacientes` e `/pacientes/{vinculoId}`, `/profissionais` e
`/profissionais/{vinculoId}`, `/exercicios` e `/exercicios/{exercicioId}`,
`/historico`, `/clinica` e `/ao-vivo`. `/dashboard`
do profissional leva à última clínica aberta neste navegador, ou à primeira.
`/clinicas/nova` e `/clinicas/procurar` ficam fora do painel, na casca comum.

## Contrato

Endpoints dos planos 03 e 07 que o painel usa (a API de demonstração responde a
todos): `GET /api/me/clinicas`, `GET /api/clinicas/{id}/painel`,
`GET /api/clinicas/{id}/ao-vivo`, `POST /api/clinicas/{id}/solicitacoes/{sid}/aprovar|recusar`,
`POST /api/feedbacks/{id}/visto`, `POST /api/clinicas/{id}/agenda/consultas`,
`POST /api/clinicas`, `GET /api/clinicas/busca?q=`, `POST /api/vinculos/solicitacoes`
e `GET /api/me/solicitacoes`; e, para detalhe e gestão,
`GET /api/clinicas/{id}/pacientes/{vinculoId}`, `.../profissionais/{vinculoId}`,
`PUT .../profissionais/{vinculoId}/permissoes`,
`POST .../pacientes|profissionais/{vinculoId}/desativar|reativar`,
`GET|PUT /api/clinicas/{id}/exercicios/{exercicioId}` e `PUT /api/clinicas/{id}`.
Para mudar o tratamento (plano 08): `PUT /api/acompanhamentos/{id}` (nome),
`POST /api/acompanhamentos/{id}/prescricoes`, `PUT /api/prescricoes/{id}`,
`POST /api/acompanhamentos/{id}/finalizar` e a biblioteca para prescrever,
`GET /api/clinicas/{id}/exercicios`, que todo profissional ativo da clínica lê.
Formatos em `features/clinicas/types.ts` e `features/acompanhamentos/types.ts`.

## Fora desta entrega

Propor tratamento novo, remover exercício do tratamento (no backend é
`removida_em`, plano 08), passar o tratamento a outro profissional, convidar,
criar e arquivar exercício, solicitação de exercício (EXE-04), remarcar e
cancelar consulta, passagem de posse, editar o fuso da clínica, e plano e conta
de recebimento na aba Clínica.
