import type { AcompanhamentoNaClinica } from './types.ts';

/** Hoje e os seis dias seguintes: a semana que a tela de Acompanhamentos põe em destaque. */
export const DIAS_DA_SEMANA_EM_FOCO = 6;

const ENCERRADOS = new Set(['FINALIZADO', 'RECUSADO', 'CANCELADO']);

export type AcompanhamentosPorSemana = {
  /** Consulta marcada de hoje até daqui a seis dias, da mais próxima para a mais distante. */
  daSemana: AcompanhamentoNaClinica[];
  /** Sem consulta marcada (a última passou, ou ainda não houve nenhuma), por nome. */
  semConsulta: AcompanhamentoNaClinica[];
  /** Consulta marcada depois da semana, da mais próxima para a mais distante. */
  adiante: AcompanhamentoNaClinica[];
  encerrados: AcompanhamentoNaClinica[];
};

/** Dias de `hoje` (AAAA-MM-DD) até o dia de `instante` (AAAA-MM-DD ou AAAA-MM-DDTHH:MM). */
export function diasAte(hoje: string, instante: string): number {
  const [a, m, d] = hoje.slice(0, 10).split('-').map(Number);
  const [a2, m2, d2] = instante.slice(0, 10).split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a, m - 1, d)) / 86_400_000);
}

/**
 * A tela de Acompanhamentos se organiza pela próxima consulta, que é até onde vai a
 * barra de cada paciente (pedido do Lucas, 20/10/2026): a semana em destaque, à
 * parte quem não tem consulta marcada, depois o que vem mais adiante e, por fim, os
 * encerrados. Quem aguarda aceite e já tem consulta entra pela data.
 */
export function porSemana(lista: AcompanhamentoNaClinica[], hoje: string): AcompanhamentosPorSemana {
  const porNome = (x: AcompanhamentoNaClinica, y: AcompanhamentoNaClinica) => x.paciente.nome.localeCompare(y.paciente.nome, 'pt-BR');
  const emCurso = lista.filter((a) => !ENCERRADOS.has(a.situacao));
  const comConsulta = emCurso
    .filter((a) => a.proximaConsulta !== null && !a.faltaMarcarConsulta)
    .sort((x, y) => x.proximaConsulta!.localeCompare(y.proximaConsulta!) || porNome(x, y));
  return {
    daSemana: comConsulta.filter((a) => diasAte(hoje, a.proximaConsulta!) <= DIAS_DA_SEMANA_EM_FOCO),
    semConsulta: emCurso.filter((a) => !comConsulta.includes(a)).sort(porNome),
    adiante: comConsulta.filter((a) => diasAte(hoje, a.proximaConsulta!) > DIAS_DA_SEMANA_EM_FOCO),
    encerrados: lista.filter((a) => ENCERRADOS.has(a.situacao)).sort(porNome),
  };
}
