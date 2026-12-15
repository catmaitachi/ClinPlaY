import { api } from '../../lib/api';
import type { Lembretes, PedidoDeLembretes } from './types';

/** As preferências de lembrete do paciente (RF06; NOT-03). O profissional recebe 403 (NOT-Q4). */
export const CAMINHO_LEMBRETES = '/api/me/notificacoes';

export function salvarLembretes(pedido: PedidoDeLembretes) {
  return api<Lembretes>(CAMINHO_LEMBRETES, { method: 'PUT', body: pedido });
}
