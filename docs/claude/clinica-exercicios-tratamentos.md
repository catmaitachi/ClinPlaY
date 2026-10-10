# Clínica, exercícios e tratamentos

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.
Cobre RF06 (vínculo), RF13 (tratamentos), RF14 (exercícios), RF15/RF16 (pacientes e
equipe), RF17 (manter a clínica) e o registro do RF18 (histórico).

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

### Pendências manuais

- **Rodar de novo o bloco de negação por padrão do schema** (`auth-e-supabase.md`, "O
  schema `clinplay` precisa negar por padrão"). As 10 tabelas novas nascem do Hibernate
  com RLS desligada, como toda tabela nova.
- Os testes desta área são de unidade (`*Test`, sem banco). A primeira subida com o
  Postgres de pé precisa confirmar o que só o banco prova: as cascatas acima de fato
  disparando, e o `@SQLRestriction` de `Usuario` escondendo conta excluída nas listas de
  membros.
