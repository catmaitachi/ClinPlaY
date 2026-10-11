import { CHAVE_CONVITE_PENDENTE } from './constants';

/**
 * O convite que esperava o login.
 *
 * Quem abre um link de convite sem sessão passa pelo login, pelo cadastro e às vezes
 * pela confirmação de e-mail, e todos esses caminhos terminam no `/dashboard`, não de
 * volta no link. O código fica guardado na ABA (`sessionStorage`) e o dashboard o
 * retoma. Na aba, e não no `localStorage`: um convite aberto num computador
 * compartilhado não deve seguir a próxima pessoa que entrar nele.
 */
export function lembrarConvite(codigo: string) {
  try { sessionStorage.setItem(CHAVE_CONVITE_PENDENTE, codigo); } catch { /* aba sem storage: o link continua funcionando */ }
}

export function conviteLembrado() {
  try { return sessionStorage.getItem(CHAVE_CONVITE_PENDENTE); } catch { return null; }
}

export function esquecerConvite() {
  try { sessionStorage.removeItem(CHAVE_CONVITE_PENDENTE); } catch { /* idem */ }
}
