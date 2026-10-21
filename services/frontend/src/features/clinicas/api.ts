import { api, ApiError } from '../../lib/api';
import type {
  ClinicaPublica,
  ConsultaDaAgenda,
  DadosDaClinica,
  DetalheDoExercicio,
  DetalheDoProfissional,
  EdicaoDaClinica,
  EdicaoDeExercicio,
  MinhaClinica,
  NovaClinica,
  Permissao,
} from './types';

/* Os endpoints da área clínica do profissional (plano 03), a agenda (plano 07) e o
   modo seguro (plano 02, tarefa 6). O painel junta numa resposta o que o cargo
   libera; na demo, a API de demonstração responde a estes mesmos caminhos. */

export const CAMINHO_MINHAS_CLINICAS = '/api/me/clinicas';
export const caminhoDoPainel = (clinicaId: string) => `/api/clinicas/${clinicaId}/painel`;
export const caminhoDoAoVivo = (clinicaId: string) => `/api/clinicas/${clinicaId}/ao-vivo`;
export const caminhoDaBusca = (q: string) => `/api/clinicas/busca?q=${encodeURIComponent(q)}`;
export const caminhoDoPaciente = (clinicaId: string, vinculoId: string) => `/api/clinicas/${clinicaId}/pacientes/${vinculoId}`;
export const caminhoDoProfissional = (clinicaId: string, vinculoId: string) => `/api/clinicas/${clinicaId}/profissionais/${vinculoId}`;
export const caminhoDasEstatisticas = (clinicaId: string) => `/api/clinicas/${clinicaId}/estatisticas`;
export const caminhoDoExercicio = (clinicaId: string, exercicioId: string) => `/api/clinicas/${clinicaId}/exercicios/${exercicioId}`;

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

/** Os pacientes ativos da clínica, para escolher a quem propor um acompanhamento. */
export const caminhoDosPacientesParaAcompanhar = (clinicaId: string) => `/api/clinicas/${clinicaId}/pacientes-para-acompanhar`;

/** `preco` em reais, opcional (PAG-01): só com a conta de recebimento conectada (PAG-A02). */
export function proporAcompanhamento(clinicaId: string, proposta: { pacienteVinculoId: string; titulo: string; preco?: number | null }) {
  return api<{ id: string }>(`/api/clinicas/${clinicaId}/acompanhamentos`, { method: 'POST', body: proposta });
}

export function convidar(clinicaId: string, convite: { email: string; papel: 'PACIENTE' | 'PROFISSIONAL' }) {
  return api<{ email: string; expiraEm: string }>(`/api/clinicas/${clinicaId}/convites`, { method: 'POST', body: convite });
}

export function criarClinica(nova: NovaClinica) {
  return api<MinhaClinica>('/api/clinicas', { method: 'POST', body: nova });
}

export function pedirVinculo(clinicaId: string) {
  return api<{ id: string }>('/api/vinculos/solicitacoes', { method: 'POST', body: { clinicaId } });
}

/** Desativar ou reativar o vínculo de um paciente ou profissional com a clínica (plano 03, tarefa 7). */
export function alterarVinculo(caminhoDoVinculo: string, ativar: boolean) {
  return api<void>(`${caminhoDoVinculo}/${ativar ? 'reativar' : 'desativar'}`, { method: 'POST' });
}

export function alterarPermissoes(clinicaId: string, vinculoId: string, permissoes: Permissao[]) {
  return api<DetalheDoProfissional>(`${caminhoDoProfissional(clinicaId, vinculoId)}/permissoes`, { method: 'PUT', body: { permissoes } });
}

export function editarExercicio(clinicaId: string, exercicioId: string, edicao: EdicaoDeExercicio) {
  return api<DetalheDoExercicio>(caminhoDoExercicio(clinicaId, exercicioId), { method: 'PUT', body: edicao });
}

export function criarExercicio(clinicaId: string, novo: EdicaoDeExercicio) {
  return api<DetalheDoExercicio>(`/api/clinicas/${clinicaId}/exercicios`, { method: 'POST', body: novo });
}

/** Já prescrito alguma vez, o exercício é arquivado em vez de apagado (EXE-Q3); a resposta diz qual dos dois. */
export function excluirExercicio(clinicaId: string, exercicioId: string) {
  return api<{ arquivado: boolean }>(caminhoDoExercicio(clinicaId, exercicioId), { method: 'DELETE' });
}

export function editarClinica(clinicaId: string, edicao: EdicaoDaClinica) {
  return api<DadosDaClinica>(`/api/clinicas/${clinicaId}`, { method: 'PUT', body: edicao });
}

export type { ClinicaPublica };

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Tente de novo em instantes.';
}
