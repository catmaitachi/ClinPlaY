/** Entra e sai devagar, como uma respiração. `t` de 0 a 1. */
export function senoEntraSai(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/** Aproxima `atual` de `alvo` sem depender da taxa de quadros. */
export function aproximar(atual: number, alvo: number, delta: number, rapidez = 12): number {
  return atual + (alvo - atual) * (1 - Math.exp(-delta * rapidez));
}
