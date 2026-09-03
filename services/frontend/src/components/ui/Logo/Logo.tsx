import type { CSSProperties } from 'react';
import { PlayMark } from '../icons';
import styles from './Logo.module.css';

type LogoProps = {
  /** Tamanho da fonte da logo em px (padrão 40). */
  size?: number;
  className?: string;
};

/**
 * Logotipo escrito da ClinPlay: "Clin" em navy + "PlaY" em gradiente,
 * com o triângulo play tingido sobreposto.
 */
export function Logo({ size = 40, className }: LogoProps) {
  const style = { '--logo-size': `${size}px` } as CSSProperties;
  const classes = [styles.logo, className].filter(Boolean).join(' ');

  return (
    <div className={classes} style={style} title="ClinPlay">
      <span className={styles.clin}>Clin</span>
      <span className={styles.playWrap}>
        <span className={styles.play}>PlaY</span>
        <PlayMark size={size * 0.6} className={styles.playMark} />
      </span>
    </div>
  );
}
