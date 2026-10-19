# Clínica, exercícios e tratamentos: andamento (documento vivo)

Este arquivo é o PLANO e o estado da entrega, separado de propósito das decisões
(`clinica-exercicios-tratamentos.md`): plano misturado com decisão faz alguém ler
intenção como se fosse código que existe. **Atualize a cada sessão** e apague quando a
entrega fechar.

Última atualização: 17/10/2026. Branch: `feat/clinica-exercicios-tratamentos` (repositório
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

- **Backend** completo e no modelo do diagrama (12/10/2026): clínica, vínculos, convites,
  solicitações, histórico, exercícios, tratamentos, prescrições e lembretes. RLS fechada
  sozinha em tabela nova (`NegacaoPorPadrao`).
- **Frontend** no modelo do diagrama (17/10/2026), com tipos conferidos campo a campo
  contra os 19 DTOs do backend.
- **Banco do time**: migrado em 12/10 (ClinTeste preservada), 17 tabelas com RLS.
- **Regressão de 17/10/2026, tudo verde**: 84 testes no backend (60 de unidade e 24 de
  integração contra o Supabase, entre eles os 6 fluxos do `AreaClinicaIT`), `tsc`,
  `oxlint` (0 achados) e `vite build`.

## Falta fazer

1. **Percorrer as telas no navegador** com contas reais (a API está testada; a interface,
   não): `docker compose up` em `docker/`, entrar como fisioterapeuta, criar e editar
   exercício (com e sem a permissão), gerar convite, abrir o link como paciente, montar e
   finalizar um tratamento, tentar sair da clínica com tratamento.
2. ~~Push~~: a branch está no `origin` (`catmaitachi/ClinPlaY`) desde 17/10/2026. O PR,
   quando o grupo quiser: https://github.com/catmaitachi/ClinPlaY/pull/new/feat/clinica-exercicios-tratamentos
3. **Levar para o repositório da PUC**, só quando pedido (layout `Codigo/`, branch nova;
   lá, embrulhar dado de paciente no `DadoSensivel` do modo seguro).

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
