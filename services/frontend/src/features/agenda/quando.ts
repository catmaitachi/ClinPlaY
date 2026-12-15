/**
 * Como o paciente lê o dia e a hora de uma consulta. Saiu de dentro do
 * `ConsultaDoPaciente` quando a tela de marcar (RF30) passou a dizer a mesma coisa:
 * duas cópias da frase divergiriam na primeira vez que alguém mexesse numa.
 */

export const SEMANA_CURTA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const DIA_POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** O meio-dia do dia ISO: longe da virada, para fuso nenhum trocar a data. */
export const diaDe = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);

/** "hoje, 10:00", "amanhã, 10:00" ou "sex, 23 out, 10:00", sem `Intl` (que põe pontos). */
export function quando(iso: string, hoje: string): string {
  const d = diaDe(iso);
  const amanha = diaDe(hoje);
  amanha.setDate(amanha.getDate() + 1);
  const hora = iso.slice(11, 16);
  if (iso.slice(0, 10) === hoje) return `hoje, ${hora}`;
  if (d.toDateString() === amanha.toDateString()) return `amanhã, ${hora}`;
  return `${SEMANA_CURTA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}, ${hora}`;
}

/** "Quinta-feira, 20 de novembro": o dia inteiro, com a primeira letra maiúscula. */
export function diaPorExtenso(iso: string): string {
  const texto = DIA_POR_EXTENSO.format(diaDe(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
