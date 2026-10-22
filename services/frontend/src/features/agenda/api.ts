import { api } from '../../lib/api';
import type {
  Consulta,
  HorariosDoProfissional,
  MinhaConsulta,
  Faixa,
  PedidoDeConsulta,
  Remarcacao,
} from './types';

/* As rotas da agenda (`spec/modulos/agenda.md`): as mesmas no backend
   (`AgendaController`) e na demo. */

export type EscopoDaAgenda = 'minhas' | 'equipe';

export const caminhoDasConsultas = (clinicaId: string, de: string, ate: string, escopo: EscopoDaAgenda) =>
  `/api/clinicas/${clinicaId}/agenda/consultas?de=${de}&ate=${ate}&escopo=${escopo}`;
export const caminhoDosPacientesParaAgendar = (clinicaId: string) => `/api/clinicas/${clinicaId}/agenda/pacientes`;
export const caminhoDosProfissionaisParaAgendar = (clinicaId: string) => `/api/clinicas/${clinicaId}/agenda/profissionais`;
export const caminhoDosHorarios = (clinicaId: string, profissionalVinculoId?: string) =>
  `/api/clinicas/${clinicaId}/agenda/horarios${profissionalVinculoId ? `?profissional=${profissionalVinculoId}` : ''}`;
export const CAMINHO_MINHAS_CONSULTAS = '/api/me/consultas';

export function marcarConsulta(clinicaId: string, pedido: PedidoDeConsulta) {
  return api<Consulta>(`/api/clinicas/${clinicaId}/agenda/consultas`, { method: 'POST', body: pedido });
}

export function remarcarConsulta(consultaId: string, pedido: Remarcacao) {
  return api<Consulta>(`/api/consultas/${consultaId}`, { method: 'PUT', body: pedido });
}

export function cancelarConsulta(consultaId: string) {
  return api<Consulta>(`/api/consultas/${consultaId}/cancelar`, { method: 'POST' });
}

export function salvarHorarios(clinicaId: string, profissionalVinculoId: string, faixas: Faixa[]) {
  return api<HorariosDoProfissional>(`/api/clinicas/${clinicaId}/agenda/horarios`, {
    method: 'PUT',
    body: { profissionalVinculoId, faixas: faixas.map(({ diaSemana, inicio, fim, duracaoMin }) => ({ diaSemana, inicio, fim, duracaoMin })) },
  });
}

export function confirmarPresenca(consultaId: string) {
  return api<MinhaConsulta>(`/api/me/consultas/${consultaId}/confirmar`, { method: 'POST' });
}

export function cancelarMinhaConsulta(consultaId: string) {
  return api<MinhaConsulta>(`/api/me/consultas/${consultaId}/cancelar`, { method: 'POST' });
}
