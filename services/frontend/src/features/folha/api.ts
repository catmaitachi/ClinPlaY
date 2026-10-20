import { api, apiArquivo } from '../../lib/api';
import type {
  Contracheque, ContratoRequest, Folha, Funcionario, LancamentoRequest, NaturezaLancamento, Rescisao, RescisaoRequest,
} from './types';

/**
 * Escritas da gestão da clínica. As leituras de lista passam pelo `useConsulta` com o
 * caminho montado na tela, como no resto da área clínica.
 *
 * Nenhuma chamada decide permissão: a tela esconde o que a pessoa não pode fazer, e quem
 * recusa de verdade é o servidor (permissão Folha, conferida a cada requisição).
 */
const base = (clinicaId: string) => `/api/clinicas/${clinicaId}`;

/** O caminho de cada natureza. Cada uma tem o seu endpoint, e a natureza nunca viaja no corpo. */
const CAMINHO: Record<NaturezaLancamento, string> = { DESCONTO: 'descontos', PROVENTO: 'proventos' };

export const caminhoContratos = (clinicaId: string) => `${base(clinicaId)}/contratos`;
export const caminhoFolhas = (clinicaId: string) => `${base(clinicaId)}/folhas`;
export const caminhoRescisoes = (clinicaId: string) => `${base(clinicaId)}/rescisoes`;

export const salvarContrato = (clinicaId: string, vinculoId: string, dados: ContratoRequest) =>
  api<Funcionario>(`${caminhoContratos(clinicaId)}/${vinculoId}`, { method: 'PUT', body: dados });
export const excluirContrato = (clinicaId: string, vinculoId: string) =>
  api<void>(`${caminhoContratos(clinicaId)}/${vinculoId}`, { method: 'DELETE' });

/** Cria a folha da competência, ou completa a que já está aberta com quem foi contratado depois. */
export const abrirFolha = (clinicaId: string, competencia: string) =>
  api<Folha>(caminhoFolhas(clinicaId), { method: 'POST', body: { competencia } });

/** RF28: grava o salário de cada contracheque e trava a folha. Não há volta. */
export const fecharFolha = (clinicaId: string, folhaId: string) =>
  api<Folha>(`${caminhoFolhas(clinicaId)}/${folhaId}/fechamento`, { method: 'POST' });

/** RF29: o contracheque em PDF, desenhado pelo servidor. Folha aberta sai como prévia. */
export const baixarContracheque = (clinicaId: string, contrachequeId: string) =>
  apiArquivo(`${base(clinicaId)}/contracheques/${contrachequeId}/pdf`);

const lancamentos = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento) =>
  `${base(clinicaId)}/contracheques/${contrachequeId}/${CAMINHO[natureza]}`;

/** As três escritas devolvem o contracheque inteiro, já somado. */
export const criarLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, dados: LancamentoRequest) =>
  api<Contracheque>(lancamentos(clinicaId, contrachequeId, natureza), { method: 'POST', body: dados });
export const atualizarLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, id: string, dados: LancamentoRequest) =>
  api<Contracheque>(`${lancamentos(clinicaId, contrachequeId, natureza)}/${id}`, { method: 'PUT', body: dados });
export const excluirLancamento = (clinicaId: string, contrachequeId: string, natureza: NaturezaLancamento, id: string) =>
  api<Contracheque>(`${lancamentos(clinicaId, contrachequeId, natureza)}/${id}`, { method: 'DELETE' });

/** A conta da rescisão sem gravar nada: é o "Calcular" da tela, antes de registrar. */
export const simularRescisao = (clinicaId: string, vinculoId: string, dados: RescisaoRequest) =>
  api<Rescisao>(`${caminhoRescisoes(clinicaId)}/${vinculoId}/simulacao`, { method: 'POST', body: dados });
/** Registra ou recalcula. Registrar encerra o contrato e tira da folha aberta o mês do desligamento. */
export const salvarRescisao = (clinicaId: string, vinculoId: string, dados: RescisaoRequest) =>
  api<Rescisao>(`${caminhoRescisoes(clinicaId)}/${vinculoId}`, { method: 'PUT', body: dados });
export const excluirRescisao = (clinicaId: string, vinculoId: string) =>
  api<void>(`${caminhoRescisoes(clinicaId)}/${vinculoId}`, { method: 'DELETE' });
