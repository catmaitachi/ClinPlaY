# Clínica, exercícios e tratamentos

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.
Cobre RF06 (vínculo), RF13 (tratamentos), RF14 (exercícios), RF15/RF16 (pacientes e
equipe), RF17 (manter a clínica) e o registro do RF18 (histórico).

**Entrega em andamento**: o que está feito e o que falta mora em
`docs/claude/clinica-progresso.md`. Leia antes de continuar.

### O modelo, e onde ele diverge dos diagramas

Segue o diagrama de classes e o modelo de dados, com estas diferenças deliberadas:

| Diagrama | Aqui | Por quê |
|---|---|---|
| `Profissional` | `Fisioterapeuta` | é o nome que o código já usava |
| `Tratamento → ClinPaciente` | `Tratamento → Paciente` + `clinica` | ver "O tratamento sobrevive" |
| `Solicitacao` (3 filhas) | `SINGLE_TABLE`, filha de exercício em `exercises` | o ER já é uma tabela só |
| `ExercicioConfig` (vezes, tempos) | séries, repetições **ou** tempo, carga, descanso | segue o protótipo de tela |
| `Exercicio` | + região, equipamento, objetivo, passos | protótipo `CadastrarExercicio` |
| `Tratamento.progressao/sequencia/valor/dataRetorno` | ausentes | chegam com RF08/RF09 e os casos de uso deles |
| `Lembrete` (entidade) | `lembreteDiario` (horário) no tratamento | não há sistema de notificação ainda |
| `Jogo` | enum com o catálogo do protótipo `JogosFisio` | jogo é código, não cadastro |

Módulos: `clinics` (clínica, vínculos, solicitações, convites, histórico, acesso),
`exercises` e `treatments`. A dependência anda numa direção só, `treatments → exercises
→ clinics`; as voltas necessárias são interfaces implementadas pelo módulo de cima
(`ResponsavelPorSolicitacao`, `ContadorDeUso`).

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

**Não existe e-mail de convite enviado pelo servidor.** O Spring só envia os e-mails do
próprio Supabase Auth (convite de conta nova e recuperação); e-mail próprio exigiria
SMTP. O "Enviar por e-mail" da tela abre o cliente de e-mail de quem convida (`mailto:`)
com o link no texto.

### Exercícios: biblioteca e propostas na mesma tabela

Qualquer pessoa da equipe consulta a biblioteca. Escrever depende de `adminExercicios`:
com ela, direto; sem ela, a escrita vira **proposta** (`Exercicio.situacao = PROPOSTO`
mais uma `SolicitacaoExercicio` na fila). Proposta de edição tem `origem` apontando para
o original, que não muda até a aprovação. **O mesmo endpoint faz as duas coisas, e quem
decide é o servidor**, que responde 201/200 quando escreveu e 202 quando propôs.

Aprovar uma criação publica a própria proposta; aprovar uma edição copia o conteúdo para
o original. Nos dois casos, e na recusa, a proposta termina `ARQUIVADO`, **nunca
apagada**: a FK da solicitação para o exercício é cascata, e apagar a proposta levaria
junto o registro do pedido, e quem propôs nunca veria a resposta.

Vídeo é **link externo** (decisão do time; o upload pediria bucket e o plano gratuito do
Supabase limita arquivo a 50 MB). Excluir um exercício tira-o do plano de todo
tratamento (cascata em `prescricoes.exercicio_id`), e por isso o detalhe traz
`tratamentosAtivos` para a zona de exclusão avisar antes.

### O tratamento sobrevive ao paciente sair da clínica

O tratamento aponta para o PACIENTE e para a CLÍNICA, não para o vínculo `ClinPaciente`.
Se apontasse para o vínculo, a cascata faria o paciente que sai levar junto os próprios
tratamentos, e registro clínico não some porque alguém se desvinculou. A regra "só se
atende paciente da mesma clínica" é conferida pelo `TratamentoService` ao criar e ao
editar. **A única exceção é CONCLUIR** o tratamento de quem já saiu: fechar o registro
não é atender, e sem a exceção ele ficaria ativo para sempre.

Pelo mesmo motivo o responsável é o `Fisioterapeuta`, não o vínculo dele: quem sai da
equipe não leva os tratamentos que conduziu.

Cada profissional cuida dos seus. Ver, editar ou excluir o tratamento de outro exige
`adminTratamentos`; sem ela, o tratamento alheio responde 404. Passar o tratamento a
outra pessoa também exige a permissão.

O PUT substitui o plano **preservando a identidade** das prescrições que continuam nele
(o item traz o `id`). É o que vai deixar o histórico de execuções do RF09 apontando para
a mesma prescrição depois de o plano ser ajustado. A configuração é COPIADA do padrão do
exercício ao prescrever: mudar a biblioteca não mexe no plano de quem já está em
tratamento. Os dias da semana são uma máscara de bits (`1 << (segunda=0 … domingo=6)`).

### Cascatas: toda FK nova tem `@OnDelete`

A conta some por dois caminhos que não passam pelo Spring: a exclusão pelo painel do
Supabase (cascata desde `auth.users`) e a troca de papel pelo administrador (que apaga a
linha de `pacientes` ou `fisioterapeutas`). Uma FK sem cascata para essas tabelas faria
as duas falharem. Por isso:

- **cascade**: tudo que pertence à clínica, os vínculos, os pedidos de quem pediu, a
  prescrição quando o exercício ou o tratamento sai, e o tratamento quando a CONTA do
  paciente é apagada;
- **set null**: autor, responsável e quem respondeu, que são registro e não posse.

O `@OnDelete` faz o Hibernate escrever a cláusula no DDL, que é o único lugar onde ela
vale para quem apaga por fora. **Conferido em 10/10/2026** gerando o DDL offline a partir
das entidades (18 entidades, nenhuma FK nova sem a ação esperada).

### Histórico

`HistoricoService.registrar` roda na transação de quem chama: o evento e a mudança são
gravados juntos ou não são. O nome do autor é copiado para a linha, porque histórico
precisa continuar dizendo "criado por Ana" depois que a Ana sair. `entidade_id` não é FK
para o evento de exclusão sobreviver. A tela completa do RF18 exige `adminClinica`; a
linha do tempo de um item (o cartão "Histórico" das telas de edição) é legível por
qualquer pessoa da equipe.

### Frontend (`features/clinica`)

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

**Convite que sobrevive ao login.** Todo login, cadastro e confirmação de e-mail termina
no `/dashboard`, não no link aberto antes. A rota-mãe `LembrarConvite` fica FORA do
`ProtectedRoute` e anota o código na ABA (`sessionStorage`, não `localStorage`: num
computador compartilhado o convite não segue a próxima pessoa). Ela só anota quando o
funil VAI desviar, porque os efeitos do filho rodam antes dos do pai: anotar sempre
regravaria o código logo depois de a `ConvitePage` apagá-lo. O dashboard só LÊ a
anotação (apagar no render quebra no render duplo do StrictMode).

**Vídeo é miniatura, não `<iframe>`.** O player do YouTube pesa centenas de kB e traz
rastreadores para cada cartão da biblioteca; a miniatura (`i.ytimg.com`) tem 16:9
reservado, e quem quer assistir abre o link.

**Seleção marcada é tecla afundada com o texto da marca** (filtros em pílula e dias da
semana): o mesmo `.selecionado` da navegação do admin. Verde cheio com texto branco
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
igual (11,16 kB). O aumento é a tabela de rotas (27 referências novas a pedaços
preguiçosos); nenhum texto nem código da área clínica entra na entrada, conferido por
busca no pedaço de entrada. Maiores pedaços: `TratamentoPage` 8,2 kB, `PainelClinicaPage`
6,0 kB, `ExercicioPage` 5,9 kB gzip.

**Modo seguro ainda não existe NESTE repositório** (ele está no repositório da PUC,
`DadoSensivel`, e a regra de lá é embrulhar todo dado de paciente). Ao levar esta área
para lá, os pontos são: o componente `Pessoa` (nome e e-mail do paciente em pacientes,
solicitações, tratamentos e seletor), e no tratamento o nome (que costuma ser o
diagnóstico), o objetivo e as observações. Concentrar o nome do paciente no `Pessoa` foi
de propósito, para o embrulho ser em um lugar só.

### Pendências manuais

- **Rodar de novo o bloco de negação por padrão do schema** (`auth-e-supabase.md`, "O
  schema `clinplay` precisa negar por padrão"). As 10 tabelas novas nascem do Hibernate
  com RLS desligada, como toda tabela nova.
- **Testado contra o Supabase em 11/10/2026** (`AreaClinicaIT`, 6 fluxos pela API com o
  banco real, cada um numa transação desfeita no fim): entrada por convite e por pedido,
  fronteira da clínica, posse e escalada, propostas de exercício, tratamentos e
  cascatas. As FKs no banco real conferem com o DDL offline. O teste usa perfis que já
  existem como identidade e não grava nada; ele é pulado se o banco não tiver dois
  fisioterapeutas e um paciente. **O frontend ainda não foi exercitado no navegador.**
- **O teste real achou um bug que o de unidade não podia achar**: aprovar uma proposta de
  EDIÇÃO lia os campos da proposta direto (`proposta.nome`), e ela chega pela associação
  LAZY como proxy do Hibernate, cujos campos são nulos. Regra que fica: **método de
  entidade que lê OUTRA instância usa getter, nunca campo.**
- Os testes desta área são de unidade (`*Test`, sem banco). A primeira subida com o
  Postgres de pé precisa confirmar o que só o banco prova: as cascatas acima de fato
  disparando, e o `@SQLRestriction` de `Usuario` escondendo conta excluída nas listas de
  membros.
- Não é desta área, mas apareceu na subida: o `ddl-auto=update` tenta reescrever o tipo de
  `usuarios.pref_tamanho_fonte` e `pref_tema` a cada boot e falha na sintaxe ("syntax
  error at or near not"), por causa do `columnDefinition` com `not null default` em
  `Preferencias`. É inofensivo (as colunas existem), mas polui o log de toda subida.
