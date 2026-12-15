import { perfilDaDemo } from './demo/sessao';

/**
 * Quais módulos o backend real já serve. As telas desses módulos existem desde a
 * demonstração (spec/frontend/demo.md, F11), mas fora dela só aparecem quando o
 * servidor responde aos endpoints: antes disso, a pessoa logada de verdade
 * veria um erro onde hoje vê o painel provisório.
 *
 * Quem fecha o backend de um módulo liga a chave dele aqui, no mesmo commit.
 */
const NO_SERVIDOR = {
  // Ligados em 20/10/2026: o backend serve o contrato do painel e o dos acompanhamentos,
  // inclusive execução e feedback (docs/claude/clinica-exercicios-tratamentos.md).
  acompanhamentos: true,
  clinicas: true,
  // Ligado em 21/10/2026: a agenda virou módulo à parte (`spec/modulos/agenda.md`), com
  // `AgendaController` no backend e as mesmas rotas na demo.
  agenda: true,
} as const;

export type ModuloComTela = keyof typeof NO_SERVIDOR;

/** A tela do módulo pode aparecer: o servidor real a serve, ou é a demonstração. */
export function moduloDisponivel(modulo: ModuloComTela): boolean {
  return NO_SERVIDOR[modulo] || perfilDaDemo() !== null;
}
