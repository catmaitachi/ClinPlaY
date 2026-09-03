import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Bezel.module.css';

type Tag = 'div' | 'section' | 'article' | 'aside' | 'li' | 'figure';

type BezelProps = HTMLAttributes<HTMLElement> & {
  /** Elemento renderizado. O relevo é visual; a semântica é separada. */
  as?: Tag;
  /** Bandeja mais funda, para superfície grande. */
  fundo?: boolean;
  /**
   * Desliga o recorte do núcleo.
   *
   * Use quando o conteúdo tiver anel de foco: o anel é `box-shadow` e vive fora
   * da caixa do campo, então o recorte o corta rente à borda.
   */
  aberto?: boolean;
  /** Classe aplicada ao NÚCLEO, não à bandeja: é ele que tem o conteúdo. */
  classNameNucleo?: string;
  children: ReactNode;
};

/**
 * Uma placa apoiada dentro de uma bandeja: bandeja em poço, placa em relevo,
 * raios concêntricos.
 *
 * É a peça que dá profundidade de verdade ao layout, e a razão está no CSS: um
 * card solto sobre o fundo tem uma altura só, e por isso lê como adesivo por
 * mais sombra que se coloque. Duas superfícies em alturas diferentes, com um
 * limite visível entre elas, leem como objeto.
 *
 * Precisa de dois elementos no DOM, e é por isso que é componente e não uma
 * variante de `Surface`: a bandeja e a placa têm padding, fundo e raio próprios,
 * e um `::before` não poderia conter o conteúdo.
 */
export function Bezel({
  as: Componente = 'div',
  fundo = false,
  aberto = false,
  className,
  classNameNucleo,
  children,
  ...props
}: BezelProps) {
  const classes = [styles.bezel, fundo && styles.fundo, aberto && styles.aberto, className]
    .filter(Boolean)
    .join(' ');

  return (
    <Componente className={classes} {...props}>
      <div className={[styles.nucleo, classNameNucleo].filter(Boolean).join(' ')}>{children}</div>
    </Componente>
  );
}
