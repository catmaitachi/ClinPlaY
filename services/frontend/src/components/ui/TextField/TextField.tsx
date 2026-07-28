import type { InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import styles from '../fieldStyles.module.css';

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** Texto auxiliar exibido ao lado do label (ex.: "· selecione ou digite"). */
  hint?: string;
  /** Ícone à esquerda do campo. */
  icon?: ReactNode;
};

/** Campo de texto com label, ícone à esquerda e foco em verde ClinPlay. */
export function TextField({ label, hint, icon, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label className={styles.field} htmlFor={inputId}>
      <span className={styles.label}>
        {label} {hint && <span className={styles.labelHint}>{hint}</span>}
      </span>
      <div className={styles.control}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <input id={inputId} className={styles.input} {...props} />
      </div>
    </label>
  );
}
