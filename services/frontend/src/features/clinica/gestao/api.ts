import { api } from '../../../lib/api';
import type { Contracheque, ContratoRequest, Folha, Funcionario, LancamentoRequest, NaturezaLancamento } from './types';

/**
 * Escritas da gestão da clínica. As leituras de lista passam pelo `useConsulta` com o
 * caminho montado na tela, como no resto da área clínica.
 *
 * Nenhuma chamada decide permissão: a tela esconde o que a pessoa não pode fazer, e quem
 * recusa de verdade é o servidor (`adminFolha`, conferida a cada requisição).
 */
const base = (clinicaId: string) => `/api/clinicas/${clinicaId}`;

/** O caminho de cada natureza. Cada uma tem o seu endpoint, e a natureza nunca viaja no corpo. */
const CAMINHO: Record<NaturezaLancamento, string> = { DESCONTO: 'descontos', PROVENTO: 'proventos' };

export const caminhoContratos = (clinicaId: string) => `${base(clinicaId)}/contratos`;
export const caminhoFolhas = (clinicaId: string) => `${base(clinicaId)}/folhas`;

export const salvarContrato = (clinicaId: string, vinculoId: string, dados: ContratoRequest) =>
  api<Funcionario>(`${caminhoContratos(clinicaId)}/${vinculoId}`, { method: 'PUT', body: dados });
export const excluirContrato = (clinicaId: string, vinculoId: string) =>
  api<void>(`${caminhoContratos(clinicaId)}/${vinculoId}`, { method: 'DELETE' });

/** Cria a folha da competência, ou completa a que já está aberta com quem foi contratado depois. */
export const abrirFolha = (clinicaId: string, competencia: string) =>
  api<Folha>(caminhoFolhas(clinicaId), { method: 'POST', body: { competencia } });

const lancamentos = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento) =>
  `${base(clinicaId)}/contracheques/${contrachequeId}/${CAMINHO[natureza]}`;

/** As três escritas devolvem o contracheque inteiro, já somado. */
export const criarLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, dados: LancamentoRequest) =>
  api<Contracheque>(lancamentos(clinicaId, contrachequeId, natureza), { method: 'POST', body: dados });
export const atualizarLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, id: string, dados: LancamentoRequest) =>
  api<Contracheque>(`${lancamentos(clinicaId, contrachequeId, natureza)}/${id}`, { method: 'PUT', body: dados });
export const excluirLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, id: string) =>
  api<Contracheque>(`${lancamentos(clinicaId, contrachequeId, natureza)}/${id}`, { method: 'DELETE' });
