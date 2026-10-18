# Protótipo da landing "A contagem"

Cópia, de 17/10/2026, do frontend do protótipo feito fora deste repositório para
a direção "A contagem" de [`spec/frontend/landing.md`](../../../spec/frontend/landing.md).
Só o trecho 1 (Abertura) estava construído.

**Isto é referência, não código vivo.** Não é compilado pelo frontend do produto
e não entra em nenhum pacote. O plano de
[landing](../../superpowers/plans/2026-10-17-13-landing.md) leva o motor, a esfera,
a prévia e o vidro para `services/frontend/src/features/landing-contagem/`, e o
plano de [minijogos](../../superpowers/plans/2026-10-17-05-minijogos.md) promove
`roteiro.ts` (com os testes) para `services/frontend/src/lib/minijogos/`.
Quando isso acontecer, esta pasta deve ganhar um aviso no topo de que o código
vivo mudou de lugar, e pode ser apagada depois.

Diferenças em relação ao produto, que a portabilidade resolve:

- usa ESLint, o produto usa oxlint;
- tem tokens próprios em `src/estilos/`, o produto tem `src/styles/theme.css`;
- o roteiro tem os limites curtos da landing misturados, o produto separa os
  limites da spec dos da landing;
- não tem Supabase, roteador nem o restante do produto.

Para rodar o protótipo isolado: `npm install && npm run dev` nesta pasta. O teste
do roteiro: `npm test`.
