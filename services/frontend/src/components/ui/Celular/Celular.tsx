import type { ReactNode } from 'react';
import styles from './Celular.module.css';

type CelularProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Moldura de celular: os mocks da landing e a prévia do exercício no painel.
 *
 * O paciente usa o produto no celular, e a janela de navegador com semáforos
 * que os mocks usavam era o aparelho errado. Proporção e raio vêm do mockup de
 * iPhone da Magic UI (433 × 882), desenhados em CSS, sem SVG. A tela é o fundo
 * do app (`--cp-bg`), então ela troca de tema com a página.
 */
export function Celular({ children, className }: CelularProps) {
  return (
    <div className={[styles.fone, className].filter(Boolean).join(' ')}>
      <div className={styles.tela}>{children}</div>
    </div>
  );
}
