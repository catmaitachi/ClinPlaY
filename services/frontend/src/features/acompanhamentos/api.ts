import { api, ApiError } from '../../lib/api';
import type { AcompanhamentoDto, GraficosDto, InicioDeExecucaoDto, ResumoDoAcompanhamento, StreakDto } from './types';

/* Os endpoints de acompanhamentos e engajamento dos planos 08 e 09. Na demo, a
   API de demonstração responde a estes mesmos caminhos. */

export const CAMINHO_MEUS_ACOMPANHAMENTOS = '/api/me/acompanhamentos';
export const CAMINHO_STREAK = '/api/me/streak';
export const caminhoDoAcompanhamento = (id: string) => `/api/acompanhamentos/${id}`;
export const caminhoDosGraficos = (id: string) => `/api/acompanhamentos/${id}/graficos`;

export type { AcompanhamentoDto, GraficosDto, ResumoDoAcompanhamento, StreakDto };

export function iniciarExecucao(prescricaoId: string) {
  return api<InicioDeExecucaoDto>(`/api/prescricoes/${prescricaoId}/execucoes/iniciar`, { method: 'POST' });
}

export function concluirExecucao(execucaoId: string) {
  return api<{ execucaoId: string }>('/api/execucoes/concluir', { method: 'POST', body: { execucaoId } });
}

export function enviarFeedback(execucaoId: string, dificuldade: number, observacao: string) {
  return api<{ execucaoId: string }>(`/api/execucoes/${execucaoId}/feedback`, {
    method: 'POST',
    body: { dificuldade, observacao },
  });
}

export function marcarFeedbackVisto(execucaoId: string) {
  return api<void>(`/api/feedbacks/${execucaoId}/visto`, { method: 'POST' });
}

/** Traduz a recusa em frase para a tela; fica fora do componente para ser estável. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Tente de novo em instantes.';
}
