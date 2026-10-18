import type { ReactNode, SelectHTMLAttributes } from 'react';
import { useId, useRef } from 'react';
import { ChevronDownIcon } from '../icons';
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
  value,
  ...props
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const selectRef = useRef<HTMLSelectElement>(null);

  const abrirOpcoes = () => {
    const select = selectRef.current;
    if (!select) return;
    select.focus();
    // showPicker() abre a lista onde há suporte; sem ele, o foco já basta.
    try {
      select.showPicker?.();
    } catch {
      /* alguns navegadores recusam a chamada fora de gesto confiável */
    }
  };

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={selectId}>
        {label}
      </label>
      <div className={styles.control}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <select
          id={selectId}
          ref={selectRef}
          className={icon ? `${styles.select} ${styles.comIcone}` : styles.select}
          {...(value === undefined ? { defaultValue: '' } : { value })}
          {...props}
        >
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
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className={`${styles.selectArrow} ${styles.selectArrowButton}`}
          onClick={abrirOpcoes}
        >
          <ChevronDownIcon size={20} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
