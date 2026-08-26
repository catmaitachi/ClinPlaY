/**
 * Avatar escolhido no cadastro, à espera de sessão.
 *
 * <p>O upload para o Storage exige um usuário autenticado, e com a confirmação de
 * e-mail obrigatória não existe sessão no momento do cadastro. Guardamos o `File` em
 * memória e enviamos assim que o perfil é criado.
 *
 * <p>Em memória de propósito: um `File` não é serializável para `sessionStorage`. Se a
 * aba for recarregada antes da confirmação, a escolha se perde — o usuário troca a foto
 * depois pelo perfil, sem prejuízo do cadastro.
 */
let pendente: File | null = null;

export function guardarAvatarPendente(arquivo: File | null) {
  pendente = arquivo;
}

export function lerAvatarPendente(): File | null {
  return pendente;
}

export function limparAvatarPendente() {
  pendente = null;
}
