# Módulo: administracao

Estado: funcional fechado em 10/10/2026. Depende de: todos os outros. Cresce
junto com cada módulo que administra.

## Objetivo

Dar ao administrador do sistema o painel de onde ele cuida das contas, do
catálogo e dos números da plataforma.

## Atores

Administrador do sistema, um perfil separado de profissional e de paciente.
`[T]`

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| ADM-01 | O administrador gerencia os usuários: busca, filtra por papel e estado, convida, edita, troca o papel, ativa, bloqueia, pede recuperação de senha e exclui | `[T]` `[D:P10]` |
| ADM-02 | O administrador aprova outros administradores | `[T]` `[D:P4]` |
| ADM-03 | Um administrador não altera, bloqueia nem exclui outro administrador já ativo; ele só consulta | `[D:P10]` |
| ADM-04 | O administrador vê estatísticas do sistema, como usuários ativos, clínicas ativas e acompanhamentos ativos | `[T]` `[V:RF22]` |
| ADM-05 | O administrador cadastra cupons de desconto para assinaturas | `[T]` `[D:P9]` |
| ADM-06 | O administrador cadastra os conselhos de fisioterapia | `[T]` `[D:P8]` |
| ADM-07 | O administrador mantém os planos | `[D:V7]` `[V:RF19]` |
| ADM-08 | O administrador vê e gerencia as clínicas, incluindo ativar e desativar | `[D:V7]` `[V:RF21]` |
| ADM-09 | O administrador mantém os documentos (termos de uso, política de privacidade) e publica versões novas | `[D:V8]` `[V:RF25]` |
| ADM-10 | Toda rota de administração exige o papel de administrador | `[D:A7]` |
| ADM-11 | Nenhuma estatística é inventada: o que ainda não tem dado não aparece como zero | `[D:F5]` |

As regras de cada coisa administrada moram no módulo dono: planos e cupons em
`assinaturas`, conselhos e documentos em `identidade`, clínicas em `clinicas`.
Este módulo é a porta de entrada, não o dono das regras.

## Regras

### O primeiro administrador

`[R:ADM-Q1]` Uma variável de ambiente guarda o e-mail do administrador inicial.
Quem se cadastra pelo caminho escondido com esse e-mail, e o confirma, nasce
ativo. Todos os outros nascem pendentes e dependem de aprovação.

### Aprovar e recusar administradores

`[D:P4]` `[R:ADM-Q6]` O painel lista os pedidos pendentes. Aprovar ativa a
conta. Recusar a deixa bloqueada.

### O que o administrador não vê

`[R:ADM-Q2]` `[R:S4]` O administrador não tem acesso a dado de saúde: nem
prescrições, nem execuções, nem feedbacks, nem observações. Das clínicas ele vê
os dados de cadastro, o plano, a situação e as contagens.

### Clínicas

`[R:ADM-Q3]` O administrador busca clínicas e pode desativar e reativar uma.
Desativada, ninguém da equipe nem os pacientes acessam nada dela além do aviso;
os acompanhamentos ficam suspensos e a clínica some da busca. A assinatura não é
cancelada pela desativação.

### Estatísticas

`[R:ADM-Q4]` `[R:ADM-P2]`

- Contas por papel e por estado, e cadastros por mês.
- Clínicas: total, operantes, não operantes e desativadas.
- Assinaturas por plano e por situação.
- Acompanhamentos ativos.

Tudo é contado na leitura. Receita fica fora do MVP: com o gateway simulado, o
número seria de teste e pareceria dado.

### Registro das ações

`[R:ADM-Q5]` Toda ação de escrita do administrador fica registrada: quem, o quê,
em quem e quando. Os administradores consultam esse registro; ninguém o edita.

### Exclusões

`[R:ADM-P1]` `[R:ADM-P3]` Conselho com profissional vinculado e plano com
assinatura vigente não são excluídos, e a tela não oferece o botão onde a
exclusão seria negada. Excluir um usuário pelo painel tira o acesso dele na
hora e apaga os dados ao fim do mesmo prazo de 6 meses das contas desabilitadas.
Dentro do prazo, um administrador pode desfazer.

## Entidades

| Entidade | Campos |
|---|---|
| Registro de ação administrativa | administrador, ação, alvo, detalhes, quando |

## Tempo real

- Pedido novo de administrador chega aos administradores.
- As contagens do painel não são em tempo real: atualizam ao abrir ou recarregar
  a tela.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| ADM-Q1 | Como nasce o primeiro administrador | Pelo e-mail configurado no ambiente, que nasce ativo |
| ADM-Q2 | O administrador vê dado de saúde? | Não |
| ADM-Q3 | Desativar uma clínica | Suspende tudo nela e a tira da busca; não cancela a assinatura |
| ADM-Q4 | Quais estatísticas | Contas, clínicas, assinaturas e acompanhamentos ativos. Receita fora do MVP |
| ADM-Q5 | Registro das ações | Sim, num registro próprio, só de leitura |
| ADM-Q6 | Recusar pedido de administrador | Pode; a conta fica bloqueada |
| ADM-P1 | Excluir conselho ou plano em uso | Não é permitido, e o botão não aparece |
| ADM-P2 | Estatísticas contadas ou guardadas | Contadas na leitura |
| ADM-P3 | Excluir usuário pelo painel | Tira o acesso na hora, apaga ao fim dos 6 meses, e pode ser desfeito nesse prazo |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **ADM-A01** Uma conta que não é de administrador recebe 403 em toda rota de administração.
- **ADM-A02** A conta que se cadastra com o e-mail do administrador inicial nasce ativa;
  outra conta de administrador nasce pendente.
- **ADM-A03** Aprovar um administrador que aguarda aprovação dá acesso a ele na requisição
  seguinte.
- **ADM-A04** Um administrador recebe erro ao tentar alterar, bloquear ou excluir outro
  administrador ativo.
- **ADM-A05** Nenhuma rota de administração devolve prescrição, execução, feedback ou
  observação.
- **ADM-A06** Desativar uma clínica faz a equipe e os pacientes dela perderem o acesso na
  requisição seguinte, e a clínica some da busca.
- **ADM-A07** Cada número da tela de estatísticas bate com a contagem feita direto no banco.
- **ADM-A08** Bloquear um usuário pelo painel tira o acesso dele na requisição seguinte.
- **ADM-A09** Cada escrita do administrador aparece no registro de ações.

## Situação no código

Medida em 17/10/2026 sobre `services/`. O plano é o de
[administração](../../docs/superpowers/plans/2026-10-17-12-administracao.md).

| Requisito | Situação | Evidência e lacuna |
|---|---|---|
| ADM-01 | Parcial | `UsuarioAdminController`: lista com busca e filtros, convida, edita, muda status, recupera senha e exclui. A exclusão bloqueia e marca `deletadoEm` na hora, sem prazo de 6 meses nem desfazer |
| ADM-02 | Ausente | Não há lista de pedidos pendentes nem aprovar ou recusar |
| ADM-03 | Divergente | `gerenciavel` recusa toda conta de administrador com `ADMINISTRADOR_SOMENTE_LEITURA`, inclusive a pendente que precisa ser aprovada |
| ADM-04 | Parcial | `EstatisticasAdminService` conta contas por papel e estado, cadastros por mês e, desde 21/10/2026, clínicas e acompanhamentos ativos. Faltam assinaturas; a receita (que o Lucas pediu em 21/10/2026, contra ADM-Q4) responde `disponivel: false` até elas existirem |
| ADM-05 | Parcial | `CupomAdminController` faz o CRUD; os planos do cupom são nomes soltos, e o uso não é contado |
| ADM-06 | Atende | `ConselhoAdminController`, com a regra de não excluir conselho em uso |
| ADM-08 | Parcial | 21/10/2026: `ClinicaAdminController` lista com busca, responsável e contagens (`ClinicasAdminIT`). Falta desativar e reativar (ADM-Q3) |
| ADM-07, ADM-09 | Ausente | Dependem de `assinaturas` e dos documentos de `identidade` |
| ADM-10 | Atende | Regra única do prefixo `/api/admin/**` |
| ADM-11 | A conferir | `EstatisticasPage` precisa de teste que prove que dado ausente não vira zero |
| Registro de ações (ADM-Q5) | Ausente | |
| Primeiro administrador por e-mail de ambiente (ADM-Q1) | Ausente | |
