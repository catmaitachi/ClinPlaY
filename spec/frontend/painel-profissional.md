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
  Cada linha mostra a próxima consulta e a adesão dos últimos 7 dias, o motivo
  e a ação do momento, que abre DENTRO da linha: "Ver feedback" (lê e marca como
  visto) ou "Marcar consulta" (dia e horário). Resolvida, a linha desliza para o
  bloco certo. A linha inteira leva ao acompanhamento, que abre no meio sem tirar
  o menu nem o trilho.
- **Trilho ao vivo** (recolhe pelo botão do cabeçalho, à esquerda do seletor de clínica, no desktop; recolhido,
  o botão acende quando chega algo novo; menu e trilho abrem e recolhem deslizando;
  sem caixa, separado do conteúdo por um fio; seções com
  respiro e um fio entre elas): cada seção recolhe e expande, e a
  escolha fica lembrada. Pedidos para entrar (aprovar e recusar em botões só de
  ícone, para quem tem a permissão), consultas de hoje (quem e o tratamento, a
  hora à direita) e "Feito em casa", agrupado pelo dia, uma linha por
  acompanhamento (quem e, embaixo, o que fez; a nota em pontos à direita). As três
  seções seguem o mesmo ritmo de linha: nome em cima, detalhe embaixo, o dado ou a
  ação à direita. O que chega novo fica aceso
  por um instante e anunciado ao leitor de tela.
- **Toda aba começa pelo painel de controle**, na mesma ordem: o nome da aba
  (título, com as letras subindo no gesto do título da landing), a busca, o botão
  "Filtros" (as opções só aparecem quando ele abre, e ele conta quantos filtros
  valem), "Limpar filtros" (um × ao lado dele) quando algum vale e, à direita, as ações
  da aba. Aberto, cada filtro é uma linha: o nome à esquerda e as opções ao lado.
  Sem resumo nem contagem embaixo. Busca sem acento, por palavras, em Tratamentos, Pacientes,
  Profissionais, Exercícios e Histórico. Filtros: situação e acompanhamento ativo, com ou sem (Pacientes), situação e
  o que gere (Profissionais), minijogo (Exercícios, com mais de um) e categoria e
  quem fez (Histórico), engajamento (Tratamentos: em dia, quase, atrás, sem dado).
  As listas usam a largura do meio, com respiro entre os itens e os dados em
  colunas quando há espaço.
- **Hover nas listas:** um fundo só, que desliza de um item ao outro (menu,
  seletor, trilho, Pacientes, Profissionais, Exercícios e as listas do detalhe).
- **Campos de texto:** a letra digitada sobe de baixo para cima ao entrar, no
  gesto do título da landing; parada com menos movimento.
- **Tratamentos:** com a permissão de acompanhamentos, "Meus" ou "Da equipe" (os
  da clínica inteira). Na equipe, a linha mostra a foto e o nome de quem conduz no
  lugar da ação, e a busca acha também pelo profissional. "Ver feedbacks" abre
  deslizando, começando no alinhamento do nome do paciente, em colunas: o dia, o
  exercício, a observação, a nota em pontos e, à direita dela, o visto de cada
  um. Com mais de um, "Marcar todos como vistos" é um botão embaixo, à direita.
- **Entrada da aba:** os blocos sobem de leve e assentam, um depois do outro, no
  gesto das seções da landing; parados com menos movimento.
- **Pacientes, Profissionais e Exercícios:** listas em que cada item abre a página
  de detalhe. Os detalhes (e a aba Clínica) seguem um molde só, a língua do quadro do
  acompanhamento: a cabeça com a identidade e as ações em pílulas e, num quadro
  de fio fino, o conteúdo à esquerda e, depois de um fio, a ficha de dados; cada
  parte abre com um ícone e uma palavra, e listas e ficha são linhas separadas
  por fio (o exercício tem o molde próprio dele). Desativar um vínculo é
  pílula na cabeça e confirma numa janela. Paciente: contato (escondido no modo seguro), tratamentos na clínica
  e o vínculo (desativar pede confirmação e diz a consequência). Profissional:
  dados, os tratamentos que conduz na clínica, permissões em lista, cada uma com o ícone do item do menu que ela abre e
  um interruptor que vale no toque, como o do modo seguro (CLI-11: só quem tem a
  de profissionais; a de profissionais só o responsável; nunca as do responsável
  nem as próprias) e o vínculo. Exercício:
  num quadro, o molde de todo exercício no painel, no desenho de uma página de
  vídeo: o vídeo de apoio grande, com o player dentro da tela (EXE-Q1), e,
  embaixo dele, a dificuldade média por semana nas últimas 8 semanas, juntando
  todos os pacientes da clínica (só a média, sem quem); numa lateral à direita,
  as instruções e os cuidados e, embaixo deles, os ajustes (os tempos
  recomendados, com os nomes da ida e da volta). O celular, com o
  minijogo nos tempos recomendados, abre pela pílula "Prévia" na cabeça, já
  rodando, solto no meio da tela, com "Prévia" e o fechar numa pílula da
  largura dele, em cima. Quem tem a
  permissão edita e exclui por pílulas na cabeça, em janelas; editar segue o
  mesmo molde (nome e minijogo em cima, o minijogo numa lista, porque serão
  muitos; o vídeo e o que se lê de um lado, os ajustes do outro, e o celular
  fora do painel, à direita dele, maior e no meio da altura do painel; os botões
  embaixo, à direita). Excluir arquiva o que já foi prescrito (EXE-Q3). "Novo" na barra de
  Exercícios cria um, na mesma janela de editar.
- **Agenda:** o calendário do mês (hoje marcado; o dia escolhido mostra a
  lista dele). No painel de controle, depois do nome: o mês, "Minhas" ou "Da
  equipe" (com a permissão de agenda), na altura do "Hoje", e o "Hoje"; à
  direita, "Horários" e a ação principal, "Marcar consulta". Marcar abre numa
  janela: o paciente por busca (quem não aparece entra só com nome e telefone ou
  e-mail), o tratamento se houver, o profissional para quem tem a permissão, o
  dia, a hora e a duração. Tocar numa consulta abre os dados dela, com
  "Remarcar" e "Cancelar". "Horários" abre as faixas de atendimento por dia da
  semana. `[D:AGE-L1]` a `[D:AGE-L5]`
- **Histórico:** por dia, em linha do tempo, com respiro largo entre o dia e os eventos, com o ícone da ação. Busca por termo
  e, com os filtros abertos, categoria (vínculos, permissões, tratamentos,
  exercícios, clínica) e quem fez. O nome de quem fez e o do alvo levam à gestão do profissional, do
  paciente, do exercício ou ao tratamento quando o cargo abre essa tela.
- **Tratamento:** num quadro só, a consulta (o dia em destaque, com "Marcar" ou
  "Trocar" ao lado para o profissional do tratamento) e, ao lado, a adesão por
  semana, em linha. Não há barra nem data de fim `[D:ENG-L1]`. Cada exercício é um quadro como esse: em
  cima, o nome e as ações; à esquerda, a linha de dificuldade por semana, com a tendência
  ("Ficando mais fácil") na legenda; à direita, no mesmo quadro da visão geral
  (fio fino, cantos redondos, um fio no meio), uma tabela de linhas simples com
  a receita (objetivo, séries, intervalo, duração) e o que aconteceu em casa (o
  estado de hoje, quantas vezes, a última, a dificuldade média); embaixo de tudo, na largura
  toda, a um toque, as execuções DESTE exercício (quantas são novas aparece mesmo
  recolhido; a nova traz "novo" e o botão de visto à esquerda da nota). O
  profissional do tratamento, ou quem tem a permissão de acompanhamentos,
  renomeia, ajusta cada exercício (vale dali em diante, ACO-Q8), adiciona
  exercício da biblioteca (com os tempos e os nomes da ida e da volta
  recomendados já preenchidos) e finaliza
  com confirmação. Renomear e finalizar são pílulas iguais na cabeça; marcar ou
  trocar a consulta fica junto da data dela; cada ação abre numa janela que
  desce do topo. Os exercícios ficam num carrossel, um por vez na
  largura toda, com o foco no que importa a quem acompanha: a dificuldade por
  semana ao lado da receita e dos números. "Prévia" é só o celular com o
  exercício já rodando, solto no meio da tela, com "Prévia" e o fechar numa
  pílula da largura dele, em cima. "Ajustar" e adicionar abrem no molde da tela
  do exercício: o vídeo com as instruções e os cuidados e os ajustes deste
  paciente, editáveis, com o celular rodando com o formulário fora do painel. Os nomes de todos ficam em cima, com o que há
  de novo em cada um. Tudo entra no histórico.
- **Clínica:** a mesma cabeça dos detalhes (o nome, a tag e se aparece na
  busca); no quadro, as contagens de hoje, uma por linha, cada uma levando à sua
  aba (Tratamentos conta os ativos da clínica e leva a Tratamentos), e a ficha
  (especialidade, cidade, CNPJ opcional, fuso e o responsável, só o nome); quem
  tem a permissão de clínica edita, pela pílula "Editar" da cabeça, numa janela.
- **Modo seguro:** além de nome, contato e observação, a foto do paciente não
  vem do servidor (IDE-18); onde haveria foto, ficam as iniciais.
- **Celular:** abas embaixo (Tratamentos, Agenda, Ao vivo, Mais). "Ao vivo" é o
  trilho; "Mais" tem o resto do menu e o modo seguro. O seletor fica no cabeçalho.
- **Sem clínica:** o início mostra as duas portas, criar ou entrar.
- **Criar e entrar em clínica** abrem em janelas que descem do topo, pelo seletor
  de clínica ou pelo início sem clínica.
- **Nome na tela:** "Acompanhamentos" (a pedido do Lucas, sexta rodada), no menu,
  nos títulos, na permissão e nas mensagens.
- **Novo acompanhamento** na barra de Acompanhamentos: paciente ativo e nome, numa
  janela; nasce proposto (ACO-Q3) e abre a tela dele para os exercícios.
- **Convidar** na barra de Pacientes e de Profissionais: o e-mail, numa janela
  (CLI-08); o papel vem da aba.
- **Popups:** ações no rodapé, à direita, "Cancelar" antes da confirmação;
  confirmar o fim de um acompanhamento é a tecla vermelha.
- **Interruptores e o "Meus / Da equipe"** vão e voltam com um quique de desenho
  animado; parados com menos movimento.
- **Barra de rolagem** fina, com o lugar reservado: aparecer não muda o tamanho de
  nada.

## Endereços

`/clinicas/{id}/tratamentos` e `/tratamentos/{acompanhamentoId}`, `/agenda`,
`/pacientes` e `/pacientes/{vinculoId}`, `/profissionais` e
`/profissionais/{vinculoId}`, `/exercicios` e `/exercicios/{exercicioId}`,
`/historico`, `/clinica` e `/ao-vivo`. `/dashboard`
do profissional leva à última clínica aberta neste navegador, ou à primeira.
Criar e entrar em clínica são janelas, abertas pelo seletor e pelo início sem
clínica; `/clinicas/nova` e `/clinicas/procurar` levam a `/dashboard`.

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
`GET|PUT /api/clinicas/{id}/exercicios/{exercicioId}` (o detalhe traz
`dificuldadePorSemana`, as últimas 8 semanas com a média de todos os pacientes
da clínica, `null` na semana sem feedback) e `PUT /api/clinicas/{id}`.
Para mudar o tratamento (plano 08): `PUT /api/acompanhamentos/{id}` (nome),
`POST /api/acompanhamentos/{id}/prescricoes`, `PUT /api/prescricoes/{id}`,
`POST /api/acompanhamentos/{id}/finalizar`, `PUT /api/acompanhamentos/{id}/consulta`, `GET /api/clinicas/{id}/pacientes-para-acompanhar`,
`POST /api/clinicas/{id}/acompanhamentos` (propor), `POST /api/clinicas/{id}/convites`
(marcar ou trocar a próxima consulta, só o profissional do tratamento) e a
biblioteca para prescrever,
`GET /api/clinicas/{id}/exercicios`, que todo profissional ativo da clínica lê.
O paciente nas listas da clínica traz `avatar` (nulo sem foto ou com o modo
seguro ligado). A linha do tratamento traz `profissional` (com `avatar`, que o
modo seguro não esconde); o painel traz `acompanhamentosDaEquipe` só com a
permissão de acompanhamentos; o detalhe do profissional traz `tratamentos`; o
tratamento traz `meu` (quem vê é o profissional dele). Prescrição, exercício da
biblioteca e início de execução trazem `acoes` (`{ ida, volta }`). Formatos em `features/clinicas/types.ts` e `features/acompanhamentos/types.ts`.

## Fora desta entrega

Remover exercício do tratamento (no backend é
`removida_em`, plano 08), passar o tratamento a outro profissional, convidar,
criar e arquivar exercício, solicitação de exercício (EXE-04), remarcar e
cancelar consulta, passagem de posse, editar o fuso da clínica, e plano e conta
de recebimento na aba Clínica.
