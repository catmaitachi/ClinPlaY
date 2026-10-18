# Identidade visual da landing no resto do site

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:executing-plans. Os passos usam caixas de seleção (`- [ ]`).

**Objetivo:** Levar a linguagem da landing aprovada em 17/10/2026 às telas que já existem fora dela (páginas públicas, telas de conta, painel, perfil e administração), sem esperar os planos de módulo. Daqui em diante, toda tela nova dos planos 2 a 12 nasce nesse sistema (constraint global do plano mestre).

**Spec:** [`spec/frontend/identidade-visual.md`](../../../spec/frontend/identidade-visual.md) (`[D:F8]`, `[D:F9]`). Detalhe de implementação em `docs/claude/design-system.md`.

**Stack:** React 19, TypeScript, CSS Modules. Nenhuma dependência nova.

## Global Constraints

Valem as do [plano mestre](2026-10-17-00-plano-mestre.md#global-constraints). Pontuais:

- Uma escala tipográfica só, a da landing; Inter no texto, Nunito nos títulos e na marca. `[D:F9]`
- A tecla 3D anda sozinha: ao lado dela, a variante `link`. `[D:F8]`
- Privacidade, Termos e 404 usam o cabeçalho e o rodapé da landing. `[D:F9]`
- As telas logadas são modo "operar": alinhamento à esquerda em formulário e tabela, sem entrada animada de título. O centro e o float são da landing e das páginas públicas.
- Não mexer no que os planos de identidade e administração vão reescrever por regra de negócio (estados da conta, "não verificado", papéis). Aqui muda só a forma.

## Auditoria (17/10/2026)

| # | Achado | Tarefa |
|---|---|---|
| V1 | O app usa Nunito no corpo, Space Grotesk nos títulos e a escala antiga; a landing escopa Inter e a escala dela em `.pagina` | 1 |
| V2 | Termos, Privacidade e 404 têm cabeçalho próprio com "Voltar ao início" em `ghost` e nenhum rodapé | 2 |
| V3 | `LandingHeader`, `LandingFooter` e `useSessaoExistente` moram em `features/landing`, então não podem ser reaproveitados sem cruzar feature | 2 |
| V4 | `neu`, `ghost` e `secondary` ao lado de tecla 3D (404, telas de conta, perfil, administração) | 3 |
| V5 | A 404 tem dois parágrafos para dizer que a página não existe | 2 |
| V6 | Um `:hover` sem a guarda de ponteiro (`AdminLayout`) | 4 |
| V7 | Cores cruas em `PerfilCabecalho` (degradê da capa) e `PreferenciasSecao` (amostras de tema) | 4 |
| V8 | Dois títulos sem o par de tracking e leading do degrau (`PerfilCabecalho`, `admin.module.css`) | 4 |
| V9 | Copy fora da direção: "Olá, Fulano!" com exclamação, parágrafos que repetem o título | 4 |

## Andamento (17/10/2026)

Tarefas 1 a 4 fechadas e verificadas no navegador, as logadas em 18/10/2026
com a conta real e com o perfil de teste. Detector do impeccable sem achado bloqueante:
os três avisos são da curva com passo além do lugar do float, aprovada na landing.

## Tarefas

### Task 1: Tipografia única

- [x] Inter e a escala da landing viram os valores de `theme.css`; `--cp-font-display` passa a ser a Nunito da marca; sai o override de `.pagina`.
- [x] Sai a Space Grotesk da URL de fontes do `index.html` (uma família a menos no caminho crítico).
- [x] Conferir no navegador a landing (não pode mudar) e uma tela de conta e uma pública.
- [x] `docs/claude/design-system.md`: seção de tipografia.
- [x] Commit `feat(tema): Inter e a escala da landing no site inteiro`

### Task 2: Chrome público compartilhado

- [x] `LandingHeader` vira `components/layout/CabecalhoPublico`, `LandingFooter` vira `components/layout/RodapePublico`, `useSessaoExistente` vai para `hooks/`. Fora de `/`, as âncoras viram `Link` para `/#secao`.
- [x] `PaginaDocumento` usa os dois; a 404 enxuga o texto e troca o `neu` por `link`.
- [x] Conferir no navegador as três páginas, no celular e no desktop, e a landing.
- [x] `docs/claude/landing.md`: onde moram as peças.
- [x] Commit `feat(institucional): cabeçalho e rodapé da landing nas páginas públicas`

### Task 3: A tecla anda sozinha no resto do app

- [x] Trocar por `link` toda ação secundária ao lado de `primary` ou `accent`. Ação que fica sozinha, ou ao lado de outra ação de apoio, continua como está.
- [x] `docs/claude/design-system.md`: tirar o "o resto do app ainda usa".
- [x] Commit `refactor(ui): ação secundária ao lado da tecla 3D vira link`

### Task 4: Telas de conta, painel, perfil e administração

- [x] Dívida mecânica: V6, V7, V8.
- [x] Copy: V9, a exclamação do painel e o texto da 404. As demais telas de conta já estavam curtas.
- [x] Respiro nas telas de conta públicas (cabeçalho, título e frase de apoio).
- [x] Conferir no navegador (18/10/2026): administração e perfil com a conta real do Lucas; painel de paciente e de fisioterapeuta, conta em análise e desabilitada pelo perfil de teste (`?mock=`, ver `docs/claude/auth-e-supabase.md`). Desktop e 375px. Achados corrigidos: a visão geral do admin transbordava 233px no celular, a tabela de conselhos mais 1px, e o aviso do painel não tinha ícone.
- [x] Respiro e ícones nas telas logadas: vistas, já seguem o sistema; o que muda nelas a partir daqui é regra de negócio dos planos de identidade e administração.
- [x] Commit por grupo de telas.

### Task 5: Fechamento

- [x] `npm run lint && npm run build`, detector do impeccable sobre as pastas alteradas, revisão do diff.
- [x] Atualizar este plano e o plano mestre.
