import { api } from '../../lib/api';
import type {
  Clinica, ClinicaRequest, Convite, ConvitePublico, ConviteRequest, EscritaExercicio, Exercicio,
  ExercicioRequest, MinhaClinica, Permissoes, ProfissionalMembro, Solicitacao, Tratamento, TratamentoRequest,
} from './types';

/**
 * Endpoints da área clínica. As LEITURAS de lista passam pelo `useConsulta` com o
 * caminho montado na tela; aqui ficam as escritas e as leituras pontuais.
 *
 * Nenhuma chamada decide permissão: a tela esconde o que a pessoa não pode fazer, e
 * quem recusa de verdade é o servidor, a cada requisição.
 */
const base = (clinicaId: string) => `/api/clinicas/${clinicaId}`;

export const minhasClinicas = () => api<MinhaClinica[]>('/api/clinicas');
export const criarClinica = (dados: ClinicaRequest) => api<MinhaClinica>('/api/clinicas', { method: 'POST', body: dados });
export const atualizarClinica = (id: string, dados: ClinicaRequest) => api<Clinica>(base(id), { method: 'PUT', body: dados });
export const excluirClinica = (id: string) => api<void>(base(id), { method: 'DELETE' });
export const sairDaClinica = (id: string) => api<void>(`${base(id)}/sair`, { method: 'POST' });

export const solicitarVinculo = (tag: string, mensagem: string | null) =>
  api<Solicitacao>('/api/vinculos/solicitacoes', { method: 'POST', body: { tag, mensagem } });
export const cancelarSolicitacao = (id: string) => api<void>(`/api/vinculos/solicitacoes/${id}`, { method: 'DELETE' });
export const responderSolicitacao = (clinicaId: string, id: string, aprovar: boolean, resposta: string | null) =>
  api<Solicitacao>(`${base(clinicaId)}/solicitacoes/${id}/${aprovar ? 'aprovar' : 'recusar'}`, { method: 'POST', body: { resposta } });

export const criarConvite = (clinicaId: string, dados: ConviteRequest) =>
  api<Convite>(`${base(clinicaId)}/convites`, { method: 'POST', body: dados });
export const revogarConvite = (clinicaId: string, id: string) =>
  api<Convite>(`${base(clinicaId)}/convites/${id}/revogar`, { method: 'POST' });
export const consultarConvite = (codigo: string) => api<ConvitePublico>(`/api/convites/${encodeURIComponent(codigo)}`);
export const aceitarConvite = (codigo: string) =>
  api<MinhaClinica>(`/api/convites/${encodeURIComponent(codigo)}/aceitar`, { method: 'POST' });

export const removerPaciente = (clinicaId: string, vinculoId: string) =>
  api<void>(`${base(clinicaId)}/pacientes/${vinculoId}`, { method: 'DELETE' });
export const atualizarPermissoes = (clinicaId: string, vinculoId: string, permissoes: Permissoes) =>
  api<ProfissionalMembro>(`${base(clinicaId)}/profissionais/${vinculoId}/permissoes`, { method: 'PUT', body: permissoes });
export const removerProfissional = (clinicaId: string, vinculoId: string) =>
  api<void>(`${base(clinicaId)}/profissionais/${vinculoId}`, { method: 'DELETE' });

export const buscarExercicio = (clinicaId: string, id: string) => api<Exercicio>(`${base(clinicaId)}/exercicios/${id}`);
export const salvarExercicio = (clinicaId: string, id: string | undefined, dados: ExercicioRequest) =>
  api<EscritaExercicio>(`${base(clinicaId)}/exercicios${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: dados });
export const reutilizarExercicio = (clinicaId: string, id: string) =>
  api<Exercicio>(`${base(clinicaId)}/exercicios/${id}/reutilizar`, { method: 'POST' });
export const excluirExercicio = (clinicaId: string, id: string) =>
  api<void>(`${base(clinicaId)}/exercicios/${id}`, { method: 'DELETE' });

export const buscarTratamento = (clinicaId: string, id: string) => api<Tratamento>(`${base(clinicaId)}/tratamentos/${id}`);
export const salvarTratamento = (clinicaId: string, id: string | undefined, dados: TratamentoRequest) =>
  api<Tratamento>(`${base(clinicaId)}/tratamentos${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: dados });
export const finalizarTratamento = (clinicaId: string, id: string) =>
  api<Tratamento>(`${base(clinicaId)}/tratamentos/${id}/finalizar`, { method: 'POST' });
export const excluirTratamento = (clinicaId: string, id: string) =>
  api<void>(`${base(clinicaId)}/tratamentos/${id}`, { method: 'DELETE' });
