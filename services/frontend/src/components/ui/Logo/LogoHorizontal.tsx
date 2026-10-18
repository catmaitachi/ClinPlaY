import { useEffect, useId, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import styles from './LogoHorizontal.module.css';

type LogoHorizontalProps = {
  /** Altura da caixa da logo em px (a largura acompanha a proporção). */
  height?: number;
  className?: string;
};

/* ---- Geometria, derivada do CSS de `Logo.module.css` ----
   Tudo aqui é a mesma conta que o navegador faz na versão em HTML; os números
   estão explícitos para que a marca não vire "o que ficou bom no olho". */

/** Corpo da fonte, em unidades do viewBox. */
const S = 34;
/** Linha de base do texto. */
const BASE = 33;
/** Onde "Clin" termina e "PlaY" começa. */
const JUNCAO = 62;

/* `.logo` usa `line-height: 0.8`, então a caixa de linha tem 0.8em. Com a
   métrica da Nunito (ascender ~1.011em, descender ~0.353em) a meia-entrelinha é
   negativa, e o topo da caixa fica em `base - 1.011em - meia-entrelinha`. */
const ALTURA_LINHA = 0.8 * S;
const TOPO_LINHA = BASE - 1.011 * S - (ALTURA_LINHA - 1.364 * S) / 2;

/* `.playMark`: `size = 0.6em`, `top: 45%` da caixa de linha e
   `transform: translateY(15%)` da própria altura. */
const MARK_ALTURA = 0.6 * S;
const MARK_TOPO = TOPO_LINHA + 0.45 * ALTURA_LINHA + 0.15 * MARK_ALTURA;
const MARK_ESCALA = MARK_ALTURA / 512;
/** O triângulo do `PlayMark`, no viewBox 256x512 dele. */
const TRIANGULO =
  'M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z';

/** Largura de "PlaY" enquanto a medição real não chega (Nunito 900, ~1.91em). */
const LARGURA_PLAY_ESTIMADA = 1.91 * S;

/**
 * A logo da marca em uma linha só.
 *
 * É a MESMA logo do componente `Logo`: Nunito 900, "Clin" em navy, "PlaY" com o
 * gradiente `--cp-grad-logo` na diagonal e o triângulo em `--cp-accent-deep` a
 * 30% de opacidade, apoiado no canto inferior direito do "PlaY" e descendo
 * abaixo da linha de base. A única diferença é a disposição: lá as duas palavras
 * ficam empilhadas, aqui correm lado a lado.
 *
 * **Nada aqui é chutado.** "Clin" é ancorado pelo FIM e "PlaY" pelo COMEÇO no
 * mesmo x, então eles se encontram nesse ponto qualquer que seja a largura real
 * dos glifos. E o triângulo, que no CSS original fica a 95% da largura de
 * "PlaY", é posicionado a partir da largura MEDIDA do texto
 * (`getComputedTextLength`), não de uma estimativa: com estimativa errada por
 * poucos pixels ele cai em cima das letras em vez de encostar no fim delas.
 *
 * A medição roda de novo quando a webfont termina de carregar, porque até lá o
 * texto está desenhado na fonte de fallback, com outra largura.
 */
export function LogoHorizontal({ height = 34, className }: LogoHorizontalProps) {
  const id = useId().replace(/:/g, '');
  /* As duas vias de "menos movimento": a do sistema e a da conta, que o
     `AplicarPreferencias` escreve no `html`. */
  const reduzirMovimento =
    usePrefersReducedMotion() ||
    (typeof document !== 'undefined' &&
      document.documentElement.dataset.reduzirMovimento === 'true');
  const playRef = useRef<SVGTextElement>(null);
  const [larguraPlay, setLarguraPlay] = useState(LARGURA_PLAY_ESTIMADA);

  useEffect(() => {
    const medir = () => {
      const texto = playRef.current;
      if (!texto) return;
      /* `getComputedTextLength` devolve a medida em unidades do viewBox, que é
         exatamente o espaço em que o triângulo é posicionado. */
      const largura = texto.getComputedTextLength();
      if (largura > 0) setLarguraPlay(largura);
    };

    medir();
    /* `document.fonts` não existe em todo lugar; sem ele a estimativa inicial
       (ou a medida na fonte de fallback) segue valendo. */
    void document.fonts?.ready.then(medir);
  }, []);

  /* `left: calc(95% - 0.1em)` da largura de "PlaY", mais a margem lateral que o
     símbolo tem dentro da própria caixa: o viewBox dele é 256x512 numa caixa
     quadrada de 0.6em, então o triângulo visível começa 0.15em à direita. */
  const markX = JUNCAO + 0.95 * larguraPlay - 0.1 * S + 0.15 * S;
  const transformMarca = `translate(${markX.toFixed(2)} ${MARK_TOPO.toFixed(2)}) scale(${MARK_ESCALA.toFixed(5)})`;
  /* Onde o gradiente termina: a ponta direita e a base do triângulo visível
     (no viewBox dele, x 168 e y 405 de 256x512). */
  const fimX = markX + 168 * MARK_ESCALA;
  const fimY = MARK_TOPO + 405 * MARK_ESCALA;

  return (
    <svg
      className={[styles.logo, className].filter(Boolean).join(' ')}
      height={height}
      width={height * (148 / 48)}
      viewBox="0 0 148 48"
      role="img"
      aria-label="ClinPlaY"
      fill="none"
    >
      <defs>
        {/* Mesmo gradiente de `--cp-grad-logo`: 135deg em CSS é a diagonal do
            canto superior esquerdo para o inferior direito. */}
        {/* UM gradiente para "PlaY" e o triângulo juntos (17/10/2026): em
            `userSpaceOnUse`, ele vai do começo do "PlaY" até a ponta do
            triângulo, e as duas peças pegam a cor do lugar onde estão. Com o
            gradiente por peça (`objectBoundingBox`), o triângulo repetiria a
            faixa inteira do verde ao dourado dentro dele. Mesmos stops de
            `--cp-grad-logo`, na diagonal. */}
        <linearGradient
          id={`play-${id}`}
          gradientUnits="userSpaceOnUse"
          x1={JUNCAO}
          y1={TOPO_LINHA}
          x2={fimX.toFixed(2)}
          y2={fimY.toFixed(2)}
          spreadMethod="reflect"
        >
          <stop offset="10%" stopColor="#59b89c" />
          <stop offset="95%" stopColor="#fcd34d" />
          {/* O gradiente desliza ida e volta, como o do `Logo` empilhado (8 s por
              trecho). Com `reflect`, andar 85% do vetor inverte os lados do
              verde e do dourado sem costura. É SMIL, porque gradiente de SVG não
              anda por CSS, e por isso o movimento reduzido é decidido aqui: sem
              o elemento, o gradiente fica parado na posição de sempre. */}
          {!reduzirMovimento && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              values={`0 0; ${(0.85 * (fimX - JUNCAO)).toFixed(2)} ${(0.85 * (fimY - TOPO_LINHA)).toFixed(2)}; 0 0`}
              keyTimes="0; 0.5; 1"
              calcMode="spline"
              keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
              dur="16s"
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
        {/* O contorno do triângulo, para recortar o retângulo pintado com o
            gradiente. Pintar o caminho direto não serve: dentro do `scale`, o
            espaço do gradiente seria o do símbolo, e não o do logo. */}
        <clipPath id={`marca-${id}`}>
          <path transform={transformMarca} d={TRIANGULO} />
        </clipPath>
      </defs>

      <text
        x={JUNCAO}
        y={BASE}
        textAnchor="end"
        className={styles.texto}
        letterSpacing="-0.02em"
        fill="var(--cp-ink, #1f2b3a)"
      >
        Clin
      </text>

      <text
        ref={playRef}
        x={JUNCAO}
        y={BASE}
        textAnchor="start"
        className={styles.texto}
        letterSpacing="-0.035em"
        fill={`url(#play-${id})`}
      >
        PlaY
      </text>

      <rect
        x={markX.toFixed(2)}
        y={MARK_TOPO.toFixed(2)}
        width={(256 * MARK_ESCALA).toFixed(2)}
        height={MARK_ALTURA.toFixed(2)}
        fill={`url(#play-${id})`}
        clipPath={`url(#marca-${id})`}
        /* Mesmo valor do `Logo` empilhado, e por isso vem de token: as duas
           formas da marca têm de carregar os MESMOS valores. */
        style={{ opacity: 'var(--cp-logo-mark-alfa)' }}
      />
    </svg>
  );
}
