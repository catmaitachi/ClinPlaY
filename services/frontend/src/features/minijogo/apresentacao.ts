import { ACOES_PADRAO, type AcoesDoExercicio, type Fase, type Momento } from '../../lib/minijogos/roteiro.ts';

/**
 * Como o minijogo se apresenta (spec/modulos/minijogos.md, "Movimento
 * reduzido"): animado, desenhando a cada quadro; ou em texto, com a fase e a
 * contagem atualizadas a cada 250 ms. Os tempos são os mesmos nos dois: o modo
 * troca o canal, nunca o ritmo.
 */
export function modoDeApresentacao(movimentoReduzido: boolean): {
  modo: 'animado' | 'texto';
  intervaloDeAtualizacaoMs: number | 'quadro';
} {
  return movimentoReduzido
    ? { modo: 'texto', intervaloDeAtualizacaoMs: 250 }
    : { modo: 'animado', intervaloDeAtualizacaoMs: 'quadro' };
}

const ROTULOS: Record<Exclude<Fase, 'ida' | 'volta'>, string> = {
  contagem: 'Prepare-se',
  descanso: 'Descanso',
  concluida: 'Concluído',
};

/** O nome da fase na tela; ida e volta usam os nomes que o profissional deu ao exercício. */
export function rotuloDaFase(fase: Fase, acoes: AcoesDoExercicio = ACOES_PADRAO): string {
  return fase === 'ida' || fase === 'volta' ? acoes[fase] : ROTULOS[fase];
}

/** Segundos que a pessoa lê: arredonda para cima, para "1" aparecer até o fim do último segundo. */
export function segundosParaLer(resta: number): number {
  return resta <= 0 ? 0 : Math.ceil(resta);
}

/** Menor tamanho da Bolha, em fração do maior: em repouso ela não some. */
export const ESCALA_MINIMA_DA_BOLHA = 0.42;

/** Escala da Bolha num momento: cresce na ida, encolhe na volta, fica pequena no resto. */
export function escalaDaBolha(m: Momento): number {
  const amplitude = 1 - ESCALA_MINIMA_DA_BOLHA;
  if (m.fase === 'ida') return ESCALA_MINIMA_DA_BOLHA + amplitude * m.progresso;
  if (m.fase === 'volta') return ESCALA_MINIMA_DA_BOLHA + amplitude * (1 - m.progresso);
  return ESCALA_MINIMA_DA_BOLHA;
}

/** Posição do play do Dash, de 0 (borda esquerda) a 1 (direita). */
export function posicaoDoDash(m: Momento): number {
  if (m.fase === 'ida') return m.progresso;
  if (m.fase === 'volta') return 1 - m.progresso;
  return 0;
}
