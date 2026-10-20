import styles from './BarraProgresso.module.css';

/**
 * A progressão de um tratamento, de 0 a 100, como barra e como número.
 *
 * É um `<progress>` de verdade, e não uma div pintada: o leitor de tela já anuncia
 * "barra de progresso, 40%" sem ARIA. O número fica escrito ao lado porque a barra sozinha
 * diz "mais ou menos metade", e quem acompanha o próprio tratamento quer o número.
 *
 * O valor é o que está guardado no tratamento. Ele nasce em zero e sobe com a execução dos
 * exercícios, que é outra entrega: zero aqui é dado, não enfeite.
 */
export function BarraProgresso({ valor, rotulo }: { valor: number; rotulo: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(valor)));
  return (
    <div className={styles.barra}>
      <div className={styles.cabecalho}>
        <span>{rotulo}</span>
        <strong>{pct}%</strong>
      </div>
      <progress className={styles.trilho} value={pct} max={100} aria-label={rotulo} />
    </div>
  );
}
