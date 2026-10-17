# Módulo: plataforma

Estado: funcional fechado em 10/10/2026. Depende de: nenhum.

## Objetivo

Dar aos outros módulos o chão comum: banco versionado, contrato único da API,
cache no servidor, canal de tempo real e armazenamento de arquivos. Nenhum
requisito de produto mora aqui; o que mora são as garantias que todo módulo usa.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| PLA-01 | O schema é versionado por migração. A V1 reproduz as tabelas que o Hibernate já criou; depois dela, nenhuma tabela nasce fora de uma migration | `[D:A4]` `[D:A11]` |
| PLA-02 | Toda tabela nasce negando acesso aos papéis do navegador: RLS ligada e sem policy | `[D:A4]` |
| PLA-03 | A tabela de contas se liga ao usuário do Supabase Auth por chave estrangeira com exclusão em cascata | `[D:A4]` |
| PLA-04 | A API é stateless, autenticada por Bearer, e usa UUID, datas em ISO-8601 e enum como texto. Ela atende a web agora e o app depois, sem versão separada | `[D:A7]` `[D:S1]` |
| PLA-05 | Todo erro responde no formato `{codigo, mensagem, campos}` | `[D:A7]` |
| PLA-06 | Toda rota sob `/api/admin/` exige papel de administrador, pela regra do prefixo | `[D:A7]` |
| PLA-07 | Existe um canal WebSocket pelo qual o servidor avisa os clientes do que mudou | `[T]` |
| PLA-08 | Um evento gerado em uma instância chega aos clientes conectados em qualquer outra | `[D:A8]` |
| PLA-09 | Consultas frequentes são servidas de cache no servidor, em Redis | `[T]` `[D:A8]` |
| PLA-10 | Arquivos enviados por usuários ficam no Supabase Storage | `[D:A10]` |
| PLA-11 | Lista que pode passar de centenas de itens tem busca e paginação no servidor | `[D:P11]` |

## Regras

### Tempo real

`[R:PLA-Q1]` `[R:PLA-P1]` `[R:PLA-P2]` `[R:PLA-P3]` `[R:PLA-P4]` `[R:PLA-P5]`

- **O que é em tempo real:** os eventos que cada módulo lista na seção "Tempo
  real" dele. É essa lista que cumpre "todas as interações em tempo real".
  Evento novo entra na lista do módulo antes de ser implementado.
- **Protocolo:** STOMP sobre WebSocket, que tem cliente para a web e para o app
  que vem depois.
- **Autenticação:** o mesmo JWT da API, na abertura da conexão. Sessão encerrada
  ou conta bloqueada derruba a conexão.
- **O evento avisa, não entrega.** Ele carrega só o tipo e os ids do que mudou.
  O cliente busca o dado pela API, que já aplica a autorização. Assim o canal
  nunca vira um segundo caminho por onde dado pode vazar.
- **Canal por conta.** Cada conta só recebe eventos endereçados a ela.
- **Reconexão.** Ao reconectar, o cliente recarrega o estado da tela em vez de
  tentar recuperar eventos perdidos.
- **Coisa que acontece com o tempo** (intervalo que termina, prazo que acaba,
  pedido que expira) também gera evento, por um agendador no servidor.

### Cache

`[R:PLA-Q4]` `[R:PLA-P6]`

| O que fica em cache | Quem invalida |
|---|---|
| Lista de conselhos | Escrita do administrador em conselhos |
| Catálogo de planos | Escrita do administrador em planos |
| Catálogo de minijogos | Não muda sem nova versão do sistema |
| Busca de clínicas públicas | Mudança de dados, visibilidade ou estado de uma clínica |
| Biblioteca de exercícios de cada clínica | Criação, edição ou arquivamento de exercício naquela clínica |

- Quem escreve invalida, depois de a escrita ser confirmada.
- Toda entrada tem validade de 5 minutos, como rede de segurança.
- Papel e estado da conta **não** ficam em cache: são lidos do banco a cada
  requisição, para bloqueio e aprovação valerem na hora.

### Arquivos

`[R:PLA-Q3]` No MVP o único arquivo enviado por usuário é a foto de perfil:
JPEG, PNG ou WebP, até 5 MB, cada conta escrevendo só na própria pasta. Vídeo é
link e não é armazenado.

### Datas e fuso

`[R:CLI-P5]` A API troca instantes em UTC. Regra que depende de "dia" (intervalo,
prazo, agenda) usa o fuso da clínica.

### Ambiente

`[R:PLA-Q2]` `[R:PLA-P7]`

- O ambiente local e o primeiro ambiente publicado sobem por Docker Compose:
  frontend, backend e Redis, com um arquivo único de variáveis de ambiente.
- O MVP roda com uma instância do backend. O desenho já serve a mais de uma, por
  causa do Redis, e o critério de aceite com duas instâncias garante isso.
- Onde hospedar se decide no primeiro deploy; nada na spec depende do provedor.
- O gateway simulado, o administrador inicial e os endereços dos serviços são
  configuração de ambiente.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| PLA-Q1 | "Todas as interações em tempo real" | A lista de eventos que cada módulo declara |
| PLA-Q2 | Onde roda em produção | Docker Compose numa instância no MVP; o provedor se escolhe no primeiro deploy |
| PLA-Q3 | Limites de arquivo | Só foto de perfil: JPEG, PNG ou WebP, até 5 MB |
| PLA-Q4 | O que fica em cache | Conselhos, planos, minijogos, busca de clínicas e biblioteca de exercícios. Papel e estado da conta não |
| PLA-P1 | Protocolo | STOMP sobre WebSocket |
| PLA-P2 | Autenticação do canal | O JWT da API, na conexão |
| PLA-P3 | Conteúdo do evento | Só tipo e ids; o dado vem pela API |
| PLA-P4 | Endereçamento | Um canal por conta |
| PLA-P5 | Reconexão | Recarrega o estado da tela |
| PLA-P6 | Invalidação | Quem escreve invalida; validade de 5 minutos como rede de segurança |
| PLA-P7 | Ambiente local | Docker Compose com frontend, backend e Redis |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **PLA-A01** Um banco vazio, depois de rodar só as migrações, tem o schema completo e RLS
  ligada em todas as tabelas dele.
- **PLA-A02** Uma requisição feita direto à Data API do Supabase com a chave publicável não
  lê nenhuma tabela do schema.
- **PLA-A03** Um erro de validação responde com `codigo` e com os campos inválidos em
  `campos`.
- **PLA-A04** Uma conta sem papel de administrador recebe 403 em qualquer rota sob
  `/api/admin/`.
- **PLA-A05** Com duas instâncias do backend, um evento gerado numa chega ao cliente
  conectado na outra.
- **PLA-A06** Uma conta não recebe evento endereçado a outra.
- **PLA-A07** O conteúdo de um evento não tem nenhum dado além de tipo e ids.
- **PLA-A08** Bloquear uma conta derruba a conexão WebSocket dela.
- **PLA-A09** Depois de uma escrita, a leitura seguinte do mesmo dado não devolve o valor
  antigo do cache.
- **PLA-A10** `docker compose up` sobe frontend, backend e Redis a partir de um repositório
  recém-clonado e de um arquivo de variáveis preenchido.

## Situação no código

Medida em 17/10/2026 sobre `services/`. O plano é o da
[fase 0](../../docs/superpowers/plans/2026-10-17-01-fase0-fundacao-e-qualidade.md).

| Requisito | Situação | Evidência e lacuna |
|---|---|---|
| PLA-01 | Divergente | `spring.jpa.hibernate.ddl-auto=update` em `application.properties`; não há Flyway |
| PLA-02 | Divergente | RLS ligada à mão no painel do Supabase (`docs/claude/auth-e-supabase.md`). A branch da clínica fecha a RLS de tabela nova a cada subida (`NegacaoPorPadrao`), o que funciona até o Flyway, mas não é migration |
| PLA-03 | Divergente | A FK para `auth.users` existe no banco em uso, criada à mão; nenhum arquivo do repositório a reproduz |
| PLA-04 | Atende | `SecurityConfig`: stateless, Bearer, JWKS ES256; UUID e enum como texto nas entidades |
| PLA-05 | Atende | `ErroResponse(codigo, mensagem, campos)` e `ApiExceptionHandler`; o cliente trata por `codigo` (`lib/api.ts`) |
| PLA-06 | Atende | `/api/admin/**` exige `ADMINISTRADOR` em uma linha só |
| PLA-07, PLA-08 | Ausente | `spring-boot-starter-websocket` está no `pom.xml`, mas não há código de STOMP; não há Redis |
| PLA-09 | Divergente | Cache só no navegador (`lib/cache.ts`), por decisão antiga contrária à A8 |
| PLA-10 | Atende | Fotos de perfil no Storage, com policy por pasta |
| PLA-11 | Parcial | Usuários e conselhos têm busca e paginação no servidor; as demais listas ainda não existem |
| Ambiente | Parcial | `docker/docker-compose.yml` sobe frontend e backend em modo de desenvolvimento; falta Redis |

Dívidas de qualidade que a fase 0 também fecha:

- Os testes de integração (`SchemaContaIT`, `CicloDaContaIT`, `AdministracaoIT`)
  rodam contra o Postgres do Supabase apontado por `docker/.env`. Não há banco
  descartável nem CI (não existe `.github/`).
- O frontend não tem nenhum teste.
- `spring-boot-starter-quartz` está declarado e não é usado; o agendador real é
  `@Scheduled`.
