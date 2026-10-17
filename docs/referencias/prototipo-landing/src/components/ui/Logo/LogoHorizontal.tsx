import { useEffect, useId, useRef, useState } from 'react';
import estilos from './LogoHorizontal.module.css';

type LogoHorizontalProps = {
  /** Altura da caixa da logo em px (a largura acompanha a proporção). */
  altura?: number;
  className?: string;
};

/* Geometria e valores copiados de spec/marca/referencia/LogoHorizontal.tsx e
   da tabela "Valores fixos da logo escrita" de spec/marca/README.md. Não são
   escolha deste arquivo: se a marca mudar, muda lá primeiro. */

/** Corpo da fonte, em unidades do viewBox. */
const S = 34;
/** Linha de base do texto. */
const BASE = 33;
/** Onde "Clin" termina e "PlaY" começa. */
const JUNCAO = 62;

const ALTURA_LINHA = 0.8 * S;
const TOPO_LINHA = BASE - 1.011 * S - (ALTURA_LINHA - 1.364 * S) / 2;
const MARK_ALTURA = 0.6 * S;
const MARK_TOPO = TOPO_LINHA + 0.45 * ALTURA_LINHA + 0.15 * MARK_ALTURA;
const MARK_ESCALA = MARK_ALTURA / 512;

/** Largura de "PlaY" enquanto a medição real não chega (Nunito 900, ~1.91em). */
const LARGURA_PLAY_ESTIMADA = 1.91 * S;

/** A logo da marca em uma linha só. */
export function LogoHorizontal({ altura = 34, className }: LogoHorizontalProps) {
  const id = useId().replace(/:/g, '');
  const playRef = useRef<SVGTextElement>(null);
  const [larguraPlay, setLarguraPlay] = useState(LARGURA_PLAY_ESTIMADA);

  useEffect(() => {
    /* O triângulo se apoia no fim de "PlaY", então a posição sai da largura
       MEDIDA do texto, e a medição roda de novo quando a fonte chega. */
    const medir = () => {
      const largura = playRef.current?.getComputedTextLength() ?? 0;
      if (largura > 0) setLarguraPlay(largura);
    };

    medir();
    void document.fonts?.ready.then(medir);
  }, []);

  const markX = JUNCAO + 0.95 * larguraPlay - 0.1 * S + 0.15 * S;

  return (
    <svg
      className={[estilos.logo, className].filter(Boolean).join(' ')}
      height={altura}
      width={altura * (148 / 48)}
      viewBox="0 0 148 48"
      role="img"
      aria-label="ClinPlaY"
      fill="none"
    >
      <defs>
        <linearGradient id={`play-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="10%" stopColor="#59b89c" />
          <stop offset="95%" stopColor="#fcd34d" />
        </linearGradient>
      </defs>

      <text
        x={JUNCAO}
        y={BASE}
        textAnchor="end"
        className={estilos.texto}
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
        className={estilos.texto}
        letterSpacing="-0.035em"
        fill={`url(#play-${id})`}
      >
        PlaY
      </text>

      <g
        transform={`translate(${markX.toFixed(2)} ${MARK_TOPO.toFixed(2)}) scale(${MARK_ESCALA.toFixed(5)})`}
        style={{ opacity: 'var(--cp-logo-mark-alfa)' }}
      >
        <path
          d="M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z"
          fill="var(--cp-accent-deep, #f59e0b)"
        />
      </g>
    </svg>
  );
}
