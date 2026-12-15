import { useEffect } from 'react';

/**
 * O orquestrador ÚNICO das animações da landing (17/10/2026).
 *
 * Um observador para a página inteira, em vez de um por componente: cada
 * `[data-cena]` ganha `data-revelar` (está na tela agora, liga e desliga) e
 * `data-entrou` (já esteve, fica para sempre). O CSS faz o resto:
 *
 * - `data-entrou` dispara a entrada coreografada dos filhos `[data-entra]`, com
 *   a duração, a curva e o passo de escalonamento dos tokens `--cp-cena-*`
 *   (`global.css`). A mesma linguagem em todas as seções; muda só o gesto.
 * - `data-revelar` é o portão de desempenho: animação interna (mocks) fica
 *   parada no primeiro quadro fora da tela.
 *
 * A classe `cenas` no `html` é o que autoriza o CSS a esconder o estado inicial:
 * sem JS, ou antes dele rodar, nada fica invisível.
 */
export function useCenas() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const raiz = document.documentElement;
    const cenas = document.querySelectorAll<HTMLElement>('[data-cena]');

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const { target, isIntersecting } of entradas) {
          const cena = target as HTMLElement;
          cena.dataset.revelar = String(isIntersecting);
          if (isIntersecting) cena.dataset.entrou = '';
        }
      },
      { threshold: 0.15 },
    );

    cenas.forEach((cena) => observador.observe(cena));
    raiz.classList.add('cenas');
    return () => {
      observador.disconnect();
      raiz.classList.remove('cenas');
    };
  }, []);
}
