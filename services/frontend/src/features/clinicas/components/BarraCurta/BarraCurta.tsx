import type { AcompanhamentoNaClinica } from '../../types';
import styles from './BarraCurta.module.css';

/**
 * A barra até a consulta, curta: o feito, a marca do esperado hoje e o número. A
 * mesma do paciente, sem a legenda. Sem execução prevista, a tela diz que não há
 * dado. `larga` engrossa o trilho onde ela é o assunto (a ficha da semana).
 */
export function BarraCurta({ a, larga }: { a: AcompanhamentoNaClinica; larga?: boolean }) {
  const barra = a.barra;
  if (!barra || barra.percentual === null) return <span className={styles.semDado}>Sem dado</span>;
  return (
    <span className={styles.barra} data-larga={larga || undefined}>
      <span className={styles.trilho} aria-hidden="true">
        <span className={styles.preenchido} style={{ width: `${Math.min(100, barra.percentual)}%` }} />
        <span className={styles.esperado} style={{ left: `${Math.min(100, barra.esperadoHoje)}%` }} />
      </span>
      <span className={styles.numero}>
        {barra.percentual}%<span className="sr-only">, esperado hoje {barra.esperadoHoje}%</span>
      </span>
    </span>
  );
}
