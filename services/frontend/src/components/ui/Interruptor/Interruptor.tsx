import { useState, type ReactNode } from 'react';
import styles from './Interruptor.module.css';

type InterruptorProps = {
  ligado: boolean;
  aoAlternar: () => void;
  /** O que fica à esquerda do trilho: ícone, nome e o que mais o contexto pedir. */
  children: ReactNode;
  disabled?: boolean;
  className?: string;
};

/**
 * Liga e desliga, e vale na hora: um `<button role="switch">` com o conteúdo à
 * esquerda e o trilho à direita. Ligado, o trilho fica verde e o botão desliza.
 * Para uma escolha que só vale depois de "Salvar", use caixa de seleção.
 *
 * O botão vai e volta com um quique de desenho animado (estica no caminho,
 * passa do ponto e assenta), só depois de um toque: ao montar, ele já está no
 * lugar, para uma lista de interruptores não pular inteira ao abrir a tela.
 */
export function Interruptor({ ligado, aoAlternar, children, disabled, className }: InterruptorProps) {
  const [tocado, setTocado] = useState(false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      data-tocado={tocado || undefined}
      className={[styles.interruptor, className].filter(Boolean).join(' ')}
      onClick={() => {
        setTocado(true);
        aoAlternar();
      }}
      disabled={disabled}
    >
      {children}
      <span className={styles.trilho} aria-hidden="true">
        <span className={styles.botao} />
      </span>
    </button>
  );
}
