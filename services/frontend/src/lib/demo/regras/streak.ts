import type { Dia } from './dias.ts';
import { estadoDaPrescricao, type Prescrito } from './linhaDoTempo.ts';

export type EstadoDoDia = 'fez' | 'neutro' | 'perdeu' | 'pendente';

export type ResultadoDaStreak = {
  atual: number;
  recorde: number;
  /** Os últimos 7 dias, terminando hoje. Hoje sem execução ainda é `pendente`. */
  dias: Array<{ dia: Dia; estado: EstadoDoDia }>;
};

/**
 * A streak do paciente (spec/modulos/engajamento.md, "Streak"): uma só, para
 * todas as clínicas e acompanhamentos. Em cada dia aplica primeiro a perda (zera)
 * e depois a execução (soma 1); dia sem as duas é neutro, e dia sem nenhuma
 * prescrição valendo não muda nada. O recorde nunca diminui.
 */
export function calcularStreak({
  hoje,
  recordeGuardado,
  prescricoes,
}: {
  hoje: Dia;
  recordeGuardado: number;
  prescricoes: Prescrito[];
}): ResultadoDaStreak {
  const perdas = new Set(prescricoes.flatMap((p) => estadoDaPrescricao({ ...p, hoje }).perdas));
  const execucoes = new Set(prescricoes.flatMap((p) => p.execucoes));
  const comeco = Math.min(hoje, ...prescricoes.map((p) => p.inicio));

  let atual = 0;
  let recorde = recordeGuardado;
  const estados = new Map<Dia, EstadoDoDia>();

  for (let dia = comeco; dia <= hoje; dia++) {
    const vale = prescricoes.some((p) => p.inicio <= dia);
    const perdeu = perdas.has(dia);
    const fez = execucoes.has(dia);
    if (vale) {
      if (perdeu) atual = 0;
      if (fez) atual += 1;
      recorde = Math.max(recorde, atual);
    }
    estados.set(dia, fez ? 'fez' : perdeu ? 'perdeu' : dia === hoje ? 'pendente' : 'neutro');
  }

  const dias = Array.from({ length: 7 }, (_, i) => {
    const dia = hoje - 6 + i;
    return { dia, estado: estados.get(dia) ?? (dia === hoje ? 'pendente' : 'neutro') };
  });

  return { atual, recorde, dias };
}
