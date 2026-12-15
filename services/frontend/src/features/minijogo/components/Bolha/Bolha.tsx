import type { Ref } from 'react';
import styles from './Bolha.module.css';

type BolhaProps = {
  /** O `Jogador` escreve `--escala` neste elemento a cada quadro. */
  ref: Ref<HTMLDivElement>;
};

/**
 * Bolha (spec/modulos/minijogos.md, catálogo): cresce na ida e encolhe na
 * volta. O palco é um poço circular e a bolha uma esfera com a luz do sistema,
 * do canto superior esquerdo. Só `transform`, pela variável `--escala`.
 */
export function Bolha({ ref }: BolhaProps) {
  return (
    <div className={styles.palco} aria-hidden="true">
      <div ref={ref} className={styles.bolha} />
    </div>
  );
}
