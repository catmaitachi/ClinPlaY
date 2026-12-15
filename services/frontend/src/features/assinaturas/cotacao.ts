import type { Cotacao } from './types.ts';

const meses = (n: number) => (n === 1 ? '1 mês' : `${n} meses`);

/**
 * O que a clínica vai pagar, na ordem em que acontece (design de 08/11/2026): o mês grátis,
 * as cobranças com desconto do cupom, e o preço cheio. "1º mês grátis, depois 3 meses de
 * R$ 45,00, depois R$ 90,00 por mês". Cupom de 100% não cobra: os meses dele são sem custo.
 */
export function cotacaoPorExtenso(c: Cotacao, moeda: (v: number) => string): string {
  if (c.precoCheio === 0) return 'Grátis';
  const partes: string[] = [];
  if (c.mesGratis) partes.push('1º mês grátis');
  if (c.cupomId && c.mesesComDesconto > 0) {
    partes.push(c.valorComDesconto === 0 ? `${meses(c.mesesComDesconto)} sem custo` : `${meses(c.mesesComDesconto)} de ${moeda(c.valorComDesconto)}`);
  }
  partes.push(`${moeda(c.precoCheio)} por mês`);
  return partes.join(', depois ');
}

/** Quanto de um limite já foi usado, para a barra: a volta ao Gratuito aceita uso acima do limite, e a barra para no fim. */
export function usoDoLimite(usado: number, limite: number) {
  if (limite <= 0) return { fracao: 1, atingido: true };
  return { fracao: Math.min(1, usado / limite), atingido: usado >= limite };
}
