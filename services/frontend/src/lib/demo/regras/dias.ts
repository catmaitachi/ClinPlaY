/**
 * Dias como inteiros (dias desde 1970-01-01), para as regras contarem dias sem
 * tropeçar em fuso e horário de verão. Um dia vira à meia-noite local, como a
 * spec manda para o fuso da clínica; na demo, o fuso é o do navegador.
 */
export type Dia = number;

const MS_POR_DIA = 86_400_000;

export function deISO(iso: string): Dia {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return Date.UTC(ano, mes - 1, dia) / MS_POR_DIA;
}

export function paraISO(dia: Dia): string {
  return new Date(dia * MS_POR_DIA).toISOString().slice(0, 10);
}

/** O dia de hoje no relógio local. */
export function hojeLocal(agora: Date = new Date()): Dia {
  return Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()) / MS_POR_DIA;
}
