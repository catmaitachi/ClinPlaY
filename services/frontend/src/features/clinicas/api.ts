import type { NovaPrescricao, SituacaoDoAcompanhamento } from '../acompanhamentos/types';
import type { ConviteDto } from '../convites/types';
import { api, ApiError } from '../../lib/api';
import type {
  ClinicaPublica,
  DadosDaClinica,
  DetalheDoExercicio,
  DetalheDoProfissional,
  EdicaoDaClinica,
  EdicaoDeExercicio,
  MinhaClinica,
  NovaClinica,
  PeriodoDoRanking,
  Permissao,
  PossePendente,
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
/** Os pacientes mais ativos (RF36): só do responsável. `pagina` aqui é a do servidor, contada de 0. */
export const caminhoDoRanking = (clinicaId: string, periodo: PeriodoDoRanking, pagina: number, porPagina: number) =>
  `/api/clinicas/${clinicaId}/ranking-de-pacientes?periodo=${periodo}&pagina=${pagina}&porPagina=${porPagina}`;
/** As estatísticas das clínicas em que a pessoa é responsável num plano com a marca (RF22). */
export const CAMINHO_DAS_ESTATISTICAS_CONSOLIDADAS = '/api/me/clinicas/estatisticas';
/** Para onde a entrada da visão leva: a clínica aberta, se ela entra na visão, ou a primeira que entra. */
export function caminhoDaVisaoConsolidada(clinicas: ReadonlyArray<{ id: string; naVisaoConsolidada: boolean }>, abertaId?: string): string | null {
  const naVisao = clinicas.filter((c) => c.naVisaoConsolidada);
  if (naVisao.length === 0) return null;
  const alvo = naVisao.find((c) => c.id === abertaId) ?? naVisao[0];
  return `/clinicas/${alvo.id}/clinica/todas`;
}
export const caminhoDoExercicio = (clinicaId: string, exercicioId: string) => `/api/clinicas/${clinicaId}/exercicios/${exercicioId}`;
/** A equipe ativa, para escolher quem conduz o acompanhamento; só com a permissão de acompanhamentos. */
export const caminhoDosProfissionaisParaAcompanhar = (clinicaId: string) => `/api/clinicas/${clinicaId}/profissionais-para-acompanhar`;

export function definirModoSeguro(ligado: boolean) {
  return api<{ ligado: boolean }>('/api/me/modo-seguro', { method: 'PUT', body: { ligado } });
}

export function responderSolicitacao(clinicaId: string, solicitacaoId: string, aprovar: boolean) {
  return api<void>(`/api/clinicas/${clinicaId}/solicitacoes/${solicitacaoId}/${aprovar ? 'aprovar' : 'recusar'}`, { method: 'POST' });
}

export function marcarFeedbacksComoVistos(ids: string[]) {
  return Promise.all(ids.map((id) => api<void>(`/api/feedbacks/${id}/visto`, { method: 'POST' })));
}

/**
 * Criar o acompanhamento numa vez só, com os exercícios (ACO-L1). O paciente é um da
 * clínica (`pacienteVinculoId`, com ou sem conta) ou alguém novo (`novoPaciente`). `preco`
 * em reais, opcional (PAG-01): só com a conta de recebimento conectada (PAG-A02).
 */
export function criarAcompanhamento(clinicaId: string, novo: NovoAcompanhamento) {
  return api<AcompanhamentoCriado>(`/api/clinicas/${clinicaId}/acompanhamentos`, { method: 'POST', body: novo });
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

/** As passagens de posse que esperam a minha resposta (CLI-A12). */
export const CAMINHO_POSSES_RECEBIDAS = '/api/me/posses';

/** O responsável propõe passar a posse; nada muda até o aceite de quem recebe (CLI-Q2, CLI-A12). */
export function proporPosse(clinicaId: string, paraVinculoId: string) {
  return api<PossePendente>(`/api/clinicas/${clinicaId}/posse`, { method: 'POST', body: { paraVinculoId } });
}

export function cancelarPosse(clinicaId: string) {
  return api<void>(`/api/clinicas/${clinicaId}/posse`, { method: 'DELETE' });
}

export function responderPosse(posseId: string, aceitar: boolean) {
  return api<void>(`/api/me/posses/${posseId}/${aceitar ? 'aceitar' : 'recusar'}`, { method: 'POST' });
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

export type NovoAcompanhamento = {
  /** Quem vai conduzir; sem ele, quem cria. Outro profissional pede a permissão de acompanhamentos (ACO-Q5). */
  profissionalVinculoId?: string;
  pacienteVinculoId?: string;
  novoPaciente?: { nome: string; telefone?: string; email?: string };
  titulo: string;
  preco?: number | null;
  prescricoes: NovaPrescricao[];
};

/** O que aconteceu ao criar: começou, espera o pagamento, ou espera o paciente entrar (com o convite). */
export type AcompanhamentoCriado = { id: string; situacao: SituacaoDoAcompanhamento; convite: ConviteDto | null };
