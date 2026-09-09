import { api } from '../../lib/api';
import { invalidarConselhos } from '../auth/api';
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

/**
 * As três escritas invalidam o cache da listagem PÚBLICA.
 *
 * Sem isto, o administrador criava um conselho, via a linha nova na tabela dele — a
 * lista do admin é relida a cada escrita — e o formulário de cadastro continuava
 * oferecendo a lista antiga pelo prazo do cache. A invalidação vem DEPOIS de a
 * requisição resolver, e não antes: invalidar uma escrita que vai falhar joga fora
 * um cache válido de graça.
 */
async function escrever<T>(requisicao: Promise<T>) {
  const resultado = await requisicao;
  invalidarConselhos();
  return resultado;
}

export function criarConselho(dados: ConselhoRequest) {
  return escrever(api<ConselhoAdmin>('/api/admin/conselhos', { method: 'POST', body: dados }));
}

export function atualizarConselho(id: string, dados: ConselhoRequest) {
  return escrever(
    api<ConselhoAdmin>(`/api/admin/conselhos/${id}`, { method: 'PUT', body: dados }),
  );
}

export function excluirConselho(id: string) {
  return escrever(api<void>(`/api/admin/conselhos/${id}`, { method: 'DELETE' }));
}
