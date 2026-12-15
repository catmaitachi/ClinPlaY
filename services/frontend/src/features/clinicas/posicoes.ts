import type { NomeSimbolo } from '../../components/ui/Simbolo/nomes.ts';

/** A posição do exercício: as três de sempre ou uma que a clínica escreve, com o ícone. */
export type Posicao = { nome: string; icone: IconeDePosicao };

/** A lista fechada que o servidor confere (`BibliotecaService.ICONES_DE_POSICAO`). */
export const ICONES_DE_POSICAO = [
  'airline_seat_flat',
  'airline_seat_flat_angled',
  'airline_seat_recline_normal',
  'self_improvement',
  'accessibility_new',
  'directions_walk',
  'sports_gymnastics',
] as const satisfies readonly NomeSimbolo[];

export type IconeDePosicao = (typeof ICONES_DE_POSICAO)[number];

export const POSICOES_PRONTAS: readonly Posicao[] = [
  { nome: 'Deitado', icone: 'airline_seat_flat' },
  { nome: 'Sentado', icone: 'airline_seat_recline_normal' },
  { nome: 'Em pé', icone: 'accessibility_new' },
];

export const POSICAO_TAMANHO_MAXIMO = 24;
