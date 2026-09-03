import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Assina a preferência de movimento reduzido do sistema.
 *
 * Existe porque o CSS sozinho não resolve tudo: animação em canvas/JS não é
 * alcançada por media query, e o certo nesses casos não é acelerar a animação —
 * é não gastar GPU com ela.
 *
 * O valor inicial é lido de forma síncrona (não em efeito) para o primeiro
 * quadro já sair correto, sem o "pisca" de quem começa animando e para depois.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduzir, setReduzir] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(QUERY).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const aoMudar = () => setReduzir(mq.matches);

    aoMudar();
    mq.addEventListener('change', aoMudar);
    return () => mq.removeEventListener('change', aoMudar);
  }, []);

  return reduzir;
}
