import type { CSSProperties } from 'react';
import type { BarraDto } from '../../../acompanhamentos/types';
import styles from './BarraAteAConsulta.module.css';

type BarraAteAConsultaProps = {
  barra: BarraDto | null;
  /** `grande` na tela do acompanhamento; `normal` nos cartões. */
  tamanho?: 'normal' | 'grande';
};

/**
 * A barra até a próxima consulta (spec/modulos/engajamento.md, "Barra de
 * progresso"): poço com o preenchimento verde do que foi feito e uma marca navy
 * de onde deveria estar hoje. Os números vêm prontos do servidor; sem dado, a
 * barra diz que não há dado em vez de mostrar zero.
 */
export function BarraAteAConsulta({ barra, tamanho = 'normal' }: BarraAteAConsultaProps) {
  if (!barra || barra.percentual === null) {
    return <p className={styles.semDado}>Sem execuções previstas neste período.</p>;
  }
  const estilo = { '--feito': barra.percentual / 100, '--hoje': `${barra.esperadoHoje}%` } as CSSProperties;
  return (
    <div className={styles.barra} data-tamanho={tamanho}>
      <div
        className={styles.trilho}
        style={estilo}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barra.percentual}
        aria-valuetext={`${barra.percentual}% feito; o esperado até hoje é ${barra.esperadoHoje}%`}
        aria-label="Progresso até a consulta"
      >
        <span className={styles.preenchimento} />
        <span className={styles.marca} aria-hidden="true" />
      </div>
      <p className={styles.legenda}>
        <span className={styles.percentual}>{barra.percentual}%</span>
        <span className={styles.esperado}>esperado hoje: {barra.esperadoHoje}%</span>
      </p>
    </div>
  );
}
