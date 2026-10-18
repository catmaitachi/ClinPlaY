import type { Dia } from './dias.ts';
import type { Prescrito } from './linhaDoTempo.ts';

export type ResultadoDaBarra = {
  feitas: number;
  previstas: number;
  /** 0 a 100; `null` sem nenhuma execução prevista. */
  percentual: number | null;
  /** Onde a pessoa deveria estar hoje, de 0 a 100. */
  esperadoHoje: number;
};

/**
 * A barra até a próxima consulta (spec/modulos/engajamento.md, "Barra de
 * progresso"). O período vai de `de` (início do acompanhamento ou última
 * consulta) até `ate` (a próxima consulta), sem contar o dia da consulta.
 * Previstas de uma prescrição são os dias dela no período divididos pelo
 * intervalo, para cima; a barra é feitas sobre previstas, de todas as
 * prescrições, e não passa de 100% porque o intervalo bloqueia o excesso.
 */
export function calcularBarra({ de, ate, hoje, prescricoes }: { de: Dia; ate: Dia; hoje: Dia; prescricoes: Prescrito[] }): ResultadoDaBarra {
  let feitas = 0;
  let previstas = 0;
  let previstasAteHoje = 0;

  for (const p of prescricoes) {
    const comeco = Math.max(de, p.inicio);
    const dias = Math.max(0, ate - comeco);
    previstas += Math.ceil(dias / p.intervalo);
    previstasAteHoje += Math.ceil(Math.max(0, Math.min(hoje, ate) - comeco) / p.intervalo);
    feitas += p.execucoes.filter((d) => d >= comeco && d < ate).length;
  }

  const fracao = (n: number) => (previstas === 0 ? 0 : Math.min(100, Math.round((100 * n) / previstas)));
  return {
    feitas,
    previstas,
    percentual: previstas === 0 ? null : fracao(feitas),
    esperadoHoje: fracao(previstasAteHoje),
  };
}
