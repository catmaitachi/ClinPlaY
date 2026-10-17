import type { Config } from './types';

/** "3 × 12": séries por repetições, do jeito curto que cabe num cartão. */
export function resumoConfig(c: Config) {
  return `${c.vezes} × ${c.repeticoes}`;
}

export const CONFIG_PADRAO: Config = { vezes: 3, repeticoes: 10, tempoAcao: 0, tempoSub: 0, tempoDescanso: 0, tempoIntervalo: 30 };

/** Hoje no fuso de quem usa, no formato do `<input type="date">`. */
export function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatarReais = (valor: number) => reais.format(valor);
