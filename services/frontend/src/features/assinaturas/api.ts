import { api } from '../../lib/api';
import type { Cotacao, ResultadoDaTroca } from './types';

/** O plano da clínica (entrega 2): tudo sob a clínica, e só o responsável alcança. */
export const caminhos = {
  assinatura: (clinicaId: string) => `/api/clinicas/${clinicaId}/assinatura`,
  catalogo: '/api/planos',
};

type Pedido = { planoId: string; cupom?: string };

export function cotar(clinicaId: string, pedido: Pedido) {
  return api<Cotacao>(`${caminhos.assinatura(clinicaId)}/cotacao`, { method: 'POST', body: pedido });
}
export function trocarDePlano(clinicaId: string, pedido: Pedido) {
  return api<ResultadoDaTroca>(caminhos.assinatura(clinicaId), { method: 'PUT', body: pedido });
}
export function cancelarPlano(clinicaId: string) {
  return api<void>(caminhos.assinatura(clinicaId), { method: 'DELETE' });
}
/** A volta do Mercado Pago e o "Já paguei": só pedem a conferência; quem decide é a consulta. */
export function conferirAssinatura(clinicaId: string) {
  return api<void>(`${caminhos.assinatura(clinicaId)}/conferencia`, { method: 'POST' });
}
