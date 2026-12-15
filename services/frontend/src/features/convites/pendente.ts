import { CHAVE_DO_CONVITE } from './api';

/*
 * O código do convite que a pessoa abriu antes de ter sessão (CLI-A03). Ele espera aqui
 * enquanto ela cria a conta, confirma o e-mail ou entra; o porteiro das rotas privadas a
 * devolve à página do convite, que aceita sozinha. `localStorage` porque a volta de um
 * provedor social recarrega a página. Sem armazenamento (aba anônima, bloqueio), o
 * convite só não é lembrado: a pessoa abre o link de novo.
 */

export function guardarConvite(codigo: string) {
  try {
    localStorage.setItem(CHAVE_DO_CONVITE, codigo);
  } catch {
    /* sem armazenamento: segue sem lembrar */
  }
}

export function conviteGuardado(): string | null {
  try {
    return localStorage.getItem(CHAVE_DO_CONVITE);
  } catch {
    return null;
  }
}

export function esquecerConvite() {
  try {
    localStorage.removeItem(CHAVE_DO_CONVITE);
  } catch {
    /* nada a esquecer */
  }
}
