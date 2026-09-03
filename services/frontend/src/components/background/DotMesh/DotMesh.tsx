import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import styles from './DotMesh.module.css';

type DotMeshProps = {
  className?: string;
  /** Cor dos pontos. Sobre o gradiente da marca, branco. */
  cor?: string;
  /** Distância entre pontos, em px de CSS. Manda no custo do quadro. */
  espacamento?: number;
  /** Opacidade de repouso; a onda a modula para cima e para baixo. */
  opacidadeBase?: number;
  /** Amplitude da ondulação, em px. */
  amplitude?: number;
  /** Multiplicador do tempo da cena. */
  velocidade?: number;
  /** Teto de quadros por segundo. */
  fps?: number;
};

/** Raio, em px de CSS, do halo que segue o ponteiro. */
const RAIO_PONTEIRO = 120;

/**
 * Malha de pontos que ondula e reage ao ponteiro, em canvas 2D.
 *
 * Ela vive atrás do gradiente da marca (chamada final da landing) e existe para
 * o bloco não ser um retângulo de cor parado: o movimento é lento e de baixa
 * opacidade de propósito, porque ali por cima há um título que precisa ser lido.
 *
 * ---- O contrato de canvas (o mesmo do `LavaLamp`, nenhum item é opcional) ----
 *
 * 1. Para o laço quando sai da viewport. Fundo animado que ninguém está vendo é
 *    CPU queimada e bateria de celular indo embora.
 * 2. Para quando a aba vai para segundo plano.
 * 3. Sob `prefers-reduced-motion`, desenha UM quadro e para. A preferência não
 *    pede animação mais lenta, pede ausência de animação, e media query nenhuma
 *    alcança um laço de JS.
 * 4. Limpa tudo no unmount: laço, observadores e listeners.
 * 5. Sem contexto 2D não há degradação a fazer: o bloco continua de pé com o
 *    gradiente, que é o fundo de verdade. O canvas é ornamento por cima dele.
 *
 * A versão anterior deste componente (removida em 02/09/2026) não cumpria os
 * três primeiros itens: o `requestAnimationFrame` rodava do mount ao unmount,
 * mesmo com o bloco fora da tela.
 */
export function DotMesh({
  className,
  cor = '#ffffff',
  espacamento = 26,
  opacidadeBase = 0.14,
  amplitude = 0.8,
  velocidade = 1,
  fps = 30,
}: DotMeshProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const reduzirMovimento = usePrefersReducedMotion();

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;

    const canvas = document.createElement('canvas');
    canvas.className = styles.canvas;
    area.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    /* Toda alocação da montagem é anotada aqui, e `limpar` é o único dono dela:
       um teardown só, que todas as saídas devolvem, é o que impede a próxima
       alocação de nascer órfã. */
    let observadorTamanho: ResizeObserver | null = null;
    let observadorTela: IntersectionObserver | null = null;
    let removerVisibilidade: (() => void) | null = null;
    let removerPonteiro: (() => void) | null = null;
    let quadro = 0;

    const limpar = () => {
      if (quadro !== 0) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
      observadorTela?.disconnect();
      observadorTamanho?.disconnect();
      removerVisibilidade?.();
      removerPonteiro?.();
      canvas.remove();
    };

    let largura = 0;
    let altura = 0;
    /* Tempo DA CENA, não do relógio: só avança enquanto o laço roda, então
       voltar para a aba depois de dez minutos continua de onde parou em vez de
       teletransportar a onda. */
    let tempoDaCena = 0;
    /* Posição do ponteiro em coordenadas da janela; longe o bastante para que
       nenhum ponto se acenda até haver um movimento de verdade. */
    let ponteiroX = -9999;
    let ponteiroY = -9999;

    const redimensionar = () => {
      /* DPR no teto de 2: os pontos são pequenos e a serrilha apareceria numa
         tela retina, mas acima disso o custo do preenchimento cresce sem que o
         olho ganhe nada. */
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const l = area.clientWidth;
      const a = area.clientHeight;
      if (l === largura && a === altura && canvas.width === Math.max(1, Math.round(l * dpr))) {
        return;
      }

      largura = l;
      altura = a;
      canvas.width = Math.max(1, Math.round(l * dpr));
      canvas.height = Math.max(1, Math.round(a * dpr));
      /* A transformação é reaplicada porque mexer em `width`/`height` reseta o
         estado do contexto. */
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const desenhar = (t: number) => {
      if (largura === 0 || altura === 0) return;

      /* O rect é medido no quadro, e não guardado do resize, porque o bloco
         desliza com a rolagem: sem remedir, o halo do ponteiro ficaria alguns
         centímetros longe do cursor depois de rolar a página. */
      const caixa = area.getBoundingClientRect();
      const mouseX = ponteiroX - caixa.left;
      const mouseY = ponteiroY - caixa.top;

      ctx.clearRect(0, 0, largura, altura);
      ctx.fillStyle = cor;

      const inicio = espacamento / 2;
      for (let y = inicio; y < altura + espacamento; y += espacamento) {
        for (let x = inicio; x < largura + espacamento; x += espacamento) {
          /* Duas senóides em ritmos e direções diferentes: uma só faria a malha
             inteira pulsar junto, que lê como piscar e não como onda. */
          const onda =
            Math.sin(t * 1.2 + x * 0.02 + y * 0.015) * 0.5 +
            Math.sin(t * 0.7 + y * 0.025 - x * 0.01) * 0.5;

          let raio = 1.1 + (onda + 1) * amplitude * 0.5;
          let opacidade = opacidadeBase * (0.55 + 0.45 * (onda + 1) * 0.5);

          const dx = x - mouseX;
          const dy = y - mouseY;
          const distancia2 = dx * dx + dy * dy;
          if (distancia2 < RAIO_PONTEIRO * RAIO_PONTEIRO) {
            const forca = 1 - Math.sqrt(distancia2) / RAIO_PONTEIRO;
            raio += forca * 1.6;
            opacidade = Math.min(1, opacidade + forca * opacidadeBase * 1.5);
          }

          ctx.globalAlpha = opacidade;
          ctx.beginPath();
          ctx.arc(x, y + Math.sin(t + x * 0.01) * amplitude, raio, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    redimensionar();

    observadorTamanho = new ResizeObserver(() => {
      redimensionar();
      /* Redesenha na hora: entre o resize e o próximo quadro o canvas estaria
         em branco, e com o laço pausado ele ficaria em branco para sempre. */
      desenhar(tempoDaCena);
    });
    observadorTamanho.observe(area);

    /* Movimento reduzido: um quadro e ponto final. Nem laço, nem observadores,
       nem escuta de ponteiro. A malha vira textura parada. */
    if (reduzirMovimento) {
      desenhar(0);
      return limpar;
    }

    let naTela = true;
    let abaAtiva = true;
    let ultimoInstante = 0;
    let ultimoDesenho = 0;
    const intervalo = 1000 / fps;

    const laco = (agora: number) => {
      quadro = requestAnimationFrame(laco);

      const delta = ultimoInstante === 0 ? 0 : agora - ultimoInstante;
      ultimoInstante = agora;
      /* Trava o delta: uma aba que ficou em segundo plano devolve um salto
         enorme, e sem isso a onda daria um pulo no primeiro quadro de volta. */
      tempoDaCena += (Math.min(delta, 100) / 1000) * velocidade;

      if (agora - ultimoDesenho < intervalo) return;
      ultimoDesenho = agora;
      desenhar(tempoDaCena);
    };

    const avaliarLaco = () => {
      const deveRodar = naTela && abaAtiva;
      if (deveRodar && quadro === 0) {
        ultimoInstante = 0;
        quadro = requestAnimationFrame(laco);
      } else if (!deveRodar && quadro !== 0) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
    };

    observadorTela = new IntersectionObserver(
      ([entrada]) => {
        naTela = entrada.isIntersecting;
        avaliarLaco();
      },
      { rootMargin: '120px' },
    );
    observadorTela.observe(area);

    const aoMudarVisibilidade = () => {
      abaAtiva = document.visibilityState === 'visible';
      avaliarLaco();
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    removerVisibilidade = () =>
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);

    /* O ponteiro é escutado no `window` porque a área do efeito tem
       `pointer-events: none` — evento nenhum chega até ela. O handler só guarda
       dois números; a conversão para as coordenadas do canvas acontece no
       desenho, no máximo uma vez por quadro. */
    const aoMoverPonteiro = (evento: PointerEvent) => {
      ponteiroX = evento.clientX;
      ponteiroY = evento.clientY;
    };
    window.addEventListener('pointermove', aoMoverPonteiro, { passive: true });
    removerPonteiro = () => window.removeEventListener('pointermove', aoMoverPonteiro);

    return limpar;
  }, [cor, espacamento, opacidadeBase, amplitude, velocidade, fps, reduzirMovimento]);

  return (
    <div
      ref={areaRef}
      className={[styles.area, className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  );
}
