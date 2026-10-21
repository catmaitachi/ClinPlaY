# Qualidade: testes, banco descartável e medidas

Documento vivo da fase 0 (`docs/superpowers/plans/2026-10-17-01-fase0-fundacao-e-qualidade.md`).
Cada tarefa de qualidade registra aqui a sua medida, com o comando que a reproduz.

## Backend

### Como rodar

Em `services/backend`, com JDK 21 e um Docker acessível (Docker Desktop, ou Colima no
macOS):

```sh
./mvnw -B test -Dtest='*Test,*IT,!ApiApplicationTests' -Dsurefire.failIfNoSpecifiedTests=false
```

- **Só unidade, sem Docker:** `-Dtest='*Test,!ApiApplicationTests'`.
- **Com Colima**, o Testcontainers precisa saber onde está o socket:
  `DOCKER_HOST=unix://$HOME/.colima/default/docker.sock
  TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock`. Sem isso ele procura o
  socket do Docker Desktop e diz que não há Docker.

### O banco dos testes é descartável (19/10/2026)

Toda IT estende `com.clinplay.api.apoio.BancoDeTesteIT`, que sobe um `postgres:17` por
execução da suíte e:

1. roda `src/test/resources/db/supabase-stub.sql`: os papéis `anon`, `authenticated` e
   `service_role`, e o mínimo de `auth.users` e `auth.sessions` que o backend lê;
2. deixa o Flyway criar o schema pelas migrations de verdade (as mesmas da produção), e
   o Hibernate validar as entidades contra elas;
3. aplica `db/fixtures/R__fixtures_de_teste.sql` (só nos testes): dois fisioterapeutas,
   um paciente e duas credenciais sem perfil, com ids fixos e fictícios.

As propriedades do banco vêm por `@DynamicPropertySource`, que vence o
`spring.config.import` do `docker/.env`: **nenhum teste alcança o Supabase do time**, e o
`NaoUsaBancoRealIT` falha se um dia alcançar. Cada IT roda em `@Transactional`.

As fixtures substituíram o "pegue um fisioterapeuta que exista no banco" das ITs antigas.
Os `assumeTrue` que pulavam o teste em banco vazio viraram `assertTrue`: teste que se pula
sozinho passa verde sem ter testado nada.

### Medida

| Data | Unidade | Integração | Observação |
|---|---|---|---|
| 19/10/2026 | 191 verdes | 38 verdes (9 classes) | Depois de trazer a `integra/geral`, renomear os pacotes e ligar o Flyway |
| 20/10/2026 | 233 verdes | 41 verdes (8 classes) | A área clínica no contrato do painel: saíram os testes do front de teste, entraram `AreaClinicaIT` (11 fluxos), as regras do engajamento e os limites dos tempos |
| 20/10/2026 | 278 verdes | 46 verdes (9 classes) | Com as estatísticas (RF22) e os pagamentos do Isaias: `PagamentoServiceTest` (28), gateway, cifra, assinatura e `PagamentosIT` (4) |
