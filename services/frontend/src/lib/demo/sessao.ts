/**
 * Perfil de teste, só em desenvolvimento (18/10/2026).
 *
 * `?mock=<nome>` em qualquer URL entra como aquele perfil sem login, para ver as
 * telas de cada papel e estado da conta sem depender de uma conta de verdade de
 * cada tipo. `?mock=sair` volta ao normal. A escolha fica no `sessionStorage`,
 * então vale para a aba até ela fechar e sobrevive aos redirecionamentos do
 * `ProtectedRoute`, que descartam a query.
 *
 * Os nomes e os perfis moram em `features/auth/components/AuthDeTeste`.
 *
 * Fora do `vite dev` a função devolve `null` sem ler nada, e quem a chama
 * protege a chamada com `import.meta.env.DEV`: no build de produção o ramo é
 * constante falsa e sai do pacote.
 */
const CHAVE = 'clinplay:perfil-de-teste';
const SAIR = 'sair';

export function perfilDeTesteAtivo(): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  try {
    const pedido = new URLSearchParams(window.location.search).get('mock');
    if (pedido === SAIR) sessionStorage.removeItem(CHAVE);
    else if (pedido) sessionStorage.setItem(CHAVE, pedido);
    return sessionStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}
