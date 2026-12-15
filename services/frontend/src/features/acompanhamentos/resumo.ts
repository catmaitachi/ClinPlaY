import type { ExecucaoDto } from './types.ts';

/*
 * O resumo de um exercício do acompanhamento, para o profissional ler de relance:
 * quantas vezes foi feito, a dificuldade média e para onde ela anda. Calculado
 * das execuções que o acompanhamento já traz; puro e testado.
 */

export type Tendencia = 'caindo' | 'subindo' | 'estavel';

export type ResumoDaPrescricao = {
  feitas: number;
  comFeedback: number;
  /** Uma casa decimal; `null` sem nenhum feedback. */
  media: number | null;
  ultima: number | null;
  /** Só com 4 feedbacks ou mais: as 2 últimas notas contra as 2 anteriores. */
  tendencia: Tendencia | null;
};

const umaCasa = (n: number) => Math.round(n * 10) / 10;
const media = (notas: number[]) => notas.reduce((a, b) => a + b, 0) / notas.length;

export function resumoDaPrescricao(execucoes: readonly ExecucaoDto[], prescricaoId: string): ResumoDaPrescricao {
  const minhas = execucoes.filter((e) => e.prescricaoId === prescricaoId).sort((a, b) => a.dia.localeCompare(b.dia));
  const notas = minhas.filter((e) => e.dificuldade !== null).map((e) => e.dificuldade as number);
  let tendencia: Tendencia | null = null;
  if (notas.length >= 4) {
    // Meio ponto de diferença é o que separa mudança de ruído numa escala de 0 a 5.
    const diferenca = media(notas.slice(-2)) - media(notas.slice(-4, -2));
    tendencia = diferenca <= -0.5 ? 'caindo' : diferenca >= 0.5 ? 'subindo' : 'estavel';
  }
  return {
    feitas: minhas.length,
    comFeedback: notas.length,
    media: notas.length ? umaCasa(media(notas)) : null,
    ultima: notas.at(-1) ?? null,
    tendencia,
  };
}
