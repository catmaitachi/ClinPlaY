import { useEffect, useRef, useState } from 'react';

type Opcoes = {
  /** Quanto do elemento precisa aparecer para disparar (0–1). */
  limiar?: number;
  /** Margem extra em volta da viewport — antecipa a revelação. */
  margem?: string;
};

/**
 * Revela um bloco quando ele entra na viewport, uma única vez.
 *
 * `IntersectionObserver` em vez de escutar `scroll`: o callback do scroll roda
 * na thread principal a cada quadro e é a causa clássica de rolagem travada em
 * landing page. Aqui o navegador avisa, e o observer é desligado no primeiro
 * disparo — o elemento não volta a se esconder ao subir a página, o que seria
 * irritante e não acrescenta nada.
 *
 * Uso:
 *   const { ref, visivel } = useRevelarAoEntrar();
 *   <section ref={ref} data-revelar={visivel} />
 */
export function useRevelarAoEntrar<T extends HTMLElement = HTMLElement>({
  limiar = 0.15,
  margem = '0px 0px -10% 0px',
}: Opcoes = {}) {
  const ref = useRef<T>(null);
  /* Sem suporte a IntersectionObserver o conteúdo já NASCE visível: a animação é
     enfeite, e o conteúdo não pode depender dela para existir. A decisão é do
     inicializador, e não de um efeito, porque revelar depois da montagem custa
     um render inteiro só para desfazer um estado que nunca deveria ter sido
     `false` nesse navegador. */
  const [visivel, setVisivel] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const alvo = ref.current;
    if (!alvo || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        setVisivel(true);
        observer.disconnect();
      },
      { threshold: limiar, rootMargin: margem },
    );

    observer.observe(alvo);
    return () => observer.disconnect();
  }, [limiar, margem]);

  return { ref, visivel };
}
