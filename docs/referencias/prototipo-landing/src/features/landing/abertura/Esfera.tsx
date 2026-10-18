import { useId, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Tocar } from '../../../components/ui/icones';
import { mapaDaLente } from '../../../components/ui/Vidro/mapaDeDeslocamento';
import { DISTORCE_NA_BORDA } from '../../../motor/preferencias';
import estilos from './Esfera.module.css';
import { ESCALA_MINIMA, type Leitura } from './usePrevia';

/** Até quanto do diâmetro o filtro puxa a imagem para dentro, na borda. */
const FORCA_DA_BORDA = 0.15;

type EsferaProps = {
  ref: Ref<HTMLDivElement>;
  /** Diâmetro medido, em px. Zero até a primeira medição. */
  diametro: number;
  leitura: Leitura;
  movimentoReduzido: boolean;
  aoRecomecar: () => void;
  /** Cópia do que está atrás da esfera, no mesmo lugar e tamanho do original. */
  children: ReactNode;
};

/**
 * A Bolha da prévia: uma esfera de vidro que amplia o que está atrás dela.
 *
 * A lente não refrata a página de verdade. Ela é um disco opaco, da cor do
 * campo, com uma CÓPIA do fundo ampliada em torno do centro. Isso funciona em
 * todo navegador e deixa a animação inteira num `transform` só: a esfera
 * cresce, a cópia cresce junto, e nada lá dentro é redesenhado. Onde o filtro
 * de deslocamento foi conferido, a borda ainda estica e separa as cores.
 */
export function Esfera({ ref, diametro, leitura, movimentoReduzido, aoRecomecar, children }: EsferaProps) {
  const id = useId().replace(/:/g, '');
  const [mapa] = useState(() => (DISTORCE_NA_BORDA ? mapaDaLente() : ''));
  const distorce = mapa !== '' && diametro > 0;
  const forca = diametro * FORCA_DA_BORDA;

  return (
    <div
      ref={ref}
      className={estilos.esfera}
      data-fase={leitura.fase}
      data-pronta={diametro > 0}
      style={{ '--escala-minima': ESCALA_MINIMA, '--ampliacao': 1 / ESCALA_MINIMA } as CSSProperties}
    >
      {/* O recorte redondo fica por fora do filtro: se o filtro deslocasse a
          própria borda do disco, ela sairia serrilhada. */}
      <div className={estilos.lente} aria-hidden="true">
        <div className={estilos.refrata} style={distorce ? { filter: `url(#${id})` } : undefined}>
          <div className={estilos.copia}>{children}</div>
        </div>
      </div>
      <div className={estilos.veu} aria-hidden="true" />
      <div className={estilos.volume} aria-hidden="true" />
      <div className={estilos.brilho} aria-hidden="true" />
      <div className={estilos.dentro}>
        <Dentro leitura={leitura} movimentoReduzido={movimentoReduzido} aoRecomecar={aoRecomecar} />
      </div>

      {distorce && (
        <svg className={estilos.filtro} aria-hidden="true" focusable="false">
          <filter
            id={id}
            x="0"
            y="0"
            width={diametro}
            height={diametro}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={mapa}
              x="0"
              y="0"
              width={diametro}
              height={diametro}
              preserveAspectRatio="none"
              result="mapa"
            />
            {/* Cada cor desloca um pouco menos que a anterior: é a franja colorida do vidro grosso. */}
            <feDisplacementMap in="SourceGraphic" in2="mapa" scale={forca} xChannelSelector="R" yChannelSelector="G" result="r" />
            <feColorMatrix in="r" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="vermelho" />
            <feDisplacementMap in="SourceGraphic" in2="mapa" scale={forca * 0.985} xChannelSelector="R" yChannelSelector="G" result="g" />
            <feColorMatrix in="g" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="verde" />
            <feDisplacementMap in="SourceGraphic" in2="mapa" scale={forca * 0.97} xChannelSelector="R" yChannelSelector="G" result="b" />
            <feColorMatrix in="b" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="azul" />
            <feBlend in="vermelho" in2="verde" mode="screen" result="amarelo" />
            <feBlend in="amarelo" in2="azul" mode="screen" result="junto" />
            {/* O deslocamento amostra o pixel mais próximo e deixa degraus no
                contorno das letras. Meio pixel de desfoque os desfaz. */}
            <feGaussianBlur in="junto" stdDeviation="0.45" />
          </filter>
        </svg>
      )}
    </div>
  );
}

/* O que aparece dentro da esfera. O painel de tempos já diz tudo isso em
   texto para leitor de tela, então os numerais daqui são só visuais. */
function Dentro({
  leitura,
  movimentoReduzido,
  aoRecomecar,
}: Pick<EsferaProps, 'leitura' | 'movimentoReduzido' | 'aoRecomecar'>) {
  const { fase, segundosDaFase } = leitura;

  if (fase === 'concluida') {
    return (
      <button type="button" className={estilos.verDeNovo} onClick={aoRecomecar}>
        <Tocar tamanho={46} />
        <span>Ver de novo</span>
      </button>
    );
  }

  if (fase === 'contagem') {
    return (
      <span className={estilos.numeral} aria-hidden="true">
        {segundosDaFase}
      </span>
    );
  }

  /* No descanso, e com movimento reduzido em qualquer fase, a esfera troca a
     animação por texto e contagem, com os mesmos tempos (regra do minijogo). */
  if (fase === 'descanso' || movimentoReduzido) {
    return (
      <span className={estilos.contagem} aria-hidden="true">
        <span className={estilos.numeral}>{segundosDaFase}</span>
        <span className={estilos.legenda}>{fase}</span>
      </span>
    );
  }

  return null;
}
