import type { HorarioLivre } from './types.ts';

/**
 * A lista de horários livres (RF30) arrumada para a tela: por dia, para o calendário
 * saber quais acender, e por período, para a escolha do dia não virar uma parede de
 * vinte botões. Quem decide o que é livre é o servidor; aqui só se agrupa.
 */

export type Periodo = { chave: 'manha' | 'tarde' | 'noite'; rotulo: string; horarios: HorarioLivre[] };

/** Os livres de cada dia (`AAAA-MM-DD`), na ordem em que vieram. */
export function livresPorDia(livres: readonly HorarioLivre[]): Map<string, HorarioLivre[]> {
  const porDia = new Map<string, HorarioLivre[]>();
  for (const l of livres) {
    const dia = l.quando.slice(0, 10);
    porDia.set(dia, [...(porDia.get(dia) ?? []), l]);
  }
  return porDia;
}

/** Manhã até 11:59, tarde até 17:59, noite depois; só os períodos que têm horário. */
export function porPeriodo(doDia: readonly HorarioLivre[]): Periodo[] {
  const periodos: Periodo[] = [
    { chave: 'manha', rotulo: 'Manhã', horarios: [] },
    { chave: 'tarde', rotulo: 'Tarde', horarios: [] },
    { chave: 'noite', rotulo: 'Noite', horarios: [] },
  ];
  for (const l of doDia) {
    const hora = Number(l.quando.slice(11, 13));
    periodos[hora < 12 ? 0 : hora < 18 ? 1 : 2].horarios.push(l);
  }
  return periodos.filter((p) => p.horarios.length > 0);
}
