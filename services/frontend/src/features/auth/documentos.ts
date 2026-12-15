import { api } from '../../lib/api';
import type { Perfil } from './types';

/**
 * Os documentos legais em vigor e o aceite deles (#78, #79).
 *
 * Fica em `features/auth` porque o aceite é parte do funil de conta: é a tela de
 * `/aceitar-termos` e o `ProtectedRoute` que o consomem. A página PÚBLICA do termo
 * (`features/institucional`) não importa daqui — ela busca com `fetch` puro para não
 * arrastar o SDK do Supabase para fora do `AuthShell`.
 */

/** Onde o servidor lista as versões em vigor (`DocumentoVigente[]`, em `types.ts`). É aberto. */
export const CAMINHO_DOS_VIGENTES = '/api/documentos/vigentes';

/**
 * Aceita tudo o que está pendente para a conta. Sem corpo: o servidor registra as
 * versões em vigor, com o IP e o navegador da requisição (RN14). Devolve o perfil
 * já sem a pendência.
 */
export function aceitarDocumentos() {
  return api<Perfil>('/api/documentos/aceites', { method: 'POST' });
}
