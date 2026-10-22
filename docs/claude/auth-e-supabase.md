# Autenticação: backend, frontend, banco, Storage e pendências

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão.

### Backend (`services/backend`)

- Spring Boot 4.1 — os starters têm nomes novos:
  `spring-boot-starter-security-oauth2-resource-server`, não a grafia do Boot 3.
- `application.properties`: `ddl-auto=validate`, `default_schema=clinplay`, Flyway no
  schema `clinplay` (ver "O schema nasce das migrations"), e `jwk-set-uri` **explícito** — o Supabase não publica
  documento OIDC discovery, então `issuer-uri` sozinho falha no startup.
- **`jws-algorithms=ES256` é obrigatório.** Recebendo apenas o `jwk-set-uri`, o
  `NimbusJwtDecoder` assume RS256; como o Supabase assina em ES256, todo token válido
  vira 401 com *"Another algorithm expected, or no matching key(s) found"* — e o sintoma
  aparece longe da causa, como `/api/me` quebrado e cadastro que não conclui.
- `hikari.maximum-pool-size=5`: o Session Pooler do Supabase concede 15 conexões no
  total, e duas instâncias do backend com o padrão (10) esgotam o pool.
- `spring.config.import=optional:file:../../docker/.env[.properties]` faz o `mvnw
  spring-boot:run` local ler o mesmo `.env` do Docker.
- Modelo em `modules/profiles/models`: herança JOINED com `Usuario` na raiz e
  `Paciente` / `Fisioterapeuta` / `Administrador` como filhas. O PK **é o `sub` do JWT** —
  nada de `@GeneratedValue`. `getPapel()` é sobrescrito em cada filha porque a coluna
  discriminadora só volta preenchida depois de reler a linha.
- `modules/councils`: `Conselho` é mantido pelo admin; `GET /api/conselhos` é público
  porque a tela de cadastro precisa dele antes de existir sessão.
- Endpoints: `POST /api/perfil` (idempotente), `GET /api/me`, `PUT /api/me`,
  `PUT /api/me/preferencias`, `POST /api/me/desabilitar`, `POST /api/me/reativar`.
  Desabilitar é `POST` e não `DELETE` porque a conta continua existindo e
  reativável (ver "Desabilitar a conta acontece em DUAS etapas"). **`reativar` é a
  única escrita que uma conta desabilitada alcança**, e por isso tem regra própria
  no `SecurityConfig` (`hasRole("INATIVO")`): o `anyRequest` recusa `ROLE_INATIVO`,
  e sem a linha o botão de reativar responde 403 e a conta fica presa fora do
  produto.
  **A identidade vem sempre do `sub` do JWT** — nunca de um `userId` no corpo.
- Erros saem como `{ codigo, mensagem, campos }` (`ApiExceptionHandler`); o cliente trata
  pelo `codigo`, não pelo texto.

### O schema nasce das migrations (Flyway, desde 19/10/2026)

- **Tabela nova, coluna nova ou renome = migration nova** em
  `src/main/resources/db/migration` (`V4__...sql` em diante). O Hibernate só valida
  (`ddl-auto=validate`) e recusa subir se uma entidade não bater com o banco: a correção
  é sempre na migration, nunca na entidade para "passar".
- **`V1__baseline.sql` é a foto do banco do time** antes do Flyway: as 17 tabelas que o
  `ddl-auto=update` criou com a main e a branch da área clínica, mais as FKs para
  `auth.users` que antes se aplicavam à mão. Ela nunca muda. No banco do time ela não roda:
  `baseline-on-migrate` a marca como aplicada no primeiro boot, e a V2 em diante rodam.
  Num banco novo (testes, ambiente local) ela cria tudo.
- **`V2`** renomeia tratamento para acompanhamento (tabela, colunas e a permissão do
  cargo); **`V3`** cria as tabelas da folha.
- **Antes do primeiro boot no Supabase do time**, conferir que o banco é mesmo o da V1
  (`\dt clinplay.*` deve listar as 17 tabelas, com `tratamentos` e sem nenhuma da folha)
  e fazer backup. Se ele divergir, a V2 falha e nada sobe: é o comportamento certo.
- Toda migration que cria tabela traz, na mesma migration, `ENABLE` e `FORCE ROW LEVEL
  SECURITY` e o `REVOKE` de `anon` e `authenticated`. A `NegacaoPorPadrao` confere isso a
  cada subida e recusa subir se achar tabela aberta.
- Os testes de integração rodam num Postgres descartável (`apoio/BancoDeTesteIT`); ver
  `docs/claude/qualidade.md`.

### Frontend (`services/frontend`)

Estrutura modular (`features/`, `components/ui`, `components/layout`, CSS Modules, um
`index.ts` por pasta). Auth vive em `features/auth/`; só o transversal vai para `lib/`.

- `lib/supabase.ts` — cliente com `autoRefreshToken` e `persistSession`.
- `lib/api.ts` — wrapper de `fetch` que injeta o `Bearer`. **Único ponto que fala com o Spring.**
- `features/auth/api.ts` — tudo que toca `supabase.auth` fica aqui.
- `features/auth/context.ts` / `AuthContext.tsx` / `useAuth.ts` — separados porque o lint
  de fast-refresh exige que um arquivo de componente não exporte outras coisas.
- `routes/ProtectedRoute.tsx` — funil: sessão → e-mail confirmado → perfil → conta
  desabilitada → conta liberada. A checagem de `desabilitadoEm` vem ANTES da de
  status, e a ordem é o ponto: os dois casos são `INATIVO`, e invertê-la manda quem
  se desativou para "conta em análise".

**Verificação de e-mail por código de 6 dígitos**, não por link: no painel, o template
"Confirm signup" usa `{{ .Token }}`. Link exigiria deep link (App Links / Universal Links)
no mobile; código funciona igual em web e app.

Como a confirmação de e-mail é obrigatória, o `signUp` não devolve sessão — os dados do
formulário viajam no `user_metadata` e o `AuthContext` provisiona o perfil sozinho na
primeira vez que encontra sessão sem perfil. Se faltar algo, a UI cai em
`/completar-perfil`.

### Perfis de teste e a demonstração (18/10/2026)

Para ver as telas de cada papel e estado da conta sem conta real, use a
demonstração: `?demo=paciente` e `?demo=profissional` em qualquer URL (públicos), e
só no `vite dev` `?demo=admin`, `?demo=em-analise` e `?demo=desabilitada`.
`?demo=sair` volta ao normal. Com um perfil ativo, o `AuthShell` monta a
`SessaoDeDemonstracao` no lugar do `AuthProvider`, o cliente do Supabase não lê a
sessão real da aba e `lib/api` responde pela API de demonstração. Tudo em
`docs/claude/demo.md`. (Até 18/10/2026 isto era o `?mock=`, só de desenvolvimento.)

### O e-mail é espelho do GoTrue, e espelho se reconcilia

(22/10/2026) A reconciliação também renova `usuarios.email_confirmado_em`: o GoTrue só troca
o e-mail do token depois de confirmar o novo. É a data que o serviço de mensagens lê para
notificar só contato confirmado; ver `docs/claude/mensagens.md`.

**A parte do espelho já está feita** (04/09/2026). O e-mail é CREDENCIAL, e credencial
mora no GoTrue; `clinplay.usuarios.email` é um espelho, guardado porque é útil buscar por
e-mail sem consultar o schema `auth`. Espelho que ninguém atualiza mente, e este mentia
em dois casos que já existiam ANTES de haver tela de troca:

- alguém troca o endereço pelo painel do Supabase e o `GET /api/me` devolve o antigo para
  sempre;
- pior, o antigo continua OCUPANDO a coluna única daqui, e o dia em que alguém se
  cadastrar com ele o provisionamento falha com `duplicate key`. É a mesma família da
  armadilha do perfil órfão da seção seguinte.

`PerfilService.sincronizarEmail` reconcilia a partir do claim do token, na LEITURA e na
escrita. Reconciliar na leitura é o que torna isso auto-curável: não depende de a pessoa
abrir o perfil, não pede endpoint novo e não põe objeto SQL nosso dentro do schema `auth`.
Por isso `buscar` deixou de ser `readOnly`.

**A colisão é checada antes de escrever** (`existsByEmailIgnoreCaseAndIdNot`), e quando
existe a gravação é abandonada com aviso no log. Deixar a violação de unicidade chegar ao
flush marcaria a transação como rollback-only e transformaria o `GET /api/me` num 409: a
pessoa ficaria fora do aplicativo por causa de uma linha que nem é dela. **E-mail
desatualizado numa leitura é muito menos grave que porta trancada.**

**Regra que não se quebra: `email` nunca entra no corpo de `PUT /api/me`.** Quem manda no
endereço é o token. Um campo de e-mail no corpo permitiria trocar credencial por um
endpoint de perfil, e nenhuma validação no cliente conserta isso.

**O fluxo de troca em si ainda não existe, e o desenho dele mora em outro lugar:**
`.claude/planos/troca-de-email.md`. Ele está separado de propósito — é plano, não
decisão tomada sobre código que existe, e misturar as duas coisas neste arquivo faria
alguém ler intenção como se fosse estado atual.

### Integridade com `auth.users` (não é opcional)

O Hibernate não gera FK entre schemas, então nada liga `clinplay.usuarios` a
`auth.users` por padrão. Sem esse vínculo, apagar uma conta pelo painel do Supabase
**deixa o perfil órfão** — e como `email` é único, o novo cadastro do mesmo e-mail falha
com `duplicate key`, enquanto `GET /api/me` responde 404 porque o `sub` mudou. O usuário
fica travado sem mensagem que ajude.

As FKs abaixo estão no banco do time e, desde 19/10/2026, na `V1__baseline.sql`: banco
recriado do zero já nasce com elas. O SQL fica como registro do que elas são:

```sql
alter table clinplay.usuarios
  add constraint fk_usuarios_auth_users
  foreign key (id) references auth.users(id) on delete cascade;
```

As filhas do JOINED (`pacientes`, `fisioterapeutas`, `administradores`) também nascem sem
cascade, e sem ele o delete acima esbarra nelas. Recrie **mantendo o nome gerado pelo
Hibernate** — com outro nome, o `ddl-auto` recria a original no próximo boot e o bloqueio
volta:

```sql
-- descubra os nomes reais e recrie uma a uma
select c.conname, c.conrelid::regclass
from pg_constraint c
join pg_class t on t.oid = c.conrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'clinplay' and c.contype = 'f'
  and c.confrelid = 'clinplay.usuarios'::regclass;

alter table clinplay.pacientes drop constraint "<nome>";
alter table clinplay.pacientes add constraint "<nome>"
  foreign key (id) references clinplay.usuarios(id) on delete cascade;
```

Para achar órfãos que já existam, use alias na tabela alvo — sem ele o `id` do subquery
resolve para `auth.users` e a condição nunca é verdadeira:

```sql
delete from clinplay.usuarios t
where not exists (select 1 from auth.users a where a.id = t.id);
```

### O schema `clinplay` precisa negar por padrão (não é opcional)

A chave publicável vai para o navegador, dentro do pacote, e isso é normal: ela não é
segredo. O que a torna inofensiva é o servidor recusar o que ela pede. Hoje quem recusa é
uma **configuração**, não uma regra: a Data API do Supabase só publica os schemas listados
em *Settings → API → Exposed schemas*, e `clinplay` não está lá. As tabelas em si nascem
do Hibernate com **RLS desligada** e sem nenhuma policy, porque `ddl-auto=update` não
versiona esse tipo de objeto.

Somar `clinplay` àquela lista, um dia, por engano ou para depurar, abre `clinplay.usuarios`
inteira em `GET /rest/v1/usuarios` para qualquer um que leia a chave no bundle. O
consentimento de uma caixa marcada num painel não deveria ser a única barreira, então
negue no próprio banco. Rode uma vez, e de novo se o banco for recriado:

```sql
-- 1) nenhum papel do navegador enxerga o schema
revoke usage on schema clinplay from anon, authenticated;
revoke all on all tables in schema clinplay from anon, authenticated;
alter default privileges in schema clinplay revoke all on tables from anon, authenticated;

-- 2) RLS ligada e SEM policy = nega tudo, mesmo que alguém devolva o grant
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'clinplay' loop
    execute format('alter table clinplay.%I enable row level security', t.tablename);
    execute format('alter table clinplay.%I force row level security', t.tablename);
  end loop;
end $$;
```

O Spring não é afetado: ele conecta como `postgres`, que tem `BYPASSRLS` (o que vale até
contra a RLS forçada).

**Desde o Flyway (19/10/2026), quem protege a tabela nova é a migration que a cria**, e a
`NegacaoPorPadrao` virou rede de segurança: ela só confere, e recusa subir (com o nome da
tabela no erro) se achar alguma sem RLS, sem RLS forçada ou com privilégio para o
navegador. Corrigir em silêncio esconderia a migration que esqueceu a regra. O histórico
de antes, quando ela fechava as tabelas sozinha (11/10/2026): No Postgres a RLS é uma chave por tabela, desligada em toda tabela nova, e
não há como dizer "todo `CREATE TABLE` deste schema já nasce com RLS"; o Hibernate cria
tabela comum, então cada entidade nova nascia aberta até alguém lembrar do bloco acima.
Agora um `ApplicationRunner` roda depois de o Hibernate criar as tabelas, procura no
schema as que estão sem RLS, sem RLS forçada ou com privilégio para `anon`/`authenticated`,
e fecha SÓ essas. A subida normal faz uma consulta e nenhum `ALTER`, de propósito: `ALTER
TABLE ... ENABLE ROW LEVEL SECURITY` pega lock exclusivo mesmo quando a RLS já está
ligada, e uma segunda instância subindo travaria as tabelas da primeira por nada. Ele
substituiu o `ProtegerCupons`, que fazia o mesmo para duas tabelas fixas a cada subida.
Testado contra o banco real (`NegacaoPorPadraoIT`: uma tabela criada aberta, até com
`grant` para `anon`, sai fechada). Com o Flyway, o `NegacaoPorPadraoIT` passou a provar o contrário:
o banco criado só pelas migrations não tem tabela aberta, e uma tabela criada aberta faz a
subida falhar.

O bloco acima ficou como registro: banco recriado do zero roda as migrations, que já
fazem o mesmo.

O que fica de fora dessa regra, de propósito, é o **Storage**: o bucket `Avatares` é
público e escrito pelo próprio usuário autenticado, e quem o segura são as policies da
seção seguinte. `auth.users` também fica: ele é do GoTrue, e o cliente só o alcança pelos
endpoints de `/auth/v1`.

### Avatares (Supabase Storage)

O avatar é guardado no bucket **`Avatares`** (com A maiúsculo — o nome diferencia
maiúsculas e precisa bater exatamente com o `bucket_id` das policies e com
`BUCKET_AVATARES` em `lib/storage.ts`) e o que vai para `clinplay.usuarios.avatar` é
apenas a **URL pública** — nunca o binário. Limite de **15 MB**, validado no cliente
(`lib/storage.ts`) e no próprio bucket.

O upload só acontece **depois** que existe sessão: escrever no Storage exige usuário
autenticado, e com a confirmação de e-mail obrigatória não há sessão durante o cadastro.
Por isso o arquivo escolhido em `AvatarUpload` fica em `avatarPendente.ts` (memória) e o
`AuthContext` o envia assim que o perfil é criado. Recarregar a aba antes de confirmar o
e-mail descarta a escolha — de propósito: `File` não é serializável, e a foto pode ser
trocada depois pelo perfil.

Caminho no bucket: `{usuario_id}/avatar-{timestamp}.{ext}`. O prefixo com o id é o que
permite à política dizer "cada um escreve só na própria pasta".

**Passo a passo no painel** (uma vez por projeto):

1. *Storage → New bucket*: nome `Avatares`, marcar **Public bucket**, *File size limit*
   `15 MB`, *Allowed MIME types* `image/jpeg, image/png, image/webp` — sem GIF (ver
   "O avatar é RECORTADO"), e nunca
   `image/*`, que aceitaria SVG com script num bucket de leitura pública.
2. *Storage → Policies → avatares → New policy*, três políticas sobre `storage.objects`:

   ```sql
   -- leitura pública (o bucket público já serve os arquivos, isto cobre o listar)
   create policy "avatares_leitura_publica" on storage.objects
     for select using (bucket_id = 'Avatares');

   -- cada usuário escreve apenas dentro da própria pasta
   create policy "avatares_envio_do_dono" on storage.objects
     for insert to authenticated
     with check (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );

   create policy "avatares_atualizacao_do_dono" on storage.objects
     for update to authenticated
     using (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );

   create policy "avatares_remocao_do_dono" on storage.objects
     for delete to authenticated
     using (
       bucket_id = 'Avatares'
       and (storage.foldername(name))[1] = auth.uid()::text
     );
   ```

Para apagar um objeto, use sempre a **Storage API** (`supabase.storage.remove`): o
Supabase bloqueia `delete` direto em `storage.objects` com um trigger.

Sem as políticas de escrita, o upload falha com *"new row violates row-level security
policy"* — e, por decisão de projeto, isso **não** quebra o cadastro: o perfil é criado
mesmo assim, só fica sem foto.

### Gerenciar dispositivos: a sessão é do GoTrue, e continua sendo (17/09/2026)

RF05 / IDE-13 a IDE-15. Módulo `modules/identidade/dispositivos`, com
`GET /api/me/dispositivos`, `DELETE /api/me/dispositivos/{id}` e
`POST /api/me/dispositivos/encerrar-outros` (até 19/10/2026 as rotas eram
`/api/me/sessoes`; a tela e a spec falam de aparelhos, e a rota passou a falar também).

**Não existe tabela `clinplay.sessoes`, e essa é a primeira decisão.** Quem guarda a
sessão é o GoTrue, em `auth.sessions` — é ele que emite o token e é ele que aceita ou
recusa o refresh. Uma cópia nossa seria mais um espelho a reconciliar, como o do e-mail,
e espelho de sessão mente nos dois sentidos: mostraria conectado um aparelho que já saiu,
e ESCONDERIA quem abriu sessão sem nunca chamar esta API — justamente o que a tela de
dispositivos existe para revelar. `Sessao` é um record de leitura daquela linha, montado
por `SessaoRepository`, o único ponto do backend que toca o schema `auth`.

**Encerrar é apagar a linha**, que é o mesmo que o GoTrue faz no `POST /logout`: os
refresh tokens caem por `on delete cascade` (medido na v2.197.0: `refresh_tokens` e
`mfa_amr_claims`), e o aparelho precisa logar de novo. Isso não contradiz "o Spring não
emite nem renova token" — apagar sessão não é emitir.

**Mas apagar a sessão NÃO derruba o access token, e é por isso que existe o
`SessaoAtivaValidator`.** O JWT é autocontido e vale até uma hora depois de revogado;
numa conta invadida é exatamente essa hora que importa. O validador recusa o token cuja
sessão não existe mais, e o aparelho derrubado recebe 401 na requisição seguinte, igual a
um token vencido.

**Ele entra na cadeia sem uma linha no `SecurityConfig`**: o Spring Boot aplica todo bean
`OAuth2TokenValidator<Jwt>` ao `JwtDecoder` que monta das propriedades, SOMADO aos
validadores de expiração, emissor e audiência (`JwtDecoderConfiguration`, Boot 4.1). A
regra vale para toda requisição com `Bearer`, inclusive nas rotas públicas, e nenhum
endpoint novo nasce fora dela. Custa uma busca por chave primária por requisição — a
mesma troca que o `UsuarioJwtConverter` já faz.

Duas decisões que moram nele:

- **Token sem `session_id` é recusado.** Aceitá-lo criaria um token que revogação
  nenhuma alcança.
- **Banco fora do ar sobe como erro de servidor, não 401.** Um 401 deslogaria todo mundo
  num soluço do banco; o 500 falha só aquela requisição.

**A dependência do schema do GoTrue é medida, e a divisão é proposital:** a validação e o
encerramento usam só `id` e `user_id`; a listagem usa também `ip`, `user_agent`,
`created_at`, `updated_at` e `refreshed_at`. Se o GoTrue mudar uma dessas cinco, quebra a
TELA, não a proteção. Quem confere as sete contra o banco é o `SessaoRepositoryIT`.

**`refreshed_at` é `timestamp` SEM fuso**, enquanto `created_at` e `updated_at` são
`timestamptz`. Lido pelo JDBC, o sem fuso seria interpretado no fuso da JVM e o "último
acesso" sairia três horas deslocado num servidor em Brasília. Por isso as datas saem do
banco como `extract(epoch ...)`, que vale igual para os dois tipos.

**O `User-Agent` cru nunca volta na resposta.** Ele é escrito por quem abriu a sessão —
inclusive por quem invadiu a conta — e o dono o leria na própria tela. O que viaja é
`Dispositivo`, cujos campos saem de uma lista fechada de nomes. O `ip` vem de `inet::text`
sem a máscara `/32`.

Três regras da API que não são óbvias:

- **Encerrar a PRÓPRIA sessão é 409 `DISPOSITIVO_ATUAL`** (o inexistente é 404 `DISPOSITIVO_NAO_ENCONTRADO`). Sair deste aparelho é o logout, que
  o cliente faz direto no Supabase e que também limpa o que ficou no navegador. Apagar só
  a linha deixaria o cliente com um refresh token morto sem saber.
- **Sessão de outra conta responde o mesmo 404 de uma inexistente** (o `delete` filtra por
  `user_id`), para a API não virar oráculo de ids válidos.
- **Id malformado é 404, tratado no próprio controller.** O `ApiExceptionHandler` global
  transformaria a falha de conversão em 500 com stack trace no log.

**Contrato com o cliente, cumprido em `lib/api.ts` desde 19/10/2026:** 401 da nossa API
com token significa sessão encerrada (o `supabase-js` renova o token antes de vencer). O
cliente faz `signOut({ scope: 'local' })`, marca o recado em `lib/sessaoEncerrada.ts` e
recarrega em `/#entrar`, onde o cartão de login diz "Sua sessão foi encerrada em outro
aparelho". Fica de fora,
por natureza, o que não passa por nós: o access token revogado ainda alcança o Storage do
Supabase até expirar. Encurtar a validade do token no painel é o que estreita essa janela.

**Do diagrama de classes, duas coisas não foram implementadas, de propósito:**
`refreshTokenHash` — o refresh token vive entre o cliente e o GoTrue e não passar por aqui
é propriedade de segurança, não lacuna — e `revogar()`, que virou `SessaoService.encerrar`
porque encerrar é apagar linha em banco, não mudar estado em memória.

**Pendências desta task:**

- Rodar `./mvnw test -Dtest=SessaoRepositoryIT` contra o Supabase do projeto. O que só ele
  responde é se o role `postgres` de lá tem `DELETE` em `auth.sessions` — pelas migrations
  da imagem do Supabase tem (`alter default privileges for role supabase_auth_admin in
  schema auth grant all on tables to postgres`), e a checagem barata é
  `select has_table_privilege('postgres', 'auth.sessions', 'delete')`.
- `SessaoErros` nasceu em `modules/identidade/dispositivos/errors` para não editar arquivo existente; o
  lugar dele é junto das outras fábricas de `ApiException`. Mesma coisa para
  `SessaoAutenticada`, que cabe em `UsuarioAutenticado`.
- ~~Desabilitar a conta NÃO encerra as outras sessões~~: resolvido em 19/10/2026 (IDE-13).
  `PerfilService.desabilitar` recebe a sessão do token e chama `encerrarOutras`; a deste
  aparelho fica para o cliente ler a resposta e fazer o logout.
- **A tela é a seção "Aparelhos conectados" do perfil** (`features/profile/components/Dispositivos`),
  descrita em `docs/claude/perfil-e-conta.md`.
- O evento `DISPOSITIVO_ENCERRADO` em tempo real (plano 02, tarefa 7) espera a fase 0,
  tarefa 9. Sem ele, o aparelho derrubado descobre na requisição seguinte, que é o que a
  spec pede (IDE-15).

### Pendências manuais (no painel do Supabase)

- *URL Configuration*: Site URL `http://localhost:5173`; redirects `/auth/callback` e
  `/redefinir-senha`. Quando houver app, somar `clinplay://auth/callback`.
- *API Keys*: gerar **publishable key** (`sb_publishable_...`) — `anon`/`service_role` são
  legadas. É ela que vai em `VITE_SUPABASE_PUBLISHABLE_KEY`.
- *JWT Keys*: migrar para **signing keys assimétricas (ES256)**, que publicam o JWKS.
- *Email Templates → Confirm signup*: trocar `{{ .ConfirmationURL }}` por `{{ .Token }}`.
- *Email Templates → Change Email Address*: o mesmo, e ele BLOQUEIA a tela de troca de
  e-mail (ver "Troca de e-mail"). Enquanto mandar link, a tela não funciona.
- *Providers*: Email e Google. Clicar num provider não habilitado no painel devolve erro
  do GoTrue, então `ProvedorSocial` (em `features/auth/types.ts`) deve listar apenas os
  que estão realmente ligados.

**Habilitar o Google** (Google Cloud + Supabase):

1. *Google Cloud Console* → **APIs & Services → OAuth consent screen**: tipo **External**,
   nome do app, e-mail de suporte e de contato. Em *Test users*, some os e-mails que vão
   testar enquanto o app estiver em `Testing` — fora dessa lista o login é recusado.
2. **Credentials → Create credentials → OAuth client ID**, tipo **Web application**:
   - *Authorized JavaScript origins*: `http://localhost:5173`
   - *Authorized redirect URIs*: `https://<project-ref>.supabase.co/auth/v1/callback`
     (o callback é do **Supabase**, não do app — errar isso dá `redirect_uri_mismatch`)
3. *Supabase* → **Authentication → Providers → Google**: habilitar e colar *Client ID* e
   *Client Secret*.
4. *Supabase* → **Authentication → URL Configuration**: Site URL `http://localhost:5173` e
   `http://localhost:5173/auth/callback` em *Redirect URLs*. Sem isso o retorno é barrado
   mesmo com o Google aprovando.

Quem entra pelo Google não passa pelo formulário, então o `user_metadata` traz
`full_name`/`name`, `email` e `avatar_url`, mas nunca `tipo`, `telefone` ou `nascimento`.
O provisionamento automático devolve `null` e o `ProtectedRoute` leva a
`/completar-perfil` — que é justamente o caso de uso da tela. Ela pré-preenche o nome e
reaproveita a foto do Google, sem passar pelo nosso bucket.
- *Storage*: criar o bucket `avatares` com as políticas da seção acima.
- *Storage → Avatares → Allowed MIME types*: **tirar `image/gif`**, que ficou de fora
  do cliente em 09/09/2026 (ver "O avatar é RECORTADO"). Enquanto as duas listas
  estiverem desalinhadas nada quebra — o cliente é o mais restritivo dos dois —, mas
  o bucket segue aceitando por uma porta que a interface não abre mais.
- *SQL Editor*: o bloco de **negação por padrão do schema `clinplay`** foi **APLICADO em
  11/10/2026**, no projeto `bokklkmvkttclmbzzsme`, numa transação única. Conferido logo
  depois: as 17 tabelas do schema com RLS ligada e forçada; `anon` e `authenticated` sem
  `USAGE` no schema e sem `SELECT` em `clinplay.usuarios`; o Spring segue lendo tudo,
  porque conecta como `postgres`, que tem `BYPASSRLS` (o que vale até contra a RLS
  forçada). `AdministracaoIT` e `AreaClinicaIT` passaram com a RLS no lugar. Tabelas
  novas nascem fechadas pela própria migration, e a `NegacaoPorPadrao` recusa subir se
  alguma escapar. Para conferir sem alterar nada:
  `select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where
  n.nspname = 'clinplay' and c.relkind = 'r' and not c.relrowsecurity;` precisa voltar
  vazio.
- **SMTP**: o servidor de e-mail embutido do Supabase só entrega para membros da
  organização e tem rate limit baixo — cadastrar qualquer outro endereço falha com
  `Error sending confirmation email`. Para o cadastro funcionar de verdade, configurar
  SMTP próprio em *Authentication → Emails → SMTP Settings*.
- Rotacionar a senha do Postgres, que esteve em texto plano em `docker/.env`.

### Preparado para o Flutter

Regra de negócio nenhuma no cliente: papel, status, verificação e aprovação vivem no
Spring. A API é stateless (`Bearer` em tudo, sem cookie), o contrato usa UUID, ISO-8601 e
enums como string, e o provisionamento é endpoint. `supabase_flutter` fala com o mesmo
IdP e produz o mesmo JWT — o backend não muda para o app existir.
