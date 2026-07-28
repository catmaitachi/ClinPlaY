import type { ReactNode, SelectHTMLAttributes } from 'react';
import { useId } from 'react';
import styles from '../fieldStyles.module.css';

type Option = { value: string; label: string };

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  icon?: ReactNode;
  placeholder?: string;
  options: readonly Option[] | readonly string[];
};

function normalize(options: SelectFieldProps['options']): Option[] {
  return options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
}

/** Campo de seleção (dropdown) com label e ícone à esquerda. */
export function SelectField({
  label,
  icon,
  placeholder,
  options,
  id,
  ...props
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <label className={styles.field} htmlFor={selectId}>
      <span className={styles.label}>{label}</span>
      <div className={styles.control}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <select id={selectId} className={styles.select} defaultValue="" {...props}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {normalize(options).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </label>
  );
}
