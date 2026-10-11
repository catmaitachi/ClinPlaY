# Clínica, exercícios e tratamentos: andamento (documento vivo)

Este arquivo é o PLANO e o estado da entrega, separado de propósito das decisões
(`clinica-exercicios-tratamentos.md`): plano misturado com decisão faz alguém ler
intenção como se fosse código que existe. **Atualize a cada sessão** e apague quando a
entrega fechar.

Última atualização: 11/10/2026. Branch: `feat/clinica-exercicios-tratamentos` (repositório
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

## Falta fazer

1. **Rodar contra o backend de verdade** (precisa do `docker/.env`) e percorrer os fluxos:
   - criar clínica;
   - convidar por link e aceitar, inclusive saindo do link sem sessão e passando pelo
     login;
   - pedir vínculo pela tag e aprovar;
   - propor exercício sem permissão, aprovar e recusar, e propor edição e conferir a
     versão proposta na fila;
   - criar e editar tratamento, inclusive o reordenamento do plano e o paciente que
     saiu da clínica.

   Ainda não foi feito nada disso.
2. **Rodar o bloco de RLS** depois que as tabelas novas existirem
   (`auth-e-supabase.md`).
3. **Levar para o repositório da PUC**, só quando o Isaias pedir: layout `Codigo/`,
   commit sobre `puc/main`, branch nova, nunca no `main` nem com `--force`. Lá,
   embrulhar os dados de paciente no `DadoSensivel` do modo seguro (os pontos estão
   listados na seção "Frontend" do documento de decisões).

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
