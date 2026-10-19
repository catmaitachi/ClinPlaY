# Frontend: demonstração

Estado: desenho de 18/10/2026, pedido do Lucas. `[D:F10]` `[D:F11]`

As marcas `[T]`, `[D:x]` e `[R:x]` são as de [../README.md](../README.md).

## Para que serve

Quem chega pela landing vê o produto funcionando antes de criar conta: o lado do
paciente, com tratamentos ativos em três clínicas e andamentos diferentes, e o
lado do profissional, que atua em três clínicas com cargos e pacientes diferentes.
O paciente da demo joga um exercício de verdade com a Bolha. `[D:F10]`

Ela serve também à equipe, agora: é onde se vê e se melhora o desenho das telas
do sistema antes de o backend de cada módulo existir. `[D:F11]`

## Princípio: as telas são as reais

`[D:F11]` A demo não tem telas próprias. São as telas do sistema, com dados
fictícios. O que muda é de onde vêm os dados:

- No modo demo, `lib/api` não vai à rede: responde uma **API de demonstração**
  que roda no navegador e segue o contrato de endpoints dos planos de módulo
  (`GET /api/me/acompanhamentos`, `POST /api/execucoes/concluir`, ...). Quando o
  backend de um módulo existir, as telas não mudam; muda a fonte.
- Os números (barra, streak, liberação, prazo, adesão) são calculados pela API de
  demonstração a partir do histórico de execuções, com as regras da spec, como o
  servidor fará. A tela continua só exibindo o que o servidor decidiu (regra R10).
- Uma execução feita na demo é registrada na API de demonstração e tudo reage:
  o exercício bloqueia até a próxima liberação, a barra anda e a streak sobe.
- Os dados vivem na memória da aba. Recarregar a demo recomeça do zero.

## Entrada e saída

- **Landing:** o hero ganha uma tecla 3D, "Ver demonstração", sozinha na linha.
  O "Criar conta" continua no cabeçalho e no cadastro do fim da página. `[D:F10]`
- **Escolha:** `/demo` pergunta quem a pessoa quer ser, paciente ou profissional,
  com uma frase sobre cada um. A escolha abre o início daquele perfil.
- **Dentro da demo:** um selo ao lado da marca, no cabeçalho ("Demo"), diz que
  os dados são fictícios; tocado, oferece trocar de perfil, criar conta e sair.
  Sair volta para a landing.
- A demo não usa conta, sessão nem o Supabase. Ela substitui o `?mock=` de
  desenvolvimento, que vira um caso dela (os perfis de estado da conta continuam
  disponíveis só no `vite dev`).

## Personagens e dados

Todos inventados. As datas são relativas ao dia em que a demo abre, para ela nunca
envelhecer.

### Paciente: Marina Duarte

Três acompanhamentos ativos, um por clínica, com andamentos diferentes. Nenhuma
execução ainda hoje: a primeira que ela fizer sobe a streak.

| Clínica | Acompanhamento | Profissional | Andamento |
|---|---|---|---|
| Clínica Movimento (ortopedia) | Reabilitação do joelho direito | Rafael Moreira | Perto da consulta (daqui a 3 dias), em dia, barra alta |
| Instituto Respira (respiratória) | Reabilitação pulmonar | Lívia Barros | Atrasada: perdeu os primeiros dias e retomou; barra abaixo da marca de hoje |
| Clínica Equilíbrio (neurofuncional) | Equilíbrio e marcha | Caio Tanaka | Começou há 3 dias, em dia |

- A semana mostra os três estados da streak: num dia ela perdeu prazos no
  Instituto Respira sem fazer nada, noutro foi folga (tudo bloqueado pelo
  intervalo de 2 dias, e a sequência não quebra), nos demais fez. Streak atual 4,
  recorde 30.
- Prescrições com Bolha e Dash, intervalos de 1 e 2 dias: as do joelho e a da
  respiração bloqueadas até amanhã, a expansão costal no último dia do prazo e as
  do equilíbrio liberadas.
- Histórico de execuções com dificuldade e observação curta, coerente com o
  andamento de cada um.

### Profissional: Rafael Moreira

Fisioterapeuta em três clínicas, com um cargo diferente em cada uma.

| Clínica | Cargo (permissões) | O que ele vê além dos próprios acompanhamentos |
|---|---|---|
| Clínica Movimento | Responsável (dono) | Equipe e permissões, pacientes e solicitações, exercícios, histórico |
| Instituto Respira | Pacientes e agenda | Pacientes e solicitações, agenda da equipe |
| Clínica Equilíbrio | Sem permissões de gestão | Só os próprios acompanhamentos e a própria agenda |

- Pacientes variados por clínica: em dia, atrasado, recém-proposto aguardando
  aceite, com feedback novo não visto, e um com a próxima consulta por marcar.
  Marina aparece entre os pacientes dele na Clínica Movimento.
- O modo seguro funciona: ligado, nomes e dados sensíveis somem da tela, como
  a spec manda (IDE-18).

## Telas desta entrega

Do lado do paciente:

1. **Início:** streak, os exercícios liberados hoje em todas as clínicas (a ação
   principal é fazer um deles) e um cartão por acompanhamento, com clínica,
   profissional, barra até a consulta com a marca de hoje e a data da consulta.
2. **Acompanhamento:** clínica, profissional, barra, próxima consulta, as
   prescrições com o estado de cada uma e o histórico de execuções.
3. **Execução:** o minijogo (Bolha ou Dash) com os tempos da prescrição, depois o
   feedback (dificuldade de 0 a 5 e observação).

Do lado do profissional:

4. **Painel da clínica** (F12, [painel-profissional.md](painel-profissional.md)):
   abre na última clínica, em Pacientes, com quem pede atenção no topo. Ler o
   feedback, marcar a consulta, aprovar ou recusar um pedido e trocar de clínica
   funcionam ali mesmo, na memória da aba.
5. **Ao vivo:** de tempos em tempos, um paciente fictício do profissional faz um
   exercício liberado e responde o feedback, de preferência na clínica aberta; o
   evento aparece no trilho com "agora" e a linha do paciente sobe para "Pedem sua
   atenção". São no máximo oito por sessão.
6. **Acompanhamento:** prescrições, adesão por semana, dificuldade por semana e a
   lista de execuções com a marca do que ele ainda não viu, dentro do painel.
7. **Nova clínica:** criar a própria ou procurar uma pública e pedir para entrar.

## O minijogo

Esta entrega constrói as tarefas 1, 3 e 4 do
[plano de minijogos](../../docs/superpowers/plans/2026-10-17-05-minijogos.md):
o roteiro compartilhado, a máquina do jogador e a Bolha e o Dash com o modo de
texto para movimento reduzido. A tarefa 2 (catálogo no servidor) fica para quando
houver backend; a API de demonstração responde `GET /api/minijogos`.

## Metas, não metas e o que seria fracasso

- **Meta:** em menos de um minuto, o visitante entende o que o paciente faz em
  casa e o que o profissional vê na clínica, e joga um exercício.
- **Meta:** as telas da demo serem as do produto, reaproveitadas sem reescrita
  quando o backend chegar.
- **Não é meta:** gestão completa na demo (editar clínica, convidar, prescrever,
  permissões, pagamentos). As seções de gestão (exercícios, equipe, histórico,
  dados da clínica) aparecem conforme o cargo, só leitura. As ações do dia a dia
  (feedback, consulta, pedido de vínculo, criar e procurar clínica) funcionam.
- **Seria fracasso:** um número que pareça resultado real do produto; uma tela que
  só existe na demo; a demo pesar na landing de quem não a abre; o jogo acelerar
  ou pular descanso.

## Restrições

- Tudo da [identidade visual](identidade-visual.md): tecla 3D sozinha, Inter e
  Nunito, ícones, respiro, movimento reduzido como troca de canal.
- A demo e a API de demonstração carregam sob demanda: quem não abre a demo não
  baixa nada dela.
- Nenhuma dependência nova. Testes da lógica pura com o executor do Node.
- As regras de cálculo da API de demonstração citam os critérios de aceite da spec
  (`ACO-Ann`, `ENG-Ann`, `MIN-Ann`) nos testes, para não divergirem do que o
  backend fará.

## Fica com quem construir

Rotas exatas, nomes de componentes, a composição de cada tela dentro do sistema
visual, os textos de cada personagem e observação, e o formato interno da API de
demonstração, desde que siga os endpoints dos planos.

## Riscos

- **Duas implementações das mesmas regras** (TypeScript na demo, Java no backend)
  podem divergir. Mitigação: os mesmos critérios de aceite nos testes dos dois
  lados; quando o backend de um módulo chegar, a API de demonstração daquele
  módulo passa a reutilizar os casos de teste dele.
- **A branch da clínica** (`feat/clinica-exercicios-tratamentos`) tem telas de
  profissional próprias. As desta demo nascem na `main` pela spec; na integração
  (fase 0, tarefa 2), cada tela equivalente é comparada e fica a da spec.

## Situação no código

Medida em 18/10/2026: **feita**. A porta `/demo` e a tecla do hero; as telas reais
de paciente (início Semana viva, acompanhamento, execução com a Bolha ou o Dash,
feedback) e de profissional (início com as clínicas e o cargo, painel da clínica
conforme o cargo, acompanhamento com adesão e dificuldade por semana, modo
seguro); a API de demonstração em `lib/demo/`, com as regras testadas
(`ACO-A02` a `ACO-A05`, `ACO-A08`, `ACO-A12`, `ENG-A01` a `ENG-A06`, `MIN-A01` a
`MIN-A10` do lado do navegador). Como funciona e onde mexer: `docs/claude/demo.md`.

Decisões de construção (minhas, sem base nesta spec):

- Fora da demo, as telas novas ficam atrás de `lib/modulos.ts` até o backend de
  cada módulo existir; quem logar de verdade continua vendo o painel provisório.
- O contrato ganhou `GET /api/me/clinicas`, `GET /api/clinicas/{id}/painel`, os
  últimos 7 dias em `GET /api/me/streak` e `PUT /api/me/modo-seguro`, registrados
  nos planos 03, 09 e 02.
- "Último dia" aparece só em prazo de vários dias; com intervalo de 1 dia ele
  marcaria todo exercício diário.
- As seções de gestão da clínica (solicitações, equipe, exercícios, agenda,
  histórico) são de leitura nesta entrega.
