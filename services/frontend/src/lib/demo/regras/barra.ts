import type { Dia } from './dias.ts';
import { estadoDaPrescricao, type Prescrito } from './linhaDoTempo.ts';

export type ResultadoDaBarra = {
  feitas: number;
  previstas: number;
  /** 0 a 100; `null` sem nenhuma vez devida no período. */
  percentual: number | null;
};

/**
 * A adesão num período (spec/modulos/engajamento.md, ENG-P1, revista em
 * 22/10/2026): de `de` até `ate`, sem contar o dia `ate`, quantas das vezes que o
 * exercício foi devido o paciente fez. Uma vez é devida quando foi feita no
 * período, ou quando o prazo dela acabou no período sem execução (uma perda da
 * linha do tempo). O que ainda não liberou, e o que liberou e ainda está no prazo,
 * não conta: a semana em curso não cai só porque um exercício libera amanhã.
 * `hoje` é o dia de hoje: o prazo de hoje ainda está aberto e nunca é perda.
 *
 * Mesma conta de `engajamento.regras.Barra`, no backend.
 */
export function calcularBarra({ de, ate, hoje, prescricoes }: { de: Dia; ate: Dia; hoje: Dia; prescricoes: Prescrito[] }): ResultadoDaBarra {
  let feitas = 0;
  let perdidas = 0;
  for (const p of prescricoes) {
    feitas += new Set(p.execucoes.filter((d) => d >= de && d < ate && d >= p.inicio)).size;
    perdidas += estadoDaPrescricao({ ...p, hoje }).perdas.filter((d) => d >= de && d < ate).length;
  }
  const previstas = feitas + perdidas;
  return { feitas, previstas, percentual: previstas === 0 ? null : Math.min(100, Math.round((100 * feitas) / previstas)) };
}

/** Os 7 dias completos antes de hoje: hoje fica de fora, porque o dia ainda está em aberto (ENG-L1). */
export function adesaoDaSemana(hoje: Dia, prescricoes: Prescrito[]): ResultadoDaBarra {
  return calcularBarra({ de: hoje - 7, ate: hoje, hoje, prescricoes });
}
