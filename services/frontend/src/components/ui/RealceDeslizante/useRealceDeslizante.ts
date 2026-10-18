import { useCallback, useRef } from 'react';
import styles from './RealceDeslizante.module.css';

const PONTEIRO_FINO = '(hover: hover) and (pointer: fine)';

/**
 * O realce de hover que DESLIZA de um item ao outro da lista, em vez de apagar
 * num e acender no outro. É um só fundo para a lista inteira, o `::before` do
 * contêiner, que este hook posiciona sob o item apontado (`seletor`) por
 * variáveis de CSS. Só com ponteiro fino: no toque não existe hover.
 *
 * O item não pinta fundo próprio no hover; quem pinta é o realce. Ao chegar de
 * fora da lista o realce aparece já no lugar (sem deslizar do item anterior).
 *
 * Uso: `const realce = useRealceDeslizante('.' + styles.item)` e, no contêiner,
 * `ref={realce.ref} className={realce.classe}`.
 */
export function useRealceDeslizante<T extends HTMLElement = HTMLElement>(seletor: string) {
  const limpar = useRef<(() => void) | null>(null);

  const ref = useCallback(
    (lista: T | null) => {
      limpar.current?.();
      limpar.current = null;
      if (!lista) return;

      let atual: Element | null = null;
      const mover = (evento: PointerEvent) => {
        if (!window.matchMedia(PONTEIRO_FINO).matches) return;
        const item = (evento.target as Element).closest(seletor);
        if (!item || !lista.contains(item) || item === atual) return;
        const caixa = lista.getBoundingClientRect();
        const r = item.getBoundingClientRect();
        lista.style.setProperty('--realce-x', `${r.left - caixa.left + lista.scrollLeft}px`);
        lista.style.setProperty('--realce-y', `${r.top - caixa.top + lista.scrollTop}px`);
        lista.style.setProperty('--realce-l', `${r.width}px`);
        lista.style.setProperty('--realce-a', `${r.height}px`);
        // Vindo de fora, ele nasce no lugar; de item em item, desliza.
        lista.dataset.realce = atual ? 'ativo' : 'chegando';
        if (!atual) requestAnimationFrame(() => lista.dataset.realce === 'chegando' && (lista.dataset.realce = 'ativo'));
        atual = item;
      };
      const sair = () => {
        atual = null;
        delete lista.dataset.realce;
      };

      lista.addEventListener('pointerover', mover);
      lista.addEventListener('pointerleave', sair);
      limpar.current = () => {
        lista.removeEventListener('pointerover', mover);
        lista.removeEventListener('pointerleave', sair);
      };
    },
    [seletor],
  );

  return { ref, classe: styles.lista };
}
