import type { Faixa } from './types.ts';

/** Sem faixa que diga outra coisa, a consulta dura uma hora (AGE-Q5). */
export const DURACAO_PADRAO = 60;

export const DIAS_DA_SEMANA_POR_EXTENSO = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;

const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));

/** 1 = segunda ... 7 = domingo, como o servidor (ISO-8601). */
export function diaDaSemana(iso: string): number {
  return ((new Date(`${iso}T12:00:00`).getDay() + 6) % 7) + 1;
}

/** A faixa em que a consulta começa, se houver: é dela que vem a duração. */
export function faixaDoHorario(faixas: readonly Faixa[], dia: string, hora: string): Faixa | null {
  if (!dia || !/^\d{2}:\d{2}$/.test(hora)) return null;
  const semana = diaDaSemana(dia);
  return faixas.find((f) => f.diaSemana === semana && minutos(hora) >= minutos(f.inicio) && minutos(hora) < minutos(f.fim)) ?? null;
}

/** "50 min", "1 h", "1 h 30 min". */
export function duracaoTexto(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** As durações que a lista oferece, com a da faixa sempre entre elas. */
export function opcoesDeDuracao(daFaixa: number | null): number[] {
  const base = [15, 20, 30, 40, 45, 50, 60, 75, 90, 120];
  return daFaixa && !base.includes(daFaixa) ? [...base, daFaixa].sort((a, b) => a - b) : base;
}
