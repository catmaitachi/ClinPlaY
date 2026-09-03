import type { HTMLAttributes } from 'react';
import styles from './Surface.module.css';

export type SurfaceVariant = 'raised' | 'sunken' | 'flat' | 'glass' | 'glassLg' | 'moss';

type Tag = 'div' | 'section' | 'article' | 'aside' | 'li' | 'header' | 'footer';

type SurfaceProps = HTMLAttributes<HTMLElement> & {
  variant?: SurfaceVariant;
  /**
   * Elemento renderizado. O padrão é `div`, mas cartão de conteúdo deve ser
   * `article` e item de lista `li` — o relevo é visual, a semântica é separada.
   */
  as?: Tag;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Ativa hover/foco de elevação. Só quando a peça inteira for clicável. */
  interactive?: boolean;
};

/** Caixa com o relevo do design system (neomórfica, flat, vidro ou musgo). */
export function Surface({
  variant = 'raised',
  as: Componente = 'div',
  padding = 'md',
  interactive = false,
  className,
  ...props
}: SurfaceProps) {
  const classes = [
    styles.surface,
    styles[variant],
    padding !== 'none' && styles[`pad-${padding}`],
    interactive && styles.interactive,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <Componente className={classes} {...props} />;
}
