/**
 * E-mail aguardando confirmação.
 *
 * <p>Com a confirmação obrigatória, o `signUp` não devolve sessão — então a tela de
 * verificação não tem de onde tirar o e-mail para verificar o código ou reenviá-lo.
 * Guardamos aqui, no `sessionStorage`, para sobreviver a um reload sem vazar para
 * outras abas ou persistir depois que o navegador fecha.
 */
const CHAVE = 'clinplay:email-pendente';

export function guardarEmailPendente(email: string) {
  try {
    sessionStorage.setItem(CHAVE, email);
  } catch {
    /* modo privado ou storage bloqueado: a tela ainda funciona com o e-mail da sessão */
  }
}

export function lerEmailPendente(): string {
  try {
    return sessionStorage.getItem(CHAVE) ?? '';
  } catch {
    return '';
  }
}

export function limparEmailPendente() {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    /* nada a fazer */
  }
}
