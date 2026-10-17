import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { observarMedidas } from '../../../motor/motor';
import { DISTORCE_NA_BORDA } from '../../../motor/preferencias';
import { mapaDoPainel } from './mapaDeDeslocamento';
import estilos from './Vidro.module.css';

/** Largura, em px, da faixa da borda que curva o que passa atrás. */
const FAIXA = 14;
/** O mapa é pintado na metade da resolução do painel: a curva é suave e não precisa de mais. */
const RESOLUCAO = 0.5;

type VidroProps = {
  como?: 'div' | 'section';
  /** Raio dos cantos em px. */
  raio: number;
  className?: string;
  children: ReactNode;
  'aria-label'?: string;
};

/**
 * Superfície de vidro para o que flutua sobre a página. A base funciona em todo
 * navegador: fundo tingido, desfoque do que está atrás e a luz na borda de cima.
 * Onde `DISTORCE_NA_BORDA` vale, a borda também curva o fundo. A tinta é escura
 * o bastante para o texto de dentro não depender do que passa atrás.
 */
export function Vidro({ como: Marca = 'div', raio, className, children, ...resto }: VidroProps) {
  const id = useId().replace(/:/g, '');
  const raiz = useRef<HTMLElement>(null);
  const [filtro, setFiltro] = useState<{ largura: number; altura: number; mapa: string } | null>(null);

  useEffect(() => {
    const elemento = raiz.current;
    if (!DISTORCE_NA_BORDA || !elemento) return;

    return observarMedidas([elemento], () => {
      const largura = elemento.offsetWidth;
      const altura = elemento.offsetHeight;
      if (largura === 0 || altura === 0) return;
      const mapa = mapaDoPainel(
        Math.round(largura * RESOLUCAO),
        Math.round(altura * RESOLUCAO),
        raio * RESOLUCAO,
        FAIXA * RESOLUCAO,
      );
      setFiltro({ largura, altura, mapa });
    });
  }, [raio]);

  return (
    <Marca
      ref={raiz as never}
      className={[estilos.vidro, className].filter(Boolean).join(' ')}
      style={{ '--vidro-raio': `${raio}px` } as CSSProperties}
      {...resto}
    >
      <span
        className={estilos.fundo}
        style={filtro ? { filter: `url(#${id})` } : undefined}
        aria-hidden="true"
      />
      <span className={estilos.luz} aria-hidden="true" />
      {filtro && (
        <svg className={estilos.filtro} aria-hidden="true" focusable="false">
          <filter
            id={id}
            x="0"
            y="0"
            width={filtro.largura}
            height={filtro.altura}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={filtro.mapa}
              x="0"
              y="0"
              width={filtro.largura}
              height={filtro.altura}
              preserveAspectRatio="none"
              result="mapa"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="mapa"
              scale={FAIXA * 2.4}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <div className={estilos.conteudo}>{children}</div>
    </Marca>
  );
}
