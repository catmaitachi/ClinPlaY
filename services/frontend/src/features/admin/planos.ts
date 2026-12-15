import type { LimitesDoPlano, PlanoAdmin, TipoDeLimite } from './types.ts';

/**
 * Os planos que o cupom pode marcar: os pagos (em plano grátis não há o que descontar), e
 * também o que o cupom JÁ tinha, mesmo que tenha virado grátis. Sem isso, salvar o cupom
 * apagaria o vínculo em silêncio e ele passaria a valer para todos.
 */
export function planosDoCupom(planos: PlanoAdmin[], jaMarcados: string[]): PlanoAdmin[] {
  return planos.filter((p) => p.precoMensal > 0 || jaMarcados.includes(p.id));
}

/** Os quatro limites na ordem em que a tela os mostra, com o nome de cada um. */
export const LIMITES: ReadonlyArray<{ tipo: TipoDeLimite; rotulo: string }> = [
  { tipo: 'PROFISSIONAIS', rotulo: 'Profissionais' },
  { tipo: 'PACIENTES', rotulo: 'Pacientes' },
  { tipo: 'ACOMPANHAMENTOS', rotulo: 'Acompanhamentos' },
  { tipo: 'EXERCICIOS', rotulo: 'Exercícios' },
];

/**
 * Os limites que caíram. Em plano com assinatura o limite só aumenta (ASS-Q9): a tela avisa
 * antes de enviar, e o servidor recusa de qualquer jeito (`LIMITE_NAO_PODE_DIMINUIR`).
 */
export function limiteDiminuido(antes: LimitesDoPlano, depois: LimitesDoPlano): TipoDeLimite[] {
  return LIMITES.map((l) => l.tipo).filter((tipo) => depois[tipo] < antes[tipo]);
}
