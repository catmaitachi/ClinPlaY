import { api, ApiError } from '../../lib/api';
import type {
  AcompanhamentoDto,
  EdicaoDePrescricao,
  GraficosDto,
  InicioDeExecucaoDto,
  NovaPrescricao,
  ResumoDoAcompanhamento,
  StreakDto,
} from './types';

/* Os endpoints de acompanhamentos e engajamento dos planos 08 e 09. Na demo, a
   API de demonstração responde a estes mesmos caminhos. */

export const CAMINHO_MEUS_ACOMPANHAMENTOS = '/api/me/acompanhamentos';
export const CAMINHO_STREAK = '/api/me/streak';
export const caminhoDoAcompanhamento = (id: string) => `/api/acompanhamentos/${id}`;
/** A paciente responde à proposta: aceitar começa hoje (ou espera o pagamento, com preço); recusar encerra. */
export function responderProposta(id: string, aceitar: boolean) {
  return api<AcompanhamentoDto>(`/api/acompanhamentos/${id}/${aceitar ? 'aceitar' : 'recusar'}`, { method: 'POST' });
}

export const caminhoDosGraficos = (id: string) => `/api/acompanhamentos/${id}/graficos`;

/** A biblioteca da clínica, de onde sai o exercício que se adiciona ao acompanhamento. */
export const caminhoDaBiblioteca = (clinicaId: string) => `/api/clinicas/${clinicaId}/exercicios`;

export type { AcompanhamentoDto, GraficosDto, ResumoDoAcompanhamento, StreakDto };

/* Mudar o acompanhamento (ACO-13): cada chamada devolve o acompanhamento atualizado. */

export function renomearTratamento(id: string, titulo: string) {
  return api<AcompanhamentoDto>(caminhoDoAcompanhamento(id), { method: 'PUT', body: { titulo } });
}

export function alterarPrescricao(prescricaoId: string, dados: EdicaoDePrescricao) {
  return api<AcompanhamentoDto>(`/api/prescricoes/${prescricaoId}`, { method: 'PUT', body: dados });
}

export function adicionarPrescricao(acompanhamentoId: string, dados: NovaPrescricao) {
  return api<AcompanhamentoDto>(`/api/acompanhamentos/${acompanhamentoId}/prescricoes`, { method: 'POST', body: dados });
}

/** Marca ou troca a próxima consulta pela tela do acompanhamento. */
export function alterarConsulta(id: string, consulta: { data: string; hora: string }) {
  return api<AcompanhamentoDto>(`/api/acompanhamentos/${id}/consulta`, { method: 'PUT', body: consulta });
}

export function finalizarTratamento(id: string) {
  return api<AcompanhamentoDto>(`/api/acompanhamentos/${id}/finalizar`, { method: 'POST' });
}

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
