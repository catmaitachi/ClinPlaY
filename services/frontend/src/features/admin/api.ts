import { api } from '../../lib/api';
import type { ConselhoAdmin, ConselhoRequest } from './types';

/**
 * Endpoints de administração. Todos sob `/api/admin`, e é o PREFIXO que o Spring
 * usa para exigir `ROLE_ADMINISTRADOR` num casador só — ver o `SecurityConfig`.
 *
 * A listagem daqui não é a mesma de `features/auth/api#listarConselhos`, e as duas
 * precisam continuar separadas: aquela é pública, alimenta o formulário de
 * cadastro antes de existir sessão, e não pode carregar a contagem de
 * fisioterapeutas, que é dado interno.
 */
export function listarConselhosAdmin() {
  return api<ConselhoAdmin[]>('/api/admin/conselhos');
}

export function criarConselho(dados: ConselhoRequest) {
  return api<ConselhoAdmin>('/api/admin/conselhos', { method: 'POST', body: dados });
}

export function atualizarConselho(id: string, dados: ConselhoRequest) {
  return api<ConselhoAdmin>(`/api/admin/conselhos/${id}`, { method: 'PUT', body: dados });
}

export function excluirConselho(id: string) {
  return api<void>(`/api/admin/conselhos/${id}`, { method: 'DELETE' });
}
