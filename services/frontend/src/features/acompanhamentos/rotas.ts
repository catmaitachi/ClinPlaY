/** Onde a execução de uma prescrição acontece (tela de foco, fora do cabeçalho do app). */
export function caminhoDaExecucao(acompanhamentoId: string, prescricaoId: string) {
  return `/acompanhamentos/${acompanhamentoId}/prescricoes/${prescricaoId}/executar`;
}
