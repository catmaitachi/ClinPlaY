import type { ReactNode } from 'react';
import styles from './FaixaVerde.module.css';

type Props = {
  children: ReactNode;
  className?: string;
  /** Nas telas de foco, sem cabeçalho: a faixa começa no topo da tela e só a base é onda. */
  noTopoDaTela?: boolean;
};

/**
 * O topo das telas do paciente: a faixa verde da landing, de ponta a ponta, com
 * as bordas em onda (22/10/2026). O conteúdo dentro dela fica na mesma coluna da
 * página, e o primeiro bloco depois dela sobe e cruza a onda de baixo, como o
 * notebook cruza a do hero.
 */
export function FaixaVerde({ children, className, noTopoDaTela = false }: Props) {
  return (
    <div
      className={[styles.faixa, 'onda', noTopoDaTela && 'onda-so-base', className].filter(Boolean).join(' ')}
      data-topo-da-tela={noTopoDaTela || undefined}
    >
      {children}
    </div>
  );
}
