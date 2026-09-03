import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Tag.module.css';

type TagProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: 'green' | 'gold' | 'moss' | 'onDark';
  /** Ponto colorido antes do texto (usado como marcador de "novidade"). */
  dot?: boolean;
  children: ReactNode;
};

/** Etiqueta de apoio: categoria, estado ou destaque curto acima de um título. */
export function Tag({ tone = 'green', dot = false, className, children, ...props }: TagProps) {
  return (
    <span className={[styles.tag, styles[tone], className].filter(Boolean).join(' ')} {...props}>
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}
