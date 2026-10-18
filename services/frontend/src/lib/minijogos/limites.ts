import type { CampoDeTempo, ConfiguracaoDeTempos } from './roteiro.ts';

export type Limites = Readonly<Record<CampoDeTempo | 'intervaloDias', { min: number; max: number }>>;

/**
 * A tabela de limites da spec (spec/modulos/minijogos.md, "Configuração de
 * tempos"). O backend tem a mesma tabela em Java (plano de minijogos, tarefa 2), e
 * um script do CI vai comparar as duas.
 */
export const LIMITES_DO_PRODUTO: Limites = {
  series: { min: 1, max: 20 },
  repeticoes: { min: 1, max: 100 },
  ida: { min: 1, max: 60 },
  volta: { min: 1, max: 60 },
  descanso: { min: 0, max: 600 },
  intervaloDias: { min: 1, max: 30 },
};

const CAMPOS: CampoDeTempo[] = ['series', 'repeticoes', 'ida', 'volta', 'descanso'];

/** Erros por campo; vazio quando a configuração é válida. */
export function validar(c: ConfiguracaoDeTempos, limites: Limites = LIMITES_DO_PRODUTO): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const campo of CAMPOS) {
    const { min, max } = limites[campo];
    const valor = c[campo];
    if (!Number.isInteger(valor) || valor < min || valor > max) {
      erros[campo] = `Use um número inteiro entre ${min} e ${max}.`;
    }
  }
  return erros;
}
