import type { InputHTMLAttributes } from 'react';
import { useId, useState } from 'react';
import { LockIcon, EyeIcon, EyeOffIcon } from '../icons';
import styles from '../fieldStyles.module.css';

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string;
  /** Texto auxiliar ao lado do label, como no TextField. */
  hint?: string;
};

/** Campo de senha com ícone de cadeado e botão para mostrar/ocultar. */
export function PasswordField({ label = 'Senha', hint, id, ...props }: PasswordFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label} {hint && <span className={styles.labelHint}>{hint}</span>}
      </label>
      <div className={styles.control}>
        <span className={styles.icon}>
          <LockIcon />
        </span>
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={`${styles.input} ${styles.comIcone} ${styles.hasSuffix}`}
          placeholder="••••••••"
          {...props}
        />
        <button
          type="button"
          className={styles.suffix}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
        </button>
      </div>
    </div>
  );
}
