import { api, ApiError } from '../../lib/api';
import type { ClinicaPublica, ConsultaDaAgenda, MinhaClinica, NovaClinica } from './types';

/* Os endpoints da área clínica do profissional (plano 03), a agenda (plano 07) e o
   modo seguro (plano 02, tarefa 6). O painel junta numa resposta o que o cargo
   libera; na demo, a API de demonstração responde a estes mesmos caminhos. */

export const CAMINHO_MINHAS_CLINICAS = '/api/me/clinicas';
export const caminhoDoPainel = (clinicaId: string) => `/api/clinicas/${clinicaId}/painel`;
export const caminhoDoAoVivo = (clinicaId: string) => `/api/clinicas/${clinicaId}/ao-vivo`;
export const caminhoDaBusca = (q: string) => `/api/clinicas/busca?q=${encodeURIComponent(q)}`;

export function definirModoSeguro(ligado: boolean) {
  return api<{ ligado: boolean }>('/api/me/modo-seguro', { method: 'PUT', body: { ligado } });
}

export function responderSolicitacao(clinicaId: string, solicitacaoId: string, aprovar: boolean) {
  return api<void>(`/api/clinicas/${clinicaId}/solicitacoes/${solicitacaoId}/${aprovar ? 'aprovar' : 'recusar'}`, { method: 'POST' });
}

export function marcarFeedbacksComoVistos(ids: string[]) {
  return Promise.all(ids.map((id) => api<void>(`/api/feedbacks/${id}/visto`, { method: 'POST' })));
}

export function marcarConsulta(clinicaId: string, pedido: { pacienteVinculoId: string; data: string; hora: string }) {
  return api<ConsultaDaAgenda>(`/api/clinicas/${clinicaId}/agenda/consultas`, { method: 'POST', body: pedido });
}

export function criarClinica(nova: NovaClinica) {
  return api<MinhaClinica>('/api/clinicas', { method: 'POST', body: nova });
}

export function pedirVinculo(clinicaId: string) {
  return api<{ id: string }>('/api/vinculos/solicitacoes', { method: 'POST', body: { clinicaId } });
}

export type { ClinicaPublica };

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Tente de novo em instantes.';
}
