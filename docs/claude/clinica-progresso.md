# Clínica, exercícios e tratamentos: andamento (documento vivo)

Este arquivo é o PLANO e o estado da entrega, separado de propósito das decisões
(`clinica-exercicios-tratamentos.md`): plano misturado com decisão faz alguém ler
intenção como se fosse código que existe. **Atualize a cada sessão** e apague quando a
entrega fechar.

Última atualização: 11/10/2026 (tarde). Branch: `feat/clinica-exercicios-tratamentos` (repositório
`catmaitachi/ClinPlaY`, layout `services/`), criada a partir do `main` em `103477c`.

## Escopo combinado com o Isaias

Tasks: CRUD de exercícios (RF14) e tratamentos (RF13) pelo fisioterapeuta, backend e
frontend. A clínica não existia e ficou com a gente. Decisões tomadas:

- **Clínica completa**: o dono é um fisioterapeuta (vínculo com permissão `dono`, não papel
  novo). Paciente só é atendido por profissional da MESMA clínica (regra de segurança).
- **Entrada na clínica pelas duas portas**: pedido pela tag (aprovado por quem tem
  permissão) e link de convite no modelo do Discord. Não há e-mail enviado pelo servidor
  (sem SMTP); "Enviar por e-mail" abre o `mailto:` de quem convida.
- **Sem a permissão de exercícios**, o fisioterapeuta PROPÕE criação e edição; a proposta
  espera aprovação na fila da clínica.
- **Paciente do tratamento**: escolhido entre os pacientes da clínica.
- **Vídeo**: link externo (YouTube), sem upload.
- Os protótipos de tela estão no repositório da PUC (`puc/main`, pasta
  `Artefatos/Protótipo-telas/`): `ExerciciosFisio`, `CadastrarExercicio`,
  `EditarExercicio`, `CadastrarTratamento`, `EditarTratamento`, `JogosFisio`. Para ver:
  `git show "puc/main:Artefatos/Protótipo-telas/EditarTratamento.png" > /tmp/x.png`.

## Feito

Backend: `e991c43` (módulos `clinics`, `exercises`, `treatments`) e `fc53e24`
(`propostaId` na fila de aprovação, para quem aprova ver a versão PROPOSTA de uma edição).
56 testes de unidade passam; mapeamento validado gerando o DDL offline.

Frontend (11/10/2026): a feature `features/clinica` inteira.
- **Páginas:** minhas clínicas, painel (pedidos, convites, dados, histórico, zona de
  risco), pacientes, equipe, biblioteca, formulário de exercício (criar, editar, ver
  proposta), lista e formulário de tratamento, e tela do convite.
- **Rotas e dashboard:** rotas `lazy`, e o dashboard retoma o convite pendente e leva à
  área clínica.
- **Fora da feature:** `TextAreaField` e `Segmentado` no design system, `ButtonLink` com
  `state`, e `useConsulta`/`useAcao` em `src/hooks`.
- **Verificado:** `tsc -b`, `oxlint` (270 arquivos, 0 achados) e `vite build` (entrada
  +1,03 kB gzip, só a tabela de rotas).

Decisões de frontend registradas em `clinica-exercicios-tratamentos.md`, seção
"Frontend".

## Falta fazer (atualizado em 12/10/2026: alinhamento ao DIAGRAMA)

O Isaias pediu para seguir o diagrama de classes e o modelo de dados, não os protótipos
(que são de baixa e média fidelidade). Decisões combinadas em 12/10:
- `ExercicioConfig`: vezes = séries; repeticoes por série; tempoAcao/tempoSub = tempos de
  duas ações configuráveis (ex.: contrair/relaxar); tempoDescanso entre repetições;
  tempoIntervalo entre séries.
- Proposta de exercício com versão guardada é mantida (coluna `situacao`, fora do diagrama).
- Finalizar tratamento = progressão 100% (`POST .../tratamentos/{id}/finalizar`).
- Sair da clínica é BLOQUEADO enquanto houver tratamento ligado ao vínculo (paciente:
  qualquer tratamento, finalizado ou não; profissional: passa os dele adiante).

**Backend: FEITO e commitado.** Exercício, prescrição, tratamento, lembrete, solicitação e
histórico seguem o diagrama; 60 testes de unidade passam; mapeamento validado offline. O
banco do time foi MIGRADO em 12/10 (tabelas vazias recriadas; ClinTeste, o vínculo e o
evento dela preservados; script em `/tmp/migracao.sql`, que pode ter sumido).

1. **`AreaClinicaIT` está DESATUALIZADO** (corpos JSON do modelo antigo) e vai falhar:
   reescrever com os campos novos (config de 6 campos, `customizacao`, `lembrete`,
   `finalizar`, saída bloqueada com tratamento) e rodar contra o banco.
2. **Frontend DESATUALIZADO** em relação à API e vai quebrar nas telas de exercício e
   tratamento: `types.ts`; `CamposConfig` com os 6 campos; tirar região, equipamento,
   objetivo, passos, dias da semana, status, término e lembrete-horário; formulário de
   exercício com `descricao` (TextArea) e ação "Reutilizar"; formulário de tratamento com
   início, descrição, valor, data de retorno, lembrete (2 caixas), plano com customização
   e observação, botão "Finalizar"; lista com progresso e filtro andamento/finalizados;
   remover o componente `Historico` por item e `DiasDaSemana`; tirar a coluna "Desde" de
   pacientes; mensagens `PACIENTE_COM_TRATAMENTOS` e `PROFISSIONAL_COM_TRATAMENTOS`.
3. Atualizar `clinica-exercicios-tratamentos.md` (a tabela de divergências agora é quase
   vazia: só convite, `situacao` do exercício, tabelas no plural, `profissional_id` como
   autor da proposta, autor do histórico anulável).
4. Percorrer as telas no navegador; levar para a PUC quando pedido.

## Pendências que não são código

- Rodar de novo o bloco de negação por padrão do schema (RLS) depois que as tabelas novas
  existirem (`auth-e-supabase.md`).
- Primeira subida com Postgres: conferir as cascatas e as listas de membros com conta
  excluída (soft delete).
- Ideia registrada, não feita: mover os padrões de lista do `admin.module.css` para o
  design system, e migrar os hooks do admin para os genéricos de `src/hooks/`.

## Como verificar (sem `.env` e sem JDK local)

Backend, num container JDK com o usuário local e o `~/.m2` (não sobe a aplicação nem lê o
`.env`):

```bash
cd services/backend
docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp/home -v "$HOME/.m2:/tmp/home/.m2" \
  -v "$PWD:/app" -w /app eclipse-temurin:21-jdk \
  ./mvnw -B -Dmaven.repo.local=/tmp/home/.m2/repository test -Dtest='*Test,!ApiApplicationTests' \
  -Dsurefire.failIfNoSpecifiedTests=false
```

Os `*IT` e o `ApiApplicationTests` precisam do Postgres do Supabase e ficam de fora.

DDL offline: um programa Java simples que registra as classes `@Entity` de
`target/classes` num `MetadataSources` com `PostgreSQLDialect`,
`hibernate.boot.allow_jdbc_metadata_access=false` e
`jakarta.persistence.schema-generation.scripts.action=create`, e chama
`buildSessionFactory()`. O Hibernate 7 não tem mais `SchemaExport`.

Frontend (`node_modules` já instalado com `npm ci`):

```bash
cd services/frontend && ./node_modules/.bin/tsc -b && npm run lint && npm run build
```
