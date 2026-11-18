# Clínica, exercícios e tratamentos

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.
Cobre RF06 (vínculo), RF13 (tratamentos), RF14 (exercícios), RF15/RF16 (pacientes e
equipe), RF17 (manter a clínica) e o registro do RF18 (histórico).

**Entrega em andamento**: o que está feito e o que falta mora em
`docs/claude/clinica-progresso.md`. Leia antes de continuar.

### O modelo segue o DIAGRAMA, não os protótipos (12/10/2026)

**Regra do grupo: o diagrama de classes e o modelo de dados mandam; os protótipos de tela
são de baixa e média fidelidade.** A primeira versão desta área seguiu os protótipos
(região, equipamento, passos, dias da semana, status) e foi refeita em 12/10/2026. Campo
que só aparece num protótipo não entra sem passar pelo diagrama primeiro.

Diferenças que ficaram, todas deliberadas:

| Diagrama | Aqui | Por quê |
|---|---|---|
| `Profissional` | `Fisioterapeuta` | é o nome que o código já usava |
| tabelas no singular (`clinica`) | no plural (`clinicas`) | convenção das tabelas que já existiam (`usuarios`, `cupons`); as COLUNAS seguem o modelo |
| (não existe) | `Convite` | decisão do grupo: a segunda porta de entrada, ao lado do pedido pela tag |
| `Exercicio` | + `situacao` | decisão do grupo: proposta de edição com a versão guardada |
| `SolicitacaoExercicio(exercicio)` | + quem propôs, na coluna `profissional_id` que a tabela já tem | sem isso a pessoa não acompanha a própria proposta |
| `EventoHistorico` com autor | autor anulável | evento de paciente não tem vínculo de equipe; e o autor que sai não apaga o histórico |
| `Tratamento.subirProgressao()` e afins, `Prescricao.darFeedback()` | ausentes | são da execução e do feedback do paciente (RF09, RF10) |
| `Clinica.especialidade: AreasFisio` | texto | o enum não está definido em lugar nenhum, e `Fisioterapeuta.especialidade` já é texto |

O `ExercicioConfig` (combinado com o grupo): `vezes` = séries; `repeticoes` por série;
`tempoAcao` e `tempoSub` = segundos de duas ações configuráveis do exercício (ex.:
contrair e relaxar); `tempoDescanso` entre repetições; `tempoIntervalo` entre séries.
Ele aparece como `padrao_*` no exercício e `custom_*` na prescrição, como no modelo.

Módulos: `clinicas` (clínica, vínculos, solicitações, convites, histórico, acesso),
`exercicios` e `acompanhamentos` (eram `clinics`, `exercises` e `treatments` até
19/10/2026). A dependência anda numa direção só, `acompanhamentos → exercicios
→ clinicas`; as voltas necessárias são interfaces implementadas pelo módulo de cima
(`ResponsavelPorSolicitacao`, `ContadorDeUso`, `TratamentosDoVinculo`).

### Gerente de clínica é um VÍNCULO, não um papel

Não existe `Role.GERENTE`. Quem cria a clínica é um fisioterapeuta e nasce com
`Permissoes.dono`, que implica todas as outras. A mesma pessoa gerencia a própria
clínica e atende sem permissão nenhuma em outra. Paciente não cria clínica.

Três travas contra escalada em `MembrosService.atualizarPermissoes`, cada uma com teste:
quem não é dono não mexe num dono, não concede nem retira posse, e o último dono não
sai, não é removido e não perde a posse (`ULTIMO_DONO`).

### O acesso é conferido num lugar só (`AcessoClinica`)

Toda rota com `{clinicaId}` pergunta ao `AcessoClinica` se quem chama é da equipe
(`profissional`), tem a permissão (`exigir`) ou é membro de qualquer lado
(`exigirMembro`). A resposta vem do banco a cada requisição, como o papel no
`UsuarioJwtConverter`. **Quem não é da clínica recebe 404, não 403**: 403 confirmaria
a um estranho que o id existe. O `SecurityConfig` não mudou: o `anyRequest` já exige
conta ativa, e o resto é regra de domínio.

### As duas portas: solicitação pela tag e link de convite

- **Solicitação** (RF06): a pessoa informa a tag (`@clinica-sul`), e quem tem
  `adminPacientes` ou `adminProfissionais` aprova ou recusa. O TIPO do pedido sai do
  papel da conta, nunca do corpo.
- **Convite**, no modelo do Discord: código aleatório de 10 caracteres (sem 0/O/1/l/I),
  para um TIPO de vínculo, com prazo e limite de usos opcionais, revogável. Quem abre o
  link e aceita entra. O aceite trava a linha (`PESSIMISTIC_WRITE`) para dois aceites
  simultâneos não estourarem o limite.

As duas pedem consentimento dos dois lados por caminhos diferentes, e as duas passam
pelo `Vinculador`, a única porta que põe alguém numa clínica. Entrar por convite com um
pedido aberto encerra o pedido como aprovado.

**Revisto em 22/10/2026 (CLI-L1): o convite é enviado pelo sistema**, pelo serviço genérico
de mensagens (e-mail e WhatsApp), para o contato que quem convidou informou, e o convite de
paciente aponta para um paciente da clínica sem conta. Tudo sobre isso está em
`docs/claude/convites.md`; o que vem abaixo sobre o convite "no modelo do Discord" é a
origem do código.

### Exercícios: biblioteca e propostas na mesma tabela

Qualquer pessoa da equipe consulta a biblioteca. Escrever depende de `adminExercicios`:
com ela, direto; sem ela, a escrita vira **proposta** (`Exercicio.situacao = PROPOSTO`
mais uma `SolicitacaoExercicio` na fila, com quem propôs). Proposta de edição tem
`origem` apontando para o original, que não muda até a aprovação. **O mesmo endpoint faz
as duas coisas, e quem decide é o servidor**, que responde 201/200 quando escreveu e 202
quando propôs.

Aprovar uma criação publica a própria proposta; aprovar uma edição copia o conteúdo para
o original. Nos dois casos, e na recusa, a proposta termina `ARQUIVADO`, **nunca
apagada**: a FK da solicitação para o exercício é cascata, e apagar a proposta levaria
junto o registro do pedido. Quem aprova abre a PROPOSTA pelo `propostaId` da fila (numa
edição, o `alvoId` é o original).

**`origem` serve a dois usos, e quem os separa é a situação.** O `reutilizar()` do
diagrama ("reutiliza" no modelo de dados) cria uma cópia PUBLICADA com `origem` no
original, para montar uma variação; a proposta de edição também usa `origem`, mas nunca
está publicada. Por isso a FK de `origem` é `set null`, e não cascata: excluir um
exercício não leva as cópias que outras pessoas fizeram dele. As PROPOSTAS de edição
dele são apagadas pelo serviço (`excluirPropostasDe`), que sabe distingui-las.

Vídeo é **link externo** (decisão do time; o upload pediria bucket e o plano gratuito do
Supabase limita arquivo a 50 MB). Excluir um exercício tira-o do plano de todo
tratamento (cascata em `prescricoes.exercicio_id`), e por isso o detalhe traz
`tratamentosAtivos` (em andamento) para a zona de exclusão avisar antes.


**Posição do exercício (22/10/2026).** Duas colunas, `posicao` (o nome) e
`posicao_icone` (V12), e no contrato `posicao: { nome, icone } | null`. As três
prontas (Deitado, Sentado, Em pé) moram em `features/clinicas/posicoes.ts` e não
têm nada de especial no banco: "Outra" é só um nome escrito com um dos 7 ícones.
O ícone é lista FECHADA, conferida no `BibliotecaService.ICONES_DE_POSICAO`, porque
é glifo da fonte do Material Symbols: nome fora do `icon_names` do `index.html`
aparece escrito na tela. Ícone novo entra nos três lugares (servidor, `posicoes.ts`,
`index.html` + `nomes.ts`). Opcional: os exercícios antigos ficam sem posição, e na
tela do exercício ela é uma célula própria (`NumeroGrande`), ao lado do vídeo, no
alto da coluna dos ajustes. A prescrição COPIA a posição ao prescrever (colunas
iguais em `prescricoes`), como os tempos, e o Ajustar troca só para aquele paciente;
a receita do acompanhamento ganha a linha "Posição" (ícone e nome) e a lista do
paciente mostra a posição antes do minijogo. Nos dois formulários o campo mora com
o que o paciente lê (instruções e cuidados), e não nos ajustes. No mesmo dia o rótulo "Intervalo"
virou "Frequência" em todas as telas; o campo continua `intervaloDias`.

### O tratamento é do VÍNCULO, e por isso sair da clínica espera

Como no diagrama, o tratamento é a classe de associação entre `ClinProfissional`
("conduz") e `ClinPaciente` ("recebe"); a clínica vem pelo vínculo, e a tabela não tem
`clinica_id`. A regra "só se atende paciente da mesma clínica" está no próprio modelo:
não há como apontar para um paciente sem o vínculo dele com a clínica.

A consequência, decidida com o grupo em 12/10/2026: **desfazer um vínculo com tratamento
é bloqueado** (`PACIENTE_COM_TRATAMENTOS`, `PROFISSIONAL_COM_TRATAMENTOS`). O paciente
só sai, ou é desvinculado, sem tratamento nenhum ali, finalizado ou não, porque o
finalizado também aponta para o vínculo. O profissional passa os dele a outra pessoa
antes (trocar o responsável exige `adminTratamentos`). Se o grupo quiser guardar o
tratamento de quem saiu, o caminho é um campo "ativo" no vínculo, que não está no
diagrama. Excluir a CLÍNICA, só pelo dono, leva tudo junto.

As FKs dos vínculos para o tratamento são cascata no banco mesmo assim: a exclusão da
CONTA pelo painel do Supabase desce em cascata e não pode travar num tratamento. A trava
é do serviço, não do banco.

**Finalizar é levar a progressão a 100%** (o diagrama não tem status nem término). O
finalizado continua guardado e legível. `progressao`, `sequencia` e `ultimaAcao` são da
execução pelo paciente e nascem zerados.

Cada profissional cuida dos seus. Ver, editar, finalizar ou excluir o tratamento de
outro exige `adminTratamentos`; sem ela, LER o tratamento alheio responde 404, e MUDAR
responde 403 a quem é da equipe (ACO-A11, desde 18/11/2026: ver "Acompanhamentos de
outros profissionais (RF11)" abaixo).

O PUT substitui o plano **preservando a identidade** das prescrições que continuam nele
(o item traz o `id`), para o feedback do RF10 continuar apontando para a mesma
prescrição. A customização é COPIADA do padrão do exercício ao prescrever: mudar a
biblioteca não mexe no plano de quem já está em tratamento. O par (tratamento,
exercício) é único, como no modelo; sem ordem no diagrama, a resposta sai pelo nome do
exercício. O `Lembrete` é a entidade 1:1 do diagrama (avisar da sequência, lembrar dos
exercícios); o envio espera o sistema de notificações.

### Cascatas: toda FK nova tem `@OnDelete`

A conta some por dois caminhos que não passam pelo Spring: a exclusão pelo painel do
Supabase (cascata desde `auth.users`) e a troca de papel pelo administrador (que apaga a
linha de `pacientes` ou `fisioterapeutas`). Uma FK sem cascata para essas tabelas faria
as duas falharem. Por isso:

- **cascade**: tudo que pertence à clínica, os vínculos, os pedidos de quem pediu, o
  tratamento quando o vínculo sai (a trava de saída é do serviço), o lembrete e a
  prescrição quando o tratamento sai, e a prescrição quando o exercício sai;
- **set null**: o autor do histórico, quem criou o convite e a `origem` do exercício,
  que são registro e não posse.

O `@OnDelete` faz o Hibernate escrever a cláusula no DDL, que é o único lugar onde ela
vale para quem apaga por fora. **Conferido em 12/10/2026** gerando o DDL offline a partir
das entidades (19 entidades) e, no banco real, pelo `AreaClinicaIT`.

### Histórico

O `EventoHistorico` do diagrama: tipo, entidade (texto), descrição e quando, com o autor
como `ClinProfissional`. `HistoricoService.registrar` roda na transação de quem chama: o
evento e a mudança são gravados juntos ou não são. O autor é nulo em evento de paciente
(pedir vínculo, aceitar convite, sair) e vira nulo quando o profissional sai da equipe;
por isso a descrição já carrega os nomes. A tela do RF18 exige `adminClinica`. Não há
linha do tempo por item: o evento do diagrama não aponta para o exercício nem para o
tratamento.

### Frontend (`features/clinica`): SAIU em 19/10/2026

O front desta seção era o de teste da branch e foi removido na integração com o painel da
spec. As telas da área clínica são as de `features/clinicas` (ver
`docs/claude/painel-profissional.md`); o texto abaixo fica como registro das decisões de
interação que valem levar para lá.

Rotas `lazy` dentro do `ProtectedRoute`: `/clinicas` (minhas clínicas, criar, pedir
vínculo pela tag) e `/clinicas/:clinicaId/…` (painel, pacientes, equipe, exercícios,
tratamentos). As duas usam o mesmo `AreaClinicaLayout` (o `CabecalhoApp` de sempre);
administrador é mandado para `/admin`.

**A clínica aberta vem da URL e é lida UMA vez.** O `ClinicaLayout` lê `/api/clinicas`,
acha a do `:clinicaId` e entrega `{ minha, pode, recarregar }` às páginas pelo contexto
do `Outlet` (`useClinicaAtual`). `pode` espelha `Permissoes.permite` (dono alcança tudo)
e só decide o que a TELA mostra; quem recusa é o servidor. Id que não está entre as
clínicas da pessoa vira uma mensagem, não quatro 404 em sequência.

**Formulário de edição monta com os dados na mão e com `key` por item.** Exercício e
tratamento carregam primeiro e só então montam o formulário, com o estado inicial vindo
dos dados. Não há efeito que "acerte" o formulário depois da resposta (que piscaria o
vazio e poderia apagar o que a pessoa já digitou).

**Seletores dentro do formulário não são formulários.** Paciente e "adicionar da
biblioteca" vivem dentro do `<form>` do tratamento, e formulário aninhado é HTML
inválido: a busca dispara por botão e pelo Enter interceptado, nunca por `submit`.

**Convite que sobrevive ao login** (histórico: o mecanismo de hoje está em
`docs/claude/convites.md`, com o código em `localStorage` e o desvio no `ProtectedRoute`).
Todo login, cadastro e confirmação de e-mail termina
no `/dashboard`, não no link aberto antes. A rota-mãe `LembrarConvite` fica FORA do
`ProtectedRoute` e anota o código na ABA (`sessionStorage`, não `localStorage`: num
computador compartilhado o convite não segue a próxima pessoa). Ela só anota quando o
funil VAI desviar, porque os efeitos do filho rodam antes dos do pai: anotar sempre
regravaria o código logo depois de a `ConvitePage` apagá-lo. O dashboard só LÊ a
anotação (apagar no render quebra no render duplo do StrictMode).

**Vídeo é miniatura, não `<iframe>`.** O player do YouTube pesa centenas de kB e traz
rastreadores para cada cartão da biblioteca; a miniatura (`i.ytimg.com`) tem 16:9
reservado, e quem quer assistir abre o link.

**Seleção marcada é tecla afundada com o texto da marca** (filtros em pílula): o mesmo
`.selecionado` da navegação do admin. Verde cheio com texto branco
ficaria perto de 3:1 nesse tamanho, abaixo do AA. O `Segmentado` mantém o verde cheio
das abas de papel do cadastro, que é o padrão existente para trilho.

**Grade de formulário com no máximo duas colunas** (`.campos` de `clinica.module.css`),
pela regra "Formulário é sequência" de `landing.md`. O admin ainda usa `auto-fit` sem
teto, e os padrões de lista ainda vêm de `admin.module.css` por `composes`: quando uma
terceira área precisar deles, o lugar é o design system.

Peças novas fora da feature: `TextAreaField` e `Segmentado` no design system;
`ButtonLink` aceita `state` (o paciente escolhido vai da lista de pacientes para o
tratamento novo sem endpoint de busca por id); `hooks/useConsulta` e `hooks/useAcao`,
versões genéricas dos hooks do admin com a tradução de erro como parâmetro.
`useAcao.executar` devolve `{ ok, valor }`, porque uma exclusão bem-sucedida também
devolve `undefined`.

**Custo medido** (`vite build`, 11/10/2026): entrada JS 82,23 → 83,26 kB gzip, entrada CSS
igual (11,16 kB); 83,23 kB depois do alinhamento ao diagrama (17/10). O aumento é a tabela de rotas (27 referências novas a pedaços
preguiçosos); nenhum texto nem código da área clínica entra na entrada, conferido por
busca no pedaço de entrada. Maiores pedaços: `TratamentoPage` 8,2 kB, `PainelClinicaPage`
6,0 kB, `ExercicioPage` 5,9 kB gzip.

**Modo seguro ainda não existe NESTE repositório** (ele está no repositório da PUC,
`DadoSensivel`, e a regra de lá é embrulhar todo dado de paciente). Ao levar esta área
para lá, os pontos são: o componente `Pessoa` (nome e e-mail do paciente em pacientes,
solicitações, tratamentos e seletor), e no tratamento a descrição (que costuma ser o
diagnóstico). Concentrar o nome do paciente no `Pessoa` foi
de propósito, para o embrulho ser em um lugar só.

### O lado do paciente: ver os próprios tratamentos (RF07, 18/10/2026)

O RF07 da lista atual (`Artefatos/Requistos.pdf`; RF08 no `Documento de Visao.md`, que ficou
para trás) pede que o paciente veja, em cada clínica, os tratamentos dele, "com progressão,
exercícios e fisioterapeuta responsável". Rotas `/clinicas/:id/meus-tratamentos` e
`/meus-tratamentos/:tratamentoId`, e uma navegação própria para o paciente na clínica
(Painel e Meus tratamentos), que antes não tinha navegação nenhuma.

- **Endpoint próprio, e não o do profissional com outra regra.**
  `GET /api/clinicas/{id}/meus-tratamentos[/{tratamentoId}]` (`MeusTratamentosController`),
  com repositório próprio cuja chave é o VÍNCULO do paciente, e não a clínica e quem
  conduz. A pessoa vem do token, nunca de um id na URL: não há como pedir os tratamentos de
  outra pessoa por aqui. Quem não é paciente da clínica recebe o mesmo 404 de sempre, e o
  tratamento de outra pessoa responde como inexistente.
- **O recorte é outro, de propósito.** Do fisioterapeuta vão nome, foto e especialidade (o
  e-mail de quem atende é da clínica, não do paciente; o `MeusTratamentosIT` confere). Do
  exercício vão as instruções, o vídeo e o nome do jogo, com a configuração DESTE tratamento
  e a observação do profissional. O lembrete não vai.
- **Sem paginação**, e é a regra "busca e paginação andam juntas" aplicada: são os
  tratamentos de UMA pessoa numa clínica, uma lista que não chega a dezenas.
- **O finalizado continua na lista**, em grupo próprio: é o histórico de quem se tratou ali.
- Progressão e sequência são os números guardados no tratamento, que nascem em zero e só
  sobem com a execução (RF09, outra entrega). Zero na tela é dado, não enfeite. A barra é um
  `<progress>` de verdade (`BarraProgresso`), anunciado pelo leitor de tela sem ARIA.
- Executar o exercício com o minijogo não está aqui: a tela é só leitura.
- **Testado no navegador** (19/10/2026), com login real num GoTrue local: a navegação do
  paciente, a lista e o detalhe com a configuração do tratamento (diferente da padrão do
  exercício). O React Doctor não acusou nada nos arquivos novos.

### O backend serve o contrato do painel (20/10/2026)

A área clínica do servidor passou a responder **exatamente** o contrato que as telas já
liam da demo: `features/clinicas/types.ts` e `features/acompanhamentos/types.ts`, com as
rotas e as regras de `lib/demo/servidor.ts`. A demo continua sendo a especificação
executável; o servidor é a mesma coisa contra o banco. Plano:
`~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md` (fatias 3 e 4).

- **Saíram os controllers do front de teste** (`ClinicaController`, `EquipeController`,
  `VinculoController`, `ExercicioController`, `AcompanhamentoController` e
  `MeusAcompanhamentosController` antigos) e os DTOs deles. **As regras ficaram**: o
  `Vinculador` é a única porta de entrada, o `AcessoClinica` confere a cada requisição e
  devolve 404 a quem não é da clínica, e cada profissional só vê e muda os acompanhamentos
  dele sem a permissão de acompanhamentos.
- **Migrations V5, V6 e V7.** V5: CNPJ opcional, clínica pública e fuso, vínculo com
  `ativo` e `desde` (desativar não apaga, D20), modo seguro do profissional, convite com
  e-mail, histórico no formato "[autor] [ação] [alvo]" e o recorde da sequência. V6: o
  exercício e a prescrição com instruções, cuidados, vídeo, minijogo do catálogo (Bolha e
  Dash, D22), os cinco tempos inteiros, os nomes da ida e da volta e o intervalo em dias;
  os seis jogos antigos e os tempos fracionários saíram, convertidos e presos nos limites.
  V7: o acompanhamento ganhou título e situação (os antigos viraram `ATIVO` ou
  `FINALIZADO` pela progressão, sem situação nula), as consultas e as execuções.
- **As regras de intervalo, adesão e sequência são as da demo, portadas para Java**
  (desde 21/10/2026 a barra até a consulta saiu e `Barra.adesaoDaSemana` é a adesão
  dos últimos 7 dias, ENG-L1; `adesaoDaSemana` em `lib/demo/regras/barra.ts`)
  (`engajamento.regras`: `LinhaDoTempo`, `Barra`, `Streak`), com os MESMOS casos de teste
  de `lib/demo/regras/regras.test.ts` em `RegrasDoEngajamentoTest`. Mexeu numa, mexa na
  outra e rode os dois testes.
- **O ciclo mudou em 22/10/2026 (ACO-L1)**: não há mais proposta nem aceite. O
  profissional cria com os exercícios; com conta, começa hoje (`comecarOuEsperar`) ou
  espera o pagamento; sem conta, `AGUARDANDO_PACIENTE` até o convite ser aceito. A
  cobrança nasce no "Pagar" do paciente. Ver `docs/claude/convites.md` e `pagamentos.md`;
  sem conta de recebimento conectada, o preço continua recusado (PAG-A02). Começar leva o
  início do acompanhamento e das prescrições para o dia em que ele fica ativo.
- **Permissões no contrato**: `cargo { responsavel, permissoes[] }`. O responsável não se
  edita por ninguém, ninguém edita a si mesmo, e só o responsável dá e tira a de
  profissionais. Isso cobre as três travas de escalada da branch; a posse muda só pela
  passagem com aceite, desde 18/11/2026 (ver "Passagem de posse (RF35)").
- **O histórico da folha** entra com o tipo `CLINICA_EDITADA` e uma frase de ação
  ("cadastrou o contrato de trabalho de"), sem valor nem categoria, como antes.
- **Testado** em `AreaClinicaIT` (11 fluxos pela API contra o Postgres do Testcontainers):
  criar e o painel do responsável, fronteira, busca e pedidos, dados da clínica, permissões
  e vínculos, convite, biblioteca, o ciclo da proposta, execução e feedback, consultas e
  modo seguro.

### Acompanhamentos de outros profissionais (RF11, 18/11/2026)

O RF11 da lista da disciplina ("fisioterapeuta com permissão deve manter tratamentos de
outros, com registro no histórico") é a ACO-14 da spec, com as decisões ACO-Q5 e ACO-Q10.
Ver, renomear, prescrever, ajustar e finalizar o de outro já funcionavam com a permissão de
acompanhamentos; o que faltava e entrou:

- **403 para quem é da equipe** (ACO-A11). Mudar o acompanhamento de outro sem a permissão
  responde 403, mesmo pela API direto; quem não é da clínica continua recebendo 404, para
  não confirmar que o id existe. LER o de outro sem a permissão segue 404: a spec só fala
  de alterar.
- **Criar em nome de outro** (ACO-Q5): `profissionalVinculoId`, opcional, no corpo de
  `POST /api/clinicas/{id}/acompanhamentos`. Vazio (ou o próprio vínculo) é quem cria;
  outro exige a permissão (403 sem ela) e um vínculo de equipe ativo (erro no campo).
- **Passar a outro profissional** (ACO-Q10): `PUT /api/acompanhamentos/{id}/profissional
  {profissionalVinculoId}`, só com a permissão (nem o próprio condutor passa sem ela), só
  enquanto ele ainda muda (ativo ou esperando), para alguém da equipe ativa que não seja
  quem já conduz. O paciente não aceita de novo: ele vê o novo profissional no
  acompanhamento. **As consultas já marcadas ficam na agenda de quem as tinha**, porque a
  consulta tem o próprio `clin_profissional_id` e mexer na agenda de outro é da permissão de
  agenda (AGE-04). O aviso ao paciente por mensagem não entrou: a NOT-L1 deixa para quando
  cada notificação for desenhada.
- **A equipe para escolher**: `GET /api/clinicas/{id}/profissionais-para-acompanhar`
  (`ProfissionalParaAcompanhar`: vínculo, conta, nome e foto), só com a permissão. É o par
  de `pacientes-para-acompanhar`; o painel só traz `equipe` com a permissão de
  profissionais, que é outra.
- **Um em andamento por profissional e paciente** (ACO-Q4, ACO-A14), conferido ao criar
  (para si ou em nome de outro) e ao passar. "Em andamento" é o que ainda muda: ativo,
  aguardando o paciente ou o pagamento. Até aqui nada conferia isso.
- **O histórico diz de quem era.** Quando quem age não conduz, a frase ganha "de
  [condutor]:" antes do alvo ("renomeou o acompanhamento de Rafael Moreira: Lombalgia");
  criar em nome de outro vira "criou Lombalgia, com Rafael Moreira, para [paciente]"; passar
  é o tipo novo `TRATAMENTO_TRANSFERIDO` ("passou de A para B o acompanhamento"), sem
  migration porque a coluna perdeu o CHECK na V5. Na tela ele cai em Acompanhamentos, com
  o ícone `autorenew`.
- `AcompanhamentoDto.podeTrocarProfissional` diz à tela se mostra "Passar". A demo responde
  as mesmas rotas com as mesmas regras e frases (`servidor.test.ts`, "RF11"), e o
  `AreaClinicaIT.acompanhamentosDeOutros` cobre o fluxo contra o banco.

### Passagem de posse (RF35, 18/11/2026)

O RF35 da lista da disciplina ("fisioterapeuta e gerente devem dar a outros permissão sobre
o que criaram") foi lido assim: o gerente é o responsável pela clínica (ver "Gerente de
clínica é um VÍNCULO"), o que ele criou é a clínica, e dar permissão a outros é o editor de
permissões do detalhe do profissional (CLI-11, já existia) MAIS a passagem de posse, que
faltava (CLI-Q2, CLI-A11, CLI-A12; tarefa 7 do plano de clínicas). Compartilhar um item
solto (um exercício, um acompanhamento) com uma pessoa não existe na spec e não entrou: as
permissões são por área da clínica, e o acompanhamento de outro já é da permissão de
acompanhamentos (RF11).

- **Só o responsável propõe**, para outro profissional com vínculo ativo:
  `POST /api/clinicas/{id}/posse {paraVinculoId}` (403 para quem não é o responsável, erro
  no campo para destino inválido, 409 `POSSE_PENDENTE` com outra esperando). Uma pendente
  por clínica, garantida pelo índice parcial da V13 (`passagens_de_posse`). Ele desiste
  com `DELETE /api/clinicas/{id}/posse`.
- **Nada muda até o aceite** (CLI-A12). Quem recebe lê em `GET /api/me/posses` e responde
  em `POST /api/me/posses/{id}/aceitar|recusar`; para qualquer outra pessoa, a passagem
  responde 404. No aceite, numa transação, o destino ganha `Permissoes.deDono()` e o antigo
  responsável fica na equipe com `Permissoes.nenhuma()` (decisão do plano: o novo devolve as
  que quiser pelo editor). O histórico registra `POSSE_PASSADA` com o autor sendo quem
  aceitou: "aceitou a posse da clínica, passada por [antigo]". Na tela ele cai em
  Permissões, com o ícone `workspace_premium`.
- **Desativar quem recebia cancela a proposta**: o vínculo desativado não acessa a clínica e
  não teria como aceitar. Recusar e cancelar não deixam evento no histórico, porque nada
  mudou.
- **O responsável não desabilita a conta** (CLI-A11): `POST /api/me/desabilitar` responde
  409 `RESPONSAVEL_POR_CLINICA`, com o nome da clínica na frase, que a zona de risco do
  perfil mostra. É a porta `profiles.publico.VetoDeDesabilitacao`, implementada por
  `ResponsavelPorClinicaVeto`: a área clínica depende de `profiles`, e a volta faria ciclo.
  "Se desvincular" não tem rota no código hoje, então não há o que vetar ali.
- **Na tela**: a pílula "Passar a posse" (`PassagemDePosse`) na cabeça do detalhe do
  profissional, só para o responsável (`podePassarPosse`); com a proposta esperando por
  aquela pessoa, o chip "Posse proposta, esperando o aceite" e a pílula "Cancelar a
  passagem"; esperando por outra pessoa, a pílula some (`DetalheDoProfissional.posse`). Quem
  recebe vê o pedido no alto do painel da clínica (`PosseRecebida`, dentro do `<main>` do
  `PainelProfissional`), com "Recusar" (link) e "Aceitar a posse" (tecla 3D).
- **Fora desta entrega**: o aviso em tempo real (`POSSE_PROPOSTA`, `POSSE_RESPONDIDA` da
  tarefa 8), a conta de recebimento do Mercado Pago, que é da clínica e segue a que o antigo
  responsável conectou até o novo ligar outra (trocar de conta espera as cobranças abertas,
  ver `docs/claude/pagamentos.md`), e a clínica cuja conta do
  responsável some sem passar a posse (Review Focus 4 do plano de clínicas).
- Testado em `AreaClinicaIT.posseDaClinica` (contra o banco) e em `servidor.test.ts`, "RF35"
  (a demo responde as mesmas rotas com as mesmas regras).

### Estatísticas da clínica (RF22, 20/10/2026)

Vieram do Lucas Aguiar (commit `380d992` do repositório da disciplina), com o ajuste do
Isaias para o ciclo (`14dc58b`): `GET /api/clinicas/{id}/estatisticas`, da permissão de
clínica, contadas a cada pedido e tipadas (`EstatisticasDaClinica`). Na tela, desde
21/10/2026 elas moram na aba **Clínica** (ver "A aba Clínica junta os dados e as
estatísticas" em `painel-profissional.md`); o item Estatísticas saiu do menu.

Duas trocas para o nosso modelo, porque as colunas que ele contava não são mais as que o
produto usa: a **progressão média** virou **adesão média** (a média da adesão de 7 dias
dos ativos, desde 21/10/2026), e o **retorno vencido** virou **falta marcar a consulta** (a consulta passou e
nenhuma outra foi marcada). "Iniciado" é o que começou de fato: ativo ou finalizado. As
contagens de pedidos pendentes seguem a permissão da lista que contam e vêm nulas para
quem não as aprova. A demo responde a mesma rota com as mesmas contas.

### Pendências manuais

- ~~Rodar o bloco de negação por padrão~~: aplicado em 11/10/2026, e desde então tabela
  nova é fechada sozinha na subida (`NegacaoPorPadrao`, ver `auth-e-supabase.md`).
- **Testado contra o Supabase** (`AreaClinicaIT`, 6 fluxos pela API com o banco real,
  cada um numa transação desfeita no fim): entrada por convite e por pedido, fronteira da
  clínica, posse e escalada, propostas e `reutilizar()`, tratamentos com finalizar e a
  saída bloqueada, e cascatas. Última rodada em 17/10/2026, no modelo do diagrama: 84
  testes, nenhuma falha. O teste usa perfis que já existem como identidade e não grava
  nada; ele é pulado se o banco não tiver dois fisioterapeutas e um paciente. **O
  frontend ainda não foi exercitado no navegador.**
- **O teste real achou um bug que o de unidade não podia achar**: aprovar uma proposta de
  EDIÇÃO lia os campos da proposta direto (`proposta.nome`), e ela chega pela associação
  LAZY como proxy do Hibernate, cujos campos são nulos. Regra que fica: **método de
  entidade que lê OUTRA instância usa getter, nunca campo.**
- **Migração de 12/10/2026 no banco do time**: o `ddl-auto=update` nunca apaga coluna, e o
  modelo do diagrama tirou colunas obrigatórias. As tabelas vazias foram recriadas; em
  `clinicas`, `clin_profissionais` e `eventos_historico` as colunas saíram por `alter
  table`, preservando a clínica de teste (ClinTeste), o vínculo e o evento dela. Banco
  criado do zero não precisa disso.
- Não é desta área, mas aparece em toda subida: o `ddl-auto=update` tenta reescrever o
  tipo de `usuarios.pref_tamanho_fonte` e `pref_tema` e falha na sintaxe ("syntax error
  at or near not"), por causa do `columnDefinition` com `not null default` em
  `Preferencias`. É inofensivo (as colunas existem), mas polui o log.
