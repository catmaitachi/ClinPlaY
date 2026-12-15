import { api } from '../../lib/api';
import type { ContaDeRecebimento, MeuPagamento, PagamentoDaClinica } from './types';

/**
 * As rotas de pagamento (`docs/claude/pagamentos.md`, "As rotas"). As LEITURAS passam pelo
 * `useConsulta` com o caminho daqui; as escritas são as funções.
 *
 * Nenhuma chamada decide permissão nem resultado: quem recusa é o servidor, e "pago" só
 * vale quando o Mercado Pago confirma, nunca porque o navegador voltou dizendo que pagou.
 */
export const caminhos = {
  conta: (clinicaId: string) => `/api/clinicas/${clinicaId}/conta-de-recebimento`,
  daClinica: (clinicaId: string, pagina: number) => `/api/clinicas/${clinicaId}/pagamentos?pagina=${pagina}&porPagina=20`,
  /** O mesmo endereço para os dois lados: o paciente recebe o `MeuPagamento`, a equipe o `PagamentoDaClinica`. */
  doAcompanhamento: (acompanhamentoId: string) => `/api/acompanhamentos/${acompanhamentoId}/pagamento`,
};

/* ---- A conta do Mercado Pago (só o responsável) ---- */

export const iniciarConexao = (clinicaId: string) =>
  api<{ url: string }>(`${caminhos.conta(clinicaId)}/autorizacao`, { method: 'POST' });

/** A clínica vem do estado assinado, e não da URL: a volta do Mercado Pago é um endereço só. */
export const concluirConexao = (codigo: string, estado: string) =>
  api<{ clinicaId: string; conta: ContaDeRecebimento }>('/api/pagamentos/mercadopago/conexao', {
    method: 'POST',
    body: { codigo, estado },
  });

export const desconectarConta = (clinicaId: string) => api<ContaDeRecebimento>(caminhos.conta(clinicaId), { method: 'DELETE' });

/* ---- A clínica sobre a cobrança de um acompanhamento ---- */

export const marcarRecebidoPorFora = (acompanhamentoId: string) =>
  api<PagamentoDaClinica>(`${caminhos.doAcompanhamento(acompanhamentoId)}/recebido-por-fora`, { method: 'POST' });

export const reembolsar = (acompanhamentoId: string) =>
  api<PagamentoDaClinica>(`${caminhos.doAcompanhamento(acompanhamentoId)}/reembolso`, { method: 'POST' });

/** Devolve ao paciente o que ele pagou A MAIS. O acompanhamento não muda. */
export const devolverExcedentes = (acompanhamentoId: string) =>
  api<PagamentoDaClinica>(`${caminhos.doAcompanhamento(acompanhamentoId)}/excedentes/devolucao`, { method: 'POST' });

/* ---- O paciente ---- */

/** "Pagar" (PAG-A11): a cobrança nasce aqui, ou volta a que está aberta. */
export const pagar = (acompanhamentoId: string) => api<MeuPagamento>(caminhos.doAcompanhamento(acompanhamentoId), { method: 'POST' });

/** Confere no Mercado Pago, e não na URL de volta, se o pagamento aconteceu. */
export const conciliarPagamento = (pagamentoId: string) =>
  api<MeuPagamento>(`/api/pagamentos/${pagamentoId}/conciliacao`, { method: 'POST' });
