import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../../../hooks/usePrefersReducedMotion';

type VideoTelaProps = {
  src: string;
  poster?: string;
  /** O que o vídeo mostra, para o leitor de tela. */
  descricao: string;
  className?: string;
};

/**
 * O vídeo dentro da tela do aparelho: mudo, em laço, sem controles.
 *
 * Segue o contrato de animação da landing, como os efeitos em canvas: só roda
 * enquanto aparece na tela e com a aba em primeiro plano, e sob
 * `prefers-reduced-motion` (do sistema ou da preferência da conta) não toca
 * sozinho: fica no `poster` e mostra os controles, para quem quiser assistir.
 * Quem chama `play()` é o observador, não o atributo `autoPlay`, que tocaria
 * fora da tela e por cima do pedido de menos movimento.
 */
export function VideoTela({ src, poster, descricao, className }: VideoTelaProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduzir = usePrefersReducedMotion();

  useEffect(() => {
    const video = ref.current;
    if (!video || reduzir || document.documentElement.dataset.reduzirMovimento === 'true') return;

    let visivel = false;
    const atualizar = () => {
      // Recusa de autoplay do navegador não é erro: o poster continua na tela.
      if (visivel && !document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    const observador = new IntersectionObserver(
      ([entrada]) => {
        visivel = entrada.isIntersecting;
        atualizar();
      },
      { threshold: 0.25 },
    );

    observador.observe(video);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      observador.disconnect();
      document.removeEventListener('visibilitychange', atualizar);
      video.pause();
    };
  }, [reduzir]);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster}
      aria-label={descricao}
      muted
      loop
      playsInline
      preload="metadata"
      controls={reduzir}
    />
  );
}
