/**
 * O catálogo fechado de minijogos (spec/modulos/minijogos.md, MIN-05): Bolha e
 * Dash. A clínica escolhe entre eles; não cria os seus. Os componentes que
 * desenham cada um ficam no `Jogador`, para este arquivo continuar puro.
 */
export type MinijogoId = 'BOLHA' | 'DASH';

export type Minijogo = { id: MinijogoId; nome: string; descricao: string };

export const MINIJOGOS: readonly Minijogo[] = [
  { id: 'BOLHA', nome: 'Bolha', descricao: 'A bolha cresce na ida e encolhe na volta.' },
  { id: 'DASH', nome: 'Dash', descricao: 'O play vai de um lado ao outro na ida e volta na volta.' },
];

export function metadadosDe(id: string): Minijogo | null {
  return MINIJOGOS.find((m) => m.id === id) ?? null;
}
