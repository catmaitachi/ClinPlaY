/**
 * O dia da Agenda num eixo de horas (o "Relógio do dia", 21/10/2026): as consultas
 * em ordem, a hora cheia escrita só na primeira de cada hora e, no dia de hoje, a
 * marca do agora entre a última que passou e a próxima.
 */

export type EstadoDaConsulta = 'passou' | 'proxima' | 'adiante';

export type LinhaDoRelogio<T> =
  | { tipo: 'consulta'; consulta: T; hora: string; mostraHora: boolean; estado: EstadoDaConsulta; faltam: number | null }
  | { tipo: 'agora'; minutos: number };

const minutosDe = (quando: string) => Number(quando.slice(11, 13)) * 60 + Number(quando.slice(14, 16));

/** Os minutos desde a meia-noite, em hora local. */
export function minutosDoDia(agora: Date): number {
  return agora.getHours() * 60 + agora.getMinutes();
}

/** "14:05" a partir dos minutos do dia. */
export function horaDosMinutos(minutos: number): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(minutos / 60))}:${p(minutos % 60)}`;
}

/**
 * As linhas do eixo de um dia. `agora` são os minutos do dia quando o dia é hoje,
 * e `null` nos outros. Dia passado: tudo passou. Dia que vem: tudo está adiante,
 * sem marca. Uma consulta na hora exata do agora ainda é a próxima.
 */
export function eixoDoDia<T extends { quando: string }>(
  consultas: readonly T[],
  dia: string,
  hoje: string,
  agora: number | null,
): LinhaDoRelogio<T>[] {
  const ordem = [...consultas].sort((a, b) => a.quando.localeCompare(b.quando));
  const ehHoje = dia === hoje && agora !== null;
  const linhas: LinhaDoRelogio<T>[] = [];
  let horaAnterior: string | null = null;
  let marcaPosta = false;
  let proximaDada = false;

  for (const consulta of ordem) {
    const inicio = minutosDe(consulta.quando);
    if (ehHoje && !marcaPosta && inicio >= agora) {
      linhas.push({ tipo: 'agora', minutos: agora });
      marcaPosta = true;
      horaAnterior = null; // depois da marca, a hora volta a ser escrita
    }
    const hora = consulta.quando.slice(11, 13);
    let estado: EstadoDaConsulta;
    let faltam: number | null = null;
    if (ehHoje) {
      if (inicio < agora) estado = 'passou';
      else if (!proximaDada) {
        estado = 'proxima';
        faltam = inicio - agora;
        proximaDada = true;
      } else estado = 'adiante';
    } else {
      estado = dia < hoje ? 'passou' : 'adiante';
    }
    linhas.push({ tipo: 'consulta', consulta, hora, mostraHora: hora !== horaAnterior, estado, faltam });
    horaAnterior = hora;
  }
  if (ehHoje && !marcaPosta && ordem.length > 0) linhas.push({ tipo: 'agora', minutos: agora });
  return linhas;
}

/** Quanto falta para a próxima: "agora", "em 18 min", "em 1 h", "em 2 h 05 min". */
export function faltamTexto(minutos: number): string {
  if (minutos <= 0) return 'agora';
  if (minutos < 60) return `em ${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m === 0 ? `em ${h} h` : `em ${h} h ${String(m).padStart(2, '0')} min`;
}
