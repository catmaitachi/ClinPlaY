import type { Config } from './types';

/** "3 × 12", "4 × 30s", "3 × 15 · faixa leve": a prescrição do jeito que o protótipo escreve. */
export function resumoConfig(c: Config) {
  const volume = c.tempoSegundos !== null ? `${c.series} × ${c.tempoSegundos}s` : `${c.series} × ${c.repeticoes ?? '?'}`;
  return c.carga ? `${volume} · ${c.carga}` : volume;
}

export const CONFIG_PADRAO: Config = { series: 3, repeticoes: 10, tempoSegundos: null, carga: null, descansoSegundos: 30 };

/** Semanas cheias entre início e término previsto (arredondando para cima); nulo sem término. */
export function semanas(inicio: string, termino: string | null) {
  if (!inicio || !termino) return null;
  const dias = (Date.parse(`${termino}T12:00:00`) - Date.parse(`${inicio}T12:00:00`)) / 86_400_000;
  return dias < 0 ? null : Math.max(1, Math.ceil(dias / 7));
}

/** Hoje no fuso de quem usa, no formato do `<input type="date">`. */
export function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
