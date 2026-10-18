import { api, ApiError } from '../../lib/api';

/* Os endpoints da área clínica do profissional (plano 03) e o modo seguro (plano
   02, tarefa 6). O painel junta numa resposta o que o cargo libera; na demo, a
   API de demonstração responde a estes mesmos caminhos. */

export const CAMINHO_MINHAS_CLINICAS = '/api/me/clinicas';
export const caminhoDoPainel = (clinicaId: string) => `/api/clinicas/${clinicaId}/painel`;

export function definirModoSeguro(ligado: boolean) {
  return api<{ ligado: boolean }>('/api/me/modo-seguro', { method: 'PUT', body: { ligado } });
}

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Tente de novo em instantes.';
}
