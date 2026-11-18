## Mapa da documentação (leia ANTES de mexer na área)

Este arquivo carrega em toda sessão, então guarda só o que vale para qualquer
mudança. As decisões por área moram em `docs/claude/`, e **a regra da
documentação viva continua a mesma**: antes de mexer numa área, leia o arquivo
dela; ao terminar, registre a decisão NELE, no mesmo commit.

**Spec e plano (17/10/2026).** O que o sistema deve ser está em `spec/`, e o
caminho do código atual até lá está em `docs/superpowers/plans/`, começando pelo
plano mestre. **Quando este arquivo ou um de `docs/claude/` contradisser a spec,
vale a spec**, e a divergência já está listada na seção 3 do plano mestre com a
tarefa que a resolve. Ao fechar a tarefa, corrija o documento da área no mesmo
commit. Módulo novo: leia o plano dele antes de escrever código.

| Vai mexer em | Leia |
|---|---|
| Qualquer módulo novo (clínicas, assinaturas, minijogos, exercícios, agenda, acompanhamentos, engajamento, pagamentos, notificações) | `spec/modulos/<módulo>.md` e `docs/superpowers/plans/2026-10-17-00-plano-mestre.md` |
| Testes, CI, migrations (Flyway), cache, tempo real, fronteiras de módulo | `docs/superpowers/plans/2026-10-17-01-fase0-fundacao-e-qualidade.md` (os documentos `docs/claude/qualidade.md` e `docs/claude/tempo-real.md` nascem nele) |
| Landing, páginas institucionais, cabeçalho público, lava lamp, DotMesh | `docs/claude/landing.md` |
| Perfil, avatar, desabilitar conta, preferências | `docs/claude/perfil-e-conta.md` |
| Tema escuro, contraste medido | `docs/claude/tema-escuro.md` |
| `/admin`, `CabecalhoApp`, tabelas, paginação, cache, gráfico | `docs/claude/admin-e-listas.md` |
| Tokens, tipografia, hover, raio, material, `Bezel`, campo de data, skills de design | `docs/claude/design-system.md` |
| React Compiler, `npm run doctor`, linha de base de achados | `docs/claude/react-compiler-e-doctor.md` |
| Spring, Supabase, e-mail, FKs, RLS, Storage, sessões e dispositivos, pendências do painel | `docs/claude/auth-e-supabase.md` |
| Demonstração (`/demo`, `?demo=`), API de demonstração, perfis de teste, `lib/modulos.ts` | `docs/claude/demo.md` |
| Painel do profissional (`/clinicas/{id}/…`), menu lateral, trilho ao vivo, seletor de clínica | `docs/claude/painel-profissional.md` |
| Telas do paciente (início, tratamento, exercício, feedback, consultas), `BarraDoPaciente`, `FaixaVerde`, a cartela de carimbos | `docs/claude/paciente.md` |
| Agenda (consultas com ou sem cadastro, horários de atendimento, confirmação do paciente), `features/agenda/`, `modules/agenda` | `spec/modulos/agenda.md` e `docs/claude/agenda.md` |
| Regras de clínica, vínculo, exercício e acompanhamento herdadas da branch da clínica (a spec vence onde divergir) | `docs/claude/clinica-exercicios-tratamentos.md` |
| Folha de pagamento (contratos, descontos, benefícios, cálculo do salário com INSS e IRRF, fechamento do mês, contracheque em PDF, rescisões), item Pagamentos do painel | `docs/claude/folha-de-pagamento.md` |
| Convites (link enviado pelo sistema), paciente sem conta na clínica, criar acompanhamento com os exercícios e sem aceite, a página `/convite/:codigo` | `spec/modulos/clinicas.md` (CLI-L1), `spec/modulos/acompanhamentos.md` (ACO-L1) e `docs/claude/convites.md` |
| Mensagens ao usuário (e-mail pelo Resend, WhatsApp pela Meta), contato confirmado, o código do telefone no perfil | `spec/modulos/notificacoes.md` (NOT-L1) e `docs/claude/mensagens.md` |
| Preferências de lembrete do paciente (geral e por clínica), `GET/PUT /api/me/notificacoes`, `features/notificacoes/`, a seção Lembretes do perfil | `spec/modulos/notificacoes.md` (NOT-03) e `docs/claude/notificacoes.md` |
| Pagamento do acompanhamento pelo Mercado Pago (conta da clínica por OAuth, cobrança, aviso, reembolso), item Recebimentos do painel, o ciclo proposto → aguardando pagamento → ativo | `docs/claude/pagamentos.md` |

---

## Configuração do Docker:

O repositório contém multiplos serviços que devem ser executados em containers Docker. O primeiro passo é criar um orquestrador na raiz do projeto, que será responsável por gerenciar os containers.

À partir do diretório `/docker`, crie um `docker-compose.yml` e configure os seguintes serviços:

- **frontend**: Feito em TS com Vite e CSS Modules, presente em  `/services/frontend`
- **backend**: Feito em Java com Spring Boot, presente em `/services/backend`

Obs: Haverá novos micro-serviços adicionados futuramente, como notificações, autenticação, etc. Portanto, o `docker-compose.yml` deve ser configurado de forma a permitir a adição de novos serviços facilmente.

Adicione também aqui as variáveis de ambiente que serão utilizadas pelos serviços, como por exemplo:

* URLs
* Portas
* Database

---

## Frontend: princípios, design system e tela inicial

Esta seção é **documentação viva**: toda decisão relevante de produto, design ou
arquitetura do frontend é registrada aqui no mesmo commit que a implementa. Antes
de começar qualquer mudança, leia-a; ao terminar, atualize-a.

### Os cinco critérios (valem para toda mudança, sem exceção)

1. **Responsividade** — nada de layout pensado só para desktop. Preferir
   `clamp()`, `minmax()` e `auto-fit` a uma media query por breakpoint: a grade
   se resolve sozinha e não há tamanho de tela "não previsto". Ponto de partida
   é o mobile.
2. **Acessibilidade** — contraste AA como piso (os tokens de texto já garantem
   ≥4.5:1 sobre `--cp-bg` e `--cp-surface`), foco visível em tudo que recebe
   foco, alvo de toque de 44px, semântica antes de ARIA, `prefers-reduced-motion`
   respeitado em toda animação — inclusive nas de canvas, que media query nenhuma
   alcança.
3. **Desempenho** — o que não é necessário para a primeira tela não entra no
   pacote inicial (ver "Divisão de código"). Animação fora da viewport é
   desligada, não escondida. Imagem e mídia entram com dimensão reservada.
4. **Organização** — uma pasta por componente (`Componente.tsx`,
   `Componente.module.css`, `index.ts`), feature isolada em `features/`,
   transversal em `lib/` e `hooks/`. Cor, espaço, raio, sombra e duração **só**
   saem de token; componente que inventa valor cru é bug de sistema.
5. **Escalabilidade** — componente novo nasce no design system se for reutilizável,
   e dentro da feature se não for. Conteúdo de página fica em arquivo de dados
   (ver `features/landing/content.ts`), não espalhado no JSX.

**Revisão contínua:** a cada entrega, reservar um momento para varrer o que já
existe à luz dos cinco critérios e propor as correções encontradas. Débito de
design e de acessibilidade não aparece sozinho — ele precisa ser procurado.

### Linguagem visual: flat + neumorfismo + tecla 3D

Paleta: a **original da marca**, verde-esmeralda claro (`#12a97e` e vizinhos),
navy nos títulos, amarelo-dourado no acento e neutros frios. Uma tentativa de
paleta musgo/oliva foi revertida em 01/09/2026: tons claros combinam com a
leveza que a interface precisa passar. Escala fechada em `src/styles/theme.css`
(`--cp-green-50…900`, `--cp-gold-100…600`, `--cp-navy`).

A regra que decide o estilo de cada peça é **função, não gosto**:

| Papel do elemento | Estilo | Exemplos |
|---|---|---|
| Ação **principal** | Tecla 3D gamificada | CTA primário (verde) e o de acento (dourado) |
| O usuário **manipula** | Neomórfico (relevo discreto, afunda ao pressionar) | botão de apoio, campo, aba, card clicável |
| O usuário apenas **lê** | Flat | etiqueta, chip, faixa, rodapé |
| Área que **recebe** conteúdo | Poço (`inset`) | campo, trilho de abas, palco de mídia, painel da seção de cadastro |

O ícone do botão que começa o cadastro é o **`PlayMark`**, o triângulo da marca,
não uma seta genérica: o "Y" de ClinPlaY é um play.

A marca tem duas formas, com os MESMOS valores (Nunito 900, "Clin" em navy,
"PlaY" com `--cp-grad-logo`, triângulo em `--cp-accent-deep` a 30% apoiado no
canto inferior direito do "PlaY"): `Logo` empilha as palavras, `LogoHorizontal`
as põe lado a lado em SVG. A escolha é de PAPEL: onde a marca divide linha com
outra coisa e a quebra estragaria o alinhamento, vai a horizontal (o cabeçalho);
onde ela é assinatura e tem a linha só para si, vai a empilhada e grande (o
rodapé da landing). Mudou a tipografia da marca, mude nos dois.

Duas decisões no SVG que não são detalhe: "Clin" é ancorado pelo FIM e "PlaY"
pelo COMEÇO no mesmo x, então eles se encontram sem ninguém medir texto; e a
posição do triângulo vem da largura MEDIDA de "PlaY" (`getComputedTextLength`,
remedida quando a webfont carrega), não de estimativa. Estimativa errada por
poucos pixels põe o símbolo em cima das letras em vez de encostado nelas.

**A tecla 3D** é a assinatura do produto: espessura sólida embaixo
(`--cp-key-*`), brilho interno no topo (`--cp-key-gloss`), varredura de reflexo
no hover, e **nenhuma sombra projetada** (17/10/2026): o halo colorido embaixo
borrava a espessura e a tecla parecia flutuar em vez de estar apoiada. Vale para
todo botão em relevo: `neu` e `secondary` também têm só espessura e um fio de
contorno, sem a sombra difusa do neumorfismo. Ela sobe 2px no hover e desce 5px no clique enquanto a espessura
encolhe para 1px, e a soma dos dois é o que faz o toque parecer físico. A
espessura é `box-shadow`, **nunca `border-bottom`**: borda entra no cálculo de
altura e faria o layout saltar a cada hover. Em compensação, a espessura fica
fora da caixa do elemento e o vizinho de baixo encosta nela: por isso as
variantes com relevo carregam `margin-bottom: 6px`, e toda linha ou pilha de
botões usa `gap` de 16px ou mais.

Três invariantes do neumorfismo:

- **A luz vem sempre do canto superior esquerdo**, no CSS e no shader da lava
  lamp. Uma peça com a luz invertida lê como furo, não como relevo.
- **Ele só funciona sobre `--cp-bg`**. Sobre branco puro a sombra clara some e
  sobra meia sombra suja; `--cp-surface` (branco) é para cards flat.
- **A intensidade é discreta de propósito.** O relevo é dica de manipulação, não
  o assunto da tela; sombra forte faz cada card gritar e foge do resto do site.
  Todos os valores saem dos tokens `--cp-neu-*`: para calibrar o efeito no app
  inteiro, mexa neles e em nada mais.

**Hover não mente.** Elevar um card, trocar sua sombra ou acender um contorno em
volta dele promete um clique. Card que não leva a lugar nenhum (os passos do
"como funciona", os públicos do "para quem é") fica PARADO no hover: quem reage é
só o ornamento interno, o número que se preenche ou o ícone que acende. Elevação
e contorno ficam reservados ao que é de fato clicável.

O **dourado é acento pontual**. Como texto sobre claro só o tom 600
(`--cp-accent-text`) passa em contraste; em botão cheio ele leva texto em navy.
Um chamado dourado por tela.

**Copy**: sem travessão (`—`) em texto visível ao usuário; use vírgula, dois
pontos ou ponto. E nenhuma métrica de resultado inventada (ver "Tela inicial").

### Estrutura do frontend

```
src/
  components/
    background/   LavaLamp (metaballs em raymarching, WebGL), DotMesh
    layout/       AuthLayout, CabecalhoApp, CabecalhoPublico e RodapePublico (landing e páginas públicas),
                  BarraDoPaciente e FaixaVerde (telas do paciente)
    ui/           Button/ButtonLink, Surface, Bezel, Tag, Callout, campos (DateField para data), Logo, icons,
                  Simbolo (ícones Material 3: a lista de nomes espelha o index.html),
                  TextoFlutuante (título que entra letra a letra)
  features/
    auth/         sessão, cadastro, recuperação
    landing/      tela de apresentação pública
    profile/      perfil do próprio usuário (/perfil)
    institucional/ privacidade, termos e rota não encontrada
    dashboard/
  hooks/          usePrefersReducedMotion, useAvatarPreview, useCenas, useAncoraDeChegada, useSessaoExistente
  lib/            supabase, api, storage
  routes/         árvore de rotas + AuthShell + ProtectedRoute
  styles/         theme.css (tokens), global.css, transitions.css
```

`Button` continua com largura 100% por padrão (herança dos formulários de
autenticação); em barra de ação e na landing, use `inline`. Sobre fundo escuro
(o gradiente da marca) o fantasma é `ghostDark`, não `ghost`: o `ghost` escurece
o rótulo no hover, e sobre verde isso APAGA o botão justo quando o usuário aponta
para ele. A variante nasceu no design system em vez de virar um `:hover` local
porque `.ghost:hover:not(:disabled)` tem especificidade maior que uma classe da
página: correção de fora perde a disputa **em silêncio**, e a próxima pessoa
refaz o mesmo remendo. As variantes de **chrome flutuante** vêm em par, e a escolha é de FUNDO, não de
gosto: `onColor` (véu branco translúcido com desfoque) sobre cor, `float`
(superfície opaca com sombra de flutuação) sobre conteúdo. Usar a primeira sobre
branco faz o botão desaparecer, que é literalmente o que aconteceu com o botão de
voltar do perfil ao encolher. Um componente que atravessa os dois fundos troca de
`variant`, não recebe remendo de CSS por fora.

Ao lado de uma tecla 3D (`primary`, `accent`), a ação secundária é `link`,
nunca outra caixa: ver "A tecla 3D anda sozinha" em
`docs/claude/design-system.md`.

Para **navegar**, use
`ButtonLink`: um `<button onClick={navigate}>` não abre em nova aba nem é
anunciado como link.

**Todo efeito em canvas segue o mesmo contrato** (`LavaLamp` é a referência):
para o laço quando sai da viewport, para com a aba em segundo plano, desenha um
quadro parado sob `prefers-reduced-motion`, limpa tudo no unmount (inclusive o
próprio contexto WebGL) e tem um caminho de degradação sem WebGL. Efeito novo
que não faça isso não entra.

### Divisão de código (a regra que quebra calado)

`/` (a landing) fica **fora** do `AuthProvider`. O provider é um layout route
(`routes/AuthShell.tsx`) carregado por `lazy`, e todas as demais rotas ficam
dentro dele. Motivo: o `AuthProvider` importa o SDK do Supabase (~209 kB, 54 kB
gzip); no topo da árvore ele entraria no pacote inicial de quem só abriu a página
de apresentação. Pacote inicial hoje: ~112 kB gzip.

Quatro consequências que **precisam** ser respeitadas:

1. **Rota nova que leia sessão, perfil ou papel entra dentro do `AuthShell`.**
   Fora dele, `useAuth` lança por não encontrar o contexto.
2. **Não importe `features/auth` (o barrel) fora das rotas de auth**: ele
   reexporta as oito páginas e anula o `lazy` de todas. Importe o arquivo.
3. O formulário da landing (`AuthCard`) não usa `useAuth`; ele chama
   `features/auth/api` direto e entra por `React.lazy`, com um esqueleto do
   mesmo tamanho segurando o espaço. É o que mantém o SDK fora do primeiro
   quadro mesmo com login na página.
4. O cabeçalho descobre se há sessão por `useSessaoExistente`, que faz
   `import()` do Supabase em `requestIdleCallback`. O resultado só troca um
   botão; se falhar, a landing segue como visitante.

**Nenhum arquivo importa de um `index.ts` de barril, nem do próprio design
system** (03/09/2026). A regra do item 2 valia para qualquer barril, não só o de
`features/auth`: importe `components/ui/Button/Button`, não `components/ui`.
O motivo não é a poda de código morto, que o Rollup faz bem, é o **corte dos
pedaços**: o módulo do barril é alcançado tanto pela landing quanto pelas rotas
preguiçosas, então ele cai no pacote de entrada e arrasta consigo tudo o que
reexporta. Medido antes e depois da troca: `TextField`, `PasswordField`,
`GoogleButton`, `Divider` e o CSS deles saíram da entrada e foram para os
pedaços de `LoginForm`/`CadastroForm`, e o primeiro carregamento de `/` caiu de
122.2 kB para 119.4 kB gzip (entrada JS 78.2 → 76.3 kB, CSS 10.1 → 9.1 kB). Os
`index.ts` continuam existindo para descrever a pasta; ninguém importa deles.

As webfonts entram por `<link>` no `index.html`, não por `@import` no CSS:
`@import` remoto serializa dois round-trips no caminho crítico.

## Autenticação: Supabase Auth

O ClinPlaY usa **Supabase Auth (GoTrue) como IdP único** — não implemente Keycloak.
Implementado na branch `feat/auth-supabase`.

**Arquitetura:**

```
React ──signUp/signIn──> Supabase Auth ──emite JWT ES256──┐
  │                                                        │
  │  Authorization: Bearer <access_token>                   │
  ▼                                                        │
Spring (OAuth2 Resource Server) ──valida via JWKS ─────────┘
  │
  └──JDBC──> Postgres do Supabase, schema `clinplay` (criado pelas migrations do Flyway)
```

O Supabase é **só o provedor de credencial**: guarda e-mail, senha e sessão, e emite o
token. **Nenhum objeto SQL nosso vive dentro dele** — sem trigger em `auth.users`, sem
*custom access token hook*. O schema é das migrations do Flyway, e o
que vive em `auth` é do GoTrue: peça nossa ali quebraria calada na próxima atualização dele.

Três princípios inegociáveis:

1. **O frontend fala direto com o Supabase Auth.** O `supabase-js` cuida de login, refresh
   automático e persistência de sessão. O Spring **não** emite nem renova token — só valida.
   Adicionar um provider novo (Google, Apple, magic link, MFA) é mudança só de frontend.
2. **O perfil é criado por endpoint, não por trigger.** O cliente chama `POST /api/perfil`
   depois do signup. É o que faz web e um futuro app Flutter usarem o mesmo caminho.
3. **Papel e status vêm do banco a cada request**, nunca de um claim do token nem do
   `user_metadata` (que o próprio usuário edita). Custa uma consulta por PK e, em troca,
   aprovar ou bloquear uma conta vale no request seguinte.

### Papéis e status

`StatusConta`: `0 = INATIVO`, `1 = ATIVO`, `2 = BLOQUEADO`. `deletadoEm` é soft delete à
parte, independente do status.

**`INATIVO` tem DOIS significados, e quem os separa é `desabilitadoEm`**: conta que
nunca foi liberada (o campo é nulo) e conta que o próprio dono desativou (o campo tem
data). Nenhuma tela deve decidir por status sozinha — ver "Desabilitar a conta acontece
em DUAS etapas".

| Papel | Status ao nascer | Observação |
|---|---|---|
| `PACIENTE` | `ATIVO` | |
| `FISIOTERAPEUTA` | `ATIVO` | **não verificado** enquanto `cpf is null` — o CPF virá da validação via .GOV, nunca de formulário |
| `ADMINISTRADOR` | `BLOQUEADO` | o cadastro é só uma solicitação; a liberação é manual no banco |

Aceitar `ADMINISTRADOR` no provisionamento é seguro justamente porque ele nasce bloqueado.
Por isso o Konami Code em `useAdminUnlock.ts` revela um cadastro que existe de verdade.

Authorities montadas por `UsuarioJwtConverter` a partir do banco:

| Situação | Authority | O que alcança |
|---|---|---|
| Sem perfil | `ROLE_SEM_PERFIL` | só `POST /api/perfil` |
| `BLOQUEADO` / `INATIVO` | `ROLE_BLOQUEADO` / `ROLE_INATIVO` | `GET /api/me`; `ROLE_INATIVO` alcança também `POST /api/me/reativar` |
| `ATIVO` | `ROLE_<papel>` | conforme o papel |

`ROLE_BLOQUEADO` alcança `GET /api/me` de propósito: é o que permite ao app mostrar
"conta em análise" em vez de um 403 sem explicação. Pela mesma lógica `ROLE_INATIVO`
alcança a reativação: sem ela, a conta desabilitada leria o próprio estado e não teria
como sair dele.
