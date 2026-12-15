import { useEffect } from 'react';

/**
 * Leva a página até a âncora do endereço quando ela CHEGA com hash.
 *
 * Isto não é redundante com o comportamento do navegador. Ele só rola sozinho
 * quando o alvo já existe no documento, e aqui ele nunca existe a tempo:
 *
 * - Carga direta em `/#entrar`: o HTML servido está vazio, o React ainda não
 *   montou nada, e quando a seção aparece o momento de rolar já passou.
 * - Vinda de outra rota (`ProtectedRoute` mandando para `/#entrar`, o
 *   `/auth/callback` recusado, o redirecionamento de `/login`): a navegação é do
 *   React Router, feita por `history.pushState`, e `pushState` não rola nada nem
 *   dispara `hashchange`.
 *
 * Sem isto, quem é mandado para o login chega no TOPO da landing, com o cartão
 * aberto na aba certa a duas dobras de distância, sem nada indicando que houve
 * um destino.
 *
 * `behavior: 'instant'`, e não o suave da folha global: chegar a um endereço é
 * estar lá, não ser levado numa viagem de duas dobras. De quebra, `instant`
 * dispensa a discussão de movimento reduzido, porque não há movimento.
 *
 * Roda uma vez por montagem. Trocas de aba dentro da própria página são âncoras
 * nativas, e essas o navegador resolve sozinho.
 */
export function useAncoraDeChegada() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;

    /* Direto no efeito, sem `requestAnimationFrame`. O quadro de espera parecia
       prudente (deixar a altura assentar antes de medir), mas rAF não roda em aba
       de segundo plano: quem abre o link numa aba nova, que é o caso comum de um
       link de e-mail, chegaria no topo. O efeito já roda depois da pintura, então
       o layout aqui está resolvido, e a folga de `scroll-padding-top` absorve o
       que a webfonte ainda possa mexer. */
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, []);
}
