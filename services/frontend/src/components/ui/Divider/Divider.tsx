import styles from './Divider.module.css';

type DividerProps = {
  /** Texto centralizado entre as linhas (ex.: "ou"). */
  label?: string;
  /** Estilo de cabeçalho de seção (rótulo verde). */
  section?: boolean;
};

/** Separador horizontal com rótulo central opcional. */
export function Divider({ label, section = false }: DividerProps) {
  const classes = [styles.divider, section && styles.section].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      <span className={styles.line} />
      {label && <span className={styles.label}>{label}</span>}
      <span className={styles.line} />
    </div>
  );
}
