import type { Ref } from 'react';
import { PlayMark } from '../../../../components/ui/icons';
import styles from './Dash.module.css';

type DashProps = {
  /** O `Jogador` escreve `--posicao` (0 a 1) neste elemento a cada quadro. */
  ref: Ref<HTMLDivElement>;
};

/**
 * Dash (spec/modulos/minijogos.md, catálogo): o play vai da borda esquerda à
 * direita na ida e volta na volta. O ícone é o triângulo da marca (MIN-Q11,
 * decisão LAN-P9 mantida): o "Y" de ClinPlaY é um play. Só `transform`.
 */
export function Dash({ ref }: DashProps) {
  return (
    <div className={styles.pista} aria-hidden="true">
      <span className={styles.marcaInicio} />
      <span className={styles.marcaFim} />
      <div ref={ref} className={styles.play}>
        <PlayMark size={28} />
      </div>
    </div>
  );
}
