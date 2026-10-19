# Log da branch `integra/geral` (19/10/2026)

Para o Lucas revisar, testar e ajustar. Escrito pelo Davi com o Claude Code.

## Resumo

A `integra/geral` junta numa branch só tudo o que fizemos e ainda não está na `main`,
em cima da `main` mais recente (`4a18dc2`):

| RF | O que é | Branch de origem | Parte |
|---|---|---|---|
| RF05 | Gerenciar dispositivos (sessões conectadas) | `feat/gerenciar-dispositivos` | só backend |
| RF25 | Página do gerente e descontos da folha | `feat/gerente-descontos` | back e front |
| RF24 | Benefícios e adicionais da folha | `feat/gerente-beneficios` | back e front |
| RF27 | Rescisões contratuais | `feat/gerente-rescisoes` | back e front |
| RF07 | O paciente vê os tratamentos de cada clínica | `feat/paciente-tratamentos` | back e front |
| RF17 | Desativar a conta | já estava na `main` | só testado |

Junto vem a base da área clínica (`feat/clinica-exercicios-tratamentos`, do Isaias,
mesclada com a `main` no commit `3faff95`), porque a gestão e o lado do paciente são
construídos sobre ela.

**Não entra:** a `feat/design-system-no-app` (sua, enviada hoje às 11h19). Ela não é
nossa e muda a mesma área do frontend; a seção "Pontos de atenção" diz o que conflita.

**Estado:** 228 testes do backend passando (unidade e integração) e `tsc`, lint e build
do frontend passando. Todas as telas foram testadas no navegador, com login real, num
Postgres e num GoTrue locais. Nada foi testado no Supabase do time.

---

## 1. Como a branch foi montada

Três merges sobre a `origin/main`, na ordem que a tarefa 2 do plano da fase 0 pede
(dispositivos antes da área clínica):

| Commit | Merge | Conflito resolvido |
|---|---|---|
| `79172ae` | `feat/gerenciar-dispositivos` | A seção de dispositivos tinha sido escrita no `CLAUDE.md` longo, que a `main` já dividiu. Ela foi para `docs/claude/auth-e-supabase.md`, como o plano manda, e o mapa do `CLAUDE.md` ganhou "sessões e dispositivos". |
| `171f0ea` | `feat/gerente-rescisoes` (traz RF25, RF24, RF27 e a base da clínica) | Só o mapa do `CLAUDE.md`: ficaram as linhas das três áreas. |
| `1061fd0` | `feat/paciente-tratamentos` (RF07) | Os dois previstos no texto do PR: a linha do mapa do `CLAUDE.md` e o comentário de `AREAS` no `ClinicaLayout.tsx`. |

As branches de origem continuam no GitHub, cada uma com o seu histórico, e os textos de
PR de cada uma estão prontos. Nada disso entrou na `main`.

---

## 2. Telas

Todas ficam dentro da área da clínica (`/clinicas/:clinicaId`), no `ClinicaLayout` da
branch da clínica.

### Navegação da clínica

- **"Gestão"** aparece na barra só para quem administra alguma coisa na clínica: o dono
  ou quem tem uma das permissões de administração.
- **O paciente** vê "Painel" e "Meus tratamentos".

### Gestão (`/clinicas/:id/gestao`)

O mapa das áreas do gerente, em três grupos. Cada pessoa vê só os cartões da permissão
que tem; quem não tem nenhuma lê "Você não administra nenhuma área desta clínica".

| Grupo | Cartões |
|---|---|
| Folha de pagamento | Descontos, Benefícios e adicionais, Rescisões. Ainda "Em breve": Cálculo do salário, Fechar a folha e Contracheque em PDF |
| Pessoas | Pacientes e Equipe e permissões (levam às páginas que já existiam) |
| Clínica | Histórico (leva ao painel). Ainda "Em breve": Horários de agendamento, Estatísticas e Pacientes mais ativos |

O mapa é um componente novo do design system: `components/ui/MapaDeAreas`.

### Folha de pagamento (`/clinicas/:id/gestao/folha`)

Descontos e Benefícios abrem esta tela, que tem duas seções.

**Contratos de trabalho da equipe:**

- Tabela com profissional, cargo, salário base, admissão e ações.
- Quem não tem contrato aparece como "Sem contrato", com o botão Cadastrar.
- Editar e excluir ficam na linha. Excluir só funciona enquanto o contrato não entrou em
  nenhuma folha.
- O contrato desligado mostra a data do desligamento e perde Editar e Excluir.

**Folha do mês:**

- Escolher a competência e "Abrir folha". Abrir de novo um mês já aberto inclui quem foi
  contratado depois.
- Um cartão de contracheque por pessoa, com salário base, proventos, descontos e líquido.
- Em cada cartão, a lista "Benefícios e adicionais" e a lista "Descontos", com Lançar,
  editar e remover.
- **O formulário de lançamento** pede:
  - a categoria;
  - a descrição, obrigatória em "Outro";
  - o tipo (percentual ou valor em reais);
  - o valor;
  - a quantidade (dias, horas, avos ou vezes, conforme a categoria).
- A linha mostra a conta, por exemplo "Hora extra · 150% da hora × 10 · R$ 204,55".
- Um desconto acima do líquido é recusado, e a mensagem diz quanto ainda cabe.
- Folha fechada mostra "Esta folha foi fechada e não aceita mais alterações". Ainda não
  há tela para fechar a folha (é o cartão "Fechar a folha", em breve).

### Rescisões (`/clinicas/:id/gestao/rescisoes`)

Um cartão por contrato. O fluxo:

1. **"Calcular rescisão"** abre o formulário:
   - data do desligamento;
   - motivo (são cinco);
   - "Aviso prévio indenizado", que só aparece nos motivos que têm aviso;
   - saldo do FGTS, que só aparece nos motivos que têm multa.
2. **Calcular** mostra a conta do servidor:
   - saldo de salário, com os dias trabalhados;
   - aviso prévio, com os dias de aviso;
   - férias proporcionais mais 1/3, com os avos;
   - multa do FGTS;
   - total.
3. **"Registrar rescisão"** só aparece com a conta na tela. Mexer em qualquer campo
   apaga a conta.
4. **Rescisão registrada** mostra os valores, com Recalcular e Desfazer (com
   confirmação). Desfazer devolve o contrato à vigência.

Sem nenhum contrato, a tela diz "Ninguém tem contrato de trabalho ainda" e leva à folha.

### Meus tratamentos (`/clinicas/:id/meus-tratamentos`), do paciente

- Os tratamentos separados em "Em andamento" e "Finalizados".
- Cada um mostra:
  - o fisioterapeuta responsável (nome, foto e especialidade);
  - o início e o retorno;
  - a barra de progresso;
  - quantos exercícios tem.
- Sem tratamento: "Nenhum tratamento ainda. Quando o seu fisioterapeuta montar um, ele
  aparece aqui."
- Um profissional que abre esta rota lê que a área é dos pacientes e ganha um botão para
  Tratamentos.

### Seu tratamento (`/clinicas/:id/meus-tratamentos/:tratamentoId`)

- **Acompanhamento:** início, retorno, sequência, última atividade e valor.
- O progresso.
- **Os exercícios prescritos**, com a configuração deste tratamento (que pode diferir da
  padrão do exercício), as instruções, o vídeo, o jogo e a observação do profissional.

### Desativar a conta (RF17, já existia)

Meu perfil → Zona de risco → Desabilitar conta. No login seguinte a pessoa cai em
`/conta-desabilitada`, onde pode reativar. Não mexemos no código; só testamos o ciclo.

### Dispositivos (RF05)

Não tem tela: a tarefa pedia só o backend. A API está pronta para a tela de "dispositivos
conectados" do perfil.

---

## 3. Interfaces (API)

Todas as rotas exigem `Authorization: Bearer <token do Supabase>`. Os erros saem como
`{ codigo, mensagem, campos? }`.

### Folha de pagamento (`modules/payroll`)

Todas as escritas e leituras conferem a permissão `adminFolha` (ou dono):

- quem não é da clínica recebe 404;
- quem é da clínica mas não tem a permissão recebe 403.

| Método e rota (prefixo `/api/clinicas/{clinicaId}`) | O que faz |
|---|---|
| `GET /contratos` | A equipe, cada um com ou sem contrato |
| `PUT /contratos/{vinculoId}` | Cria ou atualiza o contrato. Corpo: `{ cargo, salarioBase, admissao }` |
| `DELETE /contratos/{vinculoId}` | Exclui (204). 409 `CONTRATO_EM_USO` se já entrou numa folha, 409 `CONTRATO_ENCERRADO` se tem rescisão |
| `GET /folhas` | As folhas da clínica |
| `POST /folhas` | Abre a folha. Corpo: `{ competencia: "2026-10" }`. 201 se criou, 200 se completou uma já aberta com quem entrou depois. 409 `SEM_CONTRATOS` se ninguém tem contrato vigente |
| `GET /folhas/{folhaId}` | A folha com os contracheques e lançamentos |
| `POST /contracheques/{id}/descontos` | Lança desconto (201). Devolve o contracheque recalculado |
| `PUT` e `DELETE /contracheques/{id}/descontos/{lancamentoId}` | Edita e remove. Devolvem o contracheque |
| `POST`, `PUT` e `DELETE /contracheques/{id}/proventos[/{lancamentoId}]` | O mesmo para benefícios e adicionais |
| `GET /rescisoes` | As rescisões registradas na clínica (a tela cruza com `GET /contratos`) |
| `POST /rescisoes/{vinculoId}/simulacao` | Calcula sem gravar |
| `PUT /rescisoes/{vinculoId}` | Registra ou recalcula |
| `DELETE /rescisoes/{vinculoId}` | Desfaz (204) |

**Corpo de lançamento:**
`{ categoria, descricao?, tipo: "FIXO" | "PERCENTUAL", valor, quantidade }`.

| Natureza | Categorias |
|---|---|
| Descontos | `FALTA_INJUSTIFICADA` (por dia), `ATRASO` (por hora), `ADIANTAMENTO_SALARIAL`, `PENSAO_ALIMENTICIA`, `OUTRO_DESCONTO` |
| Proventos | `VALE_TRANSPORTE`, `VALE_REFEICAO`, `PLANO_DE_SAUDE`, `ADICIONAL_NOTURNO` (por hora), `PERICULOSIDADE`, `INSALUBRIDADE`, `COMISSAO`, `HORA_EXTRA` (por hora), `DECIMO_TERCEIRO` (por avo), `OUTRO_PROVENTO` |

Cada rota recusa a categoria da outra natureza.

**Corpo da rescisão:** `{ desligamentoEm, motivo, avisoIndenizado, saldoFgts }`. O motivo
é um destes:

- `SEM_JUSTA_CAUSA`
- `JUSTA_CAUSA`
- `PEDIDO_DE_DEMISSAO`
- `ACORDO`
- `TERMINO_DE_CONTRATO`

**Códigos de erro:**

| Tipo | Códigos |
|---|---|
| 400 | `ADMISSAO_INVALIDA`, `CATEGORIA_INVALIDA`, `COMPETENCIA_INVALIDA`, `DESCRICAO_OBRIGATORIA`, `PERCENTUAL_INVALIDO`, `DESLIGAMENTO_INVALIDO`, `FGTS_OBRIGATORIO` |
| 404 | `CONTRATO_NAO_ENCONTRADO`, `FOLHA_NAO_ENCONTRADA`, `CONTRACHEQUE_NAO_ENCONTRADO`, `LANCAMENTO_NAO_ENCONTRADO`, `RESCISAO_NAO_ENCONTRADA` |
| 409 | `FOLHA_FECHADA`, `LIQUIDO_NEGATIVO`, `DESCONTO_EXCEDE_PROVENTOS`, `SEM_CONTRATOS`, `CONTRATO_EM_USO`, `CONTRATO_ENCERRADO`, `CONTRACHEQUE_COM_LANCAMENTOS` |

### Tratamentos do paciente (`modules/treatments`)

| Rota | O que faz |
|---|---|
| `GET /api/clinicas/{clinicaId}/meus-tratamentos` | Os tratamentos da pessoa do token nesta clínica, com um resumo de cada |
| `GET /api/clinicas/{clinicaId}/meus-tratamentos/{tratamentoId}` | O detalhe, com os exercícios prescritos |

A pessoa vem do token, e o tratamento é buscado dentro do vínculo de paciente dela:

- quem não é paciente da clínica recebe 404;
- o tratamento de outra pessoa responde como inexistente;
- o e-mail do profissional não sai na resposta.

### Dispositivos (`modules/sessions`)

| Rota | O que faz |
|---|---|
| `GET /api/me/sessoes` | As sessões abertas da conta, lidas de `auth.sessions`. Cada uma traz o aparelho, o IP e as datas, e diz qual é a atual |
| `DELETE /api/me/sessoes/{id}` | Encerra uma sessão (204). 409 `SESSAO_ATUAL` para a própria, porque sair deste aparelho é o logout. 404 `SESSAO_NAO_ENCONTRADA` também para a sessão de outra conta |
| `POST /api/me/sessoes/encerrar-outras` | Encerra todas menos a atual |

**Muda toda requisição:** o `SessaoAtivaValidator` recusa (401) o token cuja sessão foi
encerrada e o token sem `session_id`. Ele entra sozinho no `JwtDecoder` do Spring Boot,
sem linha no `SecurityConfig`.

### Banco

O Hibernate (`ddl-auto=update`) cria no primeiro boot, no schema `clinplay`:

- `contratos_trabalho`
- `folhas_pagamento`
- `contracheques`
- `lancamentos_folha`
- `rescisoes`

Elas nascem negadas por padrão pelo `NegacaoPorPadrao` da branch da clínica.
Dispositivos não cria tabela: lê e apaga linhas de `auth.sessions`, do GoTrue.

---

## 4. Como rodar

### Com o Supabase do time

1. `git switch integra/geral`.
2. `docker/.env` com os valores do time (as chaves estão em `docker/.env.example`).
3. Subir com `docker compose` em `docker/`. Ou, sem Docker:
   - backend: `./mvnw spring-boot:run` em `services/backend`;
   - frontend: `npm run dev` em `services/frontend`.

   Os dois leem o mesmo `docker/.env`.
4. No primeiro boot o Hibernate cria as cinco tabelas da folha e as da clínica, caso a
   branch da clínica ainda não tenha rodado contra esse banco.

### Sem Docker, como o Davi testou

O Docker Desktop estava quebrado na máquina. O ambiente foi montado assim:

- **Postgres 18 no WSL**, porta 54329, com os roles `anon`, `authenticated` e os do
  GoTrue.
- **GoTrue v2.197.0 rodando direto**:
  - chave ES256;
  - `GOTRUE_MAILER_AUTOCONFIRM=true`, para a conta entrar sem confirmar e-mail.
- **Um proxy pequeno na porta 9999**, que imita o caminho `/auth/v1` e o CORS do gateway
  do Supabase.
- **`docker/.env` apontando** `DATABASE_URL`, `SUPABASE_URL` e `VITE_SUPABASE_URL` para
  esse ambiente.

Se precisar, o Davi passa os scripts.

---

## 5. Roteiro de teste

Contas: crie pelo próprio cadastro um fisioterapeuta (o gerente), um segundo
fisioterapeuta (o colega) e um paciente. Todos os valores abaixo usam salário de
R$ 3.000,00.

### Gestão e folha (RF25 e RF24)

1. Como gerente: Minhas clínicas → criar uma clínica. Quem cria é o dono e vê "Gestão".
2. **Gestão → Descontos**:
   1. em "Contratos de trabalho da equipe", cadastre o próprio contrato (cargo,
      R$ 3.000,00, admissão em 01/03/2024);
   2. em "Folha do mês", abra a folha do mês atual. Aparece um contracheque.
3. **Lance um desconto de cada tipo** e confira a conta:
   - falta injustificada, 100% × 1 dia = R$ 100,00 (salário ÷ 30);
   - atraso, 100% × 2 horas = R$ 27,27 (salário ÷ 220 × 2);
   - adiantamento de R$ 5.000,00: é recusado, e a mensagem diz quanto cabe.
4. **Lance os proventos**:
   - hora extra, 150% × 10 horas = R$ 204,55;
   - periculosidade, 30% = R$ 900,00.

   O líquido sobe.
5. Edite e remova um lançamento. Remover um provento que sustentava os descontos é
   recusado.
6. **Permissões**: adicione o colega à equipe sem permissões. Ele NÃO vê "Gestão". Depois
   dê a ele a permissão "Folha" (Equipe → Permissões) e confira que ele passa a ver.

### Rescisão (RF27)

É o mesmo cenário do `CalculoDaRescisaoTest`: admissão em 01/03/2024, desligamento em
18/10/2026, FGTS de R$ 6.000,00.

**Faça no contrato do colega, não no seu.** Registrar só é aceito se o contracheque do
mês do desligamento estiver vazio, e o seu já tem os lançamentos do roteiro anterior.

1. Na folha, cadastre o contrato do colega: R$ 3.000,00, admissão em 01/03/2024, sem
   lançamentos. Depois, Gestão → Rescisões → no cartão dele, Calcular rescisão.
2. Dispensa sem justa causa, com aviso indenizado. Os valores esperados:

   | Parcela | Valor |
   |---|---|
   | Saldo de salário (18 dias) | R$ 1.800,00 |
   | Aviso prévio (36 dias) | R$ 3.600,00 |
   | Férias proporcionais + 1/3 (9 avos) | R$ 3.000,00 |
   | Multa do FGTS (40%) | R$ 2.400,00 |
   | **Total** | **R$ 10.800,00** |

3. Troque para justa causa: sobra só o saldo, R$ 1.800,00.
4. **Registre.** Na folha:
   - o contrato aparece desligado, sem Editar e Excluir;
   - a pessoa sai da folha a partir do mês do desligamento (o contracheque vazio desse
     mês é apagado).

   Para ver a recusa, tente calcular e registrar a rescisão do seu próprio contrato, que
   tem lançamentos no mês. Calcular funciona; registrar dá `CONTRACHEQUE_COM_LANCAMENTOS`.
5. Desfaça e confira que o contrato volta a vigorar. O contracheque apagado não volta
   sozinho: abra a folha do mês de novo e ele reaparece. É de propósito, e está em
   `docs/claude/folha-de-pagamento.md`.

### Lado do paciente (RF07)

1. Como gerente, convide o paciente para a clínica e monte um tratamento com um
   exercício.
2. Como paciente: Minhas clínicas → a clínica → **Meus tratamentos**.
3. Confira na lista o fisioterapeuta, as datas, o progresso e quantos exercícios há.
4. Abra o tratamento e confira o acompanhamento e o exercício com a configuração deste
   tratamento.
5. Abra `/clinicas/<id>/meus-tratamentos/<id de um tratamento de outra pessoa>`: responde
   como inexistente.

### Desativar a conta (RF17)

1. Como paciente: avatar → Meu perfil → Zona de risco → Desabilitar conta.
2. Entre de novo: cai em "conta desabilitada". Reative e confira que volta tudo.

### Dispositivos (RF05), pela API

1. Entre com a mesma conta em dois navegadores e pegue o token de cada um.
2. `GET /api/me/sessoes` lista as duas.
3. `DELETE /api/me/sessoes/{id da outra}`. A próxima requisição do outro navegador
   recebe 401.

---

## 6. Testes automatizados

Os comandos, em `services/backend`:

- **Só unidade, sem banco:** `./mvnw test -Dtest='*Test'`.
- **Unidade e integração:** `./mvnw test -Dtest='*Test,*IT'`. Os `*IT` precisam de
  Postgres e GoTrue de verdade, ou seja, das variáveis do `docker/.env`. O
  `AdministracaoIT` e o `CicloDaContaIT` também precisam de usuários em `auth.users` sem
  perfil.

**Resultado nesta branch:** 228 de 228 passando.

| Testes | Cobrem |
|---|---|
| `CalculoDaFolhaTest`, `CalculoDaRescisaoTest`, `LancamentoServiceTest`, `FolhaServiceTest`, `ContratoServiceTest`, `RescisaoServiceTest` | Unidade da folha |
| `FolhaDePagamentoIT` | Fluxo inteiro contra Postgres: permissões, RLS e a ausência do `CHECK` |
| `MeusTratamentosServiceTest`, `MeusTratamentosIT` | Lado do paciente |
| `SessaoAtivaValidatorTest`, `SessaoControllerSegurancaTest`, `DispositivoTest`, `SessaoServiceTest`, `SessaoRepositoryIT` | Dispositivos |
| `AreaClinicaIT`, `AdministracaoIT`, `CicloDaContaIT`, `SchemaContaIT`, `NegacaoPorPadraoIT` | Os do time, todos verdes com os módulos novos |

**Frontend**, em `services/frontend`: `npx tsc -b --noEmit`, `npm run lint` e
`npm run build`. Os três passam, e o pacote de entrada fica em 82,93 kB gzip.

O React Doctor não acusa nada nos arquivos novos.

**Fumaça na branch montada:** a branch rodou no site local com login real. Passaram:

- as telas da gestão;
- listar sessões e encerrar uma (401 na requisição seguinte do aparelho derrubado);
- a folha e as rescisões;
- os tratamentos do paciente, e a folha fechada para ele.

---

## 7. Decisões e simplificações

O detalhe de cada uma está em `docs/claude/folha-de-pagamento.md`.

**Conta da folha:**

- **Os valores são calculados só no servidor**, em `BigDecimal`, e arredondados uma vez
  no fim.
- **As bases são:** dia = salário ÷ 30, hora = salário ÷ 220, avo = salário ÷ 12.
- **O lançamento é FIXO (em reais) ou PERCENTUAL** (da base da unidade). Teto de 100% para
  desconto e de 300% para provento.
- **O líquido nunca fica negativo:** a escrita que faria isso é recusada.

**Banco:**

- **A categoria e o motivo são texto no banco**, não enum. O Hibernate 7 cria um `CHECK`
  com os valores do enum, e o `ddl-auto=update` nunca o reescreve. O primeiro valor novo
  quebraria o insert em banco já existente. Achado pelo teste de integração.

**Contrato e rescisão:**

- **O contrato de trabalho não é um RF da lista**, mas entrou porque sem ele a folha não
  tem sobre o que calcular.
- **A rescisão é uma CLT simplificada.** Ficam de fora:
  - férias vencidas;
  - 13º proporcional (pode entrar como provento);
  - INSS e IRRF (são do RF26);
  - art. 477 e art. 479.

**Benefícios:**

- Entram como provento.
- Não há DSR sobre horas extras.
- O 13º não é parcelado.

**Paciente:**

- **O lado do paciente tem endpoint próprio** em vez de reaproveitar o do profissional:
  o recorte de dados é outro (sem e-mail de quem atende), e a fronteira é o vínculo de
  paciente.

---

## 8. Pontos de atenção (para você decidir)

1. **A spec tirou a folha do MVP** (decisão V1 em `spec/decisoes.md`, D21 no plano
   mestre). A lista de requisitos da disciplina continua pedindo RF24 a RF29, e o Davi
   pediu RF24, RF25 e RF27. A spec não foi alterada, e a divergência está registrada em
   `docs/claude/folha-de-pagamento.md`. Cabe ao grupo decidir se a folha fica.
2. **A `feat/design-system-no-app` conflita com esta branch.** Num merge de teste
   (desfeito, nada foi enviado), sete arquivos conflitaram:
   - `CLAUDE.md` e `services/frontend/index.html`;
   - `Segmentado.tsx`, `Segmentado.module.css` e `TextAreaField.tsx`, adicionados pelas
     duas;
   - `Simbolo.tsx`;
   - `DashboardPage.tsx`.

   **O conflito maior não aparece como conflito.** A sua branch tem o próprio
   `/clinicas/:clinicaId` (`features/clinicas`, `PainelProfissional` e a API de demo),
   enquanto esta usa `features/clinica` e o `ClinicaLayout` da branch do Isaias. As telas
   novas daqui estão nesta segunda árvore. Para levá-las ao seu painel, basta pendurar as
   rotas e os itens de navegação lá:
   - `gestao`, `gestao/folha`, `gestao/rescisoes`;
   - `meus-tratamentos` e `meus-tratamentos/:id`.

   As páginas falam com a API real, não com a de demo.
3. **RF17 tem duas lacunas antigas, deixadas como estavam:**
   - a conta desabilitada ainda aparece nas listas de membros da clínica, que filtram só
     `deletadoEm`;
   - desabilitar NÃO encerra as outras sessões, e a spec pede isso (A9, IDE-13).

   Com dispositivos na branch, a segunda ficou fácil: `PerfilService.desabilitar` pode
   chamar `SessaoService.encerrarOutras`.
4. **Dispositivos:**
   - o frontend ainda não trata o 401 de sessão encerrada; `lib/api.ts` deveria fazer
     `signOut({ scope: 'local' })` e mandar para o login;
   - o `SessaoRepositoryIT` nunca rodou contra o Supabase do time. Vale conferir que o
     role do backend lê e apaga `auth.sessions`:
     `select has_table_privilege('postgres', 'auth.sessions', 'delete')`.
5. **Tirar alguém da equipe apaga o contrato e os contracheques dele** (cascata). Talvez
   a folha devesse barrar isso.
6. **As tabelas novas guardam salário.** Elas nascem com RLS, mas vale conferir no
   Supabase.
7. **Merge na `main`:** esta branch traz a da clínica junto. Pelo plano da fase 0
   (tarefa 2), a branch da clínica precisa ser combinada com o Isaias e revisada antes.
   Dá para abrir um PR desta branch inteira ou seguir os PRs separados, na ordem RF25,
   RF24, RF27, com o RF07 à parte.

---

## 9. Onde mexer

| Para mudar | Arquivos |
|---|---|
| Regras e conta da folha | `services/backend/.../modules/payroll/`: `models/` (`LancamentoFolha.total`, `Contracheque`, `Rescisao.calcular`), `services/` e `controllers/` |
| Categorias de lançamento | `payroll/models/enums/CategoriaLancamento.java` e o espelho em `features/clinica/gestao/constants.ts` (`CATEGORIAS`) |
| Áreas do mapa da gestão | `features/clinica/gestao/constants.ts` (`GRUPOS_GESTAO`). Acender uma área é dar a ela uma `rota` |
| Telas da gestão | `features/clinica/gestao/`: `pages/` (Gestao, Folha, Rescisoes), `components/` e `hooks/useGestao.ts` |
| Lado do paciente | Back: `treatments/{controllers,services,repositories,dtos}/MeusTratamentos*`. Front: `features/clinica/pages/{MeusTratamentosPage,MeuTratamentoPage}` e `components/BarraProgresso` |
| Navegação da clínica | `features/clinica/components/ClinicaLayout/ClinicaLayout.tsx` e `features/clinica/constants.ts` (`AREAS_PACIENTE`, `PERMISSOES`) |
| Dispositivos | `modules/sessions/` e `modules/auth/config/SessaoAtivaValidator.java` |
| Documentação viva | `docs/claude/folha-de-pagamento.md`, `docs/claude/clinica-exercicios-tratamentos.md` (seção do paciente) e `docs/claude/auth-e-supabase.md` (dispositivos) |
